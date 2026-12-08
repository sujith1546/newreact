import React, { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function UnauthenticatedRedirect() {
  useEffect(() => {
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('open-admin-login'));
    }, 120);
  }, []);
  return <Navigate to="/" replace />;
}

export default function ProtectedRoute() {
  const { session, loading } = useAuth();

  if (loading) {
    return <div style={{ minHeight: '100vh' }} aria-busy="true" />;
  }

  if (!session) {
    return <UnauthenticatedRedirect />;
  }

  return <Outlet />;
}
