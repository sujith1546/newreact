import React from 'react';
import HeroCard from '../HeroCard/HeroCard';
import CoreArchitectureStack from '../mobile/CoreArchitectureStack';

export default function MobileDashboard({ onNavClick }) {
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
        <HeroCard
          photo="/avatar-sm.webp"
          resumeUrl="/resume.pdf"
          projectsId="projects"
          onAskAI={() => window.dispatchEvent(new CustomEvent('open-chatbot'))}
        />

        <CoreArchitectureStack onSelectSection={onNavClick} />
      </div>
    </>
  );
}
