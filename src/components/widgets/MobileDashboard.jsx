import React from 'react';
import useRealtimeData from '../../hooks/useRealtimeData';
import HeroStats from './HeroStats';
import CoreArchitectureStack from '../mobile/CoreArchitectureStack';

export default function MobileDashboard({ onNavClick }) {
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
          available={settings === null || settings.is_available_for_hire}
          avatarUrl="/IMG_0322.jpg"
          onNavClick={onNavClick}
        />

        <CoreArchitectureStack onSelectSection={onNavClick} />
      </div>
    </>
  );
}
