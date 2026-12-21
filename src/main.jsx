import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

// Synchronously seed low-power device tier attribute before first React paint
if (typeof document !== 'undefined') {
  try {
    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isLow = Boolean(
      reduced ||
      conn?.saveData ||
      ['slow-2g', '2g'].includes(conn?.effectiveType) ||
      (typeof navigator.hardwareConcurrency === 'number' && navigator.hardwareConcurrency <= 4) ||
      (typeof navigator.deviceMemory === 'number' && navigator.deviceMemory <= 2)
    );
    document.documentElement.dataset.tier = isLow ? 'low' : 'high';
    document.documentElement.dataset.view =
      window.matchMedia && window.matchMedia('(max-width: 900px)').matches ? 'mobile' : 'desktop';
  } catch (_) {}
}

// Activate preloaded external stylesheets cleanly after first paint (non-render-blocking)
const activateDeferredStyles = () => {
  try {
    document.querySelectorAll('link[rel="preload"][as="style"]').forEach((link) => {
      link.rel = 'stylesheet';
    });
  } catch (_) {}
};

// Clear legacy dev service workers in development mode to prevent localhost route hijacking
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister();
    }
  });
} else if ('serviceWorker' in navigator && !import.meta.env.DEV) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (typeof window !== 'undefined') {
  requestAnimationFrame(() => activateDeferredStyles());
  const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 120));
  scheduleIdle(() => {
    import('./core/diagnostics/diagnosticsEngine')
      .then((mod) => mod.initDiagnosticsTelemetry?.())
      .catch(() => {});
  });
}
