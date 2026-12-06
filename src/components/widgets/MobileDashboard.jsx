import React from 'react';
import useRealtimeData from '../../hooks/useRealtimeData';
import HeroStats from './HeroStats';
import CoreArchitectureStack from '../mobile/CoreArchitectureStack';

export default function MobileDashboard({ onNavClick }) {
  const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 5) return 'Late night';
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  };

  const { data: settings, loading } = useRealtimeData('site_settings', {
    single: true,
    filter: { column: 'id', value: 1 },
  });

  if (loading && !settings) {
    return (
      <div className="hd-root" aria-busy="true" aria-label="Loading profile overview">
        <div
          style={{
            minHeight: 520,
            background: 'var(--mob-surface-1)',
            borderBottom: '1px solid var(--mob-line)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            gap: 12,
          }}
        >
          <div className="mcf-shimmer-line" style={{ width: '42%', height: 14 }} />
          <div className="mcf-shimmer-line" style={{ width: '78%', height: 32 }} />
          <div className="mcf-shimmer-line" style={{ width: '92%', height: 18 }} />
          <div className="mcf-shimmer-line" style={{ width: '100%', height: 48 }} />
          <div className="mcf-shimmer-line" style={{ width: '100%', height: 68 }} />
          <div className="mcf-shimmer-line" style={{ width: '100%', height: 44 }} />
          <div className="mcf-shimmer-line" style={{ width: '100%', height: 64, marginTop: 12 }} />
        </div>
      </div>
    );
  }

  return (
    <>
      <style>{`
        .hd-root {
          display: flex;
          flex-direction: column;
          width: 100%;
          box-sizing: border-box;
          background: var(--mob-surface-1, #ffffff);
        }
      `}</style>

      <div className="hd-root">
        <HeroStats
          name={settings?.owner_name || 'Sujith Thota'}
          role="Data Science & Full-Stack Engineer"
          location="VIT University, Vellore"
          greeting={getGreeting()}
          available={settings === null || settings.is_available_for_hire}
          avatarUrl="/IMG_0322.jpg"
          cgpa="8.7"
          certifications="15+"
          apps="5+"
          status="Open"
          onNavClick={onNavClick}
        />

        <CoreArchitectureStack onSelectSection={onNavClick} />
      </div>
    </>
  );
}
