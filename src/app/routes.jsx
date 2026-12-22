import React, { Suspense } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import PortfolioLayout from '../pages/PortfolioLayout';
import ProtectedRoute from '../components/ProtectedRoute';
import ErrorBoundary from '../components/error/ErrorBoundary';
import ErrorPage from '../components/error/ErrorPage';

// Lazy loaded page components
const NotFound = React.lazy(() => import('../pages/NotFound'));
const AdminDashboard = React.lazy(() => import('../pages/AdminDashboard'));
const AdminMfaSetup = React.lazy(() => import('../pages/AdminMfaSetup'));
const ResumePreview = React.lazy(() => import('../pages/ResumePreview'));

export function AdminLoginRedirect() {
  const navigate = useNavigate();
  React.useEffect(() => {
    navigate('/', { replace: true });
    setTimeout(() => {
      window.dispatchEvent(new CustomEvent('open-admin-login'));
    }, 120);
  }, [navigate]);
  return null;
}

export function DynamicMainLayout() {
  return <PortfolioLayout />;
}

// Fallback spinner for Suspense
export const RouteLoader = () => (
  <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--text-primary, #ffffff)' }}>
    <div className="spinner"></div>
  </div>
);

/**
 * AppRoutes Component
 * Centralized declarative route tree with per-route ErrorBoundary protection & Suspense fallbacks
 */
export default function AppRoutes({ location }) {
  const publicSections = [
    '/', '/home', '/about', '/skills', '/projects',
    '/education', '/experience', '/certifications', '/moments', '/contact',
  ];
  const routeKey = publicSections.includes(location.pathname)
    ? 'portfolio-shell'
    : location.pathname;

  return (
    <ErrorBoundary resetKey={location.pathname} fallback={(props) => <ErrorPage {...props} />}>
      <AnimatePresence mode="wait">
        <Suspense fallback={<RouteLoader />}>
          <Routes location={location} key={routeKey}>
            {/* Public Portfolio Layout */}
            <Route path="/" element={<DynamicMainLayout />}>
              <Route index element={null} />
              <Route path="home" element={null} />
              <Route path="about" element={null} />
              <Route path="skills" element={null} />
              <Route path="projects" element={null} />
              <Route path="education" element={null} />
              <Route path="experience" element={null} />
              <Route path="certifications" element={null} />
              <Route path="moments" element={null} />
              <Route path="contact" element={null} />
            </Route>

            {/* Resume Viewer */}
            <Route path="/resume-preview" element={<ResumePreview />} />

            {/* Admin Authentication & Console */}
            <Route path="/admin/login" element={<AdminLoginRedirect />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/admin/dashboard" element={<AdminDashboard />} />
              <Route path="/admin/dashboard/:tab" element={<AdminDashboard />} />
              <Route path="/admin/mfa-setup" element={<AdminMfaSetup />} />
            </Route>

            {/* 404 Catch-All */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </AnimatePresence>
    </ErrorBoundary>
  );
}
