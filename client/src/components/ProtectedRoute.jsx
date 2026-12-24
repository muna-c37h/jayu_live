import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, roles = [] }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-dark-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-brand-pink border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-400 font-sans text-sm">Verifying session...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/login?redirect=${encodeURIComponent(location.pathname)}`} replace />;
  }

  if (roles.length > 0) {
    const isModelOrAdmin = user.role === 'model' || user.role === 'admin' || user.role === 'host';
    const isClient = user.role === 'client' || user.role === 'customer';

    const hasAccess =
      roles.includes(user.role) ||
      (isModelOrAdmin && (roles.includes('model') || roles.includes('admin') || roles.includes('host'))) ||
      (isClient && (roles.includes('client') || roles.includes('customer')));

    if (!hasAccess) {
      return <Navigate to="/" replace />;
    }
  }

  return children;
};

export default ProtectedRoute;
