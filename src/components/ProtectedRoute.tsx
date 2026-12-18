import { Navigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import type { ReactNode } from 'react';
import Loader from './Loader';

interface ProtectedRouteProps {
  children: ReactNode;
  // When provided, only these roles may view the route; everyone else is
  // redirected back to their own dashboard (e.g. members trying to open
  // /members, /finance, /reports or /scan directly via URL).
  allowedRoles?: string[];
}

export default function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, profile, loading } = useAuth();

  if (loading) return <Loader full />;
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && profile && !allowedRoles.includes(profile.role)) {
    return <Navigate to="/" replace />;
  }
  return <>{children}</>;
}
