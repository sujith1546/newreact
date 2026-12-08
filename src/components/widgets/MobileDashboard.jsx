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

  const { data: settings } = useRealtimeData('site_settings', {
    single: true,
    filter: { column: 'id', value: 1 },
  });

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
