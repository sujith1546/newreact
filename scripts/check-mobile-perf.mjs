import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const SRC_DIR = path.join(ROOT, 'src');
const DIST_DIR = path.join(ROOT, 'dist');

const errors = [];
const warnings = [];

function readText(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return '';
  return fs.readFileSync(full, 'utf8');
}

function walkFiles(dir, exts) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkFiles(full, exts));
    } else if (exts.some((ext) => entry.name.endsWith(ext))) {
      out.push(full);
    }
  }
  return out;
}

// 1. Entry, layout & public pages must never import from the full barrel or mount heavy overlays eagerly
for (const fullPath of walkFiles(path.join(SRC_DIR, 'pages'), ['.js', '.jsx'])) {
  const rel = path.relative(ROOT, fullPath).replace(/\\/g, '/');
  if (rel.startsWith('src/pages/Admin')) continue;
  const code = fs.readFileSync(fullPath, 'utf8');
  if (/from\s+['"]\.\.?\/components['"]/.test(code)) {
    errors.push(`${rel}: Do not import from barrel "../components"; use direct or lazy() imports.`);
  }
  if (/MobileBottomNav/.test(code)) {
    errors.push(`${rel}: Remove unused legacy MobileBottomNav import.`);
  }
}
for (const entryFile of ['src/app/App.jsx']) {
  const code = readText(entryFile);
  if (/from\s+['"]\.\.?\/components['"]/.test(code)) {
    errors.push(`${entryFile}: Do not import from barrel "../components"; use direct or lazy() imports.`);
  }
  if (/MobileBottomNav/.test(code)) {
    errors.push(`${entryFile}: Remove unused legacy MobileBottomNav import.`);
  }
}

const layoutCode = readText('src/pages/PortfolioLayout.jsx');
if (!/!isMobile\s*&&[\s\S]{0,160}<Sidebar/.test(layoutCode)) {
  errors.push('src/pages/PortfolioLayout.jsx: <Sidebar /> must be guarded by !isMobile so desktop sidebar & modals never mount on mobile.');
}
for (const eagerSheet of [
  'MobileNavDrawer',
  'MobileGitHubSheet',
  'MobileSiteInfoSheet',
  'MobileLiveMetricsSheet',
  'MobileAIRuntimeSheet',
  'MobileSecurityPostureSheet',
  'MobilePlatformStackSheet',
  'ChatBot',
  'CommandPalette',
  'SettingsSidebar',
]) {
  const staticRe = new RegExp(`^import\\s+${eagerSheet}\\s+from`, 'm');
  if (staticRe.test(layoutCode)) {
    errors.push(`src/pages/PortfolioLayout.jsx: ${eagerSheet} must remain lazily loaded, not statically imported.`);
  }
}

// 2. Boot path & reduced motion integrity
const appCode = readText('src/app/App.jsx');
if (/reducedMotion=\{[^}]*["']never["']/.test(appCode)) {
  errors.push('src/app/App.jsx: MotionConfig reducedMotion must use "user" (never "never") to honor OS prefers-reduced-motion.');
}
const authCode = readText('src/context/AuthContext.jsx');
if (/\{!loading\s*&&\s*children\}/.test(authCode)) {
  errors.push('src/context/AuthContext.jsx: Do not block public children behind {!loading && children}; handle session loading in ProtectedRoute.');
}

// 3. Enforce single site_settings channel / shared cache across public UI
const allSourceFiles = walkFiles(SRC_DIR, ['.js', '.jsx']);
for (const fullPath of allSourceFiles) {
  const rel = path.relative(ROOT, fullPath).replace(/\\/g, '/');
  if (
    rel.startsWith('src/hooks/useRealtimeData.js') ||
    rel.startsWith('src/components/admin/') ||
    rel.startsWith('src/pages/Admin') ||
    rel.startsWith('src/pages/ResumePreview.jsx') ||
    rel.startsWith('src/core/') ||
    rel.startsWith('src/lib/')
  ) {
    continue;
  }
  const code = fs.readFileSync(fullPath, 'utf8');
  if (/\.channel\([^)]*\)\s*\.on\([\s\S]{0,120}table:\s*['"]site_settings['"]/.test(code)) {
    errors.push(`${rel}: Direct Realtime channel on "site_settings" detected; use subscribeTableRealtime('site_settings', ...) instead.`);
  }
  if (/supabase\s*\.from\(\s*['"]site_settings['"]\s*\)[\s\S]{0,80}\.select\s*\(/.test(code)) {
    errors.push(`${rel}: Direct supabase.from('site_settings').select() fetch detected; use useRealtimeData or prefetchTable('site_settings', ...) instead.`);
  }
}

// 4. Forbid heavy multi-MB unoptimized raster avatars in index.html & mobile drawers/heroes
const indexHtml = readText('index.html');
if (/rel=["']icon["'][^>]*profile_photo\.png/.test(indexHtml)) {
  errors.push('index.html: Favicon should not point to multi-MB profile_photo.png.');
}
for (const sheetFile of [
  'src/components/widgets/HeroStats.jsx',
  'src/components/mobile/MobileNavDrawer.jsx',
  'src/components/mobile/MobileGitHubSheet.jsx',
  'src/components/layout/Sidebar.jsx',
]) {
  const code = readText(sheetFile);
  if (/\/(?:profile_photo\.png|IMG_0322\.jpg)/.test(code) && !/<picture\b/.test(code)) {
    errors.push(`${sheetFile}: Large PNG/JPG avatar must wrap in <picture> with AVIF/WebP <source> and async decoding.`);
  }
}

// 5. Forbid animated blur filters during scroll in mobile journey/feed
const eduJourney = readText('src/components/mobile/MobileEducationJourney.jsx');
if (/filter:\s*['"]blur\(/.test(eduJourney)) {
  errors.push('src/components/mobile/MobileEducationJourney.jsx: Avoid animating filter: blur() on scroll cards; use opacity/transform.');
}

// 6. Verify MobileContinuousFeed preserves offscreen pause + close rootMargin guard
const feedCode = readText('src/components/mobile/MobileContinuousFeed.jsx');
if (!feedCode.includes('SectionVisibilityProvider') || !feedCode.includes('mcf-is-offscreen')) {
  errors.push('src/components/mobile/MobileContinuousFeed.jsx: Must maintain SectionVisibilityProvider and mcf-is-offscreen offscreen pause hook.');
}
const rootMarginMatch = feedCode.match(/rootMargin:\s*['"](\d+)px\s+0px['"]/);
if (rootMarginMatch && Number(rootMarginMatch[1]) > 450) {
  errors.push(`src/components/mobile/MobileContinuousFeed.jsx: lazyObserver rootMargin (${rootMarginMatch[1]}px) is too wide and eagerly mounts offscreen sections at mobile boot.`);
}

// 7. Build artifact checks (run when dist/ exists)
const distHtml = readText('dist/index.html');
if (distHtml) {
  if (/pdf-[A-Za-z0-9_-]+\.js/.test(distHtml)) {
    errors.push('dist/index.html: Entry HTML statically preloads react-pdf chunk on initial mobile load.');
  }
  if (/charts-[A-Za-z0-9_-]+\.js/.test(distHtml)) {
    errors.push('dist/index.html: Entry HTML statically preloads recharts chunk on initial mobile load.');
  }
  const entryAssets = [...distHtml.matchAll(/assets\/index-([A-Za-z0-9_-]+)\.js/g)];
  for (const m of entryAssets) {
    const assetPath = path.join(DIST_DIR, 'assets', `index-${m[1]}.js`);
    if (fs.existsSync(assetPath)) {
      const kb = Math.round(fs.statSync(assetPath).size / 1024);
      if (kb > 850) {
        errors.push(`dist/assets/index-${m[1]}.js is ${kb} KB (> 850 KB cap). Check for new un-lazy imports.`);
      }
    }
  }
} else {
  warnings.push('dist/ not built yet; skipping production bundle assertions.');
}

const distSw = readText('dist/sw.js');
if (distSw) {
  for (const heavyFile of ['profile_photo.png', 'icon-512x512.png', 'oracle.png', 'IMG_0322.jpg']) {
    if (distSw.includes(heavyFile)) {
      errors.push(`dist/sw.js: Workbox precaches multi-MB asset "${heavyFile}"; exclude raw heavy rasters from globPatterns.`);
    }
  }
}

if (warnings.length) {
  console.log('Warnings:\n  - ' + warnings.join('\n  - '));
}

if (errors.length) {
  console.error('Mobile performance guardrail check FAILED:\n  - ' + errors.join('\n  - '));
  process.exit(1);
}

console.log('Mobile performance guardrail check PASSED (0 architectural or bundle regressions).');
