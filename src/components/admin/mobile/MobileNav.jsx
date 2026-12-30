import React, { useCallback } from 'react';
import { motion } from 'framer-motion';
import { Home, Inbox, Plus, Layers, SlidersHorizontal } from 'lucide-react';
import haptic from '../../../lib/haptics';

const NAV_TABS = [
  { key: 'home', Icon: Home, label: 'Home' },
  { key: 'inbox', Icon: Inbox, label: 'Inbox' },
  { key: 'content', Icon: Layers, label: 'Studio' },
  { key: 'system', Icon: SlidersHorizontal, label: 'System' },
];

export default function MobileNav({
  activeCategory,
  onSelectCategory,
  unreadMessagesCount = 0,
  isSpeedDialOpen = false,
  onToggleSpeedDial,
  hasPendingUpdate = false,
}) {
  const handleTabClick = useCallback((key) => {
    haptic.light();
    onSelectCategory(key);
  }, [onSelectCategory]);

  const renderTab = ({ key, Icon, label }) => {
    const isActive = activeCategory === key && !isSpeedDialOpen;
    const showUnread = key === 'inbox' && unreadMessagesCount > 0;

    return (
      <motion.button
        key={key}
        type="button"
        whileTap={{ scale: 0.92 }}
        onClick={() => handleTabClick(key)}
        className={`amx-dock-btn${isActive ? ' is-active' : ''}`}
        aria-current={isActive ? 'page' : undefined}
        aria-label={label}
      >
        {isActive && (
          <motion.span
            layoutId="adminMobileActiveDockPill"
            className="amx-dock-pill"
            transition={{ type: 'spring', stiffness: 460, damping: 32 }}
            aria-hidden="true"
          />
        )}
        <motion.span
          className="amx-dock-ico"
          animate={{ y: isActive ? -1 : 0, scale: isActive ? 1.06 : 1 }}
          transition={{ type: 'spring', stiffness: 460, damping: 28 }}
        >
          <Icon
            size={18}
            strokeWidth={isActive ? 2.3 : 1.85}
            color={isActive ? 'var(--pcms-accent, #6366f1)' : 'currentColor'}
            aria-hidden="true"
          />
          {showUnread && (
            <span className="am-nav-badge" style={{ top: -5, right: -9 }}>
              {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
            </span>
          )}
        </motion.span>
        <span className="amx-dock-lbl">{label}</span>
      </motion.button>
    );
  };

  return (
    <div style={{
      position: 'fixed',
      left: 0,
      right: 0,
      bottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
      zIndex: 90,
      display: 'flex',
      justifyContent: 'center',
      pointerEvents: 'none',
    }}>
      <nav
        className="amx-dock"
        role="navigation"
        aria-label="Admin mobile navigation"
        style={{ pointerEvents: 'auto' }}
      >
        {NAV_TABS.slice(0, 2).map(renderTab)}

        <motion.button
          type="button"
          whileTap={{ scale: 0.9 }}
          className="amx-fab-btn"
          onClick={() => {
            haptic.medium();
            onToggleSpeedDial?.();
          }}
          aria-label={isSpeedDialOpen ? 'Close quick actions' : 'Quick actions'}
          aria-expanded={isSpeedDialOpen}
        >
          <motion.span
            className={`amx-fab-disc${isSpeedDialOpen ? ' is-open' : ''}`}
            animate={{ rotate: isSpeedDialOpen ? 135 : 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 22 }}
          >
            <Plus size={20} strokeWidth={2.4} aria-hidden="true" />
            {hasPendingUpdate && !isSpeedDialOpen && (
              <span
                className="amx-pulse-dot"
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  width: 9,
                  height: 9,
                  border: '2px solid var(--pcms-panel)',
                }}
              />
            )}
          </motion.span>
        </motion.button>

        {NAV_TABS.slice(2).map(renderTab)}
      </nav>
    </div>
  );
}
