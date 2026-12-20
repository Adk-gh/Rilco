import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Haversine formula to calculate distance between two lat/lng points in meters
 */
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R = 6371000; // Earth radius in meters
  const rad = (d) => (d * Math.PI) / 180;
  const dLat = rad(lat2 - lat1);
  const dLng = rad(lng2 - lng1);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

/**
 * Find nearest site and compute distance/within_site
 */
async function computeGeofence(lat, lng, userRole) {
  // Fetch sites appropriate for user role
  const siteType = userRole === 'Driver' ? 'driver' : 'office';

  const { data: sites, error } = await supabaseAdmin
    .from('sites')
    .select('name, lat, lng, radius_m')
    .eq('type', siteType);

  if (error || !sites || sites.length === 0) {
    return {
      nearestSite: null,
      distanceM: null,
      withinSite: false,
      siteRadius: 200,
    };
  }

  let nearest = { name: sites[0].name, distance: Infinity, radius: sites[0].radius_m };

  for (const site of sites) {
    const d = haversineDistance(lat, lng, site.lat, site.lng);
    if (d < nearest.distance) {
      nearest = { name: site.name, distance: d, radius: site.radius_m };
    }
  }

  return {
    nearestSite: nearest.name,
    distanceM: Math.round(nearest.distance),
    withinSite: nearest.distance <= nearest.radius,
    siteRadius: nearest.radius,
  };
}

/**
 * Validate punch label
 */
const VALID_LABELS = [
  'AM IN', 'AM OUT', 'PM IN', 'PM OUT', 'OT IN', 'OT OUT',
  'TIME IN', 'BREAK OUT', 'BREAK IN', 'TIME OUT',
  'TRIP START'
];

function isValidLabel(label) {
  return VALID_LABELS.includes(label);
}

/**
 * Resolve a worker reference to their employee_profiles row.
 * The reference may be the human employee_id string (e.g. "EMP-0007") or
 * the profile UUID — worker_safety_officers stores profile UUIDs on both
 * ends, so anything compared against it must be resolved to a UUID first.
 * Returns null when no profile matches.
 */
async function resolveWorkerProfile(reference) {
  if (!reference) return null;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(reference);
  const { data } = await supabaseAdmin
    .from('employee_profiles')
    .select('id, employee_id, full_name')
    .eq(isUuid ? 'id' : 'employee_id', reference)
    .maybeSingle();
  return data || null;
}

/**
 * Create a DTR punch with server-side geofence validation
 * POST /api/dtr/punches
 * Body: label, lat, lng, accuracy, photo (multipart file)
 *
 * Safety officers can punch for workers by providing employee_id in the request body.
 * The employee_id field in req.body specifies the worker for whom the punch is being made.
 */
export const createPunch = async (req, res, next) => {
  try {
    const user = req.user;
    const userId = user.id;

    // Get user's role and employee info from employee_profiles
    const { data: profile } = await supabaseAdmin
      .from('employee_profiles')
      .select('role_id, role:roles(name), employee_id, full_name')
      .eq('id', userId)
      .single();

    const userRole = profile?.role?.name || 'Employee';
    const dbEmployeeId = profile?.employee_id || userId;
    const dbEmployeeName = profile?.full_name || user?.user_metadata?.full_name || '';

    // Parse multipart form data (photo + fields)
    const { label, lat, lng, accuracy, client_time, employee_id: requestEmployeeId, employee_name: requestEmployeeName, full_location } = req.body;

    // Determine if this is a safety officer punching for a worker
    const isPunchingForWorker = requestEmployeeId && requestEmployeeId !== dbEmployeeId;
    let targetUserId = userId;

    let workerProfile = null;

    if (isPunchingForWorker) {
      // Resolve the worker reference (employee_id string or profile UUID) to
      // their profile — the join table stores profile UUIDs, not EMP strings
      workerProfile = await resolveWorkerProfile(requestEmployeeId);
      if (!workerProfile) {
        return next(new AppError('Worker not found', 404));
      }

      // Verify the safety officer is assigned to this worker
      const { data: assignment, error: assignmentError } = await supabaseAdmin
        .from('worker_safety_officers')
        .select('worker_id')
        .eq('safety_officer_id', userId)
        .eq('worker_id', workerProfile.id)
        .maybeSingle();

      if (assignmentError || !assignment) {
        return next(new AppError('You are not authorized to punch for this worker', 403));
      }

      targetUserId = workerProfile.id;
    }

    // Use employee info from database (employee_profiles) as authoritative source
    const employeeId = workerProfile?.employee_id || requestEmployeeId || dbEmployeeId;
    const employeeName = workerProfile?.full_name || requestEmployeeName || dbEmployeeName;

    // Validation - ensure valid numeric values with safe defaults
    if (!label || !isValidLabel(label)) {
      return next(new AppError('Invalid punch label', 400));
    }

    const latitude = parseFloat(lat) || 0;
    const longitude = parseFloat(lng) || 0;
    const accuracyM = Math.max(0, parseFloat(accuracy) || 0);

    if (isNaN(latitude) || latitude < -90 || latitude > 90) {
      return next(new AppError('Invalid latitude', 400));
    }
    if (isNaN(longitude) || longitude < -180 || longitude > 180) {
      return next(new AppError('Invalid longitude', 400));
    }
    if (isNaN(accuracyM)) {
      return next(new AppError('Invalid accuracy', 400));
    }

    // TRIP START doesn't require a photo (it's just a trip marker)
    // When safety officer punches for a worker, no selfie is needed — audit trail only
    // Other punches (employee self-punches) require a selfie photo
    const isTripStart = label === 'TRIP START';
    if (!isTripStart && !isPunchingForWorker && !req.file) {
      return next(new AppError('Selfie photo is required', 400));
    }

    if (!isTripStart && !isPunchingForWorker) {
      if (req.file.mimetype !== 'image/jpeg') {
        return next(new AppError('Photo must be JPEG format', 400));
      }
      if (req.file.size > 1024 * 1024) { // 1 MB max
        return next(new AppError('Photo must be under 1 MB', 400));
      }
    }

    // Server-side geofence computation (source of truth)
    const { nearestSite, distanceM, withinSite } = await computeGeofence(latitude, longitude, userRole);

    // Check if geofence is enforced (server-side setting)
    const { data: settings } = await supabaseAdmin
      .from('app_settings')
      .select('value')
      .eq('key', 'enforce_geofence')
      .single();

    const enforceGeofence = settings?.value === 'true';

    if (enforceGeofence && !withinSite && !isPunchingForWorker) {
      // Officer-for-worker punches are exempt: the officer is at their own
      // position (often lat/lng 0, no GPS) and vouches for the worker's site.
      return next(new AppError(
        `You must be within ${distanceM} m of ${nearestSite} to punch. Current distance: ${distanceM} m`,
        400
      ));
    }

    // Server timestamp (source of truth)
    const punchedAt = new Date().toISOString();

    // Shift validation: when safety officer punches for a worker, we check
    // the worker's shift status (not the officer's). For self-punches, use
    // the user's own shift.
    const shiftUserId = targetUserId;

    // Split-shift support: find the user's most recent TIME IN and whether it
    // has been closed by a TIME OUT. An unclosed TIME IN is the "active shift";
    // a closed one leaves the door open for another TIME IN the same day.
    let workDate = new Date().toISOString().split('T')[0];
    let activeShift = null; // most recent TIME IN (or null)
    let activeShiftOpen = false; // true when that TIME IN has no TIME OUT after it

    {
      const { data: lastIn, error: lastInError } = await supabaseAdmin
        .from('dtr_punches')
        .select('id, work_date, punched_at')
        .eq('user_id', shiftUserId)
        .eq('label', 'TIME IN')
        .order('punched_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (lastInError) {
        return next(new AppError(lastInError.message, 400));
      }

      if (lastIn) {
        activeShift = lastIn;
        const { data: timeOut } = await supabaseAdmin
          .from('dtr_punches')
          .select('id')
          .eq('user_id', shiftUserId)
          .eq('label', 'TIME OUT')
          .gt('punched_at', lastIn.punched_at)
          .order('punched_at', { ascending: true })
          .limit(1)
          .maybeSingle();

        activeShiftOpen = !timeOut;
      }
    }

    if (label === 'TIME IN') {
      // TIME IN is only blocked while a shift is still open — once a shift is
      // closed with TIME OUT, the same work_date can start another shift.
      if (activeShiftOpen) {
        const errorMsg = isPunchingForWorker
          ? `This worker has an unfinished shift from ${activeShift.work_date} — punch them out first`
          : `You have an unfinished shift from ${activeShift.work_date} — please time out first`;
        return next(new AppError(errorMsg, 409));
      }
      // Starting a fresh shift: work_date is today
      workDate = new Date().toISOString().split('T')[0];
    } else {
      // Non-TIME-IN punches belong to the active shift; they need one open.
      if (!activeShiftOpen) {
        return next(new AppError('No active shift — time in first', 409));
      }
      // Inherit the active shift's work_date (keeps overnight shifts on one day)
      workDate = activeShift.work_date;

      // Duplicate guard within the current shift only
      const { data: existing } = await supabaseAdmin
        .from('dtr_punches')
        .select('id')
        .eq('user_id', shiftUserId)
        .eq('label', label)
        .gt('punched_at', activeShift.punched_at)
        .limit(1)
        .maybeSingle();

      if (existing) {
        return next(new AppError(`You have already punched ${label} for this shift`, 409));
      }
    }

    let photoUrl = null;
    let uploadPath = null;

    if (req.file) {
      // Upload photo to Supabase Storage
      const fileExt = 'jpg';
      const fileName = `${shiftUserId}/${workDate}/${label.replace(' ', '_')}_${Date.now()}.${fileExt}`;

      const { data: uploadData, error: uploadError } = await supabaseAdmin.storage
        .from('dtr-photos')
        .upload(fileName, req.file.buffer, {
          contentType: 'image/jpeg',
          upsert: false,
        });

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        return next(new AppError('Failed to upload photo', 500));
      }

      uploadPath = uploadData.path;

      // Get public URL
      const { data: urlData } = supabaseAdmin.storage
        .from('dtr-photos')
        .getPublicUrl(uploadData.path);

      photoUrl = urlData.publicUrl;
    }

    // Insert punch record with audit trail
    // inserted_by records who made the punch (safety officer when punching for worker,
    // the user themselves when punching for themselves)
    const { data: punch, error: punchError } = await supabaseAdmin
      .from('dtr_punches')
      .insert({
        user_id: shiftUserId,
        work_date: workDate,
        label,
        punched_at: punchedAt,
        client_time: client_time || null,
        lat: latitude,
        lng: longitude,
        accuracy_m: accuracyM,
        nearest_site: nearestSite,
        distance_m: distanceM,
        within_site: withinSite,
        photo_url: photoUrl,
        // New fields from database (authoritative source)
        employee_id: employeeId,
        employee_name: employeeName,
        full_location: full_location || null,
        inserted_by: userId,
      })
      .select('*')
      .single();

    if (punchError) {
      // Clean up uploaded photo on failure if one was uploaded
      if (uploadPath) {
        await supabaseAdmin.storage.from('dtr-photos').remove([uploadPath]);
      }
      return next(new AppError(punchError.message, 400));
    }

    res.status(201).json({
      message: 'Punch recorded successfully',
      punch: {
        id: punch.id,
        label: punch.label,
        time: new Date(punch.punched_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        iso: punch.punched_at,
        photo: punch.photo_url,
        lat: punch.lat,
        lng: punch.lng,
        accuracy: punch.accuracy_m,
        siteName: punch.nearest_site,
        distance: punch.distance_m,
        withinSite: punch.within_site,
        // New fields
        employeeId: punch.employee_id,
        employeeName: punch.employee_name,
        fullLocation: punch.full_location,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Get punches for current user for a specific date or date range
 * GET /api/dtr/punches?date=YYYY-MM-DD&employee_id=<uuid>
 * GET /api/dtr/punches?start=YYYY-MM-DD&end=YYYY-MM-DD&employee_id=<uuid>
 * For safety officers, can specify employee_id to fetch punches for a specific worker
 */
export const getPunches = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { date, start, end, employee_id } = req.query;

    // Support both single date and date range
    const workDate = date || new Date().toISOString().split('T')[0];
    const hasRange = start && end;

    // Resolve the requester's role from employee_profiles (req.user is the raw
    // Supabase auth user and carries no role field)
    const { data: profile } = await supabaseAdmin
      .from('employee_profiles')
      .select('role:roles(name)')
      .eq('id', userId)
      .single();
    const userRole = profile?.role?.name || 'Employee';

    // If employee_id provided (safety officer mode), fetch for that worker.
    // Safety officers may only view workers assigned to them; admins may view anyone.
    let targetUserId = userId;

    if (employee_id && employee_id !== userId) {
      // The param may be an EMP string or a profile UUID — resolve it, since
      // dtr_punches.user_id and the join table both store profile UUIDs
      const workerProfile = await resolveWorkerProfile(employee_id);
      if (workerProfile && userRole === 'Admin') {
        targetUserId = workerProfile.id;
      } else if (workerProfile && userRole === 'Safety Officer') {
        const { data: assignment } = await supabaseAdmin
          .from('worker_safety_officers')
          .select('worker_id')
          .eq('safety_officer_id', userId)
          .eq('worker_id', workerProfile.id)
          .maybeSingle();

        if (assignment) {
          targetUserId = workerProfile.id;
        }
      }
    }

    let query = supabaseAdmin
      .from('dtr_punches')
      .select('*')
      .eq('user_id', targetUserId)
      .order('punched_at');

    if (hasRange) {
      query = query.gte('work_date', start).lte('work_date', end);
    } else {
      query = query.eq('work_date', workDate);
    }

    const { data, error } = await query;

    if (error) {
      return next(new AppError(error.message, 400));
    }

    const punches = (data || []).map(p => ({
      id: p.id,
      label: p.label,
      time: new Date(p.punched_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      iso: p.punched_at,
      photo: p.photo_url,
      lat: p.lat,
      lng: p.lng,
      accuracy: p.accuracy_m,
      siteName: p.nearest_site,
      distance: p.distance_m,
      withinSite: p.within_site,
      adminInserted: !!p.admin_inserted,
      reviewStatus: p.review_status || null,
      // Business day the punch belongs to (overnight shifts stay on one day)
      workDate: p.work_date,
      // New fields
      employeeId: p.employee_id,
      employeeName: p.employee_name,
      fullLocation: p.full_location,
    }));

    res.json({ punches });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all punches for review (admin/supervisor)
 * GET /api/dtr/punches/review?date=YYYY-MM-DD&flagged_only=true
 */
export const getPunchesForReview = async (req, res, next) => {
  try {
    const { date, flagged_only } = req.query;
    const workDate = date || new Date().toISOString().split('T')[0];

    let query = supabaseAdmin
      .from('dtr_punches')
      .select(`
        *,
        employee:employee_profiles(id, full_name, employee_id, role_id)
      `)
      .eq('work_date', workDate)
      .order('punched_at');

    if (flagged_only === 'true') {
      query = query.eq('within_site', false);
    }

    const { data, error } = await query;

    if (error) {
      return next(new AppError(error.message, 400));
    }

    const punches = (data || []).map(p => ({
      id: p.id,
      label: p.label,
      time: new Date(p.punched_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      iso: p.punched_at,
      photo: p.photo_url,
      lat: p.lat,
      lng: p.lng,
      accuracy: p.accuracy_m,
      siteName: p.nearest_site,
      distance: p.distance_m,
      withinSite: p.within_site,
      employee: p.employee ? {
        id: p.employee.id,
        name: p.employee.full_name,
        employeeId: p.employee.employee_id,
      } : null,
    }));

    res.json({ punches });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin override: close an employee's open (stale) shift by inserting a
 * TIME OUT on their behalf — e.g. they forgot to time out yesterday.
 * POST /api/dtr/punches/close-shift
 * Body: { user_id: uuid, time_out: ISO datetime, notes?: string }
 *
 * Rules (per approved design):
 *  - NO auto-approve: review_status stays NULL, so the override punch flows
 *    through the normal flagged/review flow (it has no GPS => within_site=false
 *    => shows up flagged for review like any other out-of-site punch).
 *  - NO 16-hour guard: admin decides the departure time freely.
 *  - The row is MARKED as admin-inserted: admin_inserted=true, inserted_by,
 *    inserted_at. No selfie, no GPS (zeros — lat/lng/accuracy_m/within_site
 *    are NOT NULL).
 */
export const closeShift = async (req, res, next) => {
  try {
    const { user_id: targetUserId, time_out: timeOutIso } = req.body;

    if (!targetUserId) {
      return next(new AppError('user_id is required', 400));
    }
    if (!timeOutIso || isNaN(new Date(timeOutIso).getTime())) {
      return next(new AppError('A valid time_out ISO datetime is required', 400));
    }
    const timeOutAt = new Date(timeOutIso);
    if (timeOutAt.getTime() > Date.now()) {
      return next(new AppError('Time out cannot be in the future', 400));
    }

    // Find the target employee's most recent TIME IN (their open shift)
    const { data: recent, error: fetchError } = await supabaseAdmin
      .from('dtr_punches')
      .select('*')
      .eq('user_id', targetUserId)
      .in('label', ['TIME IN', 'TIME OUT'])
      .order('punched_at', { ascending: false })
      .limit(1);

    if (fetchError) {
      return next(new AppError(fetchError.message, 400));
    }

    const lastPunch = recent?.[0];
    if (!lastPunch || lastPunch.label !== 'TIME IN') {
      return next(new AppError('No open shift found for this employee — their latest punch is not a TIME IN', 409));
    }

    const timeInAt = new Date(lastPunch.punched_at);
    if (timeOutAt.getTime() <= timeInAt.getTime()) {
      return next(new AppError('Time out must be after the open TIME IN (' + timeInAt.toLocaleString() + ')', 400));
    }

    // Get the employee's profile for the employee_id / full_name columns
    const { data: profile } = await supabaseAdmin
      .from('employee_profiles')
      .select('employee_id, full_name')
      .eq('id', targetUserId)
      .single();

    // Insert the TIME OUT on the employee's behalf.
    // GPS columns are NOT NULL — use zeros; within_site=false keeps the punch
    // visible in the flagged/review flow (no auto-approve).
    const { data: punch, error: punchError } = await supabaseAdmin
      .from('dtr_punches')
      .insert({
        user_id: targetUserId,
        work_date: lastPunch.work_date,
        label: 'TIME OUT',
        punched_at: timeOutIso,
        client_time: null,
        lat: 0,
        lng: 0,
        accuracy_m: 0,
        nearest_site: null,
        distance_m: null,
        within_site: false,
        photo_url: null,
        employee_id: profile?.employee_id || lastPunch.employee_id,
        employee_name: profile?.full_name || lastPunch.employee_name,
        full_location: 'Closed by admin override',
        // Admin override marking + audit
        admin_inserted: true,
        inserted_by: req.user.id,
        inserted_at: new Date().toISOString(),
      })
      .select('*')
      .single();

    if (punchError) {
      return next(new AppError(punchError.message, 400));
    }

    res.status(201).json({
      message: 'Shift closed by admin override',
      punch: {
        id: punch.id,
        label: punch.label,
        time: new Date(punch.punched_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        iso: punch.punched_at,
        workDate: punch.work_date,
        adminInserted: punch.admin_inserted,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Approve/reject a flagged punch (admin/supervisor)
 * PATCH /api/dtr/punches/:id/review
 * Body: { action: 'approve' | 'reject', notes?: string }
 */
export const reviewPunch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { action, notes } = req.body;

    if (!['approve', 'reject'].includes(action)) {
      return next(new AppError('Invalid action', 400));
    }

    // Persist the review on the punch row
    const { error } = await supabaseAdmin
      .from('dtr_punches')
      .update({
        review_status: action === 'approve' ? 'approved' : 'rejected',
        reviewed_by: req.user.id,
        reviewed_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ message: `Punch ${action}d successfully` });
  } catch (error) {
    next(error);
  }
};

/**
 * Get sites for current user's role (for geofencing)
 * GET /api/dtr/sites
 */
export const getSites = async (req, res, next) => {
  try {
    const user = req.user;

    // Drivers only see driver sites (their punch geofences); everyone else
    // (admin, safety officer, office staff) sees ALL sites — e.g. the worker
    // site dropdown needs the driver/project sites too, not just Head Office.
    const userRole = user.role || 'Employee';

    let query = supabaseAdmin
      .from('sites')
      .select('name, lat, lng, radius_m, type');

    if (userRole === 'Driver') {
      query = query.eq('type', 'driver');
    }

    const { data: sites, error } = await query;

    if (error || !sites || sites.length === 0) {
      return res.json({ sites: [] });
    }

    const formattedSites = sites.map(site => ({
      name: site.name,
      lat: site.lat,
      lng: site.lng,
      radius_m: site.radius_m,
      type: site.type,
    }));

    res.json({ sites: formattedSites });
  } catch (error) {
    next(error);
  }
};

/**
 * Get active shift punches for current user
 * Finds the most recent TIME IN without a corresponding TIME OUT
 * Returns all punches for that shift (may span across dates)
 * GET /api/dtr/punches/active
 */
export const getActiveShiftPunches = async (req, res, next) => {
  try {
    const userId = req.user.id;

    // Get all punches for the user, ordered by punched_at desc (newest first)
    // We need enough history to find the active shift - let's get last 50 punches
    const { data, error } = await supabaseAdmin
      .from('dtr_punches')
      .select('*')
      .eq('user_id', userId)
      .order('punched_at', { ascending: false })
      .limit(50);

    if (error) {
      return next(new AppError(error.message, 400));
    }

    if (!data || data.length === 0) {
      return res.json({ punches: [], activeShift: false });
    }

    // Find the most recent TIME IN without a corresponding TIME OUT
    // We iterate from newest to oldest
    let activeShiftStart = null;
    let activeShiftEnd = null;

    for (const punch of data) {
      if (punch.label === 'TIME OUT') {
        // Found a TIME OUT - this closes any active shift before it
        activeShiftEnd = punch.punched_at;
        break;
      }
      if (punch.label === 'TIME IN') {
        // Found a TIME IN - if no TIME OUT found after it, this is the active shift
        if (!activeShiftEnd) {
          activeShiftStart = punch.punched_at;
          break;
        }
      }
    }

    // If no active shift found, return empty
    if (!activeShiftStart) {
      return res.json({ punches: [], activeShift: false });
    }

    // Get all punches from the active shift start time onwards
    // Need to query again with date range or filter in memory
    // Since we already have up to 50 punches, filter those
    const shiftPunches = data
      .filter(p => new Date(p.punched_at) >= new Date(activeShiftStart))
      .sort((a, b) => new Date(a.punched_at) - new Date(b.punched_at)); // chronological

    const punches = shiftPunches.map(p => ({
      id: p.id,
      label: p.label,
      time: new Date(p.punched_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      iso: p.punched_at,
      photo: p.photo_url,
      lat: p.lat,
      lng: p.lng,
      accuracy: p.accuracy_m,
      siteName: p.nearest_site,
      distance: p.distance_m,
      withinSite: p.within_site,
      adminInserted: !!p.admin_inserted,
      reviewStatus: p.review_status || null,
      employeeId: p.employee_id,
      employeeName: p.employee_name,
      fullLocation: p.full_location,
    }));

    res.json({
      punches,
      activeShift: true,
      shiftStart: activeShiftStart,
      shiftEnd: activeShiftEnd, // null if still active
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Admin edit of an existing punch's time (and optionally its label).
 * PATCH /api/dtr/punches/:id/edit
 * Body: { punched_at?: ISO, label?: string, notes: string }
 *
 * Every edit is written to dtr_edit_log (who/when/old->new/reason) and the
 * punch row is stamped edited_at/edited_by. The photo and GPS are NOT
 * touched — the punch keeps its original selfie evidence.
 */
export const editPunch = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { punched_at: punchedAtIso, label, notes } = req.body;

    if (!notes || !String(notes).trim()) {
      return next(new AppError('A reason (notes) is required for editing a punch', 400));
    }

    const VALID_LABELS = [
      'AM IN', 'AM OUT', 'PM IN', 'PM OUT', 'OT IN', 'OT OUT',
      'TIME IN', 'BREAK OUT', 'BREAK IN', 'TIME OUT',
    ];
    if (label !== undefined && !VALID_LABELS.includes(label)) {
      return next(new AppError(`Invalid label "${label}"`, 400));
    }
    if (punchedAtIso === undefined && label === undefined) {
      return next(new AppError('Nothing to change — provide punched_at and/or label', 400));
    }

    let punchedAt;
    if (punchedAtIso !== undefined) {
      if (!punchedAtIso || isNaN(new Date(punchedAtIso).getTime())) {
        return next(new AppError('A valid punched_at ISO datetime is required', 400));
      }
      punchedAt = new Date(punchedAtIso);
      if (punchedAt.getTime() > Date.now()) {
        return next(new AppError('Punch time cannot be in the future', 400));
      }
    }

    const { data: punch, error: fetchError } = await supabaseAdmin
      .from('dtr_punches')
      .select('*')
      .eq('id', id)
      .single();

    if (fetchError || !punch) {
      return next(new AppError('Punch not found', 404));
    }

    // Hard invariants (future-check above) are enforced here. Sequence
    // sanity (TIME IN before its TIME OUT) is validated in the UI, where
    // the full day is visible — admins may legitimately fix pairing by
    // editing two punches in sequence.

    const oldLabel = punch.label;
    const newLabel = label !== undefined ? label : oldLabel;
    const oldTime = punch.punched_at;
    const newTime = punchedAt ? punchedAt.toISOString() : oldTime;
    const changedTime = newTime !== oldTime;
    const changedLabel = newLabel !== oldLabel;

    if (!changedTime && !changedLabel) {
      return next(new AppError('No change — the punch already has those values', 400));
    }

    const { data: updated, error: updateError } = await supabaseAdmin
      .from('dtr_punches')
      .update({
        ...(changedTime ? { punched_at: newTime } : {}),
        ...(changedLabel ? { label: newLabel } : {}),
        edited_at: new Date().toISOString(),
        edited_by: req.user.id,
      })
      .eq('id', id)
      .select('*')
      .single();

    if (updateError) {
      return next(new AppError(updateError.message, 400));
    }

    const summary = [
      changedLabel ? `${oldLabel} -> ${newLabel}` : newLabel,
      changedTime
        ? `${fmtTime(oldTime)} -> ${fmtTime(newTime)}`
        : fmtTime(oldTime),
    ].join(' · ');

    // Append-only audit entry (service role bypasses RLS)
    const { error: logError } = await supabaseAdmin.from('dtr_edit_log').insert({
      punch_id: id,
      edited_by: req.user.id,
      action: changedLabel ? 'label_and_time' : 'edit_time',
      summary,
      old_value: { label: oldLabel, punched_at: oldTime },
      new_value: { label: newLabel, punched_at: newTime },
      notes: String(notes).trim(),
    });

    if (logError) {
      // The edit already happened; surface the audit failure loudly but
      // don't roll back — the update is still valid, the log write failed.
      return next(new AppError('Punch edited but audit log write failed: ' + logError.message, 500));
    }

    res.json({
      message: 'Punch edited',
      punch: {
        id: updated.id,
        label: updated.label,
        time: new Date(updated.punched_at).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        iso: updated.punched_at,
        workDate: updated.work_date,
        editedAt: updated.edited_at,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * List audit entries for the admin punch-edit log.
 * GET /api/dtr/punches/edits?limit=100
 * Optional: ?punch_id=<uuid> to filter to one punch.
 */
export const getEditLog = async (req, res, next) => {
  try {
    const limit = Math.min(Number(req.query.limit) || 100, 500);
    let query = supabaseAdmin
      .from('dtr_edit_log')
      .select('*')
      .order('edited_at', { ascending: false })
      .limit(limit);

    if (req.query.punch_id) {
      query = query.eq('punch_id', req.query.punch_id);
    }

    const { data, error } = await query;
    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ edits: data || [] });
  } catch (error) {
    next(error);
  }
};

/** Compact local time for audit summaries, e.g. "Dec 17, 8:05 AM" */
function fmtTime(iso) {
  return new Date(iso).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const dtrController = {
  createPunch,
  getPunches,
  getPunchesForReview,
  reviewPunch,
  closeShift,
  getActiveShiftPunches,
  getSites,
  editPunch,
  getEditLog,
};