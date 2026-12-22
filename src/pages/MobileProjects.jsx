import { useEffect, useRef, useState } from 'react';
import './MobileProjects.css';

const QUERY = '(max-width: 900px)';

export function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia(QUERY).matches : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const media = window.matchMedia(QUERY);
    const update = () => setIsMobile(media.matches);
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  return isMobile;
}

function Icon({ d, size = 18 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

function Art({ type }) {
  return (
    <svg className="mp-art" viewBox="0 0 160 64" aria-hidden="true">
      {type === 'bars' && <path strokeWidth="10" d="M44 60V48M58 60V41M72 60V32M86 60V23M100 60V14M114 60V6" />}
      {type === 'line' && <path d="M30 48L55 30L75 40L100 14L130 24" />}
      {type === 'globe' && (
        <>
          <circle cx="80" cy="32" r="29" />
          <ellipse cx="80" cy="32" rx="13" ry="29" />
          <ellipse cx="80" cy="32" rx="29" ry="11" />
        </>
      )}
    </svg>
  );
}

export default function MobileProjects({
  projects = [],
  onViewDetails,
  showHeader = true,
  embedded = false,
}) {
  const [index, setIndex] = useState(0);
  const startX = useRef(null);
  const count = projects.length;

  if (!count) return null;

  const i = Math.min(index, count - 1);
  const project = projects[i];
  const go = (step) => setIndex((i + step + count) % count);

  const onPointerDown = (e) => {
    startX.current = e.clientX;
  };
  const onPointerUp = (e) => {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };

  return (
    <section className={`mp${embedded ? ' mp--embedded' : ''}`} aria-label="Projects showcase">
      {showHeader ? (
        <header>
          <div className="mp-heading">
            <h1>Projects</h1>
            <span>{i + 1} of {count}</span>
          </div>
          <p className="mp-sub">Showcase of intelligent digital applications &amp; systems</p>
        </header>
      ) : (
        <div className="mp-counter-row">
          <span aria-live="polite">{i + 1} of {count}</span>
        </div>
      )}

      <div
        className="mp-card"
        onPointerDown={onPointerDown}
        onPointerUp={onPointerUp}
        onPointerCancel={() => { startX.current = null; }}
      >
        {project.category && <span className="mp-badge">{project.category}</span>}
        <Art type={project.art} />
        <h2>{project.title}</h2>
      </div>

      <div className="mp-nav">
        <button type="button" className="mp-arrow" aria-label="Previous project" onClick={() => go(-1)}>
          <Icon d="M15 5l-7 7 7 7" />
        </button>
        <div className="mp-dots" aria-hidden="true">
          {projects.map((p, k) => (
            <span key={p.id || p.title || k} className={k === i ? 'is-active' : ''} />
          ))}
        </div>
        <button type="button" className="mp-arrow" aria-label="Next project" onClick={() => go(1)}>
          <Icon d="M9 5l7 7-7 7" />
        </button>
      </div>

      <div className="mp-info" aria-live="polite">
        <div className="mp-stat">
          {project.stat && <strong>{project.stat}</strong>}
          {project.unit && <span>{project.unit}</span>}
          <button type="button" className="mp-details" onClick={() => onViewDetails?.(project)}>
            <span>
              View details
              <Icon d="M7 17L17 7M9 7h8v8" size={14} />
            </span>
          </button>
        </div>
        {project.description && <p>{project.description}</p>}
        {(project.tags || []).length > 0 && (
          <ul>
            {project.tags.map((tag, idx) => (
              <li key={`${tag}-${idx}`}>{tag}</li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
