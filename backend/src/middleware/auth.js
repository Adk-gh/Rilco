import jwt from 'jsonwebtoken';
import { supabase, supabaseAdmin } from '../config/supabase.js';
import { AppError } from './errorHandler.js';

/**
 * Verify JWT token from Authorization header
 */
export const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new AppError('No token provided', 401));
    }

    const token = authHeader.split(' ')[1];

    // Verify token with Supabase
    const { data: user, error } = await supabase.auth.getUser(token);

    if (error || !user) {
      return next(new AppError('Invalid or expired token', 401));
    }

    req.user = user.user;
    next();
  } catch (error) {
    next(new AppError('Authentication failed', 401));
  }
};

/**
 * Optional authentication - attaches user if token present
 */
export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const { data: user } = await supabase.auth.getUser(token);
      if (user) req.user = user.user;
    }

    next();
  } catch (error) {
    next();
  }
};

/**
 * Role-based authorization middleware
 * Usage: requireRole('Admin'), requireRole('Admin', 'Safety Officer'), etc.
 *
 * Resolves role from:
 * 1. user_metadata.role or user_metadata.role_id (direct name match or UUID lookup)
 * 2. employee_profiles table (joined with roles table using supabaseAdmin)
 */
export const requireRole = (...allowedRoles) => {
  return async (req, res, next) => {
    try {
      const user = req.user;

      if (!user) {
        return next(new AppError('Authentication required', 401));
      }

      let resolvedRoleName = null;

      // 1. Check user_metadata.role or user_metadata.role_name
      const metadataRole = user.user_metadata?.role || user.user_metadata?.role_name;
      if (metadataRole && typeof metadataRole === 'string') {
        if (allowedRoles.includes(metadataRole)) {
          return next();
        }
        resolvedRoleName = metadataRole;
      }

      // 2. Check user_metadata.role_id
      const metadataRoleId = user.user_metadata?.role_id;
      if (metadataRoleId) {
        // Could be a role name string directly or a UUID
        if (typeof metadataRoleId === 'string' && allowedRoles.includes(metadataRoleId)) {
          return next();
        }

        // If it looks like a UUID, look up in roles table using supabaseAdmin
        const isUUID = typeof metadataRoleId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(metadataRoleId);
        if (isUUID) {
          const { data: roleData } = await supabaseAdmin
            .from('roles')
            .select('name')
            .eq('id', metadataRoleId)
            .single();

          if (roleData?.name) {
            resolvedRoleName = roleData.name;
            if (allowedRoles.includes(roleData.name)) {
              return next();
            }
          }
        }
      }

      // 3. Fallback: Query employee_profiles joined with roles using supabaseAdmin (bypasses RLS)
      const { data: profile, error: profileError } = await supabaseAdmin
        .from('employee_profiles')
        .select(`
          id,
          role_id,
          role:roles(name)
        `)
        .eq('id', user.id)
        .single();

      if (profile) {
        const profileRoleName = profile.role?.name;
        if (profileRoleName) {
          resolvedRoleName = profileRoleName;
          if (allowedRoles.includes(profileRoleName)) {
            return next();
          }
        }
      }

      console.warn(`[RBAC] Access denied for user ${user.id} (${user.email}). Resolved role: "${resolvedRoleName}". Required one of: ${allowedRoles.join(', ')}`);
      return next(new AppError(`Insufficient permissions - required one of: ${allowedRoles.join(', ')}`, 403));
    } catch (error) {
      console.error('[RBAC] Error checking roles:', error);
      return next(new AppError('Authorization check failed', 500));
    }
  };
};