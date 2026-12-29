import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import ScrollReveal from '../components/ui/ScrollReveal';
import { RollingText } from '../components/ui/RollingText';
import { ChevronLeft, ChevronRight, ArrowUpRight } from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import useRealtimeData from '../hooks/useRealtimeData';
import { useReducedMotion } from '../styles/motion';
import { useIsMobile } from '../context/ViewportContext';
import MobileProjectCard from '../components/ProjectCard';
import { getProjectCaseStudy } from '../data/projectBlueprints';
import haptic from '../lib/haptics';

// Modular Sub-Components
import ProjectSkeleton from '../components/projects/ProjectSkeleton';
import ProjectCard from '../components/projects/ProjectCard';
import ProjectModal from '../components/projects/ProjectModal';

function getProjectCategory(project) {
  if (project?.category) return project.category;
  const tagsStr = (project?.tags || []).join(" ").toLowerCase();
  const titleStr = (project?.title || "").toLowerCase();
  if (tagsStr.includes("rag") || tagsStr.includes("gemini") || tagsStr.includes("llm") || titleStr.includes("rag") || titleStr.includes("sms")) return "AI & ML";
  if (tagsStr.includes("nlp") || tagsStr.includes("finbert") || tagsStr.includes("sentiment") || titleStr.includes("sentiment")) return "AI & ML";
  if (tagsStr.includes("xgboost") || tagsStr.includes("lightgbm") || tagsStr.includes("scikit") || tagsStr.includes("machine learning") || titleStr.includes("defect") || titleStr.includes("vision")) return "AI & ML";
  if (tagsStr.includes("react") || tagsStr.includes("fastapi") || tagsStr.includes("supabase") || tagsStr.includes("portfolio")) return "Full Stack";
  return "Data Science";
}

function ProjectCarouselArtwork({ variant }) {
  const common = { fill: 'none', stroke: 'currentColor', 'aria-hidden': true };
  if (variant === 0) {
    return (
      <svg width="100" height="76" viewBox="0 0 100 76" fill="currentColor" aria-hidden="true">
        {[18, 27, 38, 48, 58, 68].map((height, index) => (
          <rect key={index} x={12 + index * 12} y={70 - height} width="8" height={height} rx="1" opacity="0.62" />
        ))}
      </svg>
    );
  }
  if (variant === 2) {
    return (
      <svg width="100" height="84" viewBox="0 0 100 84" {...common}>
        <circle cx="50" cy="42" r="31" strokeWidth="1" opacity="0.72" />
        <ellipse cx="50" cy="42" rx="31" ry="12" strokeWidth="1" opacity="0.72" />
        <ellipse cx="50" cy="42" rx="12" ry="31" strokeWidth="1" opacity="0.72" />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg width="112" height="76" viewBox="0 0 112 76" {...common}>
        <path d="M5 25C21 9 37 41 56 25S91 9 107 25" strokeWidth="1.1" opacity="0.8" />
        <path d="M5 49C21 33 37 65 56 49S91 33 107 49" strokeWidth="1.1" opacity="0.8" />
      </svg>
    );
  }
  if (variant === 3) {
    return (
      <svg width="100" height="76" viewBox="0 0 100 76" {...common}>
        <path d="M14 68V39C14 19 30 7 50 7s36 12 36 32v29" strokeWidth="1.1" opacity="0.78" />
        <path d="M27 68V41c0-13 9-22 23-22s23 9 23 22v27" strokeWidth="1.1" opacity="0.78" />
        <path d="M39 68V43c0-7 4-11 11-11s11 4 11 11v25" strokeWidth="1.1" opacity="0.78" />
      </svg>
    );
  }
  return (
    <svg width="92" height="92" viewBox="0 0 92 92" {...common}>
      {[0, 30, 60, 90, 120, 150].map((angle) => (
        <circle key={angle} cx="46" cy="30" r="17" strokeWidth="0.9" opacity="0.72" transform={`rotate(${angle} 46 46)`} />
      ))}
      <circle cx="46" cy="46" r="25" strokeWidth="0.9" opacity="0.72" />
    </svg>
  );
}

/* ─── Mobile editorial project carousel ─── */
function MobileProjectFeed({ projects, onOpen }) {
  const reduced = useReducedMotion();
  const railRef = useRef(null);
  const cardRefs = useRef([]);
  const tickingRef = useRef(false);
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
    cardRefs.current = [];
  }, [projects]);

  const selectedIndex = activeIndex % projects.length;
  const activeProject = projects[selectedIndex];
  const projectTags = Array.isArray(activeProject?.stack)
    ? activeProject.stack
    : Array.isArray(activeProject?.tags)
      ? activeProject.tags
      : typeof activeProject?.tags === 'string'
        ? activeProject.tags.split(',').map((tag) => tag.trim()).filter(Boolean)
        : [];
  const stack = projectTags.slice(0, 10);
  const primaryMetric = activeProject?.stats?.[0] || activeProject?.metrics?.[0];
  const impactMetric = primaryMetric
    ? `${primaryMetric.prefix || ''}${primaryMetric.value ?? ''}${primaryMetric.suffix || ''} ${primaryMetric.label || ''}`.trim()
    : activeProject?.metric || '';
  const projectDescription = activeProject?.description || activeProject?.tagline || '';
  const getExternalUrl = (url) => (
    typeof url === 'string' && /^https?:\/\/\S+$/i.test(url.trim()) ? url.trim() : null
  );
  const sourceUrl = [
    activeProject?.links?.source,
    activeProject?.githubUrl,
    activeProject?.github,
  ].map(getExternalUrl).find(Boolean);
  const demoUrl = [
    activeProject?.links?.demo,
    activeProject?.liveUrl,
    activeProject?.demoUrl,
  ].map(getExternalUrl).find(Boolean);
  const reducedSpring = reduced
    ? { duration: 0.01 }
    : { type: 'spring', stiffness: 280, damping: 30 };
  const cardMetricsRef = useRef([]);

  const measureCardMetrics = useCallback(() => {
    cardMetricsRef.current = cardRefs.current.map((card) =>
      card ? { center: card.offsetLeft + card.offsetWidth / 2, width: card.offsetWidth } : null
    );
  }, []);

  const updateActiveCard = useCallback(() => {
    const rail = railRef.current;
    if (!rail) return;

    if (cardMetricsRef.current.length !== cardRefs.current.length) {
      measureCardMetrics();
    }

    // Batched read phase first cleanly
    const railCenter = rail.scrollLeft + rail.clientWidth / 2;
    const metrics = cardMetricsRef.current;
    let nearestIndex = 0;
    let nearestDistance = Infinity;
    const computed = [];

    for (let index = 0; index < cardRefs.current.length; index++) {
      const card = cardRefs.current[index];
      const m = metrics[index];
      if (!card || !m) continue;
      const distance = Math.abs(railCenter - m.center);
      const amount = Math.min(1, distance / (m.width + 12));
      computed.push({ card, scale: 1 - 0.08 * amount, opacity: 1 - 0.5 * amount });
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    }

    // Batched write phase second — zero synchronous reflow per card
    for (let i = 0; i < computed.length; i++) {
      const { card, scale, opacity } = computed[i];
      card.style.transform = `translate3d(0, 0, 0) scale(${scale})`;
      card.style.opacity = String(opacity);
    }

    setActiveIndex((prev) => (prev === nearestIndex ? prev : nearestIndex));
  }, [measureCardMetrics]);

  const handleRailScroll = () => {
    if (tickingRef.current) return;
    tickingRef.current = true;
    requestAnimationFrame(() => {
      tickingRef.current = false;
      updateActiveCard();
    });
  };

  const centerCard = useCallback((index) => {
    const rail = railRef.current;
    const card = cardRefs.current[index];
    if (!rail || !card) return;
    rail.scrollTo({
      left: card.offsetLeft + card.offsetWidth / 2 - rail.clientWidth / 2,
      behavior: reduced ? 'auto' : 'smooth',
    });
  }, [reduced]);

  const moveTo = (index) => centerCard((index + projects.length) % projects.length);
  const movePrev = () => moveTo(selectedIndex - 1);
  const moveNext = () => moveTo(selectedIndex + 1);

  useEffect(() => {
    const onResize = () => {
      measureCardMetrics();
      updateActiveCard();
    };
    measureCardMetrics();
    updateActiveCard();
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, [measureCardMetrics, updateActiveCard, projects.length]);

  if (!activeProject) return null;

  return (
    <div
      className="pm-root"
      role="region"
      aria-label="Projects carousel"
      onKeyDown={(event) => {
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          movePrev();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          moveNext();
        }
      }}
    >
      <div
        className="pm-rail"
        ref={railRef}
        onScroll={handleRailScroll}
        role="group"
        aria-roledescription="carousel"
        aria-label="Projects, swipe sideways"
      >
        {projects.map((project, index) => {
          const isActive = index === selectedIndex;
          const category = getProjectCategory(project);

          return (
            <article
              key={project.id || project.title || index}
              ref={(element) => { cardRefs.current[index] = element; }}
              className={`pm-card${isActive ? ' on' : ''}`}
              role="button"
              tabIndex={0}
              aria-label={`${isActive ? 'Open' : 'Go to'} ${project.title}`}
              onClick={() => {
                haptic.light();
                if (isActive) onOpen(project);
                else centerCard(index);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  if (isActive) onOpen(project);
                  else centerCard(index);
                }
              }}
            >
              <div className="pm-top">
                <span className="pm-tag">{category}</span>
                <ArrowUpRight size={18} aria-hidden="true" />
              </div>
              <div className="pm-art">
                <ProjectCarouselArtwork variant={index % 5} />
              </div>
              <div>
                <h3 className="pm-title">{project.title}</h3>
                <p className="pm-meta">Project {String(index + 1).padStart(2, '0')} · {category}</p>
              </div>
            </article>
          );
        })}
      </div>

      <div className="pm-controls" aria-label="Project carousel controls">
        <button type="button" className="pm-nav" onClick={movePrev} aria-label="Previous project">
          <ChevronLeft size={18} aria-hidden="true" />
        </button>
        <div className="pm-dots" role="group" aria-label="Choose a project">
          {projects.map((project, index) => (
            <button
              key={project.id || project.title || index}
              type="button"
              className="pm-dotbtn"
              onClick={() => centerCard(index)}
              aria-label={`Go to ${project.title}`}
              aria-current={index === selectedIndex ? 'true' : undefined}
            >
              {index === selectedIndex ? (
                <m.span
                  layoutId="projectsMobilePill"
                  className="pm-pill"
                  transition={reducedSpring}
                />
              ) : (
                <span className="pm-dot" />
              )}
            </button>
          ))}
        </div>
        <button type="button" className="pm-nav" onClick={moveNext} aria-label="Next project">
          <ChevronRight size={18} aria-hidden="true" />
        </button>
      </div>

      <div className="pm-now">
        <span className="pm-count" aria-live="polite">
          <b>{String(selectedIndex + 1).padStart(2, '0')}</b> / {String(projects.length).padStart(2, '0')}
        </span>
        <button
          type="button"
          className="pm-more"
          onClick={() => onOpen(activeProject)}
          aria-label={`View details for ${activeProject.title}`}
        >
          <span>View details</span>
          <span className="pm-more-icon">
            <ArrowUpRight size={13} aria-hidden="true" />
          </span>
        </button>
      </div>

      <section className="pm-spotlight" aria-label={`${activeProject.title} project highlights`}>
        <div className="pm-spotlight-copy">
          <span className="pm-spotlight-kicker">Featured work</span>
          {impactMetric && <strong className="pm-spotlight-metric">{impactMetric}</strong>}
          {projectDescription && <p>{projectDescription}</p>}
        </div>
        {(sourceUrl || demoUrl) && (
          <div className="pm-spotlight-links" role="group" aria-label="Project links">
            {sourceUrl && (
              <a href={sourceUrl} target="_blank" rel="noopener noreferrer">
                GitHub <ArrowUpRight size={12} aria-hidden="true" />
              </a>
            )}
            {demoUrl && (
              <a href={demoUrl} target="_blank" rel="noopener noreferrer">
                Live demo <ArrowUpRight size={12} aria-hidden="true" />
              </a>
            )}
          </div>
        )}
      </section>

      <div className="pm-chips" aria-label="Project technology stack">
        {stack.map((item, index) => {
          const label = typeof item === 'string' ? item : item?.name || item?.label;
          return label ? <span key={`${label}-${index}`} className="pm-chip">{label}</span> : null;
        })}
      </div>
    </div>
  );
}

export default function Projects({ embedMode = false }) {
  const isMobile = useIsMobile();
  const { data: projectsData, loading } = useRealtimeData('projects', { orderColumn: 'created_at', ascending: true, disableRealtime: true });
  
  const [selectedProject, setSelectedProject] = useState(null);

  const mobileProjects = useMemo(() => {
    const ART_CYCLE = ['bars', 'line', 'globe'];
    const pickArt = (project, idx) => {
      const text = `${project?.title || ''} ${(Array.isArray(project?.tags) ? project.tags.join(' ') : '')}`.toLowerCase();
      if (text.includes('sentiment') || text.includes('prediction') || text.includes('regression') || text.includes('forecast')) return 'line';
      if (text.includes('web') || text.includes('react') || text.includes('portfolio') || text.includes('globe') || text.includes('map')) return 'globe';
      if (text.includes('sms') || text.includes('finance') || text.includes('analytics')) return 'bars';
      return ART_CYCLE[idx % ART_CYCLE.length];
    };

    return (projectsData || []).map((project, idx) => {
      const primaryMetric = project?.stats?.[0] || project?.metrics?.[0];
      const stat = primaryMetric && primaryMetric.value !== undefined && primaryMetric.value !== null && primaryMetric.value !== ''
        ? `${primaryMetric.prefix || ''}${primaryMetric.value}${primaryMetric.suffix || ''}`.trim()
        : '';
      const unit = primaryMetric?.label || '';
      const tags = Array.isArray(project?.stack)
        ? project.stack
        : Array.isArray(project?.tags)
          ? project.tags
          : typeof project?.tags === 'string'
            ? project.tags.split(',').map((t) => t.trim()).filter(Boolean)
            : [];

      const caseStudy = getProjectCaseStudy(project);
      const steps = Array.isArray(caseStudy?.pipeline) && caseStudy.pipeline.length > 0
        ? caseStudy.pipeline
        : Array.isArray(caseStudy?.architecture)
          ? caseStudy.architecture.map((layer) => ({
            name: layer.shortName || layer.title,
            note: layer.body || '',
          }))
          : [];

      return {
        id: project.id,
        title: project.title || '',
        category: getProjectCategory(project),
        art: pickArt(project, idx),
        stat,
        unit,
        description: project.description || project.tagline || '',
        tags,
        steps,
        raw: project,
      };
    });
  }, [projectsData]);

  return (
    <ScrollReveal className="wide-content">
      <style>{`
        /* ========== LIVE BADGE ========== */
        .live-badge {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 3.5px 8px 3.5px 6px;
          background: rgba(16,185,129,.1);
          border: 1px solid rgba(16,185,129,.15);
          border-radius: 12px; font-size: 9px; font-weight: 800;
          letter-spacing: .06em; text-transform: uppercase; color: #10b981;
          box-shadow: 0 2px 6px rgba(16,185,129,.05);
          flex-shrink: 0;
        }
        [data-theme="dark"] .live-badge { background: rgba(16,185,129,.15); border-color: rgba(16,185,129,.2); }
        .live-dot { position: relative; display: flex; width: 6px; height: 6px; }
        .live-dot-core { position: relative; display: inline-flex; border-radius: 50%; height: 6px; width: 6px; background: #10b981; z-index: 2; box-shadow: 0 0 4px rgba(16,185,129,.6); }
        .live-ping { position: absolute; display: inline-flex; height: 100%; width: 100%; border-radius: 50%; background: #10b981; opacity: .8; animation: radarPing 2s cubic-bezier(0,0,.2,1) infinite; z-index: 1; }
        @keyframes radarPing { 75%, 100% { transform: scale(2.8); opacity: 0; } }

        /* ========== METRICS BANNER ========== */
        .pm-metrics-banner {
          display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 14px;
          margin-bottom: 24px;
        }
        .pm-metric-card {
          background: var(--bg-secondary); border: 1px solid var(--border-color);
          border-radius: 16px; padding: 14px 16px; display: flex; align-items: center; gap: 14px;
          box-shadow: 0 2px 10px rgba(0,0,0,.02); transition: transform .2s ease, border-color .2s ease;
        }
        .pm-metric-card:hover { transform: translateY(-2px); border-color: var(--primary-blue); }
        .pm-metric-icon-wrap {
          width: 42px; height: 42px; border-radius: 12px; border: 1px solid;
          display: flex; align-items: center; justify-content: center; flex-shrink: 0;
        }
        .pm-metric-info { display: flex; flex-direction: column; gap: 2px; }
        .pm-metric-val-row { display: flex; align-items: center; gap: 8px; }
        .pm-metric-value { font-size: 22px; font-weight: 800; color: var(--text-primary); line-height: 1; }
        .pm-metric-badge { font-size: 9px; font-weight: 800; text-transform: uppercase; padding: 2px 6px; border-radius: 10px; border: 1px solid; }
        .pm-metric-label { font-size: 11.5px; font-weight: 600; color: var(--text-secondary); }

        /* ========== SEARCH & FILTERS BAR ========== */
        .pf-container { margin-bottom: 28px; display: flex; flex-direction: column; gap: 14px; }
        .pf-search-row { display: flex; align-items: center; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
        .pf-search-input-wrap {
          position: relative; flex: 1; min-width: 260px; display: flex; align-items: center;
        }
        .pf-search-icon { position: absolute; left: 14px; color: var(--text-muted); pointer-events: none; }
        .pf-search-input {
          width: 100%; height: 44px; padding: 0 38px 0 40px; border-radius: 12px;
          background: var(--bg-secondary); border: 1px solid var(--border-color);
          color: var(--text-primary); font-size: 13.5px; font-weight: 500; outline: none;
          transition: border-color .2s, box-shadow .2s;
        }
        .pf-search-input:focus { border-color: var(--primary-blue); box-shadow: 0 0 0 3px rgba(59,130,246,.12); }
        .pf-search-clear { position: absolute; right: 12px; background: none; border: none; color: var(--text-muted); cursor: pointer; display: flex; align-items: center; justify-content: center; }

        .pf-view-toggle { display: flex; align-items: center; background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 12px; padding: 3px; gap: 3px; }
        .pf-view-btn {
          display: flex; align-items: center; gap: 6px; padding: 7px 12px; border-radius: 9px;
          border: none; background: transparent; color: var(--text-secondary); font-size: 12px; font-weight: 600;
          cursor: pointer; transition: all .2s ease;
        }
        .pf-view-btn--active { background: var(--bg-primary); color: var(--text-primary); box-shadow: 0 2px 6px rgba(0,0,0,.06); font-weight: 700; }

        .pf-categories-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
        .pf-categories-list { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .pf-cat-pill {
          padding: 6px 14px; border-radius: 20px; border: 1px solid var(--border-color);
          background: var(--bg-secondary); color: var(--text-secondary); font-size: 12px; font-weight: 600;
          cursor: pointer; transition: all .2s;
        }
        .pf-cat-pill:hover { border-color: var(--primary-blue); color: var(--primary-blue); }
        .pf-cat-pill--active { background: var(--primary-blue); border-color: var(--primary-blue); color: #ffffff !important; font-weight: 700; box-shadow: 0 4px 12px rgba(59,130,246,.25); }
        .pf-results-count { font-size: 12px; color: var(--text-secondary); }

        /* ========== SKELETON LOADER ========== */
        .projects-skeleton-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 20px; }
        .project-skeleton-card { background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 20px; height: 320px; overflow: hidden; display: flex; flex-direction: column; }
        .skeleton-image-area { height: 140px; background: linear-gradient(90deg, rgba(255,255,255,.05) 25%, rgba(255,255,255,.12) 50%, rgba(255,255,255,.05) 75%); background-size: 200% 100%; animation: skeletonShimmer 1.8s infinite; }
        .skeleton-content { padding: 18px; display: flex; flex-direction: column; gap: 12px; flex: 1; }
        .skeleton-title { width: 60%; height: 18px; border-radius: 6px; background: var(--border-color); }
        .skeleton-line { width: 100%; height: 12px; border-radius: 4px; background: var(--border-color); opacity: 0.6; }
        .skeleton-line--short { width: 80%; }
        .skeleton-tags { display: flex; gap: 6px; margin-top: auto; }
        .skeleton-tag { width: 50px; height: 20px; border-radius: 4px; background: var(--border-color); }
        @keyframes skeletonShimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }

        /* ========== DESKTOP GRID & CARDS ========== */
        .projects-header { margin-bottom: 24px; text-align: left; }
        .projects-header h1 { font-size: 28px; font-weight: 800; color: var(--text-primary); margin: 0 0 6px; letter-spacing: -.02em; }
        .projects-header p { font-size: 14.5px; color: var(--text-secondary); max-width: 620px; line-height: 1.5; margin: 0; }
        
        .projects-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 22px; }
        /* ========== DESKTOP GRID & CARDS ========== */
        .projects-header { margin-bottom: 24px; text-align: left; }
        .projects-header h1 { font-size: 28px; font-weight: 800; color: var(--text-primary); margin: 0 0 6px; letter-spacing: -.02em; }
        .projects-header p { font-size: 14.5px; color: var(--text-secondary); max-width: 620px; line-height: 1.5; margin: 0; }
        
        .projects-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(310px, 1fr)); gap: 24px; }
        .project-card {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 18px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          position: relative;
          transition: transform .25s ease, border-color .25s ease, box-shadow .25s ease;
          box-shadow: 0 4px 16px rgba(0,0,0,.03);
          cursor: pointer;
          outline: none;
        }
        .project-card:focus-visible { border-color: var(--primary-blue); box-shadow: 0 0 0 3px rgba(59,130,246,.25); }
        .project-card:hover {
          transform: translateY(-4px);
          border-color: color-mix(in srgb, var(--primary-blue) 40%, var(--border-color));
          box-shadow: 0 14px 32px rgba(0,0,0,.08);
        }
        [data-theme="dark"] .project-card:hover {
          box-shadow: 0 14px 32px rgba(0,0,0,.35);
        }

        .pc-top-accent-line { position: absolute; top: 0; left: 0; right: 0; height: 3px; background: linear-gradient(90deg, var(--primary-blue), #10b981); z-index: 2; opacity: 0.7; transition: opacity .3s; }
        .project-card:hover .pc-top-accent-line { opacity: 1; }
        
        .pc-category-tag {
          position: absolute; top: 12px; left: 12px; z-index: 5;
          display: inline-flex; align-items: center; gap: 5px;
          padding: 4px 10px; border-radius: 8px;
          font-size: 11px; font-weight: 700;
          background: var(--bg-secondary);
          color: var(--primary-blue);
          border: 1px solid color-mix(in srgb, var(--primary-blue) 25%, transparent);
          box-shadow: 0 2px 8px rgba(0,0,0,0.08);
          backdrop-filter: blur(8px);
        }
        
        .pc-title-arrow { display: inline-block; font-size: 14px; color: var(--primary-blue); opacity: 0.7; transition: transform .25s ease, opacity .25s ease; }
        .project-card:hover .pc-title-arrow { transform: translate(3px, -3px); opacity: 1; }

        .project-link--details {
          border: none; background: none; padding: 0; font-family: inherit; cursor: pointer;
          color: var(--primary-blue); font-weight: 700; display: inline-flex; align-items: center; gap: 4px;
        }
        .project-link--details:hover { opacity: 0.85; }

        .pc-mini-pipeline {
          background: color-mix(in srgb, var(--primary-blue) 4%, var(--bg-primary));
          border: 1px solid color-mix(in srgb, var(--primary-blue) 12%, var(--border-color));
          border-radius: 12px;
          padding: 10px 14px;
          margin-bottom: 14px;
        }
        .pc-pipeline-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
        .pc-pipeline-title { font-size: 9.5px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); letter-spacing: .06em; }
        .pc-stat-inline { font-size: 10px; font-weight: 700; color: #10b981; background: rgba(16,185,129,0.1); border: 1px solid rgba(16,185,129,0.2); padding: 1.5px 6px; border-radius: 6px; }
        .pc-pipeline-steps {
          position: relative;
          width: 100%;
          overflow-x: auto;
          scrollbar-width: none;
          -ms-overflow-style: none;
        }
        .pc-pipeline-steps::-webkit-scrollbar { display: none; }
        .pc-pipeline-steps-inner {
          display: flex;
          align-items: center;
          gap: 4px;
          white-space: nowrap;
          width: max-content;
        }
        .pc-pipeline-step-chip { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 700; color: var(--text-primary); background: var(--bg-secondary); border: 1px solid var(--border-color); padding: 3px 9px; border-radius: 6px; white-space: nowrap; }
        .pc-step-icon { color: var(--primary-blue); }
        .pc-step-arrow { position: relative; display: inline-flex; align-items: center; justify-content: center; font-size: 10px; color: var(--text-muted); opacity: 0.6; padding: 0 4px; min-width: 14px; }
        .pc-pulse-dot {
          position: absolute; top: 50%; left: 0; width: 4px; height: 4px; margin-top: -2px; border-radius: 50%;
          background: var(--primary-blue); box-shadow: 0 0 6px var(--primary-blue);
          opacity: 0; pointer-events: none;
          animation: dataFlowPulse 2.2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
          animation-play-state: paused;
        }
        .project-card:hover .pc-pulse-dot { animation-play-state: running; }

        @keyframes dataFlowPulse {
          0% { left: 0%; opacity: 0; transform: scale(0.6); }
          25% { opacity: 1; transform: scale(1.2); }
          75% { opacity: 1; transform: scale(1.2); }
          100% { left: 100%; opacity: 0; transform: scale(0.6); }
        }

        @media (prefers-reduced-motion: reduce) {
          .pc-pulse-dot { display: none !important; animation: none !important; }
        }

        .project-image-area {
          width: 100%; height: 160px;
          background: linear-gradient(120deg, #e0e7ff 0%, #dcfce7 100%);
          position: relative; overflow: hidden;
          display: flex; align-items: center; justify-content: center;
          border-bottom: 1px solid var(--border-color); z-index: 1;
        }
        .project-image-area img {
          transition: transform 0.4s ease;
        }
        .project-card:hover .project-image-area img {
          transform: scale(1.04);
        }
        [data-theme="dark"] .project-image-area { background: linear-gradient(120deg,#1e1b4b 0%,#064e3b 100%); }
        .project-image-icon { color: rgba(0,0,0,.15); }
        [data-theme="dark"] .project-image-icon { color: rgba(255,255,255,.08); }
        
        .project-content { padding: 22px 22px 18px; display: flex; flex-direction: column; flex-grow: 1; z-index: 1; }
        .project-title-row { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
        .project-title { font-size: 17.5px; font-weight: 800; color: var(--text-primary); margin: 0; letter-spacing: -.015em; }
        .project-desc {
          font-size: 13.5px; color: var(--text-secondary); line-height: 1.55; margin: 0 0 14px;
          display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; min-height: 62px;
        }
        .project-tags { display: flex; flex-wrap: wrap; gap: 6px; margin-top: auto; margin-bottom: 16px; }
        .project-tag { font-size: 11px; font-weight: 600; padding: 3.5px 9.5px; background: color-mix(in srgb, var(--primary-blue) 8%, transparent); color: var(--primary-blue); border-radius: 6px; border: 1px solid color-mix(in srgb, var(--primary-blue) 20%, transparent); display: inline-flex; align-items: center; }
        
        .project-links {
          display: flex; align-items: center; justify-content: space-between;
          border-top: 1px solid var(--border-color); padding-top: 14px; margin-top: auto;
        }
        .pc-cta-pill {
          display: inline-flex; align-items: center; gap: 6px;
          padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 600;
          border: 1px solid var(--border-color); background: var(--bg-primary);
          color: var(--text-primary); cursor: pointer; transition: all 0.2s ease;
        }
        .pc-cta-pill:hover {
          background: var(--primary-blue); color: #ffffff;
          border-color: var(--primary-blue);
          box-shadow: 0 4px 12px rgba(59,130,246,0.25);
        }
        .project-links-right { display: flex; align-items: center; gap: 14px; }
        .project-link {
          display: flex; align-items: center; gap: 5px; font-size: 12.5px; font-weight: 600;
          color: var(--text-secondary); text-decoration: none; transition: color .2s ease;
        }
        .project-link:hover { color: var(--primary-blue); }
        .project-link--live { color: var(--primary-blue); }

        /* ========== PIPELINE VIEW STYLES ========== */
        .pp-pipeline-grid { display: flex; flex-direction: column; gap: 18px; }
        .pp-pipeline-card {
          background: var(--bg-secondary); border: 1px solid var(--border-color);
          border-radius: 20px; padding: 20px; cursor: pointer; transition: transform .2s, border-color .2s;
          display: flex; flex-direction: column; gap: 14px;
        }
        .pp-pipeline-card:hover { border-color: var(--primary-blue); transform: translateY(-2px); }
        .pp-card-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; }
        .pp-card-title { font-size: 17px; font-weight: 800; color: var(--text-primary); margin: 0 0 4px; }
        .pp-card-subtitle { font-size: 13px; color: var(--text-secondary); margin: 0; line-height: 1.4; }
        .pp-nodes-container { background: var(--bg-primary); border: 1px solid var(--border-color); border-radius: 14px; padding: 14px 16px; }
        .pp-nodes-label { font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: .08em; color: var(--text-muted); display: block; margin-bottom: 10px; }
        .pp-nodes-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
        .pp-node-pill { display: flex; align-items: center; gap: 8px; background: var(--bg-secondary); border: 1px solid var(--border-color); padding: 6px 12px; border-radius: 10px; font-size: 12px; font-weight: 700; color: var(--text-primary); }
        .pp-node-number { width: 18px; height: 18px; border-radius: 50%; background: var(--primary-blue); color: #fff; font-size: 10px; font-weight: 800; display: flex; align-items: center; justify-content: center; }
        .pp-node-arrow { color: var(--text-muted); opacity: 0.6; }
        .pp-card-footer { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; pt: 6px; }
        .pp-tags { display: flex; gap: 6px; flex-wrap: wrap; }
        .pp-links { display: flex; gap: 14px; }

        /* ========== COMPACT TABLE VIEW STYLES ========== */
        .pt-table-wrap { background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 18px; overflow-x: auto; }
        .pt-table { width: 100%; border-collapse: collapse; text-align: left; font-size: 13px; }
        .pt-table th { padding: 14px 18px; background: var(--bg-primary); border-bottom: 1px solid var(--border-color); font-size: 11px; font-weight: 800; text-transform: uppercase; color: var(--text-muted); letter-spacing: .06em; }
        .pt-table td { padding: 14px 18px; border-bottom: 1px solid var(--border-color); color: var(--text-primary); vertical-align: middle; }
        .pt-table tr:last-child td { border-bottom: none; }
        .pt-table tr { cursor: pointer; transition: background .15s; }
        .pt-table tr:hover { background: var(--bg-primary); }

        /* ========== ZERO RESULTS STATE ========== */
        .pf-empty-state { text-align: center; padding: 48px 20px; background: var(--bg-secondary); border: 1px solid var(--border-color); border-radius: 20px; display: flex; flex-direction: column; align-items: center; gap: 12px; margin-top: 10px; }
        .pf-empty-icon { width: 52px; height: 52px; border-radius: 16px; background: rgba(239,68,68,.1); color: #ef4444; display: flex; align-items: center; justify-content: center; margin-bottom: 4px; }
        .pf-empty-title { font-size: 17px; font-weight: 800; color: var(--text-primary); margin: 0; }
        .pf-empty-desc { font-size: 13.5px; color: var(--text-secondary); margin: 0; max-width: 400px; }
        .pf-empty-reset { padding: 8px 18px; border-radius: 12px; border: none; background: var(--primary-blue); color: #fff; font-size: 13px; font-weight: 700; cursor: pointer; box-shadow: 0 4px 12px rgba(59,130,246,.3); margin-top: 6px; }

        /* ========== MODAL STYLES ========== */
        .pm-modal-wrapper { position: fixed; inset: 0; display: flex; align-items: center; justify-content: center; padding: 20px; z-index: 10000; pointer-events: none; }
        .pm-modal-backdrop { position: fixed; inset: 0; background: rgba(0,0,0,.75); backdrop-filter: blur(16px); -webkit-backdrop-filter: blur(16px); }
        .pm-modal-box {
          pointer-events: auto; position: relative;
          background: var(--bg-secondary); border: 1px solid var(--border-color);
          box-shadow: 0 28px 70px rgba(0,0,0,.45); display: flex; flex-direction: column;
          overflow: hidden; max-height: 88vh;
        }
        .pm-modal-top-accent {
          position: absolute; top: 0; left: 0; right: 0; height: 3.5px;
          background: linear-gradient(90deg, #3b82f6 0%, #10b981 50%, #8b5cf6 100%);
          z-index: 10;
        }
        .pm-modal-box--desktop { width: 100%; max-width: 700px; border-radius: 22px; }
        .pm-modal-box--mobile { position: fixed; bottom: 0; left: 0; right: 0; border-radius: 28px 28px 0 0; max-height: 88vh; }
        
        .pm-modal-cover-banner { position: relative; width: 100%; height: 165px; overflow: hidden; background: linear-gradient(135deg, #1e1b4b 0%, #064e3b 100%); flex-shrink: 0; }
        .pm-modal-cover-img { width: 100%; height: 100%; object-fit: cover; }
        .pm-modal-cover-gradient { position: absolute; inset: 0; background: linear-gradient(to top, var(--bg-secondary) 0%, transparent 80%); }

        .pm-modal-header { display: flex; align-items: center; justify-content: space-between; padding: 20px 24px 16px; border-bottom: 1px solid var(--border-color); flex-shrink: 0; position: relative; z-index: 2; }
        .pm-modal-header-left { display: flex; align-items: center; gap: 14px; }
        .pm-modal-icon { width: 44px; height: 44px; border-radius: 12px; background: rgba(59,130,246,.12); color: var(--primary-blue); border: 1px solid rgba(59,130,246,.25); font-weight: 800; display: flex; align-items: center; justify-content: center; font-size: 15px; }
        .pm-modal-category-badge { display: inline-flex; align-items: center; gap: 4px; font-size: 10.5px; font-weight: 700; color: var(--primary-blue); background: color-mix(in srgb, var(--primary-blue) 10%, transparent); border: 1px solid color-mix(in srgb, var(--primary-blue) 25%, transparent); padding: 2px 8px; border-radius: 6px; }
        .pm-modal-title { font-size: 19px; font-weight: 800; color: var(--text-primary); margin: 0; letter-spacing: -.015em; }
        .pm-modal-close-btn { width: 34px; height: 34px; border-radius: 50%; border: 1px solid var(--border-color); background: var(--bg-primary); color: var(--text-secondary); display: flex; align-items: center; justify-content: center; cursor: pointer; transition: all .2s ease; }
        .pm-modal-close-btn:hover { color: var(--text-primary); border-color: var(--primary-blue); transform: rotate(90deg); }
        
        /* Stat cards grid */
        .ps-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(130px, 1fr)); gap: 10px; padding: 14px 24px 4px; }
        .ps-stat-card { background: color-mix(in srgb, var(--primary-blue) 4%, var(--bg-primary)); border: 1px solid color-mix(in srgb, var(--primary-blue) 15%, var(--border-color)); border-radius: 12px; padding: 10px 12px; display: flex; flex-direction: column; align-items: center; text-align: center; }
        .ps-stat-val { font-size: 18px; font-weight: 800; color: var(--primary-blue); letter-spacing: -.02em; }
        .ps-stat-lbl { font-size: 10px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: .04em; margin-top: 2px; }

        .pm-modal-tabs { display: flex; border-bottom: 1px solid var(--border-color); background: var(--bg-primary); padding: 8px 24px; gap: 6px; }
        .pm-modal-tab { border: 1px solid transparent; background: transparent; padding: 8px 14px; border-radius: 10px; font-size: 12.5px; font-weight: 600; color: var(--text-secondary); cursor: pointer; transition: all .2s; }
        .pm-modal-tab:hover { color: var(--text-primary); background: color-mix(in srgb, var(--primary-blue) 6%, transparent); }
        .pm-modal-tab--active { color: var(--primary-blue); background: var(--bg-secondary); border-color: color-mix(in srgb, var(--primary-blue) 25%, var(--border-color)); box-shadow: 0 2px 8px rgba(0,0,0,.04); font-weight: 700; }
        
        .pm-modal-body { padding: 22px 24px; overflow-y: auto; flex: 1; display: flex; flex-direction: column; gap: 18px; }
        .pm-modal-desc { font-size: 14px; line-height: 1.6; color: var(--text-secondary); margin: 0; }
        
        /* Pipeline flow visualizer */
        .ps-pipeline { display: flex; align-items: center; gap: 8px; overflow-x: auto; padding: 12px 14px; background: var(--bg-primary); border: 1px solid var(--border-color); border-radius: 14px; }
        .ps-pipeline-step { display: flex; align-items: center; gap: 8px; background: var(--bg-secondary); border: 1px solid var(--border-color); padding: 8px 12px; border-radius: 10px; white-space: nowrap; }
        .ps-pipeline-num { font-size: 10px; font-weight: 800; color: var(--primary-blue); background: color-mix(in srgb, var(--primary-blue) 12%, transparent); padding: 2px 6px; border-radius: 6px; }
        .ps-pipeline-label { font-size: 12px; font-weight: 700; color: var(--text-primary); }
        .ps-pipeline-arrow { color: var(--primary-blue); font-size: 13px; opacity: .7; }

        /* Technology stack tags */
        .ps-tags { display: flex; flex-wrap: wrap; gap: 6px; }
        .ps-tag { font-size: 11.5px; font-weight: 600; padding: 4px 11px; background: color-mix(in srgb, var(--primary-blue) 8%, transparent); color: var(--primary-blue); border-radius: 8px; border: 1px solid color-mix(in srgb, var(--primary-blue) 20%, transparent); }

        /* Terminal code window */
        .ps-code-window { background: #0f172a; border-radius: 14px; border: 1px solid #1e293b; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,.3); }
        .ps-code-topbar { display: flex; align-items: center; justify-content: space-between; padding: 10px 14px; background: #1e293b; border-bottom: 1px solid #334155; }
        .ps-code-dots { display: flex; gap: 6px; }
        .ps-code-dot { width: 10px; height: 10px; border-radius: 50%; }
        .ps-code-dot--red { background: #ef4444; }
        .ps-code-dot--yellow { background: #f59e0b; }
        .ps-code-dot--green { background: #10b981; }
        .ps-code-title { font-size: 11px; font-weight: 700; color: #94a3b8; font-family: monospace; }
        .ps-copy-btn { display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 700; background: #334155; color: #f8fafc; border: none; padding: 4px 10px; border-radius: 6px; cursor: pointer; transition: background .15s; }
        .ps-copy-btn:hover { background: #475569; }
        .ps-code-block pre { margin: 0; padding: 16px; font-family: 'Fira Code', monospace; font-size: 12.5px; color: #e2e8f0; line-height: 1.6; overflow-x: auto; }

        .pm-modal-footer { padding: 16px 24px; border-top: 1px solid var(--border-color); display: flex; gap: 12px; background: var(--bg-primary); flex-shrink: 0; }
        .dsheet-action-pill { display: inline-flex; align-items: center; justify-content: center; gap: 8px; padding: 11px 22px; border-radius: 12px; font-size: 13.5px; font-weight: 700; text-decoration: none; cursor: pointer; transition: all .2s ease; background: var(--bg-secondary); color: var(--text-primary); border: 1px solid var(--border-color); }
        .dsheet-action-pill:hover { border-color: var(--primary-blue); color: var(--primary-blue); transform: translateY(-2px); }
        .dsheet-action-pill--primary { background: linear-gradient(135deg, #3b82f6 0%, #10b981 100%); color: #ffffff !important; border: none; box-shadow: 0 4px 16px rgba(59,130,246,.3); }
        .dsheet-action-pill--primary:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(59,130,246,.45); }

        /* ========== MOBILE CAROUSEL (mirrors Home hd-feat-* styles) ========== */
        @media (max-width: 900px) {

          /* Section label */
          .mpj-section-label {
            font-size: 9px; font-weight: 800; letter-spacing: .09em;
            text-transform: uppercase; color: var(--text-muted);
            margin: 0; display: flex; align-items: center; gap: 6px;
          }

          /* Mobile editorial project carousel */
          .mcf-proj-wrap {
            display: flex;
            flex-direction: column;
            gap: 0;
          }
          .mcf-editorial-bento {
            width: 100%;
            max-width: 560px;
            margin: 0 auto;
            padding: 16px;
            box-sizing: border-box;
            border: 1px solid var(--border, #e5e5e5);
            border-radius: 16px;
            background: var(--surface-1, #ffffff);
            color: var(--text-primary, #171717);
          }
          .mcf-editorial-stage {
            display: flex;
            flex-direction: column;
            align-items: center;
            overflow: hidden;
            border: 1px solid var(--border, #e5e5e5);
            border-radius: 12px;
            background: var(--surface-2, #f5f5f5);
            padding: 20px 0;
          }
          .mcf-editorial-track {
            position: relative;
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            height: 236px;
            overflow: hidden;
            touch-action: pan-y;
            isolation: isolate;
          }
          .mcf-editorial-slide {
            position: absolute;
            top: 50%;
            left: 50%;
            width: 240px;
            height: 228px;
            margin-top: -114px;
            margin-left: -120px;
            padding: 20px 24px;
            box-sizing: border-box;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            border: 1px solid var(--border, #e5e5e5);
            border-radius: 16px;
            background: var(--surface-1, #ffffff);
            color: var(--text-primary, #171717);
            cursor: pointer;
            text-align: left;
            -webkit-tap-highlight-color: transparent;
            user-select: none;
          }
          .mcf-editorial-slide.is-active {
            border-color: transparent;
            background: var(--text-primary, #171717);
            color: var(--surface-1, #ffffff);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.14);
          }
          .mcf-editorial-slide:focus-visible {
            outline: 2px solid var(--accent-primary, #2563eb);
            outline-offset: 3px;
          }
          .mcf-editorial-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .mcf-editorial-tag {
            overflow: hidden;
            font-size: 10px;
            font-weight: 500;
            letter-spacing: 0.14em;
            text-overflow: ellipsis;
            text-transform: uppercase;
            white-space: nowrap;
            opacity: 0.55;
          }
          .mcf-editorial-arrow {
            flex: 0 0 auto;
            opacity: 0.55;
          }
          .mcf-editorial-art {
            display: flex;
            flex: 1;
            align-items: center;
            justify-content: center;
          }
          .mcf-editorial-copy h3 {
            margin: 0;
            display: -webkit-box;
            overflow: hidden;
            color: inherit;
            font-size: 17px;
            font-weight: 600;
            line-height: 1.25;
            letter-spacing: -0.01em;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
          }
          .mcf-editorial-copy p {
            margin: 4px 0 0;
            font-size: 12px;
            line-height: 1.4;
            color: inherit;
            opacity: 0.55;
          }
          .mcf-editorial-controls {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            margin-top: 16px;
            user-select: none;
          }
          .mcf-editorial-nav {
            width: 24px;
            height: 24px;
            display: grid;
            place-items: center;
            padding: 0;
            border: 0;
            border-radius: 50%;
            background: transparent;
            color: var(--text-secondary, #737373);
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
          }
          [data-theme="dark"] .mcf-editorial-nav,
          .dark .mcf-editorial-nav {
            color: var(--text-secondary, #a3a3a3);
          }
          .mcf-editorial-nav:focus-visible,
          .mcf-editorial-dot:focus-visible {
            outline: 2px solid var(--accent-primary, #2563eb);
            outline-offset: 2px;
          }
          .mcf-editorial-dots {
            max-width: min(62vw, 280px);
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            overflow-x: auto;
            scrollbar-width: none;
          }
          .mcf-editorial-dots::-webkit-scrollbar { display: none; }
          .mcf-editorial-dot {
            width: 14px;
            height: 24px;
            flex: 0 0 14px;
            display: grid;
            place-items: center;
            padding: 0;
            border: 0;
            background: transparent;
            cursor: pointer;
          }
          .mcf-editorial-active-pill {
            width: 20px;
            height: 6px;
            display: block;
            border-radius: 999px;
            background: var(--text-primary, #171717);
          }
          .mcf-editorial-inactive-dot {
            width: 6px;
            height: 6px;
            display: block;
            border-radius: 50%;
            background: var(--border-strong, #d4d4d4);
            opacity: 0.55;
          }
          .mcf-editorial-footer {
            position: relative;
            padding: 16px 4px 4px;
            text-align: left;
          }
          .mcf-editorial-footer h3 {
            margin: 0;
            color: var(--text-primary, #171717);
            font-size: 15px;
            font-weight: 600;
            letter-spacing: -0.01em;
          }
          .mcf-editorial-footer p {
            margin: 4px 0 0;
            max-width: 54ch;
            color: var(--text-secondary, #737373);
            font-size: 13px;
            line-height: 1.45;
          }
          #projects > .mcf-sec-head {
            margin-bottom: 0;
          }
          .pm-head {
            display: flex;
            align-items: center;
            gap: 12px;
            margin-bottom: 14px;
          }
          .pm-num {
            flex-shrink: 0;
            color: transparent;
            font-family: var(--font-display);
            font-size: clamp(2.35rem, 10vw, 3.1rem);
            font-weight: 800;
            line-height: 0.88;
            letter-spacing: -0.05em;
            -webkit-text-stroke: 1.4px var(--mob-line-strong, #cbd5e1);
            font-variant-numeric: tabular-nums;
          }
          .pm-head h2 {
            margin: 0;
            font-family: var(--font-display);
            font-size: var(--fluid-h2);
            line-height: 1.1;
            font-weight: 700;
            letter-spacing: -0.025em;
          }
          .pm-head p {
            margin: 4px 0 0;
            color: var(--text-secondary, #6d6d76);
            font-size: var(--fluid-meta);
            line-height: 1.4;
          }
          .pm-root {
            --pm-cw: min(248px, 66vw);
            --pm-half-cw: min(124px, 33vw);
            --pm-ch: clamp(230px, 64vw, 250px);
            --pm-gap: 12px;
            width: 100%;
            min-width: 0;
            color: var(--text-primary, #16161a);
          }
          .pm-rail {
            position: relative;
            display: flex;
            gap: var(--pm-gap);
            margin-top: 22px;
            margin-inline: calc(-1 * var(--pm-gutter, 16px));
            padding-inline: calc(50% - var(--pm-half-cw));
            overflow-x: auto;
            scroll-snap-type: x mandatory;
            scrollbar-width: none;
            overscroll-behavior-x: contain;
            -webkit-overflow-scrolling: touch;
          }
          .pm-rail::-webkit-scrollbar,
          .pm-chips::-webkit-scrollbar {
            display: none;
          }
          .pm-card {
            flex: 0 0 var(--pm-cw);
            height: var(--pm-ch);
            scroll-snap-align: center;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 22px;
            box-sizing: border-box;
            border: 1px solid var(--border, #e6e7ec);
            border-radius: 24px;
            background: var(--surface-1, #ffffff);
            color: var(--text-primary, #16161a);
            cursor: pointer;
            user-select: none;
            -webkit-tap-highlight-color: transparent;
            transition: background-color 0.25s, color 0.25s, border-color 0.25s, box-shadow 0.25s;
            will-change: transform, opacity;
          }
          .pm-card.on {
            border-color: transparent;
            background: var(--text-primary, #262628);
            color: var(--surface-1, #f6f6f7);
            box-shadow: 0 10px 28px rgba(20, 20, 30, 0.16);
          }
          .pm-card:focus-visible,
          .pm-nav:focus-visible,
          .pm-dotbtn:focus-visible,
          .pm-more:focus-visible {
            outline: 2px solid currentColor;
            outline-offset: 3px;
          }
          .pm-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
          }
          .pm-tag {
            overflow: hidden;
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 0.14em;
            text-overflow: ellipsis;
            text-transform: uppercase;
            white-space: nowrap;
            opacity: 0.55;
          }
          .pm-top svg { flex: 0 0 auto; opacity: 0.55; }
          .pm-art {
            display: flex;
            flex: 1;
            align-items: center;
            justify-content: center;
            min-height: 0;
          }
          .pm-art svg {
            width: min(112px, 34vw);
            height: auto;
            max-height: 100%;
          }
          .pm-title {
            margin: 0;
            color: inherit;
            font-size: 22px;
            font-weight: 600;
            line-height: 1.2;
            letter-spacing: -0.015em;
          }
          .pm-meta {
            margin: 6px 0 0;
            color: inherit;
            font-size: 13px;
            line-height: 1.4;
            opacity: 0.55;
          }
          .pm-controls {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            margin-top: 10px;
          }
          .pm-nav {
            width: 40px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 0;
            border-radius: 50%;
            background: transparent;
            color: var(--text-secondary, #6d6d76);
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
          }
          .pm-nav:active { background: var(--border, #e6e7ec); }
          .pm-dots { display: flex; align-items: center; }
          .pm-dotbtn {
            min-width: 18px;
            height: 40px;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0 6px;
            border: 0;
            background: transparent;
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
          }
          .pm-dot {
            display: block;
            width: 6px;
            height: 6px;
            border-radius: 999px;
            background: var(--border-strong, #d2d3da);
          }
          .pm-pill {
            display: block;
            width: 22px;
            height: 6px;
            border-radius: 999px;
            background: var(--text-primary, #16161a);
          }
          .pm-now {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            min-height: 44px;
            margin-top: 6px;
            color: var(--text-primary, #16161a);
          }
          .pm-count {
            color: var(--text-secondary, #6d6d76);
            font: 500 12px ui-monospace, Menlo, monospace;
            font-variant-numeric: tabular-nums;
            letter-spacing: 0.02em;
          }
          .pm-count b {
            color: var(--text-primary, #16161a);
            font-weight: 500;
          }
          .pm-spotlight {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 12px;
            margin-top: 6px;
            padding: 12px 0 4px;
            border-top: 1px solid color-mix(in srgb, currentColor 14%, transparent);
          }
          .pm-spotlight-copy {
            display: flex;
            flex-direction: column;
            min-width: 0;
            gap: 4px;
          }
          .pm-spotlight-kicker {
            color: var(--text-secondary, #6d6d76);
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.13em;
            text-transform: uppercase;
          }
          .pm-spotlight-metric {
            color: var(--text-primary, #16161a);
            font-size: 13px;
            font-variant-numeric: tabular-nums;
          }
          .pm-spotlight-copy p {
            display: -webkit-box;
            max-width: 54ch;
            margin: 0;
            overflow: hidden;
            color: var(--text-secondary, #6d6d76);
            font-size: 11px;
            line-height: 1.5;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
          }
          .pm-spotlight-links {
            display: flex;
            flex: 0 0 auto;
            flex-direction: column;
            align-items: flex-end;
            gap: 6px;
            padding-top: 2px;
          }
          .pm-spotlight-links a {
            display: inline-flex;
            align-items: center;
            gap: 3px;
            color: var(--text-primary, #16161a);
            font-size: 10px;
            font-weight: 650;
            text-decoration: none;
            white-space: nowrap;
          }
          .pm-spotlight-links a:focus-visible {
            outline: 2px solid currentColor;
            outline-offset: 3px;
            border-radius: 2px;
          }
          .pm-more {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            height: 32px;
            padding: 2px 3px 2px 8px;
            border: 1px solid color-mix(in srgb, currentColor 28%, transparent);
            border-radius: 999px;
            background: transparent;
            color: inherit;
            font: inherit;
            font-size: 11px;
            font-weight: 600;
            white-space: nowrap;
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
            transition: transform 0.18s ease, background-color 0.18s ease;
          }
          .pm-more-icon {
            width: 20px;
            height: 20px;
            display: grid;
            place-items: center;
            flex: 0 0 auto;
            border-radius: 50%;
            background: var(--border, #e6e7ec);
            color: var(--text-primary, #16161a);
          }
          .pm-more:active { transform: scale(0.97); }
          .pm-chips {
            display: flex;
            gap: 6px;
            min-height: 28px;
            margin-top: 8px;
            overflow-x: auto;
            scrollbar-width: none;
            overscroll-behavior-x: contain;
            -webkit-overflow-scrolling: touch;
            scroll-snap-type: x proximity;
            scroll-behavior: smooth;
            -webkit-mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 20px), transparent 100%);
            mask-image: linear-gradient(90deg, #000 0%, #000 calc(100% - 20px), transparent 100%);
          }
          .pm-chip {
            flex: none;
            padding: 4px 9px;
            border: 1px solid var(--border, #e6e7ec);
            border-radius: 999px;
            background: var(--surface-1, #ffffff);
            color: var(--text-secondary, #6d6d76);
            font-size: 11px;
            line-height: 1.35;
            white-space: nowrap;
            scroll-snap-align: start;
          }
          @media (prefers-reduced-motion: reduce) {
            .pm-chips { scroll-behavior: auto; }
            .pm-more { transition: none; }
          }
          @media (max-width: 420px) {
            .pm-root { --pm-gutter: 16px; }
            .pm-spotlight { flex-direction: column; }
            .pm-spotlight-links { flex-direction: row; align-items: center; }
          }
          @media (max-width: 420px) {
            .mcf-editorial-bento { padding: 12px; }
          }
          .mcf-proj-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
          }
          .mcf-proj-card {
            background: var(--mob-surface-1, #ffffff);
            border: 1px solid var(--mob-line, rgba(15, 23, 42, 0.12));
            border-radius: var(--r-20, 20px);
            padding: 15px;
            box-shadow: 0 8px 22px rgba(15, 23, 42, 0.08);
            display: flex;
            flex-direction: column;
            gap: 10px;
            cursor: pointer;
            box-sizing: border-box;
            -webkit-tap-highlight-color: transparent;
          }
          .mcf-proj-card:focus-visible {
            outline: 2px solid #60a5fa;
            outline-offset: 2px;
          }
          .mcf-proj-top {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 10px;
          }
          .mcf-proj-id-wrap {
            display: flex;
            align-items: center;
            gap: 10px;
            min-width: 0;
            flex: 1;
          }
          .mcf-proj-chip {
            width: 36px;
            height: 36px;
            border-radius: var(--r-12, 12px);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          .mcf-proj-chip--blue {
            background: rgba(59, 130, 246, 0.18);
            color: #60a5fa;
          }
          .mcf-proj-chip--purple {
            background: rgba(167, 139, 250, 0.18);
            color: #c4b5fd;
          }
          .mcf-proj-chip--green {
            background: rgba(16, 185, 129, 0.18);
            color: #34d399;
          }
          .mcf-proj-title-block {
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 4px;
            align-items: flex-start;
          }
          .mcf-proj-title {
            margin: 0;
            font-family: var(--font-display);
            font-size: var(--fluid-h3, 1.06rem);
            font-weight: 700;
            color: var(--mob-ink, #0f172a);
            line-height: 1.2;
            letter-spacing: -0.015em;
          }
          .mcf-proj-metric-col {
            display: flex;
            flex-direction: column;
            align-items: flex-end;
            gap: 4px;
            flex-shrink: 0;
          }
          .mcf-proj-metric-chip {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 10px;
            font-weight: 700;
            padding: 2px 8px;
            border-radius: var(--r-pill, 999px);
            background: var(--mob-bg, #f6f7fb);
            border: 1px solid var(--mob-line, rgba(15, 23, 42, 0.1));
            color: var(--mob-ink-2, #475569);
          }
          .mcf-proj-desc {
            margin: 0;
            font-size: 12.8px;
            line-height: 1.5;
            color: var(--mob-ink-2, #475569);
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }

          /* Interactive pipeline details below the selected carousel slide */
          .mcf-proj-demo {
            background: var(--mob-surface-1, #ffffff);
            border: 1px solid var(--mob-line, rgba(15, 23, 42, 0.1));
            border-radius: 12px;
            padding: 10px 11px;
            display: flex;
            flex-direction: column;
            gap: 7px;
          }
          .mcf-proj-demo-disclosure {
            margin: 0 2px;
          }
          .mcf-proj-demo-disclosure > summary {
            min-height: 34px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            color: var(--mob-ink-2, #475569);
            font-size: 11px;
            font-weight: 600;
            list-style: none;
            cursor: pointer;
          }
          .mcf-proj-demo-disclosure > summary::-webkit-details-marker { display: none; }
          .mcf-proj-demo-disclosure[open] > summary svg {
            transform: rotate(90deg);
          }
          .mcf-proj-demo-disclosure > summary svg {
            transition: transform 0.18s ease;
          }
          .mcf-proj-demo-head {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
          }
          .mcf-proj-demo-kicker {
            font-size: 9.5px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.07em;
            color: var(--text-muted, #64748b);
          }
          .mcf-proj-demo-lat {
            font-family: var(--font-mono);
            font-size: 10px;
            font-weight: 700;
            color: #059669;
          }
          [data-theme="dark"] .mcf-proj-demo-lat {
            color: #34d399;
          }
          .mcf-proj-demo-steps {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 5px;
          }
          .mcf-proj-demo-step {
            min-height: 28px;
            padding: 4px 6px;
            border-radius: 7px;
            border: 1px solid var(--mob-line, rgba(15, 23, 42, 0.1));
            background: var(--mob-bg, #f6f7fb);
            color: var(--text-secondary, #475569);
            font-size: 10.5px;
            font-weight: 600;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 4px;
            cursor: pointer;
            font-family: inherit;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .mcf-proj-demo-step.is-active {
            background: color-mix(in srgb, var(--primary-blue, #2563eb) 10%, var(--mob-surface-1, #ffffff));
            border-color: color-mix(in srgb, var(--primary-blue, #2563eb) 35%, transparent);
            color: var(--primary-blue, #2563eb);
          }
          .mcf-proj-demo-idx {
            font-family: var(--font-mono);
            font-size: 9.5px;
            opacity: 0.75;
          }
          .mcf-proj-demo-note {
            margin: 0;
            font-size: 11px;
            line-height: 1.4;
            color: var(--text-secondary, #475569);
          }
          .mcf-proj-demo-note strong {
            color: var(--text-primary, #0f172a);
          }

          .mcf-proj-cta-arrow {
            transition: transform 0.15s ease;
          }
          .mcf-proj-card:active .mcf-proj-cta-arrow,
          .mpj-feat-action-btn:active .mcf-proj-cta-arrow {
            transform: translate3d(3px, 0, 0);
          }

          .mcf-proj-foot {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding-top: 9px;
            border-top: 1px solid var(--border-color, rgba(15, 23, 42, 0.1));
          }
          .mcf-expand-toggle {
            align-self: center;
            display: inline-flex;
            align-items: center;
            gap: 6px;
            padding: 10px 18px;
            border-radius: var(--r-pill, 999px);
            border: 1px solid rgba(255, 255, 255, 0.18);
            background: rgba(255, 255, 255, 0.08);
            color: #f8fafc;
            font-size: 12.5px;
            font-weight: 600;
            cursor: pointer;
          }
          .mcf-expand-toggle:focus-visible {
            outline: 2px solid #60a5fa;
            outline-offset: 2px;
          }
          .mpj-filter-chip {
            position: relative;
            flex: 1 0 auto;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            padding: 7px 11px;
            border-radius: 10px;
            font-size: 11.5px;
            font-weight: 600;
            border: none;
            background: transparent;
            color: var(--text-secondary, #475569);
            cursor: pointer;
            white-space: nowrap;
            -webkit-tap-highlight-color: transparent;
          }
          .mpj-filter-chip--active {
            color: #ffffff !important;
          }
          .mpj-filter-pill-bg {
            position: absolute;
            inset: 0;
            border-radius: 10px;
            background: var(--primary-blue, #2563eb);
            z-index: 0;
          }
          .mpj-filter-row {
            isolation: isolate;
          }
          .mpj-filter-chip > span:not(.mpj-filter-pill-bg) {
            position: relative;
            z-index: 1;
          }
          .mpj-filter-count {
            font-size: 9.5px; opacity: 0.85; padding: 1px 5px; border-radius: 8px;
            background: color-mix(in srgb, var(--text-primary, #0f172a) 7%, transparent);
          }
          .mpj-filter-chip--active .mpj-filter-count { background: rgba(255,255,255,0.22); color: #fff; }

          .mcf-proj-search {
            width: 100%;
            height: 40px;
            padding: 0 34px 0 36px;
            border-radius: 12px;
            background: var(--mob-surface-1, #ffffff);
            border: 1px solid var(--mob-line, rgba(15, 23, 42, 0.1));
            color: var(--text-primary, #0f172a);
            font-size: 12.5px;
            font-weight: 500;
            outline: none;
            box-sizing: border-box;
          }
          .mcf-proj-search::placeholder {
            color: var(--text-muted, #64748b);
          }

          /* ── Mobile Carousel Header ── */
          .mpj-mobile-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 10px;
            padding: 0 2px;
          }
          .mpj-mobile-title-wrap {
            display: flex;
            align-items: center;
            gap: 8px;
          }
          .mpj-mobile-icon-box {
            width: 28px;
            height: 28px;
            border-radius: 8px;
            background: rgba(59, 130, 246, 0.1);
            color: var(--primary-blue, #3B82F6);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
          }
          [data-theme="dark"] .mpj-mobile-icon-box {
            background: rgba(59, 130, 246, 0.2);
            color: #60A5FA;
          }
          .mpj-mobile-heading {
            font-size: 14px;
            font-weight: 800;
            color: var(--text-primary);
            margin: 0;
            line-height: 1.2;
            letter-spacing: -0.01em;
          }
          .mpj-mobile-sub {
            font-size: 10px;
            color: var(--text-muted);
            margin: 1px 0 0;
            line-height: 1.2;
          }
          .mpj-mobile-controls {
            display: flex;
            align-items: center;
            gap: 6px;
          }
          .mpj-mobile-counter {
            font-size: 10px;
            font-weight: 700;
            color: var(--text-muted);
            background: var(--bg-secondary);
            border: 1px solid var(--border-color);
            padding: 2px 8px;
            border-radius: 20px;
            letter-spacing: 0.03em;
          }
          .mpj-nav-btn {
            width: 28px;
            height: 28px;
            border-radius: 8px;
            border: 1px solid var(--border-color);
            background: var(--bg-secondary);
            color: var(--text-primary);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: transform 0.15s ease, background 0.15s ease;
            padding: 0;
            -webkit-tap-highlight-color: transparent;
          }
          .mpj-nav-btn:active:not(:disabled) {
            transform: scale(0.92);
          }
          .mpj-nav-btn:disabled {
            opacity: 0.35;
            cursor: not-allowed;
          }

          /* ── Snap Track ── */
          .mpj-feat-track {
            display: flex;
            gap: 12px;
            overflow-x: auto;
            scroll-snap-type: x mandatory;
            scroll-padding-left: 2px;
            margin: 0;
            padding: 4px 2px 14px;
            -webkit-overflow-scrolling: touch;
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
          .mpj-feat-track::-webkit-scrollbar {
            display: none;
          }
          .mpj-feat-track::after {
            content: '';
            flex: 0 0 4px;
          }

          /* ── Individual snap card (mirrors .medu-snap-card) ── */
          .mpj-feat-slide {
            flex: 0 0 85%;
            min-width: 85%;
            max-width: 85%;
            scroll-snap-align: start;
            box-sizing: border-box;
            background: var(--bg-secondary, #FFFFFF);
            border: 1.5px solid var(--border-color, #CBD5E1);
            border-radius: 16px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
            padding: 14px 15px;
            display: flex;
            flex-direction: column;
            cursor: pointer;
            transition: transform 0.15s ease, border-color 0.15s ease;
            -webkit-tap-highlight-color: transparent;
            position: relative;
            overflow: hidden;
          }
          .mpj-feat-slide:active {
            transform: scale(0.985);
          }
          [data-theme="dark"] .mpj-feat-slide {
            background: var(--bg-secondary, #161B22);
            border-color: rgba(255, 255, 255, 0.14);
            box-shadow: 0 4px 18px rgba(0, 0, 0, 0.28);
          }

          .mpj-feat-top-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 8px;
            gap: 6px;
          }

          .mpj-feat-badge {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            border-radius: 12px;
            padding: 2.5px 8px;
            border: 1.2px solid;
            font-size: 9.5px;
            font-weight: 600;
            letter-spacing: 0.02em;
            white-space: nowrap;
          }
          .mpj-badge-dot {
            width: 4.5px;
            height: 4.5px;
            border-radius: 50%;
            background: currentColor;
          }

          .mpj-feat-badge--blue {
            background: rgba(59, 130, 246, 0.08);
            border-color: rgba(59, 130, 246, 0.25);
            color: #2563EB;
          }
          [data-theme="dark"] .mpj-feat-badge--blue {
            background: rgba(59, 130, 246, 0.15);
            border-color: rgba(59, 130, 246, 0.32);
            color: #60A5FA;
          }

          .mpj-feat-badge--purple {
            background: rgba(99, 102, 241, 0.08);
            border-color: rgba(99, 102, 241, 0.25);
            color: #6366F1;
          }
          [data-theme="dark"] .mpj-feat-badge--purple {
            background: rgba(99, 102, 241, 0.15);
            border-color: rgba(99, 102, 241, 0.32);
            color: #818CF8;
          }

          .mpj-feat-badge--green {
            background: rgba(16, 185, 129, 0.08);
            border-color: rgba(16, 185, 129, 0.25);
            color: #059669;
          }
          [data-theme="dark"] .mpj-feat-badge--green {
            background: rgba(16, 185, 129, 0.15);
            border-color: rgba(16, 185, 129, 0.32);
            color: #34D399;
          }

          .mpj-feat-score {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            background: rgba(245, 158, 11, 0.1);
            border: 1.2px solid rgba(245, 158, 11, 0.3);
            color: #D97706;
            font-size: 9.5px;
            font-weight: 700;
            padding: 2px 7px;
            border-radius: 12px;
            white-space: nowrap;
          }
          [data-theme="dark"] .mpj-feat-score {
            background: rgba(245, 158, 11, 0.16);
            border-color: rgba(245, 158, 11, 0.35);
            color: #FBBF24;
          }

          .mpj-feat-title {
            font-size: 14.5px;
            font-weight: 700;
            color: var(--text-primary);
            margin: 0 0 4px;
            letter-spacing: -0.015em;
            line-height: 1.25;
          }

          .mpj-feat-sub {
            display: flex;
            align-items: center;
            gap: 4px;
            font-size: 10.5px;
            font-weight: 600;
            color: var(--primary-blue, #3B82F6);
            margin: 0 0 8px;
            line-height: 1.3;
          }

          .mpj-feat-desc {
            font-size: 11px;
            color: var(--text-secondary);
            line-height: 1.5;
            margin: 0 0 10px;
            flex: 1;
            display: -webkit-box;
            -webkit-line-clamp: 3;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }

          .mpj-feat-tags {
            display: flex;
            flex-wrap: wrap;
            gap: 5px;
            margin-bottom: 12px;
          }

          .mpj-feat-tag {
            font-size: 9px;
            font-weight: 500;
            border-radius: 5px;
            padding: 2px 7px;
            border: 1px solid var(--border-color, #CBD5E1);
            background: var(--bg-primary, #F9FAFB);
            color: var(--text-muted, #6B7280);
            line-height: 1.25;
          }
          [data-theme="dark"] .mpj-feat-tag {
            background: var(--bg-primary, #0D1117);
            border-color: rgba(255, 255, 255, 0.12);
            color: var(--text-muted, #9CA3AF);
          }

          .mpj-feat-actions {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-top: auto;
            padding-top: 4px;
          }

          .mpj-feat-links {
            display: flex;
            align-items: center;
            gap: 6px;
          }

          .mpj-feat-icon-btn {
            width: 26px;
            height: 26px;
            border-radius: 7px;
            border: 1px solid var(--border-color);
            background: var(--bg-primary);
            color: var(--text-secondary);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.15s ease;
            padding: 0;
            -webkit-tap-highlight-color: transparent;
          }
          .mpj-feat-icon-btn:active {
            color: var(--primary-blue);
            border-color: var(--primary-blue);
            transform: scale(0.92);
          }

          .mpj-feat-action-btn {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 10.5px;
            font-weight: 600;
            color: var(--primary-blue, #3B82F6);
            background: none;
            border: none;
            padding: 0;
            cursor: pointer;
            transition: opacity 0.15s;
            -webkit-tap-highlight-color: transparent;
          }
          .mpj-feat-action-btn:active {
            opacity: 0.7;
          }

          /* ── Dots pagination ── */
          .mpj-feat-dots {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 5px;
            margin-top: 6px;
            margin-bottom: 14px;
          }
          .mpj-feat-dot {
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: var(--border-color, #E5E7EB);
            border: none;
            padding: 0;
            cursor: pointer;
            transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
          }
          .mpj-feat-dot.active {
            background: var(--primary-blue, #3B82F6);
            width: 14px;
            border-radius: 3px;
          }
        }
      `}</style>
      <style>{`
        /* ── RollingText styles (Projects) ── */
        .rolling-text-root {
          display: inline-block;
          max-width: 100%;
          text-align: left;
          font-size: clamp(20px, 3vw, 32px);
          font-weight: 800;
          letter-spacing: -0.04em;
          line-height: 1;
          text-transform: uppercase;
          --rolling-accent: var(--primary-blue, #007bff);
        }
      `}</style>

      {/* Desktop-only RollingText section title */}
      {!isMobile && (
        <div style={{ marginBottom: '16px' }}>
          <RollingText text="MY PROJECTS" speed={0.06} duration={3} />
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '8px 0 0' }}>
            Featured applications, machine learning systems &amp; open source work
          </p>
        </div>
      )}

      {/* Content Rendering with cross-fade */}
      <AnimatePresence mode="wait">
        {loading ? (
          <m.div
            key="proj-skel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
          >
            <ProjectSkeleton count={isMobile ? 3 : 6} />
          </m.div>
        ) : isMobile ? (
        /* ── Mobile unified project card ─────────────────────────────────── */
        <m.div
          key="proj-mobile"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          style={{ width: '100%', padding: embedMode ? '0' : '4px 0 32px' }}
        >
          {!embedMode && (
            <header className="pm-head">
              <span className="pm-num" aria-hidden="true">03</span>
              <div>
                <h2>Projects</h2>
                <p>Showcase of intelligent digital applications &amp; systems</p>
              </div>
            </header>
          )}
          <MobileProjectCard
            projects={mobileProjects}
            onViewDetails={(proj) => {
              const needle = String(proj?.title || '').trim().toLowerCase();
              const matched = (projectsData || []).find((item) => {
                const title = String(item?.title || '').trim().toLowerCase();
                if (title === needle) return true;
                if (needle.includes('sms') && title.includes('sms')) return true;
                if (needle.includes('sentiment') && title.includes('sentiment')) return true;
                if (needle.includes('retail') && title.includes('retail')) return true;
                return false;
              });
              setSelectedProject(matched || proj);
            }}
          />
        </m.div>
      ) : (
        /* Desktop Grid View - Upgraded Cards */
        <div className="pc-grid">
          {(projectsData || []).map((project) => {
            const cat = getProjectCategory(project);
            const topStat = project.stats?.[0];
            const metricText = topStat
              ? `${topStat.prefix || ''}${topStat.value}${topStat.suffix || ''} ${topStat.label}`
              : (project.metric || null);
            const pipelineList = (project.pipeline || []).map((s) => (typeof s === 'string' ? s : s.label || s.name));
            const techList = Array.isArray(project.tags) ? project.tags : [];

            return (
              <ProjectCard
                key={project.id || project.title}
                category={cat}
                title={project.title}
                description={project.description}
                metric={metricText}
                pipeline={pipelineList}
                tech={techList}
                link={`/projects/${project.id || project.title}`}
                github={project.githubUrl || project.github}
                onCardClick={() => setSelectedProject(project)}
              />
            );
          })}
        </div>
      )}
      </AnimatePresence>

      {/* Accessible Desktop Detail Slide Drawer & Mobile Bottom Sheet */}
      <AnimatePresence>
        {selectedProject && (
          <ProjectModal
            project={selectedProject}
            projects={projectsData}
            onSelectProject={setSelectedProject}
            onClose={() => setSelectedProject(null)}
            isMobile={isMobile}
          />
        )}
      </AnimatePresence>
    </ScrollReveal>
  );
}
