import React from 'react';
import { Redirect } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { getUserRole } from '../utils/roleUtils';

interface RoleRouteProps {
  children: React.ReactNode;
  roles: string[];
}

const RoleRoute = ({ children, roles }: RoleRouteProps) => {
  const { isAuthenticated, user, loading } = useAuth();

  if (loading) return null;

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  const userRole = getUserRole(user);

  if (!userRole || !roles.includes(userRole)) {
    return <Redirect to="/unauthorized" />;
  }

  return <>{children}</>;
};

export default RoleRoute;
