import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Get all employees with roles
 */
export const getAllEmployees = async (req, res, next) => {
  try {
    const { data, error } = await supabaseAdmin
      .from('employee_profiles')
      .select(`
        *,
        role:roles(id, name, description, created_at, updated_at)
      `)
      .order('full_name');

    if (error) {
      return next(new AppError(error.message, 400));
    }

    // If safety officer, only return their assigned workers
    if (req.user.role === 'Safety Officer' && req.user.assigned_safety_officer_id) {
      // This won't filter here since we're getting all, but the frontend can filter
      // or we can add a filter parameter
    }

    res.json({ employees: data || [] });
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

    const { data, error } = await supabaseAdmin
      .from('employee_profiles')
      .select(`
        *,
        role:roles(id, name, description, created_at, updated_at)
      `)
      .eq('id', id)
      .single();

    if (error || !data) {
      return next(new AppError('Employee not found', 404));
    }

    res.json({ employee: data });
  } catch (error) {
    next(error);
  }
};

/**
 * Create employee - creates auth user first, then employee profile
 */
export const createEmployee = async (req, res, next) => {
  try {
    const { email, password, assigned_safety_officer_id, ...employeeData } = req.body;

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
        employee_id: employeeData.employee_id,
        department: employeeData.department,
        role_id: employeeData.role_id,
        assigned_safety_officer_id: assigned_safety_officer_id,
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
        assigned_safety_officer_id, // May be null for non-safety officers
        ...employeeData,
      })
      .select(`
        *,
        role:roles(id, name, description, created_at, updated_at)
      `)
      .single();

    if (profileError) {
      // Cleanup: delete the auth user if profile creation fails
      await supabaseAdmin.auth.admin.deleteUser(userId);
      return next(new AppError(profileError.message, 400));
    }

    res.status(201).json({
      message: 'Employee created successfully',
      employee: profileData,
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

    // Password is stored in Supabase Auth, not employee_profiles
    // Only update auth password if provided and not empty
    const { password, ...profileUpdates } = updates;

    if (password && password.trim() !== '') {
      const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(id, { password });
      if (authError) {
        return next(new AppError(authError.message, 400));
      }
    }

    // Update employee profile (without password)
    const { data, error } = await supabaseAdmin
      .from('employee_profiles')
      .update(profileUpdates)
      .eq('id', id)
      .select(`
        *,
        role:roles(id, name, description, created_at, updated_at)
      `)
      .single();

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ employee: data });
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
 * Get all workers for safety dashboard (Admin, Safety Officer)
 */
export const getSafetyWorkers = async (req, res, next) => {
  try {
    let query = supabaseAdmin
      .from('employee_profiles')
      .select(`
        *,
        role:roles(name, description)
      `)
      .order('full_name');

    // If safety officer, only return their assigned workers
    if (req.user.role === 'Safety Officer') {
      query = query.eq('assigned_safety_officer_id', req.user.id);
    }

    const { data, error } = await query;

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ workers: data || [] });
  } catch (error) {
    next(error);
  }
};

export const employeeController = {
  getAllEmployees,
  getEmployeeById,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getRoles,
  exportTimesheet,
  getSafetyWorkers,
};