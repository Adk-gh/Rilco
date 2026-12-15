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
 * Create a DTR punch with server-side geofence validation
 * POST /api/dtr/punches
 * Body: label, lat, lng, accuracy, photo (multipart file)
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
    const { label, lat, lng, accuracy, client_time, employee_id, employee_name, full_location } = req.body;

    // Use employee info from database (employee_profiles) as authoritative source
    const employeeId = employee_id || dbEmployeeId;
    const employeeName = employee_name || dbEmployeeName;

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
    // Other punches require a selfie photo
    const isTripStart = label === 'TRIP START';
    if (!isTripStart && !req.file) {
      return next(new AppError('Selfie photo is required', 400));
    }

    if (!isTripStart) {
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

    if (enforceGeofence && !withinSite) {
      return next(new AppError(
        `You must be within ${distanceM} m of ${nearestSite} to punch. Current distance: ${distanceM} m`,
        400
      ));
    }

    // Server timestamp (source of truth)
    const punchedAt = new Date().toISOString();

    // Determine work_date based on active shift
    // For TIME IN: use current date
    // For other punches: find the active shift's work_date
    let workDate = new Date().toISOString().split('T')[0];

    // If not TIME IN, find the active shift to get its work_date
    if (label !== 'TIME IN') {
      const { data: activeShift } = await supabaseAdmin
        .from('dtr_punches')
        .select('work_date')
        .eq('user_id', userId)
        .eq('label', 'TIME IN')
        .order('punched_at', { ascending: false })
        .limit(1)
        .single();

      // Check if there's a TIME OUT after this TIME IN
      if (activeShift) {
        const { data: timeOut } = await supabaseAdmin
          .from('dtr_punches')
          .select('id')
          .eq('user_id', userId)
          .eq('label', 'TIME OUT')
          .gt('punched_at', activeShift.punched_at)
          .order('punched_at', { ascending: true })
          .limit(1)
          .single();

        if (!timeOut) {
          // Active shift found without TIME OUT - use its work_date
          workDate = activeShift.work_date;
        }
      }
    }

    // Check for duplicate punch (same user, work_date, label)
    const { data: existing } = await supabaseAdmin
      .from('dtr_punches')
      .select('id')
      .eq('user_id', userId)
      .eq('work_date', workDate)
      .eq('label', label)
      .single();

    if (existing) {
      return next(new AppError(`You have already punched ${label} for this shift`, 409));
    }

    let photoUrl = null;
    let uploadPath = null;

    if (req.file) {
      // Upload photo to Supabase Storage
      const fileExt = 'jpg';
      const fileName = `${userId}/${workDate}/${label.replace(' ', '_')}_${Date.now()}.${fileExt}`;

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

    // Insert punch record
    const { data: punch, error: punchError } = await supabaseAdmin
      .from('dtr_punches')
      .insert({
        user_id: userId,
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
 * Get punches for current user for a specific date
 * GET /api/dtr/punches?date=YYYY-MM-DD
 */
export const getPunches = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { date } = req.query;
    const workDate = date || new Date().toISOString().split('T')[0];

    const { data, error } = await supabaseAdmin
      .from('dtr_punches')
      .select('*')
      .eq('user_id', userId)
      .eq('work_date', workDate)
      .order('punched_at');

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

    // Fetch sites appropriate for user role
    const userRole = user.role || 'Employee';

    const { data: sites, error } = await supabaseAdmin
      .from('sites')
      .select('name, lat, lng, radius_m')
      .eq('type', userRole === 'Driver' ? 'driver' : 'office');

    if (error || !sites || sites.length === 0) {
      return res.json({ sites: [] });
    }

    const formattedSites = sites.map(site => ({
      name: site.name,
      lat: site.lat,
      lng: site.lng,
      radius_m: site.radius_m,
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

export const dtrController = {
  createPunch,
  getPunches,
  getPunchesForReview,
  reviewPunch,
  getActiveShiftPunches,
  getSites,
};