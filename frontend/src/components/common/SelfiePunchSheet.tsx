import { useEffect, useRef, useState, useCallback } from "react";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

export type Site = {
  id?: string;
  name: string;
  lat: number;
  lng: number;
};

export type Punch = {
  label: string;
  time: string; // hh:mm for display
  iso: string; // ISO timestamp at capture
  photo?: string; // JPEG data URL with overlay burned in (optional for officer punches)
  lat: number;
  lng: number;
  accuracy: number; // meters
  siteName: string | null; // nearest site
  distance: number | null; // meters to nearest site
  withinSite: boolean;
  // New fields for employee info and full location
  employeeId?: string;
  employeeName?: string;
  fullLocation?: string;
};

type Props = {
  label: string; // "AM IN", etc.
  sites: Site[]; // allowed punch locations
  radiusM?: number; // default 200
  enforceGeofence?: boolean; // default false
  onCancel: () => void;
  onConfirm: (p: Punch) => void;
  // Employee info for overlay on photo
  employeeId?: string;
  employeeName?: string;
};

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function distanceM(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371000;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function nearestSite(fix: { lat: number; lng: number }, sites: Site[]): { name: string; distance: number } {
  let best = { name: sites[0].name, distance: Infinity };
  for (const s of sites) {
    const d = distanceM(fix.lat, fix.lng, s.lat, s.lng);
    if (d < best.distance) best = { name: s.name, distance: d };
  }
  return best;
}

function formatDistance(m: number): string {
  return m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`;
}

// Reverse geocoding using Nominatim (OpenStreetMap)
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      {
        headers: {
          'Accept-Language': 'en',
        },
      }
    );
    if (!response.ok) throw new Error('Geocoding failed');
    const data = await response.json();
    if (data.display_name) return data.display_name;
    // Fallback: construct from address parts
    const parts = [
      data.address?.road,
      data.address?.suburb,
      data.address?.city || data.address?.town || data.address?.village,
      data.address?.state,
      data.address?.country,
    ].filter(Boolean);
    return parts.join(', ') || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  } catch {
    return `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
  }
}

const fmtTimeFull = (d: Date): string =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
const fmtTimeShort = (d: Date): string =>
  d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const fmtDate = (d: Date): string =>
  d.toLocaleDateString([], {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

function StatusLine({ ok, pending, text }: { ok?: boolean; pending?: boolean; text: string }) {
  const color = pending ? "bg-zinc-400" : ok ? "bg-emerald-400" : "bg-amber-400";
  return (
    <div className="flex items-start gap-2 text-sm text-zinc-200">
      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${color}`} />
      <span>{text}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* SelfiePunchSheet                                                           */
/* -------------------------------------------------------------------------- */

export default function SelfiePunchSheet({
  label,
  sites,
  radiusM = 200,
  enforceGeofence = false,
  onCancel,
  onConfirm,
  employeeId,
  employeeName,
}: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const [now, setNow] = useState<Date>(new Date());
  const [fix, setFix] = useState<{ lat: number; lng: number; accuracy: number } | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [cameraError, setCameraError] = useState<string>("");
  const [geoError, setGeoError] = useState<string>("");
  const [draft, setDraft] = useState<Punch | null>(null);
  const [fullLocation, setFullLocation] = useState<string>("");
  const [isGeocoding, setIsGeocoding] = useState(false);

  // Live clock
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  // Camera (front-facing, live only, no gallery uploads)
  useEffect(() => {
    let cancelled = false;
    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError("Camera is not available. Open this page over HTTPS.");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCameraReady(true);
      } catch {
        setCameraError("Camera access was blocked. Allow camera permission and try again.");
      }
    }
    start();
    return () => {
      cancelled = true;
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  // Location (keeps refining while the sheet is open)
  useEffect(() => {
    if (!navigator.geolocation) {
      setGeoError("Location is not available on this device.");
      return;
    }
    const id = navigator.geolocation.watchPosition(
      (pos) => {
        setGeoError("");
        setFix({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          accuracy: pos.coords.accuracy,
        });
        // Trigger reverse geocoding when location updates
        if (pos.coords.latitude && pos.coords.longitude) {
          reverseGeocode(pos.coords.latitude, pos.coords.longitude).then(setFullLocation);
        }
      },
      () => setGeoError("Location access was blocked. Allow location permission and try again."),
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(id);
  }, []);

  const site = fix ? nearestSite(fix, sites) : null;
  const withinSite = !!site && site.distance <= radiusM;
  const blocked = enforceGeofence && !withinSite;
  const canCapture = cameraReady && !!fix && !blocked;

  // Compute metadata strings for overlay
  const siteStatusText = site
    ? withinSite
      ? `${site.name} (${formatDistance(site.distance)} from site)`
      : `Outside site: ${formatDistance(site.distance)} from ${site.name}`
    : "Locating...";

  const coordsText = fix
    ? `${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)}  (±${Math.round(fix.accuracy)} m)`
    : "";

  const addressText = fullLocation || (fix ? `Lat: ${fix.lat.toFixed(5)}, Lng: ${fix.lng.toFixed(5)}` : "");

  const employeeBadgeText = employeeId || employeeName
    ? `${employeeId || "N/A"}${employeeId && employeeName ? " | " : ""}${employeeName || ""}`
    : "";

  async function capture() {
    const video = videoRef.current;
    if (!video || !fix || !site) {
      console.warn("Capture blocked: missing video, fix, or site", { video: !!video, fix: !!fix, site: !!site });
    }
    if (!video.videoWidth || !video.videoHeight) {
      console.warn("Capture blocked: video dimensions not ready", { videoWidth: video?.videoWidth, videoHeight: video?.videoHeight });
      return;
    }

    const taken = new Date();
    const scale = Math.min(1, 960 / video.videoWidth);
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);

    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // 1. Draw the selfie (not mirrored, so text in background reads correctly)
    ctx.drawImage(video, 0, 0, w, h);

    // 2. Dark gradient band at the bottom for text readability
    const bandTop = h * 0.55;
    const grad = ctx.createLinearGradient(0, bandTop, 0, h);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.85)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, bandTop, w, h - bandTop);

    // 3. Burn metadata onto canvas (final image only - NO instruction prompt)
    const pad = Math.max(16, w * 0.035);
    const font = (px: number, weight = 600) =>
      `${weight} ${Math.round(px)}px system-ui, -apple-system, Segoe UI, Roboto, sans-serif`;
    const monoFont = (px: number, weight = 400) =>
      `${weight} ${Math.round(px)}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`;
    ctx.fillStyle = "#fff";
    ctx.textBaseline = "alphabetic";
    ctx.shadowColor = "rgba(0,0,0,0.7)";
    ctx.shadowBlur = Math.max(2, w * 0.008);

    // Calculate line heights based on font sizes
    const clockFontSize = Math.max(24, w * 0.055);
    const dateFontSize = Math.max(12, w * 0.022);
    const addressFontSize = Math.max(11, w * 0.018);
    const siteFontSize = Math.max(11, w * 0.018);
    const coordsFontSize = Math.max(10, w * 0.016);

    // Start from bottom with padding
    let y = h - pad;

    // GPS coordinates (bottom-most)
    ctx.font = monoFont(coordsFontSize, 400);
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    ctx.fillText(coordsText, pad, y);
    y -= coordsFontSize * 1.5;

    // Site distance status
    ctx.font = font(siteFontSize, 500);
    ctx.fillStyle = "#fff";
    ctx.fillText(siteStatusText, pad, y);
    y -= siteFontSize * 1.6;

    // Address line (may wrap - we'll simulate by checking width)
    ctx.font = font(addressFontSize, 400);
    ctx.fillStyle = "#fff";
    // Simple text wrapping for canvas
    const maxTextWidth = w - pad * 2;
    const addressLines = wrapText(ctx, addressText, maxTextWidth);
    for (let i = addressLines.length - 1; i >= 0; i--) {
      ctx.fillText(addressLines[i], pad, y);
      y -= addressFontSize * 1.4;
    }

    // Date
    ctx.font = font(dateFontSize, 600);
    ctx.fillText(fmtDate(taken), pad, y);
    y -= dateFontSize * 2.2;

    // Live clock (large)
    ctx.font = font(clockFontSize, 700);
    ctx.fillText(fmtTimeFull(taken), pad, y);
    y -= clockFontSize * 1.3;

    // 4. Punch label chip, top-left
    ctx.shadowBlur = 0;
    const labelFontSize = Math.max(12, w * 0.022);
    ctx.font = font(labelFontSize, 700);
    const chipW = ctx.measureText(label).width + pad;
    const chipH = labelFontSize * 1.8;
    ctx.fillStyle = "rgba(0,0,0,0.65)";
    ctx.beginPath();
    ctx.roundRect(pad, pad, chipW, chipH, chipH / 2);
    ctx.fill();
    ctx.fillStyle = "#fff";
    ctx.fillText(label, pad + pad * 0.5, pad + chipH * 0.68);

    // 5. Employee badge, top-right
    if (employeeId || employeeName) {
      const badgeFontSize = Math.max(11, w * 0.018);
      ctx.font = font(badgeFontSize, 500);
      const badgeW = ctx.measureText(employeeBadgeText).width + pad;
      const badgeH = badgeFontSize * 1.7;
      const badgeX = w - badgeW - pad;
      ctx.fillStyle = "rgba(0,0,0,0.65)";
      ctx.beginPath();
      ctx.roundRect(badgeX, pad, badgeW, badgeH, badgeH / 2);
      ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(employeeBadgeText, badgeX + pad * 0.4, pad + badgeH * 0.65);
    }

    setDraft({
      label,
      time: fmtTimeShort(taken),
      iso: taken.toISOString(),
      photo: canvas.toDataURL("image/jpeg", 0.85),
      lat: fix.lat,
      lng: fix.lng,
      accuracy: fix.accuracy,
      siteName: site.name,
      distance: site.distance,
      withinSite,
      employeeId,
      employeeName,
      fullLocation: fullLocation || `${fix.lat.toFixed(5)}, ${fix.lng.toFixed(5)}`,
    });
  }

  // Helper to wrap text for canvas
  function wrapText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(' ');
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);
    return lines;
  }

  // Determine if we're in preview mode (showing camera) vs review mode (showing captured photo)
  const isPreview = !draft;

  // Re-attach stream to video element when switching back to preview mode
  useEffect(() => {
    if (isPreview && streamRef.current && videoRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [isPreview]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${label} selfie`}
      className="fixed inset-0 z-50 flex flex-col bg-black text-white"
    >
      <div className="flex items-center justify-between px-4 py-3">
        <div className="text-sm font-semibold">{label} selfie</div>
        <button onClick={onCancel} className="rounded-full px-3 py-1 text-sm text-zinc-300">
          Cancel
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center bg-zinc-950">
        {/* Video or Captured Image */}
        {draft ? (
          <img
            src={draft.photo}
            alt="Captured selfie"
            className="max-h-full max-w-full object-contain"
          />
        ) : cameraError ? (
          <p className="max-w-xs px-6 text-center text-sm text-zinc-300">{cameraError}</p>
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="max-h-full max-w-full -scale-x-100 object-contain"
            />

            {/* HTML OVERLAY - Only shown during preview (not burned into captured image) */}
            {isPreview && cameraReady && fix && (
              <div
                ref={overlayRef}
                className="absolute inset-0 pointer-events-none"
                style={{
                  // Match video aspect ratio and positioning
                  display: 'flex',
                  flexDirection: 'column',
                }}
              >
                {/* Top row: Label (left) + Employee Badge (right) */}
                <div className="absolute top-0 left-0 right-0 px-4 pt-4 pointer-events-none" style={{ maxWidth: '100%' }}>
                  <div className="flex items-start justify-between gap-4 w-full" style={{ maxWidth: '100%' }}>
                    {/* Top-left: Punch Label */}
                    <div className="flex-shrink-0">
                      <span className="inline-block px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-[15px] font-bold uppercase tracking-[0.05em] leading-none">
                        {label}
                      </span>
                    </div>

                    {/* Top-right: Employee Badge */}
                    {employeeBadgeText && (
                      <div className="flex-shrink-0">
                        <span className="inline-block px-3 py-1.5 rounded-full bg-black/60 backdrop-blur-sm text-white text-[13px] font-medium leading-none whitespace-nowrap">
                          {employeeBadgeText}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom-center: Instruction Prompt (only during preview) */}
                <div className="absolute bottom-0 left-0 right-0 px-4 pb-6 pointer-events-none flex justify-center">
                  <div className="bg-black/50 backdrop-blur-sm px-5 py-3 rounded-xl text-center max-w-[90%] mx-auto">
                    <p className="text-[14px] font-medium text-white/90 leading-snug">
                      Position your face within the frame and tap capture when ready
                    </p>
                  </div>
                </div>

                {/* Bottom-left: Metadata Stack (flex column with gap) */}
                <div className="absolute bottom-0 left-0 right-0 px-4 pb-20 pointer-events-none" style={{ maxWidth: 'calc(100% - 32px)' }}>
                  <div className="max-w-full mx-auto" style={{ maxWidth: 'calc(100% - 32px)' }}>
                    <div className="flex flex-col gap-1.5" style={{ maxWidth: 'calc(100% - 32px)' }}>
                      {/* Live Clock - Large, tabular nums */}
                      <div className="font-bold tabular-nums leading-none" style={{ fontSize: 'clamp(28px, 5.5vw, 48px)' }}>
                        {fmtTimeFull(now)}
                      </div>

                      {/* Date */}
                      <div className="font-semibold leading-tight" style={{ fontSize: 'clamp(13px, 2vw, 18px)' }}>
                        {fmtDate(now)}
                      </div>

                      {/* Address - wraps with word-break */}
                      <div
                        className="leading-[1.4] break-words overflow-wrap-anywhere"
                        style={{
                          fontSize: 'clamp(11px, 1.8vw, 16px)',
                          fontWeight: 400,
                          maxWidth: 'calc(100% - 32px)',
                          wordWrap: 'break-word',
                          overflowWrap: 'break-word',
                          whiteSpace: 'normal',
                        }}
                      >
                        {addressText}
                      </div>

                      {/* Site Distance Status */}
                      <div
                        className="font-medium leading-snug"
                        style={{
                          fontSize: 'clamp(11px, 1.7vw, 15px)',
                          fontWeight: 500,
                        }}
                      >
                        {siteStatusText}
                      </div>

                      {/* GPS Coordinates - monospace, lower opacity */}
                      <div
                        className="font-mono leading-snug"
                        style={{
                          fontSize: 'clamp(10px, 1.5vw, 13px)',
                          fontWeight: 400,
                          opacity: 0.85,
                        }}
                      >
                        {coordsText}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

      </div>

      <div className="space-y-3 px-4 pb-6 pt-4">
        {draft ? (
          <>
            <StatusLine
              ok={draft.withinSite}
              text={
                draft.withinSite
                  ? `On site at ${draft.siteName} (${formatDistance(draft.distance ?? 0)})`
                  : `Outside site: ${formatDistance(draft.distance ?? 0)} from ${draft.siteName}`
              }
            />
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setDraft(null)}
                className="rounded-xl border border-zinc-600 py-3 text-sm font-semibold"
              >
                Retake
              </button>
              <button
                onClick={() => onConfirm(draft)}
                className="rounded-xl bg-white py-3 text-sm font-semibold text-zinc-900"
              >
                Use photo
              </button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-baseline justify-between">
              <div className="mono text-2xl font-semibold tabular-nums">{fmtTimeFull(now)}</div>
              <div className="text-xs text-zinc-400">{fmtDate(now)}</div>
            </div>

            <button
              onClick={capture}
              disabled={!canCapture}
              className="w-full rounded-xl bg-white py-3.5 text-sm font-semibold text-zinc-900 disabled:opacity-40"
            >
              Take selfie
            </button>
          </>
        )}
      </div>
    </div>
  );
}