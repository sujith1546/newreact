import React from 'react';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import haptic from '../../lib/haptics';
import './DarkModeToggle.css';

/**
 * Accessible segmented theme switch (`role="switch"`) with exact grid-centered
 * sun/moon slots and percentage-locked thumb glide across desktop and mobile headers.
 */
export default function DarkModeToggle() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  const handleToggle = (e) => {
    haptic.light();
    toggleTheme(e);
  };

  return (
    <button
      type="button"
      id="darkModeToggle"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      className={`theme-toggle-pill${isDark ? ' is-dark' : ''}`}
      onClick={handleToggle}
    >
      <span className="theme-toggle-thumb" aria-hidden="true" />
      <span className="theme-toggle-slot theme-toggle-slot--sun" aria-hidden="true">
        <Sun size={13} strokeWidth={2.25} fill="currentColor" fillOpacity={isDark ? 0 : 0.22} />
      </span>
      <span className="theme-toggle-slot theme-toggle-slot--moon" aria-hidden="true">
        <Moon size={13} strokeWidth={2.25} fill="currentColor" fillOpacity={isDark ? 0.28 : 0} />
      </span>
    </button>
  );
}
