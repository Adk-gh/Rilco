import { supabase, supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../middleware/errorHandler.js';

/**
 * Get all users
 */
export const getAllUsers = async (req, res, next) => {
  try {
    const { data, error } = await supabase
      .from('users')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ users: data });
  } catch (error) {
    next(error);
  }
};

/**
 * Get user by ID
 */
export const getUserById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !data) {
      return next(new AppError('User not found', 404));
    }

    res.json({ user: data });
  } catch (error) {
    next(error);
  }
};

/**
 * Update user
 */
export const updateUser = async (req, res, next) => {
  try {
    const { id } = req.params;
    const updates = req.body;

    // Users can only update their own profile (unless admin)
    if (req.user.id !== id) {
      return next(new AppError('Not authorized to update this user', 403));
    }

    const { data, error } = await supabase
      .from('users')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ user: data });
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user
 */
export const deleteUser = async (req, res, next) => {
  try {
    const { id } = req.params;

    // Users can only delete their own account (unless admin)
    if (req.user.id !== id) {
      return next(new AppError('Not authorized to delete this user', 403));
    }

    const { error } = await supabase.auth.admin.deleteUser(id);

    if (error) {
      return next(new AppError(error.message, 400));
    }

    res.json({ message: 'User deleted successfully' });
  } catch (error) {
    next(error);
  }
};

export const userController = {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
};