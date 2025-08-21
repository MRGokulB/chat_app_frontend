import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAppSelector } from '../hooks/redux';

const ProtectedRoute = ({ children, requireAuth = true }) => {
  const { isAuthenticated, initialized } = useAppSelector((state) => state.auth);

  // Don't render anything until auth state is initialized
  if (!initialized) {
    return null;
  }

  // If authentication is required
  if (requireAuth) {
    return isAuthenticated ? children : <Navigate to="/login" />;
  }
  
  // If authentication is not required (public routes like login/register)
  return isAuthenticated ? <Navigate to="/chat" /> : children;
};

export default ProtectedRoute;