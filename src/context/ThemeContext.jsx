import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { flushSync } from 'react-dom';
import { subscribeToRealtimeSync } from '../lib/broadcastSyncEngine';
import { prefetchTable, subscribeTableRealtime } from '../hooks/useRealtimeData';

const ThemeContext = createContext();

const THEME_COLORS = {
  blue:    '#3B82F6',
  indigo:  '#6366F1',
  emerald: '#10B981',
  cyan:    '#06B6D4',
  rose:    '#EC4899',
  amber:   '#F59E0B',
  purple:  '#8B5CF6',
  violet:  '#8B5CF6',
  orange:  '#F97316',
  teal:    '#14B8A6',
};

const THEME_FONTS = {
  modern: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
  developer: "'Fira Code', 'SFMono-Regular', Consolas, monospace",
  classic: "'Playfair Display', 'Merriweather', Georgia, serif"
};

export const PRESETS = {
  'Presentation mode': { theme: 'light', fontFamily: 'modern', uiAudio: false, accentColor: 'blue' },
  'Night browsing':    { theme: 'dark',  fontFamily: 'modern', uiAudio: true,  accentColor: 'purple' },
  'Retro Terminal':    { theme: 'dark',  fontFamily: 'developer', uiAudio: true,  accentColor: 'emerald' }
};

const safeStorage = {
  getItem: (key) => {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  },
  setItem: (key, val) => {
    try {
      localStorage.setItem(key, val);
    } catch (e) {}
  },
  removeItem: (key) => {
    try {
      localStorage.removeItem(key);
    } catch (e) {}
  }
};

function resolveInitialTheme() {
  const isUserSet = safeStorage.getItem('theme_user_set') === 'true';
  const savedTheme = safeStorage.getItem('theme');
  if (isUserSet && (savedTheme === 'dark' || savedTheme === 'light')) {
    return savedTheme;
  }

  const defaultMode = safeStorage.getItem('pcms_dark_mode_default') || 'system';
  if (defaultMode === 'dark') return 'dark';
  if (defaultMode === 'light') return 'light';
  
  if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(resolveInitialTheme);
  const [hasUserOverride, setHasUserOverride] = useState(() => safeStorage.getItem('theme_user_set') === 'true');
  const [siteDefaultTheme, setSiteDefaultTheme] = useState(() => safeStorage.getItem('pcms_dark_mode_default') || 'system');
  const [accentColor, setAccentColor] = useState(() => safeStorage.getItem('accentColor') || 'blue');
  const [fontFamily, setFontFamily] = useState(() => safeStorage.getItem('fontFamily') || 'modern');
  const [layoutDensity, setLayoutDensity] = useState(() => safeStorage.getItem('layoutDensity') || 'comfortable');
  const [uiAudio, setUiAudio] = useState(() => safeStorage.getItem('uiAudio') !== 'false');
  const [glassIntensity, setGlassIntensity] = useState(() => safeStorage.getItem('glassIntensity') || 'medium');
  const [reduceMotion, setReduceMotion] = useState(() => safeStorage.getItem('reduceMotion') === 'true');
  const [highContrast, setHighContrast] = useState(() => safeStorage.getItem('highContrast') === 'true');
  const [aiVoice, setAiVoice] = useState(() => safeStorage.getItem('aiVoice') !== 'false');
  const [aiAutoNav, setAiAutoNav] = useState(() => safeStorage.getItem('aiAutoNav') !== 'false');
  const [aiResponseStyle, setAiResponseStyle] = useState(() => safeStorage.getItem('aiResponseStyle') || 'balanced');
  const [aiShowThoughts, setAiShowThoughts] = useState(() => safeStorage.getItem('aiShowThoughts') !== 'false');
  
  // Advanced AI Features
  const [aiContextRange, setAiContextRange] = useState(() => safeStorage.getItem('aiContextRange') || 'global');
  const [aiReasoningDepth, setAiReasoningDepth] = useState(() => safeStorage.getItem('aiReasoningDepth') || 'lightning');
  const [aiPersona, setAiPersona] = useState(() => safeStorage.getItem('aiPersona') || 'professional');
  const [aiTerminalMode, setAiTerminalMode] = useState(() => safeStorage.getItem('aiTerminalMode') === 'true');

  // Advanced Accessibility
  const [keyboardHud, setKeyboardHud] = useState(() => safeStorage.getItem('keyboardHud') === 'true');
  
  // Tier 1 & 3 Advanced settings
  const [notifyOnContact, setNotifyOnContact] = useState(
    () => {
      try {
        const val = safeStorage.getItem('notifyOnContact');
        return val ? JSON.parse(val) : true;
      } catch (e) {
        return true;
      }
    }
  );
  const [photoAccent, setPhotoAccent] = useState(
    () => safeStorage.getItem('photoAccent') || null
  );
  const [activePreset, setActivePreset] = useState(
    () => safeStorage.getItem('activePreset') || null
  );
  const [devMode, setDevMode] = useState(
    () => safeStorage.getItem('devMode') === 'true'
  );
  const [showStateInspector, setShowStateInspector] = useState(false);
  const [flags, setFlags] = useState(() => {
    try {
      const raw = safeStorage.getItem('devFlags');
      return raw ? JSON.parse(raw) : {
        showFPSCounter: false,
        verboseConsoleLogs: false,
        experimentalChatbotUI: false,
      };
    } catch {
      return {
        showFPSCounter: false,
        verboseConsoleLogs: false,
        experimentalChatbotUI: false,
      };
    }
  });

  // Accent Colors dictionary matching all options
  const colors = THEME_COLORS;
  const fonts = THEME_FONTS;

  // Sound Engine
  const playSound = () => {
    if (!uiAudio) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new (window._uiAudioCtx || AudioCtx)();
        window._uiAudioCtx = ctx;
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(600, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 0.04);
        gain.gain.setValueAtTime(0.06, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.04);
      } else {
        const audio = new Audio("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQQAAAD//wIA");
        audio.volume = 0.2;
        audio.play().catch(() => {});
      }
    } catch(e) {}
  };

  const applyDefaultMode = (mode, forceImmediate = false) => {
    if (!mode) return;
    setSiteDefaultTheme(mode);
    safeStorage.setItem('pcms_dark_mode_default', mode);
    
    let resolved = 'light';
    if (mode === 'dark') resolved = 'dark';
    else if (mode === 'light') resolved = 'light';
    else if (mode === 'system') {
      resolved = (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light';
    }

    if (forceImmediate) {
      setTheme(resolved);
      document.documentElement.setAttribute('data-theme', resolved);
      safeStorage.setItem('theme', resolved);
    } else {
      const isUserSet = safeStorage.getItem('theme_user_set') === 'true';
      if (!isUserSet) {
        setTheme(resolved);
        document.documentElement.setAttribute('data-theme', resolved);
        safeStorage.setItem('theme', resolved);
      }
    }
  };

  // Follow OS system preference in 'system' mode when visitor has not manually toggled
  useEffect(() => {
    if (hasUserOverride || siteDefaultTheme !== 'system') return;
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleOsChange = (e) => {
      const isUserSet = safeStorage.getItem('theme_user_set') === 'true';
      if (!isUserSet) {
        const newTheme = e.matches ? 'dark' : 'light';
        setTheme(newTheme);
        document.documentElement.setAttribute('data-theme', newTheme);
      }
    };
    mediaQuery.addEventListener('change', handleOsChange);
    return () => mediaQuery.removeEventListener('change', handleOsChange);
  }, [hasUserOverride, siteDefaultTheme]);

  // Real-time synchronization for site branding, accent colors, and default visitor theme
  useEffect(() => {
    let isMounted = true;

    // 1. Initial DB fetch using shared cache/prefetch to sync active branding & default visitor theme
    async function syncInitialBranding() {
      try {
        const res = await prefetchTable('site_settings', {
          single: true,
          filter: { column: 'id', value: 1 },
          revalidate: false,
        });
        const data = res?.data;

        if (isMounted && data) {
          if (data.dark_mode_default) {
            applyDefaultMode(data.dark_mode_default);
          }
          const activeColor = data.custom_accent_hex || data.accent_color;
          if (activeColor) {
            setAccentColor(activeColor);
            safeStorage.setItem('accentColor', activeColor);
          }
        }
      } catch (_) {}
    }
    syncInitialBranding();

    // 2. Cross-tab BroadcastChannel real-time sync (sub-millisecond instant update)
    const unsubscribeBroadcast = subscribeToRealtimeSync((syncMsg) => {
      if (syncMsg?.table === 'site_settings' && syncMsg.payload) {
        if (syncMsg.payload.dark_mode_default) {
          applyDefaultMode(syncMsg.payload.dark_mode_default);
        }
        const newColor = syncMsg.payload.custom_accent_hex || syncMsg.payload.accent_color;
        if (newColor) {
          setAccentColor(newColor);
          safeStorage.setItem('accentColor', newColor);
          const hex = colors[newColor] || newColor;
          document.documentElement.style.setProperty('--primary-blue', hex);
          document.documentElement.style.setProperty('--pcms-accent', hex);
        }
      }
    });

    // 3. Shared Supabase Realtime subscriber for site_settings
    const unsubscribeRealtime = subscribeTableRealtime('site_settings', (payload) => {
      if (payload?.new) {
        if (payload.new.dark_mode_default) {
          applyDefaultMode(payload.new.dark_mode_default);
        }
        const newColor = payload.new.custom_accent_hex || payload.new.accent_color;
        if (newColor) {
          setAccentColor(newColor);
          safeStorage.setItem('accentColor', newColor);
          const hex = colors[newColor] || newColor;
          document.documentElement.style.setProperty('--primary-blue', hex);
          document.documentElement.style.setProperty('--pcms-accent', hex);
        }
      }
    });

    // 4. Same-tab and Window Custom Event listeners
    const handleCustomUpdate = (e) => {
      const detail = e?.detail;
      if (!detail) return;
      if (detail.table === 'site_settings') {
        if (detail.key === 'dark_mode_default') {
          applyDefaultMode(detail.value);
        } else if (detail.key === 'accent_color' || detail.key === 'custom_accent_hex') {
          const val = detail.value;
          if (val) {
            setAccentColor(val);
            safeStorage.setItem('accentColor', val);
            const hex = colors[val] || val;
            document.documentElement.style.setProperty('--primary-blue', hex);
            document.documentElement.style.setProperty('--pcms-accent', hex);
          }
        } else if (detail.payload) {
          if (detail.payload.dark_mode_default) {
            applyDefaultMode(detail.payload.dark_mode_default);
          }
          const newColor = detail.payload.custom_accent_hex || detail.payload.accent_color;
          if (newColor) {
            setAccentColor(newColor);
            safeStorage.setItem('accentColor', newColor);
            const hex = colors[newColor] || newColor;
            document.documentElement.style.setProperty('--primary-blue', hex);
            document.documentElement.style.setProperty('--pcms-accent', hex);
          }
        }
      }
    };

    const handleAccentDirect = (e) => {
      const color = e?.detail?.accentColor || e?.detail?.color;
      if (color) {
        setAccentColor(color);
        safeStorage.setItem('accentColor', color);
        const hex = colors[color] || color;
        document.documentElement.style.setProperty('--primary-blue', hex);
        document.documentElement.style.setProperty('--pcms-accent', hex);
      }
    };

    // 5. Cross-tab localStorage native event listener
    const handleStorageChange = (e) => {
      if (e.key === 'pcms_dark_mode_default') {
        if (e.newValue) applyDefaultMode(e.newValue);
      }
      if (e.key === 'accentColor' || e.key === 'accent_color') {
        if (e.newValue) {
          setAccentColor(e.newValue);
          const hex = colors[e.newValue] || e.newValue;
          document.documentElement.style.setProperty('--primary-blue', hex);
          document.documentElement.style.setProperty('--pcms-accent', hex);
        }
      }
    };

    window.addEventListener('pcms_data_updated', handleCustomUpdate);
    window.addEventListener('pcms_accent_changed', handleAccentDirect);
    window.addEventListener('storage', handleStorageChange);

    return () => {
      isMounted = false;
      if (typeof unsubscribeBroadcast === 'function') unsubscribeBroadcast();
      unsubscribeRealtime();
      window.removeEventListener('pcms_data_updated', handleCustomUpdate);
      window.removeEventListener('pcms_accent_changed', handleAccentDirect);
      window.removeEventListener('storage', handleStorageChange);
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    
    // Check if the current accentColor is in the default dict or is a custom hex
    const hexColor = colors[accentColor] || accentColor || '#6366F1';
    root.style.setProperty('--primary-blue', hexColor);
    root.style.setProperty('--accent-blue', hexColor);
    root.style.setProperty('--pcms-accent', hexColor);
    root.style.setProperty('--accent-color', hexColor);
    root.style.setProperty('--app-font', fonts[fontFamily]);
    
    // Apply CSS variables for glass intensity and contrast
    const blurMap = { light: '4px', medium: '12px', heavy: '24px' };
    const cardBlurMap = { light: '8px', medium: '16px', heavy: '32px' };
    const backdropOpacityMap = { light: '0.25', medium: '0.45', heavy: '0.7' };

    root.style.setProperty('--glass-blur', blurMap[glassIntensity] || '12px');
    root.style.setProperty('--modal-backdrop-blur', blurMap[glassIntensity] || '12px');
    root.style.setProperty('--modal-card-blur', cardBlurMap[glassIntensity] || '16px');
    root.style.setProperty('--modal-backdrop-opacity', backdropOpacityMap[glassIntensity] || '0.45');
    root.setAttribute('data-glass', glassIntensity || 'medium');

    if (highContrast) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }

    if (reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
    
    // Apply CSS variables for layout density
    root.setAttribute('data-density', layoutDensity);
    
    // Apply accessibility flags
    if (keyboardHud) root.setAttribute('data-hud', 'true');
    else root.removeAttribute('data-hud');
    
    root.style.setProperty('--app-font', fonts[fontFamily]);
    
    // Save preferences
    safeStorage.setItem('theme', theme);
    safeStorage.setItem('accentColor', accentColor);
    safeStorage.setItem('fontFamily', fontFamily);
    safeStorage.setItem('layoutDensity', layoutDensity);
    safeStorage.setItem('uiAudio', uiAudio);
    safeStorage.setItem('glassIntensity', glassIntensity);
    safeStorage.setItem('reduceMotion', String(reduceMotion));
    safeStorage.setItem('highContrast', String(highContrast));
    safeStorage.setItem('aiVoice', String(aiVoice));
    safeStorage.setItem('aiAutoNav', String(aiAutoNav));
    safeStorage.setItem('aiResponseStyle', aiResponseStyle);
    safeStorage.setItem('aiShowThoughts', String(aiShowThoughts));
    safeStorage.setItem('aiContextRange', aiContextRange);
    safeStorage.setItem('aiReasoningDepth', aiReasoningDepth);
    safeStorage.setItem('aiPersona', aiPersona);
    safeStorage.setItem('aiTerminalMode', String(aiTerminalMode));
    safeStorage.setItem('keyboardHud', String(keyboardHud));
    safeStorage.setItem('notifyOnContact', JSON.stringify(notifyOnContact));
    if (photoAccent) safeStorage.setItem('photoAccent', photoAccent);
    safeStorage.setItem('activePreset', activePreset || '');
    safeStorage.setItem('devMode', String(devMode));
    safeStorage.setItem('devFlags', JSON.stringify(flags));
  }, [theme, accentColor, fontFamily, layoutDensity, uiAudio, glassIntensity, reduceMotion, highContrast, aiVoice, aiAutoNav, aiResponseStyle, aiShowThoughts, aiContextRange, aiReasoningDepth, aiPersona, aiTerminalMode, keyboardHud, notifyOnContact, photoAccent, activePreset, devMode, flags]);

  const toggleTheme = (e) => {
    setHasUserOverride(true);
    safeStorage.setItem('theme_user_set', 'true');
    const isDark = theme === 'dark';
    const nextTheme = isDark ? 'light' : 'dark';

    // Determine coordinate of toggle animation (locked to Dynamic Island on desktop)
    let x = window.innerWidth / 2;
    let y = window.innerHeight / 2;
    
    const isDesktop = window.innerWidth >= 768;

    if (isDesktop) {
      const dynamicIsland = document.getElementById('dynamic-island-container');
      if (dynamicIsland) {
        const rect = dynamicIsland.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      } else {
        x = window.innerWidth / 2;
        y = 28;
      }
    } else if (e && typeof e.clientX === 'number' && (e.clientX !== 0 || e.clientY !== 0)) {
      x = e.clientX;
      y = e.clientY;
    } else {
      const btn = document.getElementById('darkModeToggle') || document.querySelector('.theme-toggle-pill');
      if (btn) {
        const rect = btn.getBoundingClientRect();
        x = rect.left + rect.width / 2;
        y = rect.top + rect.height / 2;
      }
    }

    const endRadius = Math.hypot(
      Math.max(x, window.innerWidth - x),
      Math.max(y, window.innerHeight - y)
    );

    const skipClipTransition =
      typeof window !== 'undefined' &&
      (window.innerWidth <= 900 ||
        reduceMotion ||
        document.documentElement.dataset.tier === 'low');

    if (!document.startViewTransition || skipClipTransition) {
      setTheme(nextTheme);
      document.documentElement.setAttribute('data-theme', nextTheme);
      return;
    }

    const transition = document.startViewTransition(() => {
      flushSync(() => {
        setTheme(nextTheme);
      });
      document.documentElement.setAttribute('data-theme', nextTheme);
    });

    transition.ready.then(() => {
      document.documentElement.animate(
        {
          clipPath: [
            `circle(0px at ${x}px ${y}px)`,
            `circle(${endRadius}px at ${x}px ${y}px)`
          ]
        },
        {
          duration: 500,
          easing: 'ease-in-out',
          pseudoElement: '::view-transition-new(root)'
        }
      );
    });
  };

  // Serialization helpers
  const getAllPrefs = () => ({
    theme,
    accentColor,
    fontFamily,
    uiAudio,
    pageTransition,
    notifyOnContact,
    photoAccent,
    devMode,
    flags
  });

  const applyAllPrefs = (obj) => {
    if (!obj || typeof obj !== 'object') return;
    if ('theme' in obj) setTheme(obj.theme);
    if ('accentColor' in obj) setAccentColor(obj.accentColor);
    if ('fontFamily' in obj) setFontFamily(obj.fontFamily);
    if ('layoutDensity' in obj) setLayoutDensity(obj.layoutDensity);
    if ('uiAudio' in obj) setUiAudio(obj.uiAudio);
    if ('keyboardHud' in obj) setKeyboardHud(obj.keyboardHud);
    if ('notifyOnContact' in obj) setNotifyOnContact(obj.notifyOnContact);
    if ('photoAccent' in obj) setPhotoAccent(obj.photoAccent);
    if ('devMode' in obj) setDevMode(obj.devMode);
    if ('flags' in obj) setFlags(obj.flags);
  };

  const applyPreset = (name) => {
    const preset = PRESETS[name];
    if (!preset) return;
    setTheme(preset.theme);
    setFontFamily(preset.fontFamily);
    setUiAudio(preset.uiAudio);
    setAccentColor(preset.accentColor);
    setActivePreset(name);
  };

  const value = useMemo(() => ({
    theme, setTheme, toggleTheme,
    siteDefaultTheme, applyDefaultMode,
    accentColor, setAccentColor,
    fontFamily, setFontFamily,
    layoutDensity, setLayoutDensity,
    uiAudio, setUiAudio,
    glassIntensity, setGlassIntensity,
    reduceMotion, setReduceMotion,
    highContrast, setHighContrast,
    aiVoice, setAiVoice,
    aiAutoNav, setAiAutoNav,
    aiResponseStyle, setAiResponseStyle,
    aiShowThoughts, setAiShowThoughts,
    aiContextRange, setAiContextRange,
    aiReasoningDepth, setAiReasoningDepth,
    aiPersona, setAiPersona,
    aiTerminalMode, setAiTerminalMode,
    keyboardHud, setKeyboardHud,
    playSound,
    notifyOnContact, setNotifyOnContact,
    photoAccent, setPhotoAccent,
    activePreset, setActivePreset,
    devMode, setDevMode,
    showStateInspector, setShowStateInspector,
    flags, setFlags,
    getAllPrefs, applyAllPrefs,
    applyPreset
  }), [
    theme, siteDefaultTheme, accentColor, fontFamily, layoutDensity,
    uiAudio, glassIntensity, reduceMotion, highContrast, aiVoice,
    aiAutoNav, aiResponseStyle, aiShowThoughts, aiContextRange,
    aiReasoningDepth, aiPersona, aiTerminalMode, keyboardHud,
    notifyOnContact, photoAccent, activePreset, devMode,
    showStateInspector, flags
  ]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}
