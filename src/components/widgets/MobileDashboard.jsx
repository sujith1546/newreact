import React from 'react';
import { Layers } from 'lucide-react';
import useRealtimeData from '../../hooks/useRealtimeData';
import HeroStats from './HeroStats';

const STACK_GROUPS = [
  {
    label: 'AI & ML Systems',
    items: ['Python', 'PyTorch', 'Gemini AI', 'ChromaDB', 'LangChain'],
  },
  {
    label: 'Full-Stack & Data',
    items: ['React 19', 'TypeScript', 'FastAPI', 'Supabase', 'PostgreSQL', 'Docker'],
  },
];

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
            height: 300,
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
          <div className="mcf-shimmer-line" style={{ width: '100%', height: 44 }} />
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

        .hd-static-stack {
          padding: 14px 16px 18px;
          display: flex;
          flex-direction: column;
          gap: 10px;
          background: var(--mob-surface-1, #ffffff);
        }

        .hd-stack-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .hd-section-title {
          font-size: 10.5px;
          font-weight: 700;
          letter-spacing: 0.08em;
          text-transform: uppercase;
          color: var(--mob-muted, #64748b);
          display: inline-flex;
          align-items: center;
          gap: 6px;
        }

        .hd-stack-rows {
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .hd-stack-group {
          display: flex;
          flex-direction: column;
          gap: 5px;
        }

        .hd-group-label {
          font-size: 10.5px;
          font-weight: 600;
          color: var(--mob-ink-2, #475569);
        }

        .hd-chip-wrap {
          display: flex;
          flex-wrap: wrap;
          gap: 6px;
        }

        .tech-pill {
          display: inline-flex;
          align-items: center;
          padding: 4px 10px;
          border-radius: var(--r-8, 8px);
          background: var(--mob-surface-2, #f1f4f9);
          border: 1px solid var(--mob-line, rgba(15, 23, 42, 0.09));
          font-size: 11.5px;
          font-weight: 600;
          color: var(--mob-ink, #0f172a);
          line-height: 1.3;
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

        {/* Static grouped tech stack strips (replaces GPU-draining continuous marquee) */}
        <div className="hd-static-stack">
          <div className="hd-stack-head">
            <span className="hd-section-title">
              <Layers size={12} style={{ color: 'var(--accent-primary, #2563eb)' }} aria-hidden="true" />
              Core Architecture Stack
            </span>
          </div>

          <div className="hd-stack-rows">
            {STACK_GROUPS.map((group) => (
              <div key={group.label} className="hd-stack-group">
                <span className="hd-group-label">{group.label}</span>
                <div className="hd-chip-wrap">
                  {group.items.map((tech) => (
                    <span key={tech} className="tech-pill">
                      {tech}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
