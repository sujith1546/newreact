import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ScrollReveal, RollingText } from '../components';
import { ChevronLeft, ChevronRight, ExternalLink, Zap, Brain, Code2, Database, Sparkles, Search, X, Star, ChevronDown, ArrowRight } from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { motion, m, AnimatePresence } from 'framer-motion';
import useRealtimeData from '../hooks/useRealtimeData';
import { getProjectCaseStudy } from '../data/projectBlueprints';
import { DURATIONS, PRESS_TAP, SPRINGS, VARIANTS, VIEWPORT_ONCE, useReducedMotion } from '../styles/motion';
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

function projectMatchesCategory(project, filterCat) {
  if (!filterCat || filterCat === 'All') return true;
  const normCat = getProjectCategory(project).toLowerCase().replace(/[^a-z0-9]/g, '');
  const normFilter = filterCat.toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normCat === normFilter || normCat.includes(normFilter) || normFilter.includes(normCat)) return true;
  const tags = Array.isArray(project?.tags) ? project.tags : [];
  return tags.some((t) => {
    const tl = String(t).toLowerCase();
    if (filterCat === 'AI & ML') {
      return tl.includes('ai') || tl.includes('ml') || tl.includes('rag') || tl.includes('nlp') || tl.includes('finbert') || tl.includes('gemini') || tl.includes('pytorch') || tl.includes('tensorflow');
    }
    if (filterCat === 'Full Stack') {
      return tl.includes('react') || tl.includes('fastapi') || tl.includes('supabase') || tl.includes('node') || tl.includes('stack');
    }
    if (filterCat === 'Data Science') {
      return tl.includes('data') || tl.includes('pandas') || tl.includes('scikit') || tl.includes('xgb') || tl.includes('lightgbm') || tl.includes('analytics');
    }
    return tl.includes(filterCat.toLowerCase());
  });
}

function getBadgeTheme(category = '') {
  const c = category.toLowerCase();
  if (c.includes('ai') || c.includes('ml') || c.includes('nlp')) return 'purple';
  if (c.includes('full') || c.includes('stack') || c.includes('web')) return 'blue';
  return 'green';
}

/* ─── Inline SVG Metric Sparkline (animates on enter view) ─── */
function ProjectSparkline({ theme = 'blue', seed = 0, reduced = false }) {
  const strokeMap = {
    blue: 'var(--accent-primary, #2563eb)',
    purple: '#7c3aed',
    green: 'var(--accent-secondary, #059669)',
  };
  const stroke = strokeMap[theme] || strokeMap.blue;
  const variantPaths = [
    'M2 15 L11 11 L20 13 L29 6 L38 8 L48 2',
    'M2 14 L12 14 L21 9 L30 11 L39 5 L48 3',
    'M2 16 L10 12 L20 7 L29 10 L38 4 L48 2',
  ];
  const d = variantPaths[seed % variantPaths.length];

  return (
    <svg width="50" height="18" viewBox="0 0 50 18" fill="none" aria-hidden="true">
      <m.path
        d={d}
        stroke={stroke}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? { pathLength: 1, opacity: 1 } : { pathLength: 0, opacity: 0.4 }}
        whileInView={{ pathLength: 1, opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={reduced ? { duration: 0.01 } : { duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/* ─── Interactive Inline Pipeline Micro-Demo (Stripe Showcase Technique) ─── */
function ProjectPipelineDemo({ project, reduced }) {
  const study = useMemo(() => getProjectCaseStudy(project), [project]);
  const steps = (study?.pipeline || []).slice(0, 3);
  const [activeIdx, setActiveIdx] = useState(0);

  if (steps.length === 0) return null;
  const activeStep = steps[activeIdx] || steps[0];

  return (
    <div
      className="mcf-proj-demo"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="mcf-proj-demo-head">
        <span className="mcf-proj-demo-kicker">Interactive pipeline</span>
        {activeStep.latency && (
          <span className="mcf-proj-demo-lat tnum">{activeStep.latency}</span>
        )}
      </div>

      <div className="mcf-proj-demo-steps" role="tablist" aria-label="Pipeline stages">
        {steps.map((st, idx) => {
          const isCurrent = idx === activeIdx;
          const shortName = String(st.name || st.label || `Step ${idx + 1}`).split(' ')[0];
          return (
            <button
              key={`${st.name || idx}`}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              className={`mcf-proj-demo-step${isCurrent ? ' is-active' : ''}`}
              onClick={() => {
                haptic.light();
                setActiveIdx(idx);
              }}
            >
              <span className="mcf-proj-demo-idx tnum">{idx + 1}</span>
              <span>{shortName}</span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <m.p
          key={activeIdx}
          className="mcf-proj-demo-note"
          initial={reduced ? { opacity: 1 } : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
          transition={{ duration: reduced ? 0.01 : DURATIONS.fast }}
        >
          <strong>{activeStep.name}:</strong> {activeStep.note || activeStep.opLabel}
        </m.p>
      </AnimatePresence>
    </div>
  );
}

/* ─── Mobile Vertical Project Feed (3 cards + "View all N") ─── */
function MobileProjectFeed({ projects, onOpen }) {
  const reduced = useReducedMotion();
  const [expanded, setExpanded] = useState(false);

  if (projects.length === 0) return null;

  const INITIAL_COUNT = 3;
  const visibleProjects = expanded ? projects : projects.slice(0, INITIAL_COUNT);
  const hiddenCount = Math.max(0, projects.length - INITIAL_COUNT);

  return (
    <div className="mcf-proj-wrap">
      <m.div
        className="mcf-proj-list"
        variants={reduced ? undefined : VARIANTS.stagger}
        initial={reduced ? false : 'hidden'}
        whileInView={reduced ? undefined : 'visible'}
        viewport={VIEWPORT_ONCE}
      >
        {visibleProjects.map((project, i) => {
          const category = getProjectCategory(project);
          const badgeTheme = getBadgeTheme(category);
          const techTags = Array.isArray(project.tags)
            ? project.tags
            : typeof project.tags === 'string'
              ? project.tags.split(',').map((t) => t.trim()).filter(Boolean)
              : [];
          const shownTags = techTags.slice(0, 3);
          const extraTagCount = Math.max(0, techTags.length - 3);
          const CategoryIcon = category === 'AI & ML' ? Brain : category === 'Full Stack' ? Code2 : Database;

          const metricMatch = (project.description || '').match(/(\d+[%.+k]+)/i);
          const metric = project.stats?.[0]?.value || (metricMatch ? metricMatch[1] : null);
          const scoreText = metric || (project.liveUrl ? 'Live' : null);

          return (
            <m.article
              key={project.id || project.title || i}
              custom={i}
              variants={reduced ? undefined : VARIANTS.fadeUp}
              whileTap={reduced ? undefined : PRESS_TAP}
              className="mcf-proj-card"
              onClick={() => {
                haptic.light();
                onOpen(project);
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  haptic.light();
                  onOpen(project);
                }
              }}
              aria-label={`${project.title}, ${category}. Open case study`}
            >
              <div className="mcf-proj-top">
                <div className="mcf-proj-id-wrap">
                  <div
                    className={`mcf-proj-chip mcf-proj-chip--${badgeTheme}`}
                    aria-hidden="true"
                  >
                    <CategoryIcon size={16} />
                  </div>
                  <div className="mcf-proj-title-block">
                    <span className={`mpj-feat-badge mpj-feat-badge--${badgeTheme}`}>
                      <span className="mpj-badge-dot" />
                      {category}
                    </span>
                    <h3 className="mcf-proj-title">{project.title}</h3>
                  </div>
                </div>

                <div className="mcf-proj-metric-col">
                  <ProjectSparkline theme={badgeTheme} seed={i} reduced={reduced} />
                  {scoreText && (
                    <span className="mcf-proj-metric-chip tnum">
                      <Star size={9} style={{ color: '#F59E0B' }} aria-hidden="true" />
                      <span>{scoreText}</span>
                    </span>
                  )}
                </div>
              </div>

              <p className="mcf-proj-desc">{project.description || ''}</p>

              {/* Inline Interactive Micro-Demo on top 2 flagship projects */}
              {i < 2 && <ProjectPipelineDemo project={project} reduced={reduced} />}

              {shownTags.length > 0 && (
                <div className="mpj-feat-tags" style={{ marginBottom: 4 }}>
                  {shownTags.map((t) => (
                    <span key={t} className="mpj-feat-tag">
                      {t}
                    </span>
                  ))}
                  {extraTagCount > 0 && (
                    <span className="mpj-feat-tag tnum">+{extraTagCount}</span>
                  )}
                </div>
              )}

              <div className="mcf-proj-foot" onClick={(e) => e.stopPropagation()}>
                <div className="mpj-feat-links">
                  {project.githubUrl && (
                    <button
                      type="button"
                      className="mpj-feat-icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(project.githubUrl, '_blank', 'noopener,noreferrer');
                      }}
                      aria-label={`${project.title} GitHub repository`}
                    >
                      <FaGithub size={13} />
                    </button>
                  )}
                  {project.liveUrl && (
                    <button
                      type="button"
                      className="mpj-feat-icon-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        window.open(project.liveUrl, '_blank', 'noopener,noreferrer');
                      }}
                      aria-label={`${project.title} live demo`}
                    >
                      <ExternalLink size={13} />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  className="mpj-feat-action-btn"
                  onClick={() => {
                    haptic.light();
                    onOpen(project);
                  }}
                >
                  <span>Case Study</span>
                  <ArrowRight size={13} className="mcf-proj-cta-arrow" aria-hidden="true" />
                </button>
              </div>
            </m.article>
          );
        })}
      </m.div>

      {hiddenCount > 0 && (
        <m.button
          type="button"
          whileTap={reduced ? undefined : PRESS_TAP}
          transition={SPRINGS.snappy}
          className="mcf-expand-toggle"
          aria-expanded={expanded}
          onClick={() => setExpanded((v) => !v)}
        >
          <span>{expanded ? 'Show fewer projects' : `View all ${projects.length} projects (+${hiddenCount})`}</span>
          <ChevronDown
            size={14}
            aria-hidden="true"
            style={{
              transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)',
              transition: 'transform 0.2s ease',
            }}
          />
        </m.button>
      )}
    </div>
  );
}

export default function Projects({ embedMode = false }) {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth <= 900);
  const { data: projectsData, loading } = useRealtimeData('projects', { orderColumn: 'created_at', ascending: true, disableRealtime: true });
  
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const categories = ['All', 'AI & ML', 'Full Stack', 'Data Science'];

  const filteredProjects = useMemo(() => {
    return (projectsData || []).filter(project => {
      const cat = getProjectCategory(project);
      const matchesCategory = projectMatchesCategory(project, activeCategory);

      if (!searchQuery.trim()) return matchesCategory;

      const q = searchQuery.toLowerCase();
      const matchesQuery =
        (project.title && project.title.toLowerCase().includes(q)) ||
        (project.description && project.description.toLowerCase().includes(q)) ||
        (project.tags && project.tags.some(t => t.toLowerCase().includes(q))) ||
        cat.toLowerCase().includes(q);

      return matchesCategory && matchesQuery;
    });
  }, [projectsData, activeCategory, searchQuery]);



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

          /* Filter chips row (Stripe/Groww obsidian segmented tabs with layoutId pill) */
          .mpj-filter-row {
            display: flex;
            flex-wrap: wrap;
            gap: 6px;
            padding: 4px;
            margin-bottom: 14px;
            border-radius: 14px;
            background: rgba(255, 255, 255, 0.06);
            border: 1px solid rgba(255, 255, 255, 0.11);
          }

          /* Vertical Project Feed inside Midnight Obsidian Band */
          .mcf-proj-wrap {
            display: flex;
            flex-direction: column;
            gap: 14px;
          }
          .mcf-proj-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
          }
          .mcf-proj-card {
            background: var(--mob-band-dark-surface, #121a2f);
            border: 1px solid var(--mob-band-dark-line, rgba(255, 255, 255, 0.12));
            border-radius: var(--r-20, 20px);
            padding: 15px;
            box-shadow: 0 8px 24px -8px rgba(0, 0, 0, 0.45);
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
            color: #f8fafc;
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
            background: rgba(255, 255, 255, 0.08);
            border: 1px solid rgba(255, 255, 255, 0.14);
            color: #f8fafc;
          }
          .mcf-proj-desc {
            margin: 0;
            font-size: 12.8px;
            line-height: 1.5;
            color: #cbd5e1;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }

          /* Inline Interactive Pipeline Micro-Demo inside Obsidian Card */
          .mcf-proj-demo {
            background: rgba(7, 11, 22, 0.65);
            border: 1px solid rgba(255, 255, 255, 0.1);
            border-radius: 12px;
            padding: 10px 11px;
            display: flex;
            flex-direction: column;
            gap: 7px;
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
            color: #94a3b8;
          }
          .mcf-proj-demo-lat {
            font-family: var(--font-mono);
            font-size: 10px;
            font-weight: 700;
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
            border: 1px solid rgba(255, 255, 255, 0.1);
            background: rgba(255, 255, 255, 0.04);
            color: #94a3b8;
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
            background: rgba(37, 99, 235, 0.28);
            border-color: rgba(96, 165, 250, 0.65);
            color: #ffffff;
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
            color: #cbd5e1;
          }
          .mcf-proj-demo-note strong {
            color: #f8fafc;
          }

          .mcf-section--obsidian .mpj-feat-tag {
            background: rgba(255, 255, 255, 0.07);
            border-color: rgba(255, 255, 255, 0.12);
            color: #cbd5e1;
          }

          .mcf-section--obsidian .mpj-feat-icon-btn {
            background: rgba(255, 255, 255, 0.07);
            border-color: rgba(255, 255, 255, 0.14);
            color: #e2e8f0;
          }

          .mcf-section--obsidian .mpj-feat-action-btn {
            background: #2563eb;
            border: 1px solid rgba(255, 255, 255, 0.16);
            color: #ffffff;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            padding: 6px 12px;
            border-radius: 999px;
            font-size: 11.5px;
            font-weight: 700;
            cursor: pointer;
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
            border-top: 1px solid rgba(255, 255, 255, 0.1);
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
            color: #94a3b8;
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
            background: #2563eb;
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
            background: rgba(255,255,255,0.12);
          }
          .mpj-filter-chip--active .mpj-filter-count { background: rgba(255,255,255,0.22); color: #fff; }

          .mcf-proj-search {
            width: 100%;
            height: 40px;
            padding: 0 34px 0 36px;
            border-radius: 12px;
            background: rgba(255, 255, 255, 0.07);
            border: 1px solid rgba(255, 255, 255, 0.14);
            color: #f8fafc;
            font-size: 12.5px;
            font-weight: 500;
            outline: none;
            box-sizing: border-box;
          }
          .mcf-proj-search::placeholder {
            color: #94a3b8;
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
        /* ── Mobile Vertical Project Feed ───────────────────────────────────── */
        <m.div
          key="proj-mobile"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          style={{ width: '100%', padding: embedMode ? '2px 0 4px' : '4px 0 40px' }}
        >
          {!embedMode && (
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <p style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.22em', textTransform: 'uppercase', margin: '0 0 6px' }}>
                ENGINEERED SYSTEMS
              </p>
              <h1 style={{ fontSize: '22px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 8px', letterSpacing: '-0.025em', lineHeight: 1.2 }}>
                Production Apps &amp; ML Models
              </h1>
              <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 auto', lineHeight: 1.55 }}>
                Explore intelligent applications, ML pipelines, and full-stack solutions.
              </p>
            </div>
          )}

          {/* Search bar */}
          <div style={{ position: 'relative', width: '100%', marginBottom: '10px' }}>
            <Search size={14} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#94a3b8', pointerEvents: 'none' }} aria-hidden="true" />
            <input
              type="text"
              className="mcf-proj-search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search projects, stack, models..."
              aria-label="Search projects"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute', right: '10px', top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', padding: 0,
                  color: '#94a3b8', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}
              >
                <X size={14} />
              </button>
            )}
          </div>

          {/* Category filter segmented tabs with shared layoutId */}
          <div className="mpj-filter-row" role="group" aria-label="Project categories">
            {categories.map(cat => {
              const count = (projectsData || []).filter(p => projectMatchesCategory(p, cat)).length;
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => {
                    haptic.light();
                    setActiveCategory(cat);
                  }}
                  className={`mpj-filter-chip${isSelected ? ' mpj-filter-chip--active' : ''}`}
                  aria-pressed={isSelected}
                >
                  {isSelected && (
                    <m.span
                      layoutId="mcf-proj-filter-pill"
                      className="mpj-filter-pill-bg"
                      transition={SPRINGS.snappy}
                      aria-hidden="true"
                    />
                  )}
                  <span>{cat}</span>
                  <span className="mpj-filter-count tnum">{count}</span>
                </button>
              );
            })}
          </div>

          {/* Vertical Stack or Empty State */}
          {filteredProjects.length > 0 ? (
            <MobileProjectFeed projects={filteredProjects} onOpen={setSelectedProject} />
          ) : (
            <div style={{
              textAlign: 'center', padding: '36px 16px',
              background: 'var(--bg-secondary)', border: '1px solid var(--border-color)',
              borderRadius: '16px', display: 'flex', flexDirection: 'column',
              alignItems: 'center', gap: '8px', marginTop: '8px'
            }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '12px', background: 'rgba(239,68,68,0.1)', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '4px' }}>
                <Search size={18} />
              </div>
              <h3 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>No projects found</h3>
              <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', margin: 0 }}>Try a different keyword or reset filters.</p>
              <button
                type="button"
                onClick={() => { setSearchQuery(''); setActiveCategory('All'); }}
                style={{ marginTop: '8px', padding: '6px 16px', borderRadius: '20px', border: 'none', background: 'var(--primary-blue)', color: '#fff', fontSize: '11.5px', fontWeight: 700, cursor: 'pointer' }}
              >
                Reset Filters
              </button>
            </div>
          )}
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
