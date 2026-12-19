import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middleware/errorHandler.js';
import crypto from 'crypto';

// PostgREST embed for a worker's safety officers through the join table.
// Column-qualified form disambiguates: both endpoints are employee_profiles,
// and the FKs are named worker_safety_officers_worker_id_fkey /
// worker_safety_officers_safety_officer_id_fkey.
const SAFETY_OFFICERS_EMBED =
  'safety_officers:worker_safety_officers_worker_id_fkey(safety_officer_id:worker_safety_officers_safety_officer_id_fkey(id, full_name, employee_id))';

const EMPLOYEE_FULL_SELECT = `
  *,
  role:roles(id, name, description, created_at, updated_at),
  project:project_id(id, name),
  ${SAFETY_OFFICERS_EMBED}
`;

/** Fetch one employee with role, project and safety-officer embeds. */
async function fetchEmployeeFull(id) {
  return supabaseAdmin
    .from('employee_profiles')
    .select(EMPLOYEE_FULL_SELECT)
    .eq('id', id)
    .single();
}

/**
 * Flatten the nested PostgREST embed into a plain officer list, in place:
 *   safety_officers: [{ safety_officer_id: { id, full_name, employee_id } }]
 * becomes
 *   assigned_safety_officers: [{ id, full_name, employee_id }]
 * Pass an array of rows (or a single row wrapped in an array).
 */
function flattenSafetyOfficers(rows) {
  for (const row of rows || []) {
    if (Array.isArray(row?.safety_officers)) {
      row.assigned_safety_officers = row.safety_officers
        .map((entry) => entry?.safety_officer_id)
        .filter(Boolean);
      delete row.safety_officers;
    }
  }
  return rows;
}

/**
 * Replace a worker's safety-officer assignments with the given list.
 * Pass an empty array to unassign all. Runs outside the profile update so a
 * join-table failure can be reported distinctly.
 */
async function setWorkerSafetyOfficers(workerId, officerIds) {
  // De-duplicate and drop nulls/empties
  const ids = [...new Set((officerIds || []).filter((v) => typeof v === 'string' && v.trim() !== ''))];
  const { error: delError } = await supabaseAdmin
    .from('worker_safety_officers')
    .delete()
    .eq('worker_id', workerId);
  if (delError) throw new AppError(delError.message, 400);
  if (ids.length > 0) {
    const rows = ids.map((officerId) => ({ worker_id: workerId, safety_officer_id: officerId }));
    const { error: insError } = await supabaseAdmin
      .from('worker_safety_officers')
      .insert(rows);
    if (insError) throw new AppError(insError.message, 400);
  }
}

/**
 * Get all employees with roles
 */
export const getAllEmployees = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('employee_profiles')
      .select(EMPLOYEE_FULL_SELECT)
      .order('full_name');

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ employees: flattenSafetyOfficers(data || []) });
  } catch (error) {
    next(error);
  }
};

/**
 * Get employee by ID
 */
export const getEmployeeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data, error } = await fetchEmployeeFull(id);

    if (error || !data) {
      return next(new AppError('Employee not found', 404));
    }

    res.json({ employee: flattenSafetyOfficers([data])[0] });
  } catch (error) {
    next(error);
  }
};

/**
 * Generate the next sequential ID for a given prefix (EMP-000001, WRK-000001, ...).
 * Scans existing employee_id values matching ^PREFIX-(\d{6})$ and returns max + 1.
 * Relies on the UNIQUE constraint on employee_id for race safety.
 */
async function generateNextId(prefix) {
  const { data, error } = await supabaseAdmin
    .from('employee_profiles')
    .select('employee_id');

  if (error) {
    throw new AppError(error.message, 400);
  }

  const pattern = new RegExp(`^${prefix}-(\\d+)$`, 'i');
  let max = 0;
  for (const row of data || []) {
    const match = pattern.exec(row.employee_id || '');
    if (match) {
      const num = parseInt(match[1], 10);
      if (num > max) max = num;
    }
  }
  return `${prefix}-${String(max + 1).padStart(6, '0')}`;
}

/**
 * GET /api/employees/next-id?prefix=EMP|WRK
 * Returns the next auto-assigned ID (Admin only).
 */
export const getNextId = async (req, res, next) => {
  try {
    const prefix = (req.query.prefix || 'EMP').toString().toUpperCase();
    if (!['EMP', 'WRK'].includes(prefix)) {
      return next(new AppError('Prefix must be EMP or WRK', 400));
    }
    const nextId = await generateNextId(prefix);
    res.json({ next_id: nextId });
  } catch (error) {
    next(error);
  }
};

/**
 * Create employee - creates auth user first, then employee profile.
 *
 * Two modes:
 *  - Employee (default): email + password required, ID auto-assigned EMP-######.
 *  - Worker (role name "Worker"): no real email/password needed. A synthetic email
 *    (wrk-######@workers.rilco.internal) and a random never-communicated password are
 *    generated so the auth.users FK holds; the worker never signs in — their assigned
 *    safety officer records their DTR. ID auto-assigned WRK-######.
 */
export const createEmployee = async (req, res, next) => {
  try {
    let { email, password, employee_id, assigned_safety_officer_id, assigned_safety_officer_ids, ...employeeData } = req.body;

    // Resolve role name to detect Worker mode
    const { data: roleRow, error: roleErr } = await supabaseAdmin
      .from('roles')
      .select('id, name')
      .eq('id', employeeData.role_id)
      .single();

    if (roleErr || !roleRow) {
      return next(new AppError('Selected role not found', 400));
    }

    const isWorker = roleRow.name === 'Worker';

    // Accept both shapes: a list (preferred) or a single id (legacy clients)
    let officerIds = Array.isArray(assigned_safety_officer_ids)
      ? assigned_safety_officer_ids
      : assigned_safety_officer_id
        ? [assigned_safety_officer_id]
        : [];

    // Workers must be assigned to at least one safety officer (they have no login to record DTR themselves)
    if (isWorker && officerIds.length === 0) {
      return next(new AppError('Workers must be assigned to at least one safety officer', 400));
    }

    // Auto-assign ID by role if not explicitly provided
    if (!employee_id) {
      employee_id = await generateNextId(isWorker ? 'WRK' : 'EMP');
    }

    // Duplicate check for a friendly message (UNIQUE constraint is the race-safe backstop)
    const { data: dupe } = await supabaseAdmin
      .from('employee_profiles')
      .select('id')
      .eq('employee_id', employee_id)
      .maybeSingle();
    if (dupe) {
      return next(new AppError(`ID ${employee_id} is already taken — please retry (the system will assign the next free ID)`, 409));
    }

    // Worker mode: synthesize credentials — the worker never signs in
    if (isWorker) {
      if (!email) {
        email = `${employee_id.toLowerCase()}@workers.rilco.internal`;
      }
      if (!password) {
        password = crypto.randomBytes(24).toString('base64url'); // never communicated
      }
    }

    if (!email || !password) {
      return next(new AppError('Email and password are required', 400));
    }

    // 1. Create auth user using service role (bypasses RLS)
    const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: employeeData.full_name,
        employee_id: employee_id,
        department: employeeData.department,
        role_id: employeeData.role_id,
        assigned_safety_officer_ids: officerIds,
      },
    });

    if (authError) {
      return next(new AppError(authError.message, 400));
    }

    const userId = authData.user.id;

    // 2. Create employee profile with the auth user ID
    // Include email explicitly since it was destructured above and has NOT NULL constraint
    const { data: profileData, error: profileError } = await supabaseAdmin
      .from('employee_profiles')
      .insert({
        id: userId, // FK to auth.users
        email,      // Required - NOT NULL constraint
        employee_id,
        ...employeeData,
      })
      .select('*')
      .single();

    if (profileError) {
      // Cleanup: delete the auth user if profile creation fails
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return next(new AppError(profileError.message, 400));
    }

    // 3. Assign safety officer(s) — workers must have at least one; the legacy
    //    single column is no longer written.
    try {
      await setWorkerSafetyOfficers(userId, officerIds);
    } catch (assignError) {
      // Cleanup: remove the half-created user + profile before reporting
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return next(assignError);
    }

    // 4. Fetch the complete employee (embeds + fresh assignments) for the response
    const { data: fullEmployee, error: fetchError } = await fetchEmployeeFull(userId);
    if (fetchError) {
      // Profile exists — don't fail the create, just return the basic shape
      return res.status(201).json({
        message: isWorker ? 'Worker created successfully' : 'Employee created successfully',
        employee: profileData,
      });
    }

    res.status(201).json({
      message: isWorker ? 'Worker created successfully' : 'Employee created successfully',
      employee: flattenSafetyOfficers([fullEmployee])[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * Update employee
 */
export const updateEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    // Don't allow updating the ID
    delete updates.id;

    // Safety-officer assignments live in the join table, not on the profile row —
    // extract both shapes before updating the profile.
    const { password, assigned_safety_officer_id, assigned_safety_officer_ids, ...restUpdates } = updates;
    const officerIds = Array.isArray(assigned_safety_officer_ids)
      ? assigned_safety_officer_ids
      : assigned_safety_officer_id !== undefined && assigned_safety_officer_id !== null
        ? [assigned_safety_officer_id]
        : undefined; // undefined = not sent this request → leave assignments untouched
    const profileUpdates = restUpdates;

    if (password && password.trim() !== '') {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, { password });
      if (authError) {
        return next(new AppError(authError.message, 400));
      }
    }

    // Update employee profile (without password / officer fields)
    const { data, error } = await supabaseAdmin
      .from('employee_profiles')
      .update(profileUpdates)
      .eq('id', id)
      .select(EMPLOYEE_FULL_SELECT)
      .single();

    if (error) {
      return next(new AppError(error.message, 400));
    }

    // Replace assignments only when the request explicitly sent them
    if (officerIds !== undefined) {
      try {
        await setWorkerSafetyOfficers(id, officerIds);
      } catch (assignError) {
        return next(assignError);
      }
      // Re-fetch so the response reflects the new assignments
      const { data: refreshed, error: refreshError } = await fetchEmployeeFull(id);
      if (refreshError) {
        return next(new AppError(refreshError.message, 400));
      }
      return res.json({ employee: flattenSafetyOfficers([refreshed])[0] });
    }

    res.json({ employee: flattenSafetyOfficers([data])[0] });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete employee - deletes both auth user and profile
 */
export const deleteEmployee = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Delete auth user (cascades to employee_profiles due to FK)
    const { error } = await supabaseAdmin.auth.admin.deleteUser(id);

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ message: 'Employee deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all roles
 */
export const getRoles = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('roles')
      .select('*')
      .order('name');

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ roles: data || [] });
  } catch (error) {
    next(error);
  }
};

/**
 * Export timesheet data (Admin only)
 */
export const exportTimesheet = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('time_entries')
      .select(`
        *,
        employee:employee_profiles(id, full_name, employee_id, role_id)
      `)
      .order('date', { ascending: false });

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ timesheet: data || [] });
  } catch (error) {
    next(error);
  }
};

/**
 * Get all workers for safety dashboard (Admin, Safety Officer).
 * Safety officers only receive the workers assigned to them; admins receive all.
 * (req.user is the raw Supabase auth user — its .role is never a role name, so the
 * caller's real role is resolved from employee_profiles via their role_id.)
 */
export const getSafetyWorkers = async (req, res, next) => {
  try {
    // Resolve the caller's actual role name
    const { data: profile } = await supabaseAdmin
      .from('employee_profiles')
      .select('role:roles(name)')
      .eq('id', req.user.id)
      .maybeSingle();

    const callerRole = Array.isArray(profile?.role) ? profile.role[0]?.name : profile?.role?.name;

    let query = supabaseAdmin
      .from('employee_profiles')
      .select(`
        *,
        role:roles(name, description),
        project:project_id(id, name),
        ${SAFETY_OFFICERS_EMBED}
      `)
      .order('full_name');

    // If safety officer, only return workers assigned to them (via the join table)
    if (callerRole === 'Safety Officer') {
      const { data: assignments, error: assignError } = await supabaseAdmin
        .from('worker_safety_officers')
        .select('worker_id')
        .eq('safety_officer_id', req.user.id);
      if (assignError) {
        return next(new AppError(assignError.message, 400));
      }
      const workerIds = (assignments || []).map((a) => a.worker_id);
      if (workerIds.length === 0) {
        return res.json({ workers: [] });
      }
      query = query.in('id', workerIds);
    }

    const { data, error } = await query;

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ workers: flattenSafetyOfficers(data || []) });
  } catch (error) {
    next(error);
  }
};

export const employeeController = {
  getAllEmployees,
  getEmployeeById,
  getNextId,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getRoles,
  exportTimesheet,
  getSafetyWorkers,
};