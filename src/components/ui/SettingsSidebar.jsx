import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Palette,
  Sparkles,
  Eye,
  Code2,
  X,
  Sun,
  Moon,
  Monitor,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useReducedMotion } from '../../styles/motion';
import './SettingsSidebar.css';

/* ─── Existing Accent Palette (all 9 preserved) ───────────── */
const ACCENTS = [
  { key: 'blue',    hex: '#3B82F6', label: 'Blue'    },
  { key: 'indigo',  hex: '#6366F1', label: 'Indigo'  },
  { key: 'emerald', hex: '#10B981', label: 'Emerald' },
  { key: 'cyan',    hex: '#06B6D4', label: 'Cyan'    },
  { key: 'rose',    hex: '#EC4899', label: 'Rose'    },
  { key: 'amber',   hex: '#F59E0B', label: 'Amber'   },
  { key: 'purple',  hex: '#8B5CF6', label: 'Purple'  },
  { key: 'orange',  hex: '#F97316', label: 'Orange'  },
  { key: 'teal',    hex: '#14B8A6', label: 'Teal'    },
];

const GLASS_LEVELS = [
  { id: 'light',  label: 'Light'  },
  { id: 'medium', label: 'Medium' },
  { id: 'heavy',  label: 'Heavy'  },
];

const TABS = [
  { id: 'appearance', title: 'Appearance', tip: 'Look',   icon: Palette  },
  { id: 'ai',         title: 'AI',         tip: 'AI',     icon: Sparkles },
  { id: 'access',     title: 'Access',     tip: 'Access', icon: Eye      },
  { id: 'system',     title: 'System',     tip: 'System', icon: Code2    },
];

const TAB_STORAGE_KEY = 'prefs_active_tab';

const CloudCheckIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M6.5 19h11a4 4 0 0 0 .9-7.9A5.5 5.5 0 0 0 7.7 9.4 3.5 3.5 0 0 0 6.5 19Z" />
    <path d="m9.5 14 1.8 1.8 3.5-3.6" />
  </svg>
);

function ToggleSwitch({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`prefs-switch${checked ? ' is-checked' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="prefs-switch-thumb" aria-hidden="true" />
    </button>
  );
}

function SettingRow({ label, sublabel, wrap = false, children }) {
  return (
    <div className={`prefs-row${wrap ? ' prefs-row--wrap' : ''}`}>
      <div className="prefs-row-label-wrap">
        <div className="prefs-row-label">{label}</div>
        {sublabel && <div className="prefs-row-sub">{sublabel}</div>}
      </div>
      <div className="prefs-row-control">{children}</div>
    </div>
  );
}

export default function SettingsSidebar() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState(() => {
    try {
      const saved = localStorage.getItem(TAB_STORAGE_KEY);
      return TABS.some((t) => t.id === saved) ? saved : 'appearance';
    } catch {
      return 'appearance';
    }
  });
  const [saveState, setSaveState] = useState('saved'); // 'saved' | 'saving'
  const [chatCleared, setChatCleared] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [confirmFactory, setConfirmFactory] = useState(false);

  const triggerElRef = useRef(null);
  const railRefs = useRef([]);
  const saveTimerRef = useRef(null);
  const resetTimerRef = useRef(null);
  const factoryTimerRef = useRef(null);
  const reduced = useReducedMotion();

  const {
    theme,
    setTheme,
    toggleTheme,
    siteDefaultTheme,
    accentColor,
    setAccentColor,
    glassIntensity,
    setGlassIntensity,
    reduceMotion,
    setReduceMotion,
    layoutDensity,
    setLayoutDensity,
    highContrast,
    setHighContrast,
    aiAutoNav,
    setAiAutoNav,
    aiShowThoughts,
    setAiShowThoughts,
    aiVoice,
    setAiVoice,
    devMode,
    setDevMode,
  } = useTheme();
  const auth = useAuth();
  const canUseDevInspector = Boolean(import.meta.env.DEV || auth?.session || auth?.user);

  const currentAccent =
    ACCENTS.find((a) => a.key === accentColor || a.hex.toLowerCase() === accentColor?.toLowerCase())?.hex ??
    (accentColor?.startsWith('#') ? accentColor : '#3B82F6');

  const isFollowingSystem = (() => {
    try {
      return localStorage.getItem('theme_user_set') !== 'true' && siteDefaultTheme === 'system';
    } catch {
      return false;
    }
  })();

  const activeThemeMode = isFollowingSystem ? 'system' : theme;
  const activeTabMeta = TABS.find((t) => t.id === activeTab) || TABS[0];

  /* ── Pulse "Saving..." briefly on change ── */
  const markSaving = useCallback(() => {
    setSaveState('saving');
    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => setSaveState('saved'), 450);
  }, []);

  /* ── Open event listener (captures trigger for focus return) ── */
  useEffect(() => {
    const handleOpen = () => {
      if (document.activeElement instanceof HTMLElement) {
        triggerElRef.current = document.activeElement;
      }
      setIsOpen(true);
    };
    window.addEventListener('open-all-settings', handleOpen);
    const handleViewportSwitch = () => setIsOpen(false);
    window.addEventListener('viewport-mode-switching', handleViewportSwitch);
    return () => {
      window.removeEventListener('open-all-settings', handleOpen);
      window.removeEventListener('viewport-mode-switching', handleViewportSwitch);
    };
  }, []);

  /* ── Persist last opened section ── */
  useEffect(() => {
    try {
      localStorage.setItem(TAB_STORAGE_KEY, activeTab);
    } catch {
      /* ignore storage errors */
    }
    setConfirmReset(false);
    setConfirmFactory(false);
  }, [activeTab]);

  useEffect(() => {
    return () => {
      clearTimeout(saveTimerRef.current);
      clearTimeout(resetTimerRef.current);
      clearTimeout(factoryTimerRef.current);
    };
  }, []);

  /* ── Theme selector ── */
  const handleThemeSelect = (mode) => {
    if (mode === 'system') {
      try {
        localStorage.removeItem('theme_user_set');
      } catch {
        /* ignore */
      }
      const osDark =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-color-scheme: dark)').matches;
      const resolved = osDark ? 'dark' : 'light';
      setTheme(resolved);
      document.documentElement.setAttribute('data-theme', resolved);
      markSaving();
      return;
    }

    if (mode === 'light' && theme === 'dark') {
      toggleTheme();
    } else if (mode === 'dark' && theme === 'light') {
      toggleTheme();
    } else {
      try {
        localStorage.setItem('theme_user_set', 'true');
      } catch {
        /* ignore */
      }
    }
    markSaving();
  };

  /* ── Vertical Rail Keyboard Navigation (ArrowUp / ArrowDown) ── */
  const handleRailKeyDown = (e, index) => {
    let nextIdx = -1;
    if (e.key === 'ArrowDown') {
      nextIdx = (index + 1) % TABS.length;
    } else if (e.key === 'ArrowUp') {
      nextIdx = (index - 1 + TABS.length) % TABS.length;
    } else if (e.key === 'Home') {
      nextIdx = 0;
    } else if (e.key === 'End') {
      nextIdx = TABS.length - 1;
    }

    if (nextIdx !== -1) {
      e.preventDefault();
      setActiveTab(TABS[nextIdx].id);
      railRefs.current[nextIdx]?.focus();
    }
  };

  /* ── Actions ── */
  const handleClearChat = () => {
    window.dispatchEvent(new CustomEvent('clear-chat'));
    setChatCleared(true);
    markSaving();
    setTimeout(() => setChatCleared(false), 1800);
  };

  const handleFactoryReset = () => {
    if (!confirmFactory) {
      setConfirmFactory(true);
      clearTimeout(factoryTimerRef.current);
      factoryTimerRef.current = setTimeout(() => setConfirmFactory(false), 4000);
      return;
    }
    try {
      localStorage.clear();
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  const handleSectionReset = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = setTimeout(() => setConfirmReset(false), 4000);
      return;
    }

    setConfirmReset(false);
    clearTimeout(resetTimerRef.current);

    if (activeTab === 'appearance') {
      handleThemeSelect('system');
      setAccentColor('blue');
      setGlassIntensity('medium');
      setReduceMotion(false);
      setLayoutDensity('comfortable');
      markSaving();
    } else if (activeTab === 'ai') {
      setAiAutoNav(true);
      setAiShowThoughts(true);
      setAiVoice(true);
      markSaving();
    } else if (activeTab === 'access') {
      setHighContrast(false);
      setReduceMotion(false);
      markSaving();
    } else if (activeTab === 'system') {
      try {
        localStorage.clear();
      } catch {
        /* ignore */
      }
      window.location.reload();
    }
  };

  /* ── Section Content Views ── */
  const renderSection = () => {
    if (activeTab === 'appearance') {
      return (
        <>
          <SettingRow label="Theme">
            <div className="prefs-seg" role="radiogroup" aria-label="Theme mode">
              <button
                type="button"
                role="radio"
                aria-checked={activeThemeMode === 'light'}
                aria-label="Light theme"
                title="Light"
                className={`prefs-seg-btn prefs-seg-btn--icon${activeThemeMode === 'light' ? ' is-active' : ''}`}
                onClick={() => handleThemeSelect('light')}
              >
                <Sun size={14} />
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={activeThemeMode === 'dark'}
                aria-label="Dark theme"
                title="Dark"
                className={`prefs-seg-btn prefs-seg-btn--icon${activeThemeMode === 'dark' ? ' is-active' : ''}`}
                onClick={() => handleThemeSelect('dark')}
              >
                <Moon size={14} />
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={activeThemeMode === 'system'}
                aria-label="System theme"
                title="System"
                className={`prefs-seg-btn prefs-seg-btn--icon${activeThemeMode === 'system' ? ' is-active' : ''}`}
                onClick={() => handleThemeSelect('system')}
              >
                <Monitor size={14} />
              </button>
            </div>
          </SettingRow>

          <SettingRow label="Accent">
            <div className="prefs-swatches" role="radiogroup" aria-label="Accent color">
              {ACCENTS.map((acc) => {
                const active =
                  accentColor === acc.key ||
                  currentAccent.toLowerCase() === acc.hex.toLowerCase();
                return (
                  <button
                    key={acc.key}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={acc.label}
                    title={acc.label}
                    className={`prefs-swatch${active ? ' is-active' : ''}`}
                    style={{ '--swatch-hex': acc.hex }}
                    onClick={() => {
                      setAccentColor(acc.key);
                      markSaving();
                    }}
                  />
                );
              })}
            </div>
          </SettingRow>

          <SettingRow label="Blur">
            <div className="prefs-seg" role="radiogroup" aria-label="Glass blur intensity">
              {GLASS_LEVELS.map((lvl) => {
                const active = (glassIntensity || 'medium') === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`prefs-seg-btn${active ? ' is-active' : ''}`}
                    onClick={() => {
                      setGlassIntensity(lvl.id);
                      markSaving();
                    }}
                  >
                    {lvl.label}
                  </button>
                );
              })}
            </div>
          </SettingRow>

          <SettingRow label="Reduce motion">
            <ToggleSwitch
              checked={Boolean(reduceMotion)}
              label="Reduce motion"
              onChange={(v) => {
                setReduceMotion(v);
                markSaving();
              }}
            />
          </SettingRow>

          <SettingRow label="Compact layout">
            <ToggleSwitch
              checked={layoutDensity === 'compact'}
              label="Compact layout"
              onChange={(v) => {
                setLayoutDensity(v ? 'compact' : 'comfortable');
                markSaving();
              }}
            />
          </SettingRow>
        </>
      );
    }

    if (activeTab === 'ai') {
      return (
        <>
          <SettingRow label="Screen director" sublabel="Auto-scrolls during chat">
            <ToggleSwitch
              checked={Boolean(aiAutoNav)}
              label="Screen director"
              onChange={(v) => {
                setAiAutoNav(v);
                markSaving();
              }}
            />
          </SettingRow>

          <SettingRow label="Thought traces" sublabel="Show RAG search steps">
            <ToggleSwitch
              checked={Boolean(aiShowThoughts)}
              label="Thought traces"
              onChange={(v) => {
                setAiShowThoughts(v);
                markSaving();
              }}
            />
          </SettingRow>

          <SettingRow label="Voice readout" sublabel="Speak replies aloud">
            <ToggleSwitch
              checked={Boolean(aiVoice)}
              label="Voice readout"
              onChange={(v) => {
                setAiVoice(v);
                markSaving();
              }}
            />
          </SettingRow>

          <SettingRow label="Chat memory">
            <button
              type="button"
              className={`prefs-action-btn${chatCleared ? ' is-done' : ''}`}
              onClick={handleClearChat}
            >
              <Trash2 size={12} />
              <span>{chatCleared ? 'Cleared' : 'Clear'}</span>
            </button>
          </SettingRow>

          <SettingRow label="Engine">
            <span className="prefs-mono-note">Groq · LLaMA 3.3 · RAG</span>
          </SettingRow>
        </>
      );
    }

    if (activeTab === 'access') {
      return (
        <>
          <SettingRow label="High contrast" sublabel="Stronger ink & borders">
            <ToggleSwitch
              checked={Boolean(highContrast)}
              label="High contrast"
              onChange={(v) => {
                setHighContrast(v);
                markSaving();
              }}
            />
          </SettingRow>

          <SettingRow label="Reduce motion" sublabel="Minimize transitions">
            <ToggleSwitch
              checked={Boolean(reduceMotion)}
              label="Reduce motion"
              onChange={(v) => {
                setReduceMotion(v);
                markSaving();
              }}
            />
          </SettingRow>
        </>
      );
    }

    return (
      <>
        {canUseDevInspector && (
          <SettingRow label="Dev Mode" sublabel="Shift+click or long-press to copy UI specs">
            <ToggleSwitch
              checked={Boolean(devMode)}
              label="Dev Mode"
              onChange={(v) => {
                setDevMode(v);
                markSaving();
              }}
            />
          </SettingRow>
        )}

        <SettingRow label="Repository" sublabel="sujith1546/newreact">
          <a
            href="https://github.com/sujith1546/newreact"
            target="_blank"
            rel="noopener noreferrer"
            className="prefs-action-btn"
          >
            <span>Open</span>
            <ExternalLink size={12} />
          </a>
        </SettingRow>

        <SettingRow label="Factory reset" sublabel="Clear all saved preferences">
          <button
            type="button"
            className={`prefs-action-btn is-danger${confirmFactory ? ' is-confirming' : ''}`}
            onClick={handleFactoryReset}
          >
            {confirmFactory ? 'Confirm?' : 'Reset all'}
          </button>
        </SettingRow>
      </>
    );
  };

  const panelTransition = reduced
    ? { duration: 0.08 }
    : { duration: 0.25, ease: [0.16, 1, 0.3, 1] };

  return (
    <Dialog.Root
      open={isOpen}
      onOpenChange={(nextOpen) => {
        setIsOpen(nextOpen);
      }}
    >
      <AnimatePresence>
        {isOpen && (
          <Dialog.Portal forceMount>
            <div className="prefs-root" style={{ '--prefs-accent': currentAccent }}>
              <Dialog.Overlay forceMount asChild>
                <motion.div
                  className="prefs-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={panelTransition}
                />
              </Dialog.Overlay>

              <Dialog.Content
                forceMount
                asChild
                role="dialog"
                aria-modal="true"
                aria-labelledby="prefs-section-title"
                aria-describedby={undefined}
                onInteractOutside={(e) => {
                  if (e.target?.closest?.('[data-dev-inspector="true"]')) {
                    e.preventDefault();
                  }
                }}
                onFocusOutside={(e) => {
                  if (e.target?.closest?.('[data-dev-inspector="true"]')) {
                    e.preventDefault();
                  }
                }}
                onCloseAutoFocus={(e) => {
                  if (triggerElRef.current?.focus) {
                    e.preventDefault();
                    triggerElRef.current.focus();
                  }
                }}
              >
                <motion.aside
                  className="prefs-panel"
                  initial={reduced ? { opacity: 0 } : { x: '100%' }}
                  animate={reduced ? { opacity: 1 } : { x: 0 }}
                  exit={reduced ? { opacity: 0 } : { x: '100%' }}
                  transition={panelTransition}
                >
                  {/* 48px Vertical Icon Rail */}
                  <nav
                    className="prefs-rail"
                    role="tablist"
                    aria-label="Preferences sections"
                    aria-orientation="vertical"
                  >
                    {TABS.map((tab, idx) => {
                      const active = activeTab === tab.id;
                      const TabIcon = tab.icon;
                      return (
                        <button
                          key={tab.id}
                          ref={(el) => {
                            railRefs.current[idx] = el;
                          }}
                          type="button"
                          role="tab"
                          id={`prefs-tab-${tab.id}`}
                          aria-selected={active}
                          aria-controls={`prefs-tabpanel-${tab.id}`}
                          aria-label={tab.tip}
                          title={tab.tip}
                          tabIndex={active ? 0 : -1}
                          className={`prefs-rail-btn${active ? ' is-active' : ''}`}
                          onClick={() => setActiveTab(tab.id)}
                          onKeyDown={(e) => handleRailKeyDown(e, idx)}
                        >
                          <TabIcon size={17} strokeWidth={1.9} />
                        </button>
                      );
                    })}
                  </nav>

                  {/* Content Region */}
                  <div className="prefs-main">
                    <header className="prefs-header">
                      <Dialog.Title id="prefs-section-title" className="prefs-title">
                        {activeTabMeta.title}
                      </Dialog.Title>
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="prefs-close"
                          aria-label="Close preferences"
                        >
                          <X size={16} />
                        </button>
                      </Dialog.Close>
                    </header>

                    <div
                      className="prefs-body"
                      role="tabpanel"
                      id={`prefs-tabpanel-${activeTab}`}
                      aria-labelledby={`prefs-tab-${activeTab}`}
                    >
                      {renderSection()}
                    </div>

                    <footer className="prefs-footer">
                      <span
                        className={`prefs-save-status${saveState === 'saving' ? ' is-saving' : ''}`}
                        aria-live="polite"
                      >
                        <CloudCheckIcon />
                        <span>{saveState === 'saving' ? 'Saving...' : 'All changes saved'}</span>
                      </span>

                      <button
                        type="button"
                        className={`prefs-reset-btn${confirmReset ? ' is-confirming' : ''}`}
                        onClick={handleSectionReset}
                      >
                        {confirmReset ? 'Confirm?' : 'Reset'}
                      </button>
                    </footer>
                  </div>
                </motion.aside>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
