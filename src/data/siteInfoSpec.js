/**
 * Structured technical specifications and architecture metadata for the website.
 * Designed as an extensible config so additional website details can be appended cleanly.
 */

export const SITE_INFO_META = {
  name: 'Sujith Thota Portfolio',
  subtitle: 'Website Architecture · v1.3.0',
  summary:
    'Custom Single-Page Application combining a Framer Motion mobile editorial feed, real-time Supabase cloud sync, PWA offline support, and AI-powered portfolio search.',
  productionUrl: 'https://sujith-thota.vercel.app/',
  repoUrl: 'https://github.com/sujith1546/newreact',
  kpis: [
    { label: 'React', value: '19.2.7', tone: 'blue' },
    { label: 'Bundler', value: 'Vite 8', tone: 'amber' },
    { label: 'Modules', value: '9 Views', tone: 'violet' },
    { label: 'Offline', value: 'PWA', tone: 'emerald' },
  ],
};

export const SITE_INFO_SECTIONS = [
  {
    id: 'frontend',
    title: 'Frontend & UI Engine',
    badge: 'Client',
    iconKey: 'layers',
    rows: [
      { label: 'UI Library', value: 'React 19.2.7 · React Router v7' },
      { label: 'Build & Splitting', value: 'Vite 8 with Rollup manual chunk isolation' },
      { label: 'Motion Physics', value: 'Framer Motion 12 (spring & GPU transforms)' },
      { label: 'Theme System', value: 'CSS custom properties · OKLCH light & dark tokens' },
      { label: 'Typography', value: 'Inter, Space Grotesk, Fraunces, JetBrains Mono' },
      { label: 'Visual Modules', value: 'OrbitReel, DottedMap, COBE Globe, Recharts, react-pdf' },
    ],
  },
  {
    id: 'backend',
    title: 'Backend, AI & Realtime Sync',
    badge: 'Cloud',
    iconKey: 'database',
    rows: [
      { label: 'Database & Auth', value: 'Supabase PostgreSQL · Row-Level Security & MFA' },
      { label: 'Realtime Engine', value: 'WebSocket live visitor presence & cloud delta sync' },
      { label: 'AI Assistant', value: 'Atom AI powered by Groq SDK & Gemini API (SSE)' },
      { label: 'API Routes', value: 'Vercel Serverless & Express (/chat, /contact, /geo)' },
      { label: 'Rate Limiting', value: 'Upstash Redis request throttling' },
    ],
  },
  {
    id: 'security',
    title: 'Security, Headers & PWA',
    badge: 'Hardened',
    iconKey: 'shield',
    rows: [
      { label: 'Transport & CSP', value: 'Strict Content-Security-Policy & 2-year HSTS preload' },
      { label: 'Frame Protection', value: 'X-Frame-Options: DENY · X-Content-Type-Options: nosniff' },
      { label: 'Permission Policy', value: 'Camera, microphone, payment & USB disabled' },
      { label: 'Service Worker', value: 'vite-plugin-pwa (Workbox NetworkFirst API · CacheFirst media)' },
    ],
  },
  {
    id: 'experience',
    title: 'Experience & Accessibility',
    badge: 'UX',
    iconKey: 'compass',
    rows: [
      { label: 'Core Sections', value: 'Overview, About, Skills, Projects, Education, Experience, Credentials, Moments, Contact' },
      { label: 'Smart Controls', value: 'Persona Switcher, Cmd+K Command Palette & Dynamic Island' },
      { label: 'Accessibility', value: 'prefers-reduced-motion fallbacks & focus-trapped sheets' },
    ],
  },
];
