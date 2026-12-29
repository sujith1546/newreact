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
    document.querySelectorAll('link[rel="preload"][as="style"][data-critical-style]').forEach((link) => {
      link.rel = 'stylesheet';
    });
  } catch (_) {}
};

const SECONDARY_FONTS_HREF =
  'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:ital,wght@0,400;0,700;1,400;1,700&family=Fira+Code:wght@400;600&family=Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,500;1,9..144,400;1,9..144,500&family=IBM+Plex+Mono:wght@400;500&family=JetBrains+Mono:wght@400;500;600;700&family=Merriweather:wght@300;400;700&family=Playfair+Display:wght@400;600;700&family=Space+Grotesk:wght@400;500;700&display=swap';

const ensureSecondaryFonts = () => {
  try {
    if (document.getElementById('secondary-fonts-css')) return;
    const link = document.createElement('link');
    link.id = 'secondary-fonts-css';
    link.rel = 'stylesheet';
    link.href = SECONDARY_FONTS_HREF;
    document.head.appendChild(link);
  } catch (_) {}
};

// Clear legacy dev service workers in development mode to prevent localhost route hijacking.
// In production, explicitly register VitePWA's generated /sw.js (with updateViaCache: 'none')
// because useRegisterSW only mounts inside desktop-only PWAInstallPrompt.
if (import.meta.env.DEV && 'serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    for (const registration of registrations) {
      registration.unregister();
    }
  });
} else if (!import.meta.env.DEV && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (typeof window !== 'undefined') {
  requestAnimationFrame(() => activateDeferredStyles());

  // If the visitor already selected a non-default font preset, load secondary fonts right away
  try {
    const savedFont = localStorage.getItem('fontFamily');
    if (savedFont && savedFont !== 'modern') ensureSecondaryFonts();
  } catch (_) {}

  const scheduleIdle = window.requestIdleCallback || ((cb) => setTimeout(cb, 250));
  const loadAfterReveal = () => {
    scheduleIdle(() => {
      ensureSecondaryFonts();
      import('./core/diagnostics/diagnosticsEngine')
        .then((mod) => mod.initDiagnosticsTelemetry?.())
        .catch(() => {});
    });
  };
  if (window.__preloaderDone || !document.getElementById('preloader')) {
    loadAfterReveal();
  } else {
    window.addEventListener('preloader-closed', loadAfterReveal, { once: true });
  }
}
