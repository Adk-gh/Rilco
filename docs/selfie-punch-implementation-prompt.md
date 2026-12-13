# Prompt: Selfie-verified clock in / clock out (DTR)

Copy everything below the line into Claude (Claude Code works best, since it can read and edit the repo).

***

## Role

You are a senior full-stack engineer working in my existing codebase. Implement the feature below end to end (frontend + backend), following the project's existing conventions. Inspect the repo first. Do not guess file paths, libraries, or API shapes.

## Feature

Add **selfie verification** to the Daily Time Record (DTR) punches. When a user taps a punch button (`AM IN`, `AM OUT`, `PM IN`, `PM OUT`, `OT IN`, `OT OUT`), they must take a live selfie. The photo has the **date, time, location name, and GPS coordinates burned into the image**. This proves they punched in at the proper place.

This applies to two pages:

* **Driver DTR page**: `DriverDTRDashboardPage` (mobile-first, `max-w-md`)
* **Office staff DTR page**: `OfficeStaffDTRPage` (desktop layout wrapped in `PageShell`)

Both pages currently just store `new Date().toLocaleTimeString(...)` in local state when a punch button is clicked. Replace that behavior.

## Stack and conventions

* React + TypeScript + Tailwind (zinc palette, `rounded-2xl` cards, `mono` class for times)
* Shared UI from `components/common/ui` (`Button`, `Card`, `Input`, `Label`, `Select`, `Icon`)
* Check the repo for the data layer (API client, Supabase, Express routes, etc.) and match it. Check the repo for the existing DTR table or model before creating a new one.

## Frontend requirements

### 1. Shared component: `components/common/SelfiePunchSheet.tsx`

One reusable full-screen sheet used by both pages. Do not duplicate this logic in the pages.

**Props**

```TypeScript
type Site = { name: string; lat: number; lng: number };

type Props = {
  label: string;               // "AM IN", etc.
  sites: Site[];               // allowed punch locations
  radiusM?: number;            // default 200
  enforceGeofence?: boolean;   // default false
  onCancel: () => void;
  onConfirm: (p: Punch) => void;
};

type Punch = {
  label: string;
  time: string;                // hh:mm for display
  iso: string;                 // ISO timestamp at capture
  photo: string;               // JPEG data URL with overlay burned in
  lat: number;
  lng: number;
  accuracy: number;            // meters
  siteName: string | null;     // nearest site
  distance: number | null;     // meters to nearest site
  withinSite: boolean;
};
```

Export `Punch` and `Site` types from this file.

**Behavior**

* Opens the **front camera** with `getUserMedia({ video: { facingMode: "user" } })`. **No file or gallery upload** is allowed. It must be a live capture only.
* Stop all camera tracks when the sheet closes or unmounts.
* Use `navigator.geolocation.watchPosition` with `enableHighAccuracy: true` while the sheet is open, and clear the watch on close.
* Compute the distance to every site with the **haversine formula**, take the nearest, and set `withinSite = distance <= radiusM`.
* Show a live clock, date, and a status line: finding location / on site (distance, ± accuracy) / outside site / error.
* The **"Take selfie" button is disabled** until the camera is ready and a GPS fix exists. If `enforceGeofence` is true and the user is outside all sites, it stays disabled with a clear message.
* On capture, draw the video frame to a canvas (max width 960 px, not mirrored) and burn in, on a dark bottom gradient for legibility:
  * the large time (with seconds)
  * the date
  * the site line (`Site (123 m from site)` or `Outside site: 1.2 km from Site`)
  * the coordinates with accuracy (`14.65440, 121.03360 (±12 m)`)
  * a chip with the punch label at the top-left
* Export as JPEG (quality about 0.82).
* A review step offers **Retake** and **Use photo**. Only "Use photo" calls `onConfirm`.
* Handle errors with plain, actionable messages: camera denied, geolocation denied or unavailable, and a non-HTTPS context (camera only works over HTTPS or `localhost`).
* Accessibility: `role="dialog"`, `aria-modal`, and an `aria-label`.

### 2. Page changes (both pages)

* State changes from `Record<string, string>` to `Record<string, Punch>`.
* Clicking a punch button opens `SelfiePunchSheet` for that label.
* A punched slot shows its time, a 36 px thumbnail of the selfie, and a status: the site name in green when `withinSite`, otherwise "Outside site" in amber.
* **A punched slot is locked** (disabled) so it cannot be overwritten on the client. Corrections go through an admin or supervisor flow (see the backend section).
* Driver page: pass the real project sites. The "Locations" select should be built from the same `SITES` array.
* Office page: pass the office site(s). Update the helper text to "Take a selfie at the office to record your attendance".
* Config constants at the top of each page: `SITES` (or `OFFICE_SITES`), `*_RADIUS_M`, and `ENFORCE_GEOFENCE` (default `false`). Mark the coordinates with a `TODO` to replace them with real values.

## Backend requirements

The browser check is only a convenience. **The server must be the source of truth.**

1. **Endpoint** to create a punch, for example `POST /api/dtr/punches` (match the existing routing style). Body: `label`, `lat`, `lng`, `accuracy`, and the photo (multipart file upload preferred over a base64 JSON body).
2. **Server timestamp**: record `punched_at` using the server clock. Do not trust the client's `iso`. Store the client `iso` separately for audit only.
3. **Recompute geofence on the server**: look up the sites from the database, run haversine, and set `within_site`, `nearest_site`, and `distance_m` on the server. Ignore any client-supplied values for these.
4. **Enforcement**: honor a server-side setting for `enforce_geofence`. When true, reject out-of-radius punches with a clear 4xx error and message. When false, accept them but store `within_site = false` so they can be flagged for review.
5. **Photo storage**: upload the image to file/object storage (not the DB as base64) and store the URL or path on the punch row. Validate the MIME type (`image/jpeg`) and the size (about 1 MB max), and generate the filename server-side.
6. **Validation**:
   * `label` must be one of the six values.
   * One punch per label per user per day. Return 409 on duplicates.
   * Enforce the logical order (for example `PM IN` after `AM OUT`) if the existing app already has rules for this.
   * `lat` and `lng` must be in valid ranges, and `accuracy` must be numeric.
7. **Auth**: derive the user from the session or token, never from the request body. Drivers and office staff can create only their own punches.
8. **Data model** (adapt to the existing schema, add a migration):
   * `dtr_punches`: `id`, `user_id`, `work_date`, `label`, `punched_at` (server time), `client_time`, `lat`, `lng`, `accuracy_m`, `nearest_site`, `distance_m`, `within_site`, `photo_url`, `created_at`
   * `sites` (if not already present): `id`, `name`, `lat`, `lng`, `radius_m`, `type` (driver / office)
9. **Review flow**: add (or at least stub) an admin or supervisor view that lists punches with `within_site = false`, showing the photo, time, and distance, so they can approve or reject them.

## Out of scope (do not build unless asked)

* Face recognition or liveness detection
* Offline queueing
* Replacing the existing weekly overview table

## Acceptance criteria

* [ ] Tapping any punch opens the camera sheet on both pages; there is no way to pick a photo from the gallery
* [ ] The captured image visibly contains the date, time, site line, and coordinates
* [ ] "Take selfie" stays disabled until the camera and GPS are ready
* [ ] Denying camera or location shows a clear error and does not crash the page
* [ ] Camera tracks stop when the sheet closes (the camera indicator light turns off)
* [ ] A punched slot shows time, thumbnail, and the correct on-site or outside-site status, and is locked
* [ ] The server rejects a duplicate punch for the same label and day
* [ ] The server ignores client-provided time and within-site values and recomputes them
* [ ] With `enforce_geofence = true`, an out-of-radius punch is rejected with a helpful message
* [ ] The photo is stored as a file and referenced by URL, not stored as base64 in the DB
* [ ] `tsc --noEmit` and the linter pass with no new errors

## How to work

1. Read the repo and summarize the DTR-related files, the data layer, and the auth approach in a few lines before changing anything.
2. Propose the file list and the DB migration, then implement.
3. Build the shared `SelfiePunchSheet` first, then wire up the Driver page, then the Office page, then the backend.
4. When done, list what you changed, any assumptions you made (especially site coordinates and radius), and how to test it on a real phone (HTTPS tunnel such as ngrok or a deployed preview, since the camera needs a secure context).

## Notes

* Mall and office GPS is often off by 50 to 100 m indoors, and desktop browsers use Wi-Fi or IP location that can be off by hundreds of meters. Keep the default radius generous (150 to 200 m) and recommend testing before enabling `enforce_geofence`.
* Client-side location can be spoofed. That is why the server recomputes everything. Mention this limitation in the final summary rather than hiding it.

