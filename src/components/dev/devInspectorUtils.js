const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
const JWT_RE = /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{8,}\b/g;
const BEARER_RE = /\bBearer\s+[A-Za-z0-9._\-+/=]+/gi;
const API_KEY_RE = /\b(?:sk|pk|sb|ghp|gho|github_pat|AIza|re_|xox[baprs]-)[A-Za-z0-9_-]{14,}\b/g;
const PHONE_RE = /(?<!\d)(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{3}\)?[\s.-]?)\d{3}[\s.-]?\d{4}(?!\d)/g;
const DATA_URI_RE = /data:[a-z0-9/+.-]+;base64,[A-Za-z0-9+/=]{16,}/gi;
const SENSITIVE_ATTR_RE = /^(?:data-.*(?:token|key|secret|email|phone|auth|jwt|session)|value)$/i;

const INTERNAL_FIBER_RE =
  /^(?:Provider|Consumer|Context|Fragment|ForwardRef|Memo|Suspense|StrictMode|Portal|MotionComponent|PresenceChild|AnimatePresence|LazyMotion|MotionConfig|PopChild|LayoutGroup|Router|Routes|Route|RenderedRoute)$/;

const round1 = (n) => Math.round((Number(n) || 0) * 10) / 10;
const fmtPx = (n) => `${round1(n)}px`;

export function isTypingTarget(el) {
  if (!el || !(el instanceof Element)) return false;
  const tag = el.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (el.isContentEditable) return true;
  return Boolean(el.closest?.('[contenteditable="true"]'));
}

export function isAdminPath() {
  return typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
}

export function isSensitiveElement(el) {
  if (!el || !(el instanceof Element)) return false;
  if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return true;
  return Boolean(el.closest?.('[data-sensitive="true"], form[data-auth="true"]'));
}

export function redactSensitive(raw, { maskUrlQuery = false } = {}) {
  if (raw == null) return '';
  let text = String(raw);
  if (maskUrlQuery) {
    text = text.replace(/(\?|#)[^\s"'<>)]+/g, (_m, prefix) => `${prefix}[redacted]`);
  }
  text = text
    .replace(DATA_URI_RE, 'data:[redacted]')
    .replace(JWT_RE, '[jwt redacted]')
    .replace(BEARER_RE, 'Bearer [redacted]')
    .replace(API_KEY_RE, '[key redacted]')
    .replace(EMAIL_RE, '[email redacted]')
    .replace(PHONE_RE, '[phone redacted]');
  return text;
}

function sanitizeUrl(url) {
  if (!url) return '';
  if (/^data:/i.test(url)) return 'data:[redacted]';
  try {
    const parsed = new URL(url, window.location.origin);
    const hasQuery = Boolean(parsed.search);
    const hasHash = Boolean(parsed.hash);
    const base = parsed.origin === window.location.origin ? parsed.pathname : `${parsed.origin}${parsed.pathname}`;
    return `${base}${hasQuery ? '?[redacted]' : ''}${hasHash ? '#[redacted]' : ''}`;
  } catch {
    return redactSensitive(url, { maskUrlQuery: true });
  }
}

function parseRgb(str) {
  const m = String(str || '').match(/rgba?\((\d+)[,\s]+(\d+)[,\s]+(\d+)(?:[,/\s]+([\d.]+))?\)/i);
  if (!m) return null;
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
    a: m[4] === undefined ? 1 : Number(m[4]),
  };
}

function rgbToHex(str) {
  const c = parseRgb(str);
  if (!c) return str || '';
  if (c.a === 0) return 'transparent';
  const hex = `#${[c.r, c.g, c.b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  return c.a < 1 ? `${hex} (${Math.round(c.a * 100)}%)` : hex;
}

function luminance({ r, g, b }) {
  const chan = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * chan[0] + 0.7152 * chan[1] + 0.0722 * chan[2];
}

function getEffectiveBackground(el) {
  let node = el;
  while (node && node !== document.documentElement) {
    const bg = getComputedStyle(node).backgroundColor;
    const c = parseRgb(bg);
    if (c && c.a > 0.85) return bg;
    node = node.parentElement;
  }
  const bodyBg = getComputedStyle(document.body).backgroundColor;
  const bc = parseRgb(bodyBg);
  if (bc && bc.a > 0.85) return bodyBg;
  return getComputedStyle(document.documentElement).getPropertyValue('--bg-primary') || '#ffffff';
}

function getContrastRatio(fgStr, bgStr) {
  const fg = parseRgb(fgStr);
  const bg = parseRgb(bgStr);
  if (!fg || !bg || fg.a === 0 || bg.a === 0) return null;
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  return round1(ratio);
}

export function getElementUnderPoint(x, y) {
  const list = document.elementsFromPoint(x, y);
  for (const el of list) {
    if (!el || !(el instanceof Element)) continue;
    if (el.closest?.('[data-dev-inspector="true"]')) continue;
    if (el === document.documentElement || el === document.body) continue;
    return el;
  }
  return null;
}

export function getSourceLine(el) {
  if (!import.meta.env.DEV || !el) return null;
  const exact = el.getAttribute?.('data-dev-src');
  if (exact) return { file: exact, exact: true };
  const nearest = el.closest?.('[data-dev-src]');
  if (nearest) return { file: nearest.getAttribute('data-dev-src'), exact: false };
  return null;
}

/** React component chain is strictly dev-only because prod builds mangle function names */
export function getReactChain(el, maxDepth = 5) {
  if (!import.meta.env.DEV || !el) return [];
  const key = Object.keys(el).find(
    (k) => k.startsWith('__reactFiber$') || k.startsWith('__reactInternalInstance$')
  );
  if (!key) return [];
  const names = [];
  let fiber = el[key];
  while (fiber && names.length < maxDepth) {
    const type = fiber.type;
    if (typeof type === 'function' || typeof type === 'object') {
      const rawName = type?.displayName || type?.name || type?.render?.displayName || type?.render?.name || '';
      if (
        rawName &&
        rawName.length > 2 &&
        /^[A-Z]/.test(rawName) &&
        !INTERNAL_FIBER_RE.test(rawName) &&
        names[names.length - 1] !== rawName
      ) {
        names.push(rawName);
      }
    }
    fiber = fiber.return;
  }
  return names;
}

function shortTag(el) {
  const tag = el.tagName.toLowerCase();
  const id = el.id ? `#${el.id}` : '';
  const cls = typeof el.className === 'string'
    ? el.className
        .trim()
        .split(/\s+/)
        .filter((c) => c && c.length < 36)
        .slice(0, 2)
        .map((c) => `.${c}`)
        .join('')
    : '';
  return `${tag}${id}${cls}`;
}

function buildSelector(el) {
  const parts = [];
  let cur = el;
  let depth = 0;
  while (cur && cur !== document.body && depth < 4) {
    const tag = cur.tagName.toLowerCase();
    if (cur.id) {
      parts.unshift(`#${cur.id}`);
      break;
    }
    const cls = typeof cur.className === 'string'
      ? cur.className
          .trim()
          .split(/\s+/)
          .filter((c) => c && !c.startsWith('css-') && c.length < 36)
          .slice(0, 2)
      : [];
    parts.unshift(cls.length ? `${tag}.${cls.join('.')}` : tag);
    cur = cur.parentElement;
    depth += 1;
  }
  return parts.join(' > ');
}

function buildSafeSnippet(el) {
  if (isAdminPath() || isSensitiveElement(el)) {
    return `<${el.tagName.toLowerCase()} /* content redacted */ />`;
  }
  const clone = el.cloneNode(false);
  for (const attr of [...clone.attributes]) {
    if (attr.name === 'data-dev-src' || SENSITIVE_ATTR_RE.test(attr.name)) {
      clone.removeAttribute(attr.name);
      continue;
    }
    if (attr.name === 'href' || attr.name === 'src' || attr.name === 'action') {
      clone.setAttribute(attr.name, sanitizeUrl(attr.value));
      continue;
    }
    if (attr.name === 'style' && attr.value.length > 80) {
      clone.setAttribute('style', `${attr.value.slice(0, 77)}...`);
      continue;
    }
    const clean = redactSensitive(attr.value, { maskUrlQuery: true });
    if (clean !== attr.value) clone.setAttribute(attr.name, clean);
  }
  const open = clone.outerHTML;
  const text = redactSensitive((el.textContent || '').trim().replace(/\s+/g, ' '), { maskUrlQuery: true });
  if (!text || el.children.length > 4) return open.slice(0, 240);
  const clipped = text.length > 60 ? `${text.slice(0, 57)}...` : text;
  const tag = el.tagName.toLowerCase();
  const closing = `</${tag}>`;
  return open.endsWith(closing)
    ? `${open.slice(0, -closing.length)}${clipped}${closing}`.slice(0, 260)
    : open.slice(0, 240);
}

function boxShorthand(t, r, b, l) {
  const vals = [t, r, b, l].map((v) => fmtPx(parseFloat(v) || 0));
  if (vals[0] === vals[1] && vals[1] === vals[2] && vals[2] === vals[3]) return vals[0];
  if (vals[0] === vals[2] && vals[1] === vals[3]) return `${vals[0]} ${vals[1]}`;
  return vals.join(' ');
}

export function getBoxMetrics(el) {
  const rect = el.getBoundingClientRect();
  const cs = getComputedStyle(el);
  const p = [cs.paddingTop, cs.paddingRight, cs.paddingBottom, cs.paddingLeft].map((v) => parseFloat(v) || 0);
  const m = [cs.marginTop, cs.marginRight, cs.marginBottom, cs.marginLeft].map((v) => parseFloat(v) || 0);
  const b = [cs.borderTopWidth, cs.borderRightWidth, cs.borderBottomWidth, cs.borderLeftWidth].map((v) => parseFloat(v) || 0);
  return { rect, p, m, b, cs };
}

export function inspectElement(el) {
  if (!el || !(el instanceof Element)) return null;
  const { rect, p, m, b, cs } = getBoxMetrics(el);
  const parent = el.parentElement;
  const pRect = parent ? parent.getBoundingClientRect() : null;
  const theme = document.documentElement.getAttribute('data-theme') || 'light';
  const isMobileVp = window.innerWidth <= 900;
  const admin = isAdminPath();
  const sensitive = isSensitiveElement(el);

  const source = getSourceLine(el);
  const reactChain = getReactChain(el);
  const bgRaw = getEffectiveBackground(el);
  const contrast = getContrastRatio(cs.color, bgRaw);

  const parentGaps = pRect
    ? {
        top: round1(rect.top - pRect.top),
        right: round1(pRect.right - rect.right),
        bottom: round1(pRect.bottom - rect.bottom),
        left: round1(rect.left - pRect.left),
      }
    : null;

  // Auto-detect concrete UI issues
  const issues = [];
  const interactive = el.matches?.('a, button, [role="button"], [role="switch"], input, select, textarea');
  if (interactive && (rect.width < 44 || rect.height < 44)) {
    issues.push(`Small touch target: ${round1(rect.width)}×${round1(rect.height)}px (< 44px)`);
  }
  if (el.scrollWidth > el.clientWidth + 1 && el.clientWidth > 0 && cs.overflowX !== 'visible') {
    issues.push(`Clipped horizontal content: scrollWidth ${el.scrollWidth}px > clientWidth ${el.clientWidth}px`);
  }
  if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) {
    issues.push(`Page horizontal overflow: +${document.documentElement.scrollWidth - document.documentElement.clientWidth}px`);
  }
  if (
    parentGaps &&
    rect.width > window.innerWidth * 0.6 &&
    Math.abs(parentGaps.left - parentGaps.right) >= 8
  ) {
    issues.push(`Asymmetric side gap: L ${parentGaps.left}px vs R ${parentGaps.right}px`);
  }
  if (contrast !== null && contrast < 4.5 && (el.textContent || '').trim().length > 0 && !sensitive) {
    issues.push(`Low contrast: ${contrast}:1 (< 4.5:1 WCAG AA)`);
  }

  let media = null;
  if (el.tagName === 'IMG') {
    const img = el;
    const natRatio = img.naturalHeight ? img.naturalWidth / img.naturalHeight : 0;
    const renRatio = rect.height ? rect.width / rect.height : 0;
    const distortion = natRatio && renRatio ? round1((Math.max(natRatio / renRatio, renRatio / natRatio) - 1) * 100) : 0;
    media = {
      type: 'img',
      src: sanitizeUrl(img.currentSrc || img.getAttribute('src') || ''),
      natural: `${img.naturalWidth}×${img.naturalHeight}px`,
      rendered: `${round1(rect.width)}×${round1(rect.height)}px`,
      distortionPct: distortion,
    };
    if (distortion > 12 && cs.objectFit !== 'cover') {
      issues.push(`Image aspect mismatch: ${distortion}%`);
    }
  } else if (el.tagName.toLowerCase() === 'svg') {
    media = {
      type: 'svg',
      viewBox: el.getAttribute('viewBox') || 'none',
      stroke: cs.stroke,
      fill: cs.fill,
    };
  }

  const rawText = (el.textContent || '').trim().replace(/\s+/g, ' ');
  const text = admin || sensitive
    ? '[redacted]'
    : redactSensitive(rawText.length > 90 ? `${rawText.slice(0, 87)}...` : rawText, { maskUrlQuery: true });

  const ariaLabel = el.getAttribute('aria-label');
  const href = el.getAttribute('href');
  const dataAction = el.getAttribute('data-action');

  return {
    route: window.location.pathname,
    viewport: `${window.innerWidth}×${window.innerHeight} @${window.devicePixelRatio || 1}x (${isMobileVp ? 'mobile' : 'desktop'})`,
    theme,
    scrollY: Math.round(window.scrollY),
    shortLabel: shortTag(el),
    selector: buildSelector(el),
    source,
    reactChain,
    text,
    attrs: {
      ariaLabel: ariaLabel ? redactSensitive(ariaLabel) : null,
      role: el.getAttribute('role') || null,
      dataAction: dataAction || null,
      href: href ? sanitizeUrl(href) : null,
    },
    size: { w: round1(rect.width), h: round1(rect.height) },
    rect: {
      top: round1(rect.top),
      left: round1(rect.left),
      right: round1(rect.right),
      bottom: round1(rect.bottom),
    },
    boxSizing: cs.boxSizing,
    padding: boxShorthand(...p),
    margin: boxShorthand(...m),
    border: b.some((v) => v > 0) ? `${boxShorthand(...b)} ${cs.borderTopStyle} ${rgbToHex(cs.borderTopColor)}` : '0px',
    radius: cs.borderRadius,
    gap: cs.gap && cs.gap !== 'normal' ? cs.gap : '0px',
    parent: parent
      ? {
          label: shortTag(parent),
          size: `${round1(pRect.width)}×${round1(pRect.height)}px`,
          display: getComputedStyle(parent).display,
          gaps: parentGaps,
        }
      : null,
    layout: {
      display: cs.display,
      position: cs.position,
      zIndex: cs.zIndex,
      overflow: cs.overflow,
      alignItems: cs.alignItems,
      justifyContent: cs.justifyContent,
    },
    type: {
      family: cs.fontFamily.split(',')[0].replace(/["']/g, '').trim(),
      size: cs.fontSize,
      weight: cs.fontWeight,
      lineHeight: cs.lineHeight,
      letterSpacing: cs.letterSpacing,
    },
    colors: {
      text: rgbToHex(cs.color),
      textRaw: cs.color,
      bg: rgbToHex(cs.backgroundColor),
      effectiveBg: rgbToHex(bgRaw),
      contrast,
    },
    opacity: cs.opacity,
    transform: cs.transform !== 'none' ? cs.transform : null,
    transition: cs.transition !== 'all 0s ease 0s' ? cs.transition : null,
    media,
    issues,
    snippet: buildSafeSnippet(el),
  };
}

export function measureBetween(elA, elB) {
  if (!elA || !elB || elA === elB) return null;
  const a = elA.getBoundingClientRect();
  const b = elB.getBoundingClientRect();
  const hGap = b.left >= a.right ? round1(b.left - a.right) : a.left >= b.right ? round1(a.left - b.right) : 0;
  const vGap = b.top >= a.bottom ? round1(b.top - a.bottom) : a.top >= b.bottom ? round1(a.top - b.bottom) : 0;
  const overlaps = !(b.left >= a.right || b.right <= a.left || b.top >= a.bottom || b.bottom <= a.top);
  const topDiff = round1(b.top - a.top);
  const leftDiff = round1(b.left - a.left);
  const centerXDiff = round1((b.left + b.width / 2) - (a.left + a.width / 2));
  const centerYDiff = round1((b.top + b.height / 2) - (a.top + a.height / 2));
  return {
    aLabel: shortTag(elA),
    bLabel: shortTag(elB),
    aSize: `${round1(a.width)}×${round1(a.height)}px`,
    bSize: `${round1(b.width)}×${round1(b.height)}px`,
    aSrc: getSourceLine(elA)?.file || null,
    bSrc: getSourceLine(elB)?.file || null,
    aRect: a,
    bRect: b,
    hGap,
    vGap,
    overlaps,
    topDiff,
    leftDiff,
    centerXDiff,
    centerYDiff,
  };
}

export function formatCompact(spec, change = '') {
  if (!spec) return '';
  const lines = [
    `**${spec.shortLabel}** · \`${spec.size.w}×${spec.size.h}px\` · \`${spec.route}\` · \`${spec.viewport}\` · \`${spec.theme}\``,
    `- Selector: \`${spec.selector}\``,
  ];
  if (spec.source) {
    lines.push(`- Source: \`${spec.source.file}\`${spec.source.exact ? '' : ' (nearest ancestor)'}`);
  }
  if (spec.reactChain.length) {
    lines.push(`- Components: \`${spec.reactChain.join(' > ')}\``);
  }
  lines.push(`- Spacing: pad \`${spec.padding}\` · mar \`${spec.margin}\` · gap \`${spec.gap}\` · radius \`${spec.radius}\``);
  if (spec.parent?.gaps) {
    const g = spec.parent.gaps;
    lines.push(`- Parent gaps: L \`${g.left}px\` · R \`${g.right}px\` · T \`${g.top}px\` · B \`${g.bottom}px\``);
  }
  lines.push(`- Style: \`${spec.type.family} ${spec.type.size}/${spec.type.lineHeight} w${spec.type.weight}\` · text \`${spec.colors.text}\` · bg \`${spec.colors.bg}\`${spec.colors.contrast ? ` · contrast \`${spec.colors.contrast}:1\`` : ''}`);
  if (spec.text && spec.text !== '[redacted]') {
    lines.push(`- Text: "${spec.text}"`);
  }
  if (spec.issues.length) {
    lines.push(`- Issues: ${spec.issues.map((i) => `⚠️ ${i}`).join(' | ')}`);
  }
  if (change.trim()) {
    lines.push(`- **Change:** ${change.trim()}`);
  }
  return lines.join('\n');
}

export function formatFull(spec, change = '') {
  if (!spec) return '';
  const lines = [
    `### UI Element Spec`,
    `- **Route:** \`${spec.route}\` | **Viewport:** \`${spec.viewport}\` | **Theme:** \`${spec.theme}\` | **ScrollY:** \`${spec.scrollY}\``,
    `- **Element:** \`${spec.shortLabel}\` | **Selector:** \`${spec.selector}\``,
  ];
  if (spec.source) {
    lines.push(`- **Source (dev):** \`${spec.source.file}\`${spec.source.exact ? '' : ' (nearest ancestor)'}`);
  }
  if (spec.reactChain.length) {
    lines.push(`- **React Chain (dev):** \`${spec.reactChain.join(' > ')}\``);
  }
  const attrList = Object.entries(spec.attrs)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}="${v}"`);
  if (attrList.length) lines.push(`- **Attrs:** ${attrList.join(', ')}`);
  if (spec.text) lines.push(`- **Text:** "${spec.text}"`);
  lines.push(
    ``,
    `#### Box Model`,
    `- **Size:** \`${spec.size.w}×${spec.size.h}px\` (\`${spec.boxSizing}\`)`,
    `- **Rect:** \`T:${spec.rect.top}px R:${spec.rect.right}px B:${spec.rect.bottom}px L:${spec.rect.left}px\``,
    `- **Padding:** \`${spec.padding}\` | **Margin:** \`${spec.margin}\` | **Border:** \`${spec.border}\` | **Radius:** \`${spec.radius}\` | **Gap:** \`${spec.gap}\``
  );
  if (spec.parent) {
    const g = spec.parent.gaps;
    lines.push(`- **Parent:** \`${spec.parent.label}\` (\`${spec.parent.size}\`, \`${spec.parent.display}\`) · Gaps: \`L:${g.left}px R:${g.right}px T:${g.top}px B:${g.bottom}px\``);
  }
  lines.push(
    ``,
    `#### Layout & Typography`,
    `- **Layout:** \`${spec.layout.display}\`, \`pos:${spec.layout.position}\`, \`z:${spec.layout.zIndex}\`, \`overflow:${spec.layout.overflow}\`, \`align:${spec.layout.alignItems}\`, \`justify:${spec.layout.justifyContent}\``,
    `- **Font:** \`${spec.type.family}\` \`${spec.type.size}\` / \`${spec.type.lineHeight}\` · weight \`${spec.type.weight}\` · ls \`${spec.type.letterSpacing}\``,
    `- **Colors:** text \`${spec.colors.text}\` | bg \`${spec.colors.bg}\` (effective \`${spec.colors.effectiveBg}\`)${spec.colors.contrast ? ` | contrast \`${spec.colors.contrast}:1\`` : ''}`,
    `- **Opacity:** \`${spec.opacity}\`${spec.transform ? ` | **Transform:** \`${spec.transform}\`` : ''}`
  );
  if (spec.media) {
    lines.push(
      spec.media.type === 'img'
        ? `- **Image:** natural \`${spec.media.natural}\`, rendered \`${spec.media.rendered}\`, distortion \`${spec.media.distortionPct}%\`, src \`${spec.media.src}\``
        : `- **SVG:** viewBox \`${spec.media.viewBox}\`, stroke \`${spec.media.stroke}\`, fill \`${spec.media.fill}\``
    );
  }
  if (spec.issues.length) {
    lines.push(``, `#### Diagnostics`, ...spec.issues.map((i) => `- ⚠️ ${i}`));
  }
  lines.push(``, `#### Snippet`, `\`\`\`html`, spec.snippet, `\`\`\``);
  lines.push(``, `**Change:** ${change.trim() || '_<describe requested change>_'}`);
  return lines.join('\n');
}

export function formatJson(spec, change = '') {
  if (!spec) return '';
  return JSON.stringify({ ...spec, changeRequest: change.trim() || undefined }, null, 2);
}

export function formatMeasure(m, change = '') {
  if (!m) return '';
  const lines = [
    `### Spacing Measurement`,
    `- **A:** \`${m.aLabel}\` (\`${m.aSize}\`)${m.aSrc ? ` — \`${m.aSrc}\`` : ''}`,
    `- **B:** \`${m.bLabel}\` (\`${m.bSize}\`)${m.bSrc ? ` — \`${m.bSrc}\`` : ''}`,
    `- **Gap:** horizontal \`${m.hGap}px\` · vertical \`${m.vGap}px\`${m.overlaps ? ' · ⚠️ **overlapping**' : ''}`,
    `- **Alignment:** top Δ \`${m.topDiff}px\` · left Δ \`${m.leftDiff}px\` · centerX Δ \`${m.centerXDiff}px\` · centerY Δ \`${m.centerYDiff}px\``,
  ];
  if (change.trim()) lines.push(`- **Change:** ${change.trim()}`);
  return lines.join('\n');
}

export async function safeCopyToClipboard(text) {
  if (!text) return { ok: false, method: 'none' };
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return { ok: true, method: 'clipboard' };
    } catch {
      // Fall through to execCommand fallback (e.g. non-HTTPS LAN phone testing)
    }
  }
  try {
    window.__devInspectorCopying = true;
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;font-size:16px;';
    document.body.appendChild(ta);
    ta.focus({ preventScroll: true });
    ta.select();
    ta.setSelectionRange(0, text.length);
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return { ok: Boolean(ok), method: 'execCommand' };
  } catch {
    return { ok: false, method: 'manual' };
  } finally {
    window.__devInspectorCopying = false;
  }
}
