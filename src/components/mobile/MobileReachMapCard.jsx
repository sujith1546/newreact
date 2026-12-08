import React, { useEffect, useMemo, useState } from 'react';
import DottedMap from './DottedMap';
import { useSectionInView } from '../../context/SectionVisibilityContext';
import { projectLatLng, WORLD_BASE_HEIGHT, WORLD_BASE_WIDTH } from '../../data/worldDottedPoints';
import haptic from '../../lib/haptics';
import './DottedMap.css';

const REMOTE_HUBS = [
  {
    id: 'india',
    label: 'India · IST',
    short: 'India',
    tz: 'IST',
    zone: 'Asia/Kolkata',
    lat: 17.385,
    lng: 78.4867,
    size: 1.15,
    pillSide: 'left',
    pinLabelPos: 'top',
    headline: 'Primary Base & Relocation',
    note: 'Vellore / Hyderabad · Open to Bengaluru, Pune, Mumbai & Delhi NCR.',
  },
  {
    id: 'nyc',
    label: 'NYC · EST',
    rowTitle: 'New York',
    short: 'NYC',
    tz: 'EST',
    zone: 'America/New_York',
    lat: 40.7128,
    lng: -74.006,
    size: 0.95,
    pillSide: 'right',
    pinLabelPos: 'bottom',
    headline: 'US Remote Collaboration',
    note: 'Async daily handoffs plus flexible EST morning & evening syncs.',
  },
  {
    id: 'london',
    label: 'LDN · UTC',
    rowTitle: 'London',
    short: 'London',
    tz: 'UTC',
    zone: 'Europe/London',
    lat: 51.5074,
    lng: -0.1278,
    size: 0.95,
    pillSide: 'right',
    pinLabelPos: 'bottom',
    headline: 'UK / EU Timezone Window',
    note: '4.5h–5.5h daily live overlap for product reviews and engineering pairing.',
  },
  {
    id: 'singapore',
    label: 'SGT · APAC',
    rowTitle: 'Singapore · APAC',
    short: 'Singapore',
    tz: 'SGT',
    zone: 'Asia/Singapore',
    lat: 1.3521,
    lng: 103.8198,
    size: 0.95,
    pillSide: 'right',
    pinLabelPos: 'bottom',
    headline: 'APAC Overlap Window',
    note: '2.5h ahead of IST with full working-day real-time availability.',
  },
];

function useIsMobileReach(maxWidth = 640) {
  const [matches, setMatches] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(`(max-width: ${maxWidth}px)`).matches
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia(`(max-width: ${maxWidth}px)`);
    const onChange = (e) => setMatches(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [maxWidth]);

  return matches;
}

/**
 * Returns minutes ahead of UTC for an IANA time zone via Intl.DateTimeFormat
 * (handles DST transitions accurately).
 */
function getZoneOffsetMinutes(timeZone, date) {
  const parts = {};
  new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  })
    .formatToParts(date)
    .forEach((p) => {
      if (p.type !== 'literal') {
        parts[p.type] = Number(p.value);
      }
    });

  const truncatedEpochMs = Math.floor(date.getTime() / 60000) * 60000;
  return Math.round(
    (Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - truncatedEpochMs) /
      60000
  );
}

function computeZoneReadouts(now) {
  const indiaOffset = getZoneOffsetMinutes('Asia/Kolkata', now);
  const map = {};

  for (const hub of REMOTE_HUBS) {
    const diff = getZoneOffsetMinutes(hub.zone, now) - indiaOffset;
    const abs = Math.abs(diff);
    const hrs = Math.floor(abs / 60);
    const mins = abs % 60;
    const span = `${hrs}h${mins ? ` ${mins}m` : ''}`;
    const diffText =
      diff === 0 ? 'Home base' : `${diff > 0 ? '+' : '−'}${span} vs IST`;
    const ariaDiff =
      diff === 0 ? 'Home base' : `${span} ${diff > 0 ? 'ahead of India' : 'behind India'}`;
    const timeText = now.toLocaleTimeString('en-US', {
      timeZone: hub.zone,
      hour: 'numeric',
      minute: '2-digit',
    });
    map[hub.id] = { diffText, ariaDiff, timeText };
  }

  return map;
}

/**
 * Mobile pre-footer Global Reach & Timezone Coverage section.
 * - <= 640px: Edge-to-edge full-width mobile view with live Intl local times & interactive rows/pins.
 * - 641px–900px: Compact framed card view (.dm-card) preserved unchanged.
 */
export default function MobileReachMapCard() {
  const isCompactPhone = useIsMobileReach(640);
  const isInView = useSectionInView();
  const [activeId, setActiveId] = useState('india');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!isCompactPhone || !isInView) return undefined;
    setNow(new Date());
    const id = setInterval(() => {
      if (!document.hidden) setNow(new Date());
    }, 30000);
    return () => clearInterval(id);
  }, [isCompactPhone, isInView]);

  const zoneReadouts = useMemo(() => computeZoneReadouts(now), [now]);

  const pinPositions = useMemo(
    () =>
      REMOTE_HUBS.map((hub) => {
        const pt = projectLatLng(hub.lat, hub.lng, WORLD_BASE_WIDTH, WORLD_BASE_HEIGHT, true);
        return {
          ...hub,
          leftPct: `${((pt.x / WORLD_BASE_WIDTH) * 100).toFixed(2)}%`,
          topPct: `${((pt.y / WORLD_BASE_HEIGHT) * 100).toFixed(2)}%`,
        };
      }),
    []
  );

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

  if (isCompactPhone) {
    return (
      <section className="gr" id="global-reach" aria-label="Global Reach and Timezones">
        <header className="gr-head">
          <span className="gr-pill">&#9679; IST &middot; UTC+5:30</span>
          <h2>
            Based in India.
            <br />
            Remote worldwide.
          </h2>
        </header>

        <div className="gr-mapwrap">
          <div className="gr-map">
            <DottedMap
              width={150}
              height={75}
              dotRadius={0.22}
              stagger
              pulse={false}
              markers={[]}
              aria-label="World map marking New York, London, India and Singapore"
            />
            {pinPositions.map((pin) => {
              const isOn = pin.id === activeId;
              return (
                <button
                  key={pin.id}
                  type="button"
                  data-pin={pin.id}
                  className={`gr-pin${isOn ? ' is-on' : ''}${pin.pinLabelPos === 'top' ? ' is-label-top' : ''}`}
                  style={{ left: pin.leftPct, top: pin.topPct }}
                  aria-label={`Select ${pin.short}`}
                  aria-pressed={isOn}
                  onClick={() => handleSelect(pin)}
                >
                  <span>{pin.short}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="gr-list" role="group" aria-label="Timezone cities">
          {REMOTE_HUBS.map((hub) => {
            const pressed = hub.id === activeId;
            const info = zoneReadouts[hub.id] || { diffText: '', ariaDiff: '', timeText: '' };
            const displayCity = hub.id === 'nyc' ? 'New York' : hub.short;
            return (
              <button
                key={hub.id}
                type="button"
                className="gr-row"
                data-city={hub.id}
                data-zone={hub.zone}
                aria-pressed={pressed}
                aria-label={`${displayCity}, ${info.timeText}, ${info.ariaDiff}`}
                onClick={() => handleSelect(hub)}
              >
                <span className="gr-card-top">
                  <span className="gr-card-city">
                    <span className="gr-card-dot" aria-hidden="true" />
                    <span className="gr-name">{displayCity}</span>
                  </span>
                  <span className="gr-tz-tag">{hub.tz}</span>
                </span>
                <span className="gr-time tnum">{info.timeText}</span>
                <small className="gr-diff">{info.diffText}</small>
              </button>
            );
          })}
        </div>

        <div className="gr-foot">
          <h3>PRIMARY BASE &amp; RELOCATION</h3>
          <p className="gr-base">Vellore / Hyderabad</p>
          <p>Open to Bengaluru, Pune, Mumbai &amp; Delhi NCR.</p>
        </div>
      </section>
    );
  }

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
