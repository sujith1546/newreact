import React, { useMemo, useState } from 'react';
import DottedMap from './DottedMap';
import haptic from '../../lib/haptics';
import './DottedMap.css';

const REMOTE_HUBS = [
  {
    id: 'india',
    label: 'India · IST',
    short: 'India',
    tz: 'IST',
    lat: 17.385,
    lng: 78.4867,
    size: 1.15,
    pillSide: 'left',
    headline: 'Primary Base & Relocation',
    note: 'Vellore / Hyderabad · Open to Bengaluru, Pune, Mumbai & Delhi NCR.',
  },
  {
    id: 'nyc',
    label: 'NYC · EST',
    short: 'NYC',
    tz: 'EST',
    lat: 40.7128,
    lng: -74.006,
    size: 0.95,
    pillSide: 'right',
    headline: 'US Remote Collaboration',
    note: 'Async daily handoffs plus flexible EST morning & evening syncs.',
  },
  {
    id: 'london',
    label: 'LDN · UTC',
    short: 'London',
    tz: 'UTC',
    lat: 51.5074,
    lng: -0.1278,
    size: 0.95,
    pillSide: 'right',
    headline: 'UK / EU Timezone Window',
    note: '4.5h–5.5h daily live overlap for product reviews and engineering pairing.',
  },
  {
    id: 'singapore',
    label: 'SGT · APAC',
    short: 'Singapore',
    tz: 'SGT',
    lat: 1.3521,
    lng: 103.8198,
    size: 0.95,
    pillSide: 'right',
    headline: 'APAC Overlap Window',
    note: '2.5h ahead of IST with full working-day real-time availability.',
  },
];

/**
 * Mobile pre-footer Global Reach & Timezone Coverage card backed by DottedMap SVG.
 */
export default function MobileReachMapCard() {
  const [activeId, setActiveId] = useState('india');

  const markers = useMemo(
    () =>
      REMOTE_HUBS.map((hub) => {
        const isActive = hub.id === activeId;
        return {
          ...hub,
          size: isActive ? 1.25 : 0.9,
          pulse: isActive,
          color: isActive ? '#FF6900' : '#64748b',
        };
      }),
    [activeId]
  );

  const activeHub = REMOTE_HUBS.find((h) => h.id === activeId) || REMOTE_HUBS[0];

  const handleSelect = (hub) => {
    haptic.light();
    setActiveId(hub.id);
  };

  return (
    <section className="mcf-reach-band" aria-label="Availability and global remote coverage">
      <div className="dm-card">
        <div className="dm-head">
          <div className="dm-head-copy">
            <span className="dm-eyebrow">Global Reach &amp; Timezones</span>
            <h3 className="dm-title">Based in India · Remote Worldwide</h3>
          </div>
          <span className="dm-tz-badge">
            <span className="dm-tz-dot" aria-hidden="true" />
            <span>IST UTC+5:30</span>
          </span>
        </div>

        <div className="dm-viewport">
          <DottedMap
            width={150}
            height={75}
            dotRadius={0.22}
            stagger
            markers={markers}
            onMarkerClick={handleSelect}
            aria-label="World dotted map showing home base in India and global remote timezone overlap hubs"
            renderMarkerOverlay={({ marker, x, y, r }) => {
              const isActive = marker.id === activeId;
              const text = marker.short;
              const pillWidth = text.length * 2.15 + 4.4;
              const pillHeight = 5.2;
              const pillX =
                marker.pillSide === 'left'
                  ? x - r - 1.5 - pillWidth
                  : x + r + 1.5;

              return (
                <g style={{ pointerEvents: 'none' }}>
                  <rect
                    x={pillX}
                    y={y - pillHeight / 2}
                    width={pillWidth}
                    height={pillHeight}
                    rx={pillHeight / 2}
                    className={`dm-pill-bg${isActive ? ' is-active' : ''}`}
                  />
                  <text
                    x={pillX + pillWidth / 2}
                    y={y + 1.05}
                    textAnchor="middle"
                    fill="#ffffff"
                    fontSize="2.95"
                    fontWeight="600"
                    fontFamily="Inter, system-ui, sans-serif"
                  >
                    {text}
                  </text>
                </g>
              );
            }}
          />
        </div>

        <div className="dm-hub-strip" role="group" aria-label="Timezone hubs">
          {REMOTE_HUBS.map((hub) => {
            const active = hub.id === activeId;
            return (
              <button
                key={hub.id}
                type="button"
                aria-pressed={active}
                className={`dm-hub-btn${active ? ' is-active' : ''}`}
                onClick={() => handleSelect(hub)}
              >
                <span className="dm-hub-dot" aria-hidden="true" />
                <span>{hub.label}</span>
              </button>
            );
          })}
        </div>

        <p className="dm-note">
          <strong>{activeHub.headline}:</strong> {activeHub.note}
        </p>
      </div>
    </section>
  );
}
