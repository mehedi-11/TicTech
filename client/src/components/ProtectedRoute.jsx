import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '../store/authStore.js';

export function ProtectedRoute() {
  const { isAuthenticated, isCheckingAuth, openAuthModal } = useAuthStore();

  useEffect(() => {
    if (!isCheckingAuth && !isAuthenticated) {
      openAuthModal('login');
    }
  }, [isCheckingAuth, isAuthenticated, openAuthModal]);

  if (isCheckingAuth) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center text-sm text-gray-600">
        Checking session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}

export function AdminRoute() {
  const { isAuthenticated, isCheckingAuth, user, openAuthModal } = useAuthStore();

  useEffect(() => {
    if (!isCheckingAuth && !isAuthenticated) {
      openAuthModal('login');
    }
  }, [isCheckingAuth, isAuthenticated, openAuthModal]);

  if (isCheckingAuth) {
    return (
      <div className="min-h-[40vh] flex items-center justify-center text-sm text-gray-600">
        Checking permissions...
      </div>
    );
  }

  if (!isAuthenticated || user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
