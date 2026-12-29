import React, { useCallback } from 'react';
import { motion } from 'framer-motion';
import { Home, Inbox, Plus, Briefcase, Settings } from 'lucide-react';
import haptic from '../../../lib/haptics';

const NAV_TABS = [
  { key: 'home', Icon: Home, label: 'Home' },
  { key: 'inbox', Icon: Inbox, label: 'Inbox' },
  { key: 'content', Icon: Briefcase, label: 'Content' },
  { key: 'system', Icon: Settings, label: 'System' },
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
      <button
        key={key}
        type="button"
        onClick={() => handleTabClick(key)}
        className={`am-nav-btn${isActive ? ' is-active' : ''}`}
        aria-current={isActive ? 'page' : undefined}
        aria-label={label}
      >
        {isActive && (
          <motion.span
            layoutId="adminMobileActiveTabPill"
            className="am-nav-active-bg"
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            aria-hidden="true"
          />
        )}
        <span className="am-nav-ico">
          <Icon size={17.5} strokeWidth={isActive ? 2.2 : 1.85} aria-hidden="true" />
          {showUnread && (
            <span className="am-nav-badge">
              {unreadMessagesCount > 99 ? '99+' : unreadMessagesCount}
            </span>
          )}
        </span>
        <span className="am-nav-lbl">{label}</span>
      </button>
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
        className="am-nav"
        role="navigation"
        aria-label="Admin mobile navigation"
        style={{ pointerEvents: 'auto' }}
      >
        {NAV_TABS.slice(0, 2).map(renderTab)}

        <button
          type="button"
          className="am-create-btn"
          onClick={() => {
            haptic.medium();
            onToggleSpeedDial?.();
          }}
          aria-label={isSpeedDialOpen ? 'Close quick actions' : 'Quick actions'}
          aria-expanded={isSpeedDialOpen}
        >
          <motion.span
            className={`am-create-disc${isSpeedDialOpen ? ' is-open' : ''}`}
            animate={{ rotate: isSpeedDialOpen ? 45 : 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 24 }}
          >
            <Plus size={18} strokeWidth={2.3} aria-hidden="true" />
            {hasPendingUpdate && !isSpeedDialOpen && (
              <span
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  top: 1,
                  right: 1,
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: '#10b981',
                  border: '1.5px solid var(--pcms-panel)',
                }}
              />
            )}
          </motion.span>
        </button>

        {NAV_TABS.slice(2).map(renderTab)}
      </nav>
    </div>
  );
}
