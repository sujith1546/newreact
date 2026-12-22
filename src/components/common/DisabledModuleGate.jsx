import React from 'react';
import { Lock } from 'lucide-react';
import { IconHome, IconMail } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import ErrorPage from '../error/ErrorPage';
import haptic from '../../lib/haptics';

export default function DisabledModuleGate({
  moduleId = 'section',
  moduleTitle = 'Section',
  moduleDescription = 'This section is currently hidden by the administrator.',
  onNavClick = null,
  compact = false,
}) {
  const navigate = useNavigate();

  const handleGoHome = () => {
    try {
      haptic.medium();
    } catch (_) {}
    if (typeof onNavClick === 'function') {
      onNavClick('home');
    } else {
      navigate('/home');
    }
  };

  const handleGoContact = () => {
    try {
      haptic.light();
    } catch (_) {}
    if (typeof onNavClick === 'function') {
      onNavClick('contact');
    } else {
      navigate('/contact');
    }
  };

  if (compact) {
    return (
      <div
        role="status"
        style={{
          width: '100%',
          padding: '16px',
          borderRadius: '12px',
          background: 'var(--mob-surface-1, var(--bg-secondary))',
          border: '1px solid var(--mob-line, var(--border-color))',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          boxSizing: 'border-box',
        }}
      >
        <div
          style={{
            width: '36px',
            height: '36px',
            borderRadius: '10px',
            background: 'transparent',
            border: '1px solid var(--mob-line-strong, var(--border-color))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            color: 'var(--text-primary)',
          }}
        >
          <Lock size={16} strokeWidth={2} />
        </div>
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--mob-ink, var(--text-primary))' }}>
            {moduleTitle} is hidden
          </div>
          <div style={{ fontSize: '12px', color: 'var(--mob-ink-2, var(--text-secondary))', marginTop: '2px' }}>
            {moduleDescription}
          </div>
        </div>
      </div>
    );
  }

  return (
    <ErrorPage
      fullscreen={false}
      variant="disabled"
      code={`unavailable · /${moduleId}`}
      title={`${moduleTitle} is hidden.`}
      text="This section is temporarily disabled by the portfolio administrator. Head back home or get in touch."
      primaryAction={{ label: 'Go home', icon: IconHome, onClick: handleGoHome }}
      secondaryAction={{ label: 'Get in touch', icon: IconMail, onClick: handleGoContact }}
    />
  );
}
