import config from '../config';
import type { Punch, Site } from '../components/common/SelfiePunchSheet';

const API_URL = config.apiUrl;

export type DTRPunchResponse = {
  id: string;
  label: string;
  time: string;     // backend sends "time" (local time string)
  iso: string;      // backend sends ISO timestamp
  photo: string;    // photo URL
  lat: number;
  lng: number;
  accuracy: number;
  siteName: string | null;  // backend sends "siteName" (not "site_name")
  distance: number | null;
  withinSite: boolean;
  /** TIME OUT inserted by an admin override (no selfie/GPS) */
  adminInserted?: boolean;
  /** Review queue state: 'approved' | 'rejected' | null (pending) */
  reviewStatus?: string | null;
  /** Business day (YYYY-MM-DD) this punch belongs to — overnight shifts keep one work_date */
  workDate?: string;
  // New fields from database (authoritative source)
  employeeId?: string;
  employeeName?: string;
  fullLocation?: string;
  // Shift-related fields
  time_in?: string;
  break_out_time?: string;
  break_in_time?: string;
};

/** Deprecated: Use DTRPunchResponse instead */
export type DTRPunch = DTRPunchResponse;

export type DTRPunchReview = DTRPunchResponse & {
  employee: {
    id: string;
    name: string;
    employeeId: string;
  } | null;
};

/** One entry in the admin punch-edit audit log (dtr_edit_log) */
export type DTRPunchEdit = {
  id: string;
  punch_id: string;
  edited_by: string;
  edited_at: string;
  action: string; // 'edit_time' | 'label_and_time' | ...
  summary: string; // e.g. "TIME IN · Dec 17, 8:05 AM -> 8:00 AM"
  old_value: { label?: string; punched_at?: string } | null;
  new_value: { label?: string; punched_at?: string } | null;
  notes: string | null;
};

/**
 * Convert base64 data URL to Blob for upload
 */
function dataURLtoBlob(dataurl: string): Blob {
  const arr = dataurl.split(',');
  const mimeMatch = arr[0].match(/:(.*?);/);
  const mime = mimeMatch ? mimeMatch[1] : 'image/jpeg';
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

export const dtrService = {
  /**
   * Get sites for current user's role (for geofencing)
   */
  async getSitesForCurrentUser(): Promise<{ sites: Site[] }> {
    const token = localStorage.getItem('supabase.auth.token');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/sites`, {
      method: 'GET',
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }

    return data;
  },

  /**
   * Get active shift punches for current user (across dates)
   * Finds the most recent TIME IN without a corresponding TIME OUT
   */
  async getActiveShiftPunches(): Promise<{ punches: DTRPunchResponse[]; activeShift: boolean; shiftStart?: string; shiftEnd?: string | null }> {
    const token = localStorage.getItem('supabase.auth.token');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/punches/active`, {
      method: 'GET',
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }

    return data;
  },

  /**
   * Submit a punch to the backend API with selfie photo
   */
  async submitPunch(punch: Punch): Promise<DTRPunchResponse> {
    const token = localStorage.getItem('supabase.auth.token');

    // Ensure valid numeric values with safe defaults
    const safeLat = Number(punch.lat) || 0;
    const safeLng = Number(punch.lng) || 0;
    const safeAccuracy = Math.max(0, Number(punch.accuracy) || 0);

    const formData = new FormData();
    formData.append('label', punch.label);
    formData.append('lat', safeLat.toString());
    formData.append('lng', safeLng.toString());
    formData.append('accuracy', safeAccuracy.toString());
    formData.append('client_time', punch.iso);
    // New fields for employee info and full location
    if (punch.employeeId) formData.append('employee_id', punch.employeeId);
    if (punch.employeeName) formData.append('employee_name', punch.employeeName);
    if (punch.fullLocation) formData.append('full_location', punch.fullLocation);

    // Convert data URL to blob file if photo exists
    if (punch.photo) {
      const photoBlob = dataURLtoBlob(punch.photo);
      formData.append('photo', photoBlob, 'selfie.jpg');
    }

    const headers: HeadersInit = {
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/punches`, {
      method: 'POST',
      headers,
      body: formData,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }

    return data.punch;
  },

  /**
   * Get punches for current user for a specific date or date range
   * For safety officers, can specify employee_id to fetch punches for a specific worker
   * @param options - Date options: either single date (date) or range (start, end)
   * @param employeeId - Optional employee ID to fetch punches for a specific worker (safety officer mode)
   */
  async getPunches(options?: { date?: string; start?: string; end?: string }, employeeId?: string): Promise<DTRPunchResponse[]> {
    const token = localStorage.getItem('supabase.auth.token');
    const params = new URLSearchParams();
    if (options?.date) params.append('date', options.date);
    if (options?.start) params.append('start', options.start);
    if (options?.end) params.append('end', options.end);
    if (employeeId) params.append('employee_id', employeeId);
    const query = params.toString() ? `?${params.toString()}` : '';

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/punches${query}`, {
      method: 'GET',
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }

    return data.punches || [];
  },

  /**
   * Get punches for admin/supervisor review
   */
  async getPunchesForReview(date?: string, flaggedOnly = false): Promise<DTRPunchReview[]> {
    const token = localStorage.getItem('supabase.auth.token');
    const params = new URLSearchParams();
    if (date) params.append('date', date);
    if (flaggedOnly) params.append('flagged_only', 'true');

    const query = params.toString() ? `?${params.toString()}` : '';

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/punches/review${query}`, {
      method: 'GET',
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }

    return data.punches || [];
  },

  /**
   * Approve or reject a flagged punch
   */
  async reviewPunch(id: string, action: 'approve' | 'reject', notes?: string): Promise<void> {
    const token = localStorage.getItem('supabase.auth.token');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/punches/${id}/review`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ action, notes }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }
  },

  /**
   * Admin override: close an employee's open (stale) shift by inserting a
   * TIME OUT punch on their behalf. The override is marked (admin_inserted)
   * and flows through the normal review flow (no auto-approve).
   */
  async closeShift(userId: string, timeOutIso: string, notes?: string): Promise<void> {
    const token = localStorage.getItem('supabase.auth.token');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/punches/close-shift`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ user_id: userId, time_out: timeOutIso, notes }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }
  },

  /**
   * Admin edit of an existing punch's time (and optionally its label).
   * Requires a reason — every edit is written to the dtr_edit_log audit
   * table with who/when/old->new/reason.
   */
  async editPunch(
    punchId: string,
    changes: { punched_at?: string; label?: string },
    notes: string,
  ): Promise<void> {
    const token = localStorage.getItem('supabase.auth.token');

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/punches/${punchId}/edit`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ ...changes, notes }),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }
  },

  /**
   * Admin audit log: recent punch edits (dtr_edit_log), newest first.
   */
  async getEditLog(limit = 100, punchId?: string): Promise<DTRPunchEdit[]> {
    const token = localStorage.getItem('supabase.auth.token');
    const params = new URLSearchParams({ limit: String(limit) });
    if (punchId) params.append('punch_id', punchId);

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };

    const response = await fetch(`${API_URL}/dtr/punches/edits?${params}`, {
      method: 'GET',
      headers,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(data.message || data.error || `HTTP error ${response.status}`);
    }

    return data.edits || [];
  },
};

export default dtrService;