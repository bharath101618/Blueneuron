import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

/**
 * Route guard prepared for JWT authentication.
 * When `VITE_REQUIRE_AUTH === 'true'` and the user is not authenticated,
 * redirects cleanly to /login while preserving the intended destination.
 * In frontend-first development mode (prior to FastAPI auth setup), allows
 * navigating dashboard pages in explicit Frontend Preview Mode without
 * fabricating a fake authenticated user or token.
 */
export default function ProtectedRoute({ children }) {
  const { isAuthenticated, requireAuth } = useAuth();
  const location = useLocation();

  if (requireAuth && !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
