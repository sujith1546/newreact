import React, { useState, useEffect } from 'react';
import { Palette, Type, Layout, RotateCcw, Save, CheckCircle2, Sparkles, Sun, Moon, Loader2 } from 'lucide-react';
import { supabase } from '../../../lib/supabaseClient';

const THEME_KEY = 'pcms_theme_overrides';

const COLOR_VARS = [
  { key: '--primary-blue', label: 'Primary Accent', default: '#3b82f6' },
  { key: '--accent', label: 'Secondary Accent', default: '#6366f1' },
  { key: '--bg-primary', label: 'Canvas Background', default: '#0f1117' },
  { key: '--card-bg', label: 'Card Surface', default: '#1a1f2e' },
  { key: '--text-primary', label: 'Primary Text', default: '#e2e8f0' },
  { key: '--border-color', label: 'Borders', default: '#2a2f3e' },
];

const FONTS = ['Inter', 'Space Grotesk', 'DM Sans', 'Poppins', 'JetBrains Mono'];

const PRESETS = [
  {
    name: 'Dark Pro',
    description: 'Signature dark slate',
    vars: { '--primary-blue': '#3b82f6', '--accent': '#6366f1', '--bg-primary': '#0f1117', '--card-bg': '#1a1f2e', '--text-primary': '#e2e8f0', '--border-color': '#2a2f3e' },
  },
  {
    name: 'Minimal Obsidian',
    description: 'Monochrome contrast',
    vars: { '--primary-blue': '#18181b', '--accent': '#52525b', '--bg-primary': '#050505', '--card-bg': '#121212', '--text-primary': '#f5f5f5', '--border-color': '#242424' },
  },
  {
    name: 'Violet Studio',
    description: 'Purple & magenta accent',
    vars: { '--primary-blue': '#a855f7', '--accent': '#ec4899', '--bg-primary': '#0b0614', '--card-bg': '#180e2a', '--text-primary': '#f0e6ff', '--border-color': '#3b1c68' },
  },
  {
    name: 'Nordic Clean',
    description: 'Crisp light palette',
    vars: { '--primary-blue': '#2563eb', '--accent': '#4f46e5', '--bg-primary': '#f8fafc', '--card-bg': '#ffffff', '--text-primary': '#0f172a', '--border-color': '#e2e8f0' },
  },
];

function hexToRgb(hex) {
  const clean = String(hex || '').replace('#', '');
  if (clean.length !== 6) return [59, 130, 246];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function luminance(hex) {
  const [r, g, b] = hexToRgb(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(hexA, hexB) {
  const l1 = luminance(hexA);
  const l2 = luminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

function matchPresetName(colorMap) {
  const found = PRESETS.find((p) =>
    Object.entries(p.vars).every(([k, v]) => (colorMap[k] || '').toLowerCase() === v.toLowerCase())
  );
  return found ? found.name : null;
}

// Only apply safe brand accent & radius vars to :root so we never break [data-theme="light"|"dark"] surfaces!
function applySafeRootAccent(accentHex, radiusPx) {
  if (typeof document === 'undefined') return;
  if (accentHex && /^#[0-9a-f]{6}$/i.test(accentHex)) {
    document.documentElement.style.setProperty('--primary-blue', accentHex);
    document.documentElement.style.setProperty('--accent-blue', accentHex);
    document.documentElement.style.setProperty('--pcms-accent', accentHex);
    document.documentElement.style.setProperty('--accent-color', accentHex);
  }
  if (Number.isFinite(radiusPx)) {
    document.documentElement.style.setProperty('--radius-card', `${radiusPx}px`);
  }
}

export default function ThemeStudioPanel() {
  const [colors, setColors] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(THEME_KEY) || '{}');
      return Object.fromEntries(COLOR_VARS.map((c) => [c.key, saved[c.key] || c.default]));
    } catch {
      return Object.fromEntries(COLOR_VARS.map((c) => [c.key, c.default]));
    }
  });
  const [font, setFont] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('pcms_theme_font') : '') || 'Inter');
  const [headingWeight, setHeadingWeight] = useState(() => (typeof window !== 'undefined' ? localStorage.getItem('pcms_heading_weight') : '') || '700');
  const [borderRadius, setBorderRadius] = useState(() => {
    const parsed = parseInt((typeof window !== 'undefined' ? localStorage.getItem('pcms_border_radius') : '') || '12', 10);
    return Number.isFinite(parsed) && parsed >= 4 && parsed <= 24 ? parsed : 12;
  });
  const [saving, setSaving] = useState(false);
  const [savedState, setSavedState] = useState(''); // '', 'cloud', 'local'
  const [activePreset, setActivePreset] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(THEME_KEY) || '{}');
      return matchPresetName(Object.fromEntries(COLOR_VARS.map((c) => [c.key, saved[c.key] || c.default])));
    } catch {
      return 'Dark Pro';
    }
  });

  useEffect(() => {
    // Hydrate real accent from Supabase site_settings (prefer custom_accent_hex, fallback accent_color)
    supabase
      .from('site_settings')
      .select('accent_color, custom_accent_hex')
      .eq('id', 1)
      .maybeSingle()
      .then(({ data }) => {
        const remoteHex = data?.custom_accent_hex || data?.accent_color;
        if (remoteHex && /^#[0-9a-f]{6}$/i.test(remoteHex)) {
          setColors((prev) => {
            const next = { ...prev, '--primary-blue': remoteHex };
            setActivePreset(matchPresetName(next));
            return next;
          });
        }
      })
      .catch(() => {});
  }, []);

  const handleColorChange = (key, value) => {
    setColors((prev) => {
      const next = { ...prev, [key]: value };
      setActivePreset(matchPresetName(next));
      return next;
    });
    if (key === '--primary-blue') {
      applySafeRootAccent(value, null);
    }
  };

  const handlePreset = (preset) => {
    setColors(preset.vars);
    setActivePreset(preset.name);
    applySafeRootAccent(preset.vars['--primary-blue'], null);
  };

  const handleReset = (key, defaultVal) => {
    handleColorChange(key, defaultVal);
  };

  const handleSave = async () => {
    setSaving(true);
    const accent = colors['--primary-blue'];
    localStorage.setItem(THEME_KEY, JSON.stringify(colors));
    localStorage.setItem('pcms_theme_font', font);
    localStorage.setItem('pcms_heading_weight', headingWeight);
    localStorage.setItem('pcms_border_radius', String(borderRadius));
    localStorage.setItem('accentColor', String(accent));
    localStorage.setItem('accent_color', String(accent));
    applySafeRootAccent(accent, borderRadius);
    try {
      window.dispatchEvent(new CustomEvent('pcms_accent_changed', { detail: { accentColor: accent, hex: accent } }));
    } catch {}
    try {
      let { error } = await supabase
        .from('site_settings')
        .update({ accent_color: accent, custom_accent_hex: accent })
        .eq('id', 1);
      if (error) {
        const retry = await supabase.from('site_settings').update({ accent_color: accent }).eq('id', 1);
        error = retry.error;
      }
      if (!error) {
        // Include payload so ThemeContext.handleCustomUpdate updates instantly in-tab too
        window.dispatchEvent(new CustomEvent('pcms_data_updated', {
          detail: { table: 'site_settings', payload: { accent_color: accent, custom_accent_hex: accent } },
        }));
        setSavedState('cloud');
      } else {
        setSavedState('local');
      }
    } catch {
      setSavedState('local');
    }
    setSaving(false);
    setTimeout(() => setSavedState(''), 2200);
  };

  const handleResetAll = async () => {
    localStorage.removeItem(THEME_KEY);
    localStorage.removeItem('pcms_theme_font');
    localStorage.removeItem('pcms_heading_weight');
    localStorage.removeItem('pcms_border_radius');
    localStorage.setItem('accentColor', 'blue');
    localStorage.setItem('accent_color', 'blue');
    const defaults = Object.fromEntries(COLOR_VARS.map((c) => [c.key, c.default]));
    setColors(defaults);
    ['--primary-blue', '--accent', '--accent-blue', '--pcms-accent', '--accent-color', '--bg-primary', '--card-bg', '--text-primary', '--border-color', '--radius-card'].forEach((k) => {
      document.documentElement.style.removeProperty(k);
    });
    setFont('Inter');
    setHeadingWeight('700');
    setBorderRadius(12);
    setActivePreset('Dark Pro');
    try {
      window.dispatchEvent(new CustomEvent('pcms_accent_changed', { detail: { accentColor: 'blue', hex: '#3b82f6' } }));
      await supabase.from('site_settings').update({ accent_color: 'blue', custom_accent_hex: null }).eq('id', 1);
      window.dispatchEvent(new CustomEvent('pcms_data_updated', {
        detail: { table: 'site_settings', payload: { accent_color: 'blue', custom_accent_hex: null } },
      }));
    } catch {}
  };

  const lightRatio = contrastRatio(colors['--primary-blue'], '#ffffff');
  const darkRatio = contrastRatio(colors['--primary-blue'], '#0f172a');
  const wcagLabel = (r) => (r >= 7 ? `AAA ${r.toFixed(1)}` : r >= 4.5 ? `AA ${r.toFixed(1)}` : `Low ${r.toFixed(1)}`);

  return (
    <div className="ac-page">
      <div className="ac-bar">
        <div className="ac-bar-left">
          <p className="ac-desc">Live accent synced to site settings &amp; WCAG contrast check</p>
          {activePreset && <span className="ac-pill is-accent">{activePreset}</span>}
          <span className={`ac-pill ${lightRatio >= 4.5 ? 'is-green' : 'is-amber'}`}>
            <Sun size={10} /> {wcagLabel(lightRatio)}
          </span>
          <span className={`ac-pill ${darkRatio >= 4.5 ? 'is-green' : 'is-amber'}`}>
            <Moon size={10} /> {wcagLabel(darkRatio)}
          </span>
        </div>
        <div className="ac-bar-right">
          <button type="button" className="ac-btn" onClick={handleResetAll}>
            <RotateCcw size={12} /> Reset
          </button>
          <button type="button" className="ac-btn is-primary" onClick={handleSave} disabled={saving}>
            {saving ? (
              <><Loader2 size={12} className="spin" /> Saving…</>
            ) : savedState ? (
              <><CheckCircle2 size={12} /> {savedState === 'cloud' ? 'Published' : 'Saved locally'}</>
            ) : (
              <><Save size={12} /> Publish Palette</>
            )}
          </button>
        </div>
      </div>

      <section className="ac-card">
        <div className="ac-card-head">
          <span className="ac-card-title">
            <Sparkles size={13} style={{ color: '#EC4899' }} aria-hidden="true" />
            Preset Palettes
          </span>
          <span className="ac-card-meta">Safe accent preview</span>
        </div>
        <div className="ac-card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: 8 }}>
            {PRESETS.map((p) => {
              const active = activePreset === p.name;
              return (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => handlePreset(p)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 6,
                    padding: '10px 12px',
                    borderRadius: 9,
                    background: 'var(--pcms-panel-2)',
                    border: `1px solid ${active ? 'var(--pcms-accent, #6366f1)' : 'var(--pcms-line)'}`,
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', gap: 3 }}>
                      {Object.values(p.vars).slice(0, 4).map((c, i) => (
                        <span key={i} style={{ width: 13, height: 13, borderRadius: 4, background: c, border: '1px solid rgba(128,128,128,0.28)' }} />
                      ))}
                    </div>
                    {active && <CheckCircle2 size={12} color="var(--pcms-accent, #6366f1)" />}
                  </div>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--pcms-text)' }}>{p.name}</div>
                    <div style={{ fontSize: 10.5, color: 'var(--pcms-muted)' }}>{p.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="ac-card">
        <div className="ac-card-head">
          <span className="ac-card-title">
            <Palette size={13} style={{ color: '#6366F1' }} aria-hidden="true" />
            Color Tokens
          </span>
          <span className="ac-card-meta">Primary accent persists to Supabase</span>
        </div>
        <div className="ac-card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 8 }}>
            {COLOR_VARS.map((cv) => (
              <div
                key={cv.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 10px',
                  borderRadius: 8,
                  background: 'var(--pcms-panel-2)',
                  border: '1px solid var(--pcms-line)',
                }}
              >
                <label style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', flex: 1, minWidth: 0 }}>
                  <span style={{ position: 'relative', width: 24, height: 24, flexShrink: 0 }}>
                    <span style={{ display: 'block', width: 24, height: 24, borderRadius: 6, background: colors[cv.key], border: '1px solid rgba(128,128,128,0.32)' }} />
                    <input
                      type="color"
                      value={colors[cv.key]}
                      onChange={(e) => handleColorChange(cv.key, e.target.value)}
                      style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer' }}
                    />
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--pcms-text)' }}>{cv.label}</span>
                    <span className="ac-mono" style={{ display: 'block', fontSize: 10, color: 'var(--pcms-muted)' }}>{colors[cv.key]}</span>
                  </span>
                </label>
                <button
                  type="button"
                  className="ac-icon-btn"
                  style={{ width: 24, height: 24, border: 'none', background: 'transparent' }}
                  onClick={() => handleReset(cv.key, cv.default)}
                  title="Reset token"
                  aria-label={`Reset ${cv.label}`}
                >
                  <RotateCcw size={11.5} />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="ac-grid-2">
        <section className="ac-card">
          <div className="ac-card-head">
            <span className="ac-card-title">
              <Type size={13} style={{ color: '#10B981' }} aria-hidden="true" />
              Typography
            </span>
          </div>
          <div className="ac-card-body">
            <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 11, fontWeight: 600, color: 'var(--pcms-muted)' }}>
              Font Family
              <select value={font} onChange={(e) => setFont(e.target.value)} className="pcms-select" style={{ width: '100%' }}>
                {FONTS.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--pcms-muted)' }}>Heading Weight</span>
              <div className="ac-seg" style={{ width: '100%' }}>
                {['600', '700', '800'].map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`ac-seg-btn${headingWeight === w ? ' is-active' : ''}`}
                    style={{ flex: 1, justifyContent: 'center', fontWeight: parseInt(w, 10) }}
                    onClick={() => setHeadingWeight(w)}
                  >
                    {w}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="ac-card">
          <div className="ac-card-head">
            <span className="ac-card-title">
              <Layout size={13} style={{ color: '#F59E0B' }} aria-hidden="true" />
              Light &amp; Dark Specimen
            </span>
            <span className="ac-card-meta ac-mono">{borderRadius}px</span>
          </div>
          <div className="ac-card-body">
            <input
              type="range"
              min={4}
              max={24}
              value={borderRadius}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                setBorderRadius(v);
                applySafeRootAccent(null, v);
              }}
              style={{ width: '100%', accentColor: 'var(--pcms-accent, #6366f1)' }}
            />
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              {[
                { label: 'Light', bg: '#ffffff', text: '#0f172a', border: '#e2e8f0' },
                { label: 'Dark', bg: '#0f172a', text: '#f1f5f9', border: '#1e293b' },
              ].map((mode) => (
                <div
                  key={mode.label}
                  style={{
                    padding: '9px 10px',
                    borderRadius,
                    background: mode.bg,
                    border: `1px solid ${mode.border}`,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 5,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: mode.text, opacity: 0.55 }}>{mode.label}</span>
                    <span style={{ width: 8, height: 8, borderRadius: '50%', background: colors['--primary-blue'] }} />
                  </div>
                  <div style={{ fontSize: 12, fontWeight: parseInt(headingWeight, 10), color: mode.text, fontFamily: font }}>
                    SMS Analyzer
                  </div>
                  <span style={{ alignSelf: 'flex-start', padding: '2px 7px', borderRadius: Math.max(4, borderRadius / 2), background: colors['--primary-blue'], color: luminance(colors['--primary-blue']) > 0.55 ? '#0f172a' : '#ffffff', fontSize: 10, fontWeight: 600 }}>
                    View
                  </span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
