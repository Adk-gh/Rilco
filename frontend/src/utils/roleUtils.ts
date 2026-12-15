import type { AuthUser } from '../types/auth.types';

export const getUserRole = (user: AuthUser | null): string | null => {
  if (!user) return null;

  // 1. Check user_metadata
  const role = user.user_metadata?.role || user.user_metadata?.role_name;
  if (role && typeof role === 'string') {
    return role;
  }

  // 2. Demo account email mapping fallback
  const email = user.email?.toLowerCase();
  if (email) {
    if (email.includes('admin')) return 'Admin';
    if (email.includes('driver')) return 'Driver';
    if (email.includes('safety')) return 'Safety Officer';
    if (email.includes('employee')) return 'Office Staff';
    if (email.includes('staff') || email.includes('dekbermas')) return 'Warehouse Staff';
  }

  return null;
};

export const getDefaultRouteForRole = (role?: string | null): string => {
  switch (role) {
    case 'Admin':
      return '/admin';
    case 'Office Staff':
    case 'Warehouse Staff':
    case 'Warehouse':
      return '/employee/dtr';
    case 'Driver':
      return '/driver';
    case 'Safety Officer':
      return '/safety';
    default:
      return '/login';
  }
};
