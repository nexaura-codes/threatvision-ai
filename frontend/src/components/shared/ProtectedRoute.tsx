import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children }) => {
  const { isAuthenticated, fetchCurrentUser, loading, user } = useAuthStore();
  const location = useLocation();

  useEffect(() => {
    // If not loaded yet but has token, fetch profile
    if (isAuthenticated && !user && !loading) {
      fetchCurrentUser();
    }
  }, [isAuthenticated, user, loading, fetchCurrentUser]);

  if (loading && !user) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-950 text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-purple-500 border-t-transparent"></div>
          <span className="text-sm font-medium tracking-wide">Validating session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    // Redirect them to the /login page, but save the current location they were
    // trying to go to.
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};
