import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import {
  X, Sparkles, MessageSquare, Database, ShieldCheck, TrendingUp, Newspaper,
  Brain, Eye, Smile, Receipt, Sliders, Layers, Cpu, Terminal, CheckCircle2,
  Globe, Play, Activity, Clock, ArrowRight, ChevronLeft, ChevronRight,
  Code2, Lock, Box
} from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import { getProjectCaseStudy } from '../../data/projectBlueprints';
import ArchitectureDiagram from './ArchitectureDiagram';
import SyntaxCodeBlock from './SyntaxCodeBlock';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import { SPRINGS, useReducedMotion } from '../../styles/motion';

const pipelineIconMap = {
  MessageSquare, Database, ShieldCheck, TrendingUp, Newspaper,
  Brain, Eye, Smile, Receipt, Sliders, Layers, Cpu, Terminal
};

const GAUGE_COLORS = {
  blue: '#2563eb',
  green: '#047857',
  purple: '#7c3aed',
};

/**
 * Animated circular telemetry ring gauge for Overview benchmarks.
 */
function BenchmarkGauge({ label, value, percent = 85, tone = 'blue', reducedMotion = false }) {
  const pct = Math.min(Math.max(Number(percent) || 0, 0), 100);
  const size = 44;
  const r = (size - 7) / 2;
  const circ = 2 * Math.PI * r;
  const stroke = GAUGE_COLORS[tone] || GAUGE_COLORS.blue;
  const offset = circ - (pct / 100) * circ;

  return (
    <div className="psd-gauge-card">
      <div className="psd-gauge-ring" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }} aria-hidden="true">
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" className="psd-gauge-track" strokeWidth={4.5} />
          <motion.circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={stroke}
            strokeWidth={4.5}
            strokeLinecap="round"
            strokeDasharray={circ}
            initial={reducedMotion ? { strokeDashoffset: offset } : { strokeDashoffset: circ }}
            animate={{ strokeDashoffset: offset }}
            transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
          />
        </svg>
        <span className="psd-gauge-pct">{pct}%</span>
      </div>
      <div className="psd-gauge-info">
        <span className="psd-gauge-val">{value}</span>
        <span className="psd-gauge-lbl">{label}</span>
      </div>
    </div>
  );
}

/**
 * Minimal geometric schematic SVG when a project has no 3D render image.
 */
function FallbackVisualGraphic() {
  return (
    <svg viewBox="0 0 180 180" className="psd-fallback-svg" aria-hidden="true">
      <defs>
        <linearGradient id="psd-fb-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2563eb" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0.14" />
        </linearGradient>
      </defs>
      <circle cx="90" cy="90" r="62" fill="url(#psd-fb-grad)" />
      <circle cx="90" cy="90" r="44" fill="none" stroke="#2563eb" strokeOpacity="0.28" strokeDasharray="5 4" />
      <rect x="65" y="65" width="50" height="50" rx="13" fill="#ffffff" stroke="#2563eb" strokeWidth="2" />
      <path d="M79 90l7.5 7.5L102 80" fill="none" stroke="#2563eb" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function ProjectModal({
  project,
  onClose,
  isMobile = false,
  projects = [],
  onSelectProject,
}) {
  const [tab, setTab] = useState(0);
  const [activeStage, setActiveStage] = useState(0);
  const [isTracing, setIsTracing] = useState(false);
  const [activeLayer, setActiveLayer] = useState(0);

  const triggerElementRef = useRef(null);
  const drawerRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const prefersReducedMotion = useReducedMotion();
  const dragControls = useDragControls();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: Boolean(project && isMobile),
    onClose: () => onCloseRef.current?.(),
    sheetRef: drawerRef,
    sheetKey: `project-${project?.id || 'modal'}`,
  });

  useEffect(() => {
    setTab(0);
    setActiveStage(0);
    setActiveLayer(0);
    setIsTracing(false);
  }, [project?.id, project?.title]);

  useEffect(() => {
    if (isMobile) return;
    triggerElementRef.current = document.activeElement;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusable = drawerRef.current?.querySelector('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    focusable?.focus();
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      triggerElementRef.current?.focus?.();
    };
  }, [isMobile]);

  const study = getProjectCaseStudy(project);
  const stageCount = study?.pipeline?.length || 0;

  // Interactive Pipeline Trace stepper animation
  useEffect(() => {
    if (!isTracing || stageCount === 0) return;
    let step = 0;
    setActiveStage(0);
    const id = setInterval(() => {
      step += 1;
      if (step >= stageCount) {
        clearInterval(id);
        setIsTracing(false);
      } else {
        setActiveStage(step);
      }
    }, 700);
    return () => clearInterval(id);
  }, [isTracing, stageCount]);

  if (!project || !study) return null;

  const {
    category, heroImage, deploymentSub, metrics, stack, highlights, benchmarks,
    pipeline: enrichedPipeline, architecture, architectureZone, guarantees,
    codeFiles, traceScenarios, sampleIO, sourceUrl, demoUrl
  } = study;

  const pipeline = enrichedPipeline.map((p) => {
    let IconComp = Sparkles;
    if (p.icon && (typeof p.icon === 'function' || typeof p.icon === 'object')) {
      IconComp = p.icon;
    } else if (p.iconName && pipelineIconMap[p.iconName]) {
      IconComp = pipelineIconMap[p.iconName];
    }
    return { ...p, icon: IconComp };
  });

  const tabMeta = [
    { key: 'Overview', Icon: Layers },
    ...(pipeline.length > 0 ? [{ key: 'Pipeline', Icon: Activity }] : []),
    ...(architecture ? [{ key: 'Architecture', Icon: Cpu }] : []),
    ...(codeFiles ? [{ key: 'Code', Icon: Code2 }] : []),
  ];

  const currentProjectIdx = Array.isArray(projects)
    ? projects.findIndex((p) => (p.id && p.id === project.id) || p.title === project.title)
    : -1;
  const canSwitchProject = Array.isArray(projects) && projects.length > 1 && typeof onSelectProject === 'function' && currentProjectIdx !== -1;

  const switchProject = (delta) => {
    if (!canSwitchProject) return;
    const nextIdx = (currentProjectIdx + delta + projects.length) % projects.length;
    onSelectProject(projects[nextIdx]);
  };

  const jumpToPipeline = () => {
    const pipeTabIdx = tabMeta.findIndex((t) => t.key === 'Pipeline');
    if (pipeTabIdx !== -1) {
      setIsTracing(false);
      setActiveStage(0);
      setTab(pipeTabIdx);
    }
  };

  const activeStageObj = pipeline[activeStage] || pipeline[0] || null;
  const DomainIcon = category.toLowerCase().includes('ai') || category.toLowerCase().includes('ml')
    ? Brain
    : category.toLowerCase().includes('data')
      ? TrendingUp
      : Box;

  const drawerVariants = prefersReducedMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.15 } }
    : isMobile
      ? { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' }, transition: SPRINGS.snappy }
      : { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '100%' }, transition: { type: 'spring', damping: 32, stiffness: 340, mass: 0.85 } };

  const sharedChipLayoutId = undefined;

  return createPortal(
    <div className="psd-root" role="dialog" aria-modal="true" aria-label={project.title}>
      <motion.div
        className="psd-backdrop"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        style={isMobile && !prefersReducedMotion ? { opacity: backdropOpacity } : undefined}
        onClick={onClose}
      />

      <motion.aside
        ref={drawerRef}
        tabIndex={-1}
        className={`psd-panel${isMobile ? ' psd-panel--mobile' : ''}`}
        {...drawerVariants}
        drag={isMobile && !prefersReducedMotion ? 'y' : false}
        dragControls={dragControls}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.05, bottom: 0.42 }}
        onDragEnd={isMobile ? handleDragEnd : undefined}
        style={isMobile && !prefersReducedMotion ? { y: dragY } : undefined}
      >
        <div className="psd-accent-bar" />

        {isMobile && (
          <div
            onPointerDown={(e) => {
              if (!prefersReducedMotion) dragControls.start(e);
            }}
            style={{
              padding: '8px 0 2px',
              touchAction: 'none',
              cursor: 'grab',
              display: 'flex',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <div style={{ width: 36, height: 4, borderRadius: 99, background: 'var(--border-color)' }} />
          </div>
        )}

        {/* ── HEADER ── */}
        <header
          className="psd-header"
          onPointerDown={isMobile ? (e) => {
            if (!e.target.closest('button') && !prefersReducedMotion) dragControls.start(e);
          } : undefined}
        >
          <div className="psd-header-left">
            <motion.div
              layoutId={sharedChipLayoutId}
              className="psd-header-chip"
              aria-hidden="true"
            >
              <DomainIcon size={17} />
            </motion.div>
            <div className="psd-header-meta">
              <div className="psd-category-row">
                <span className="psd-category-badge">
                  <span className="psd-cat-dot" />
                  {category}
                </span>
                <span className="psd-dot-sep" aria-hidden="true">·</span>
                <span className="psd-status-text">Case Study</span>
              </div>
              <h2 className="psd-title">{project.title}</h2>
            </div>
          </div>

          <div className="psd-header-controls">
            {canSwitchProject && (
              <div className="psd-pager" aria-label="Switch project">
                <button
                  type="button"
                  className="psd-pager-btn"
                  onClick={() => switchProject(-1)}
                  aria-label="Previous project"
                  title="Previous project"
                >
                  <ChevronLeft size={14} />
                </button>
                <span className="psd-pager-count">
                  {currentProjectIdx + 1} / {projects.length}
                </span>
                <button
                  type="button"
                  className="psd-pager-btn"
                  onClick={() => switchProject(1)}
                  aria-label="Next project"
                  title="Next project"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            )}
            <button type="button" className="psd-close" onClick={onClose} aria-label="Close drawer">
              <X size={15} strokeWidth={2.4} />
            </button>
          </div>
        </header>

        {/* ── TABS ── */}
        <div className="psd-tabs-bar">
          <div className="psd-tabs-track" style={{ gridTemplateColumns: `repeat(${tabMeta.length}, 1fr)` }}>
            {tabMeta.map(({ key, Icon }, i) => (
              <button
                key={key}
                type="button"
                className={`psd-tab${tab === i ? ' psd-tab--active' : ''}`}
                onClick={() => { setIsTracing(false); setTab(i); }}
              >
                {tab === i && !prefersReducedMotion && (
                  <motion.span
                    layoutId="psd-active-tab-pill"
                    className="psd-tab-pill-bg"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
                <span className="psd-tab-label">
                  <Icon size={12} />
                  <span>{key}</span>
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ── BODY ── */}
        <div className="psd-body">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${project.id || project.title}-${tabMeta[tab]?.key}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: 'easeOut' }}
              className="psd-content"
            >

              {/* TAB 1: OVERVIEW (Calm 3-block layout: Hero Visual + Gauges + Stack & Highlights) */}
              {tabMeta[tab]?.key === 'Overview' && (
                <div className="psd-tab-pane">
                  {/* Block 1: Hero Summary + Framed 3D System Render */}
                  <section className="psd-hero-card">
                    <div className="psd-hero-left">
                      <span className="psd-eyebrow">
                        <Sparkles size={12} /> Overview
                      </span>
                      <p className="psd-about-text">{project.description}</p>
                      <div className="psd-specs-row">
                        <div>
                          <span className="psd-spec-label">DOMAIN</span>
                          <span className="psd-spec-val">{category}</span>
                        </div>
                        <div>
                          <span className="psd-spec-label">DEVELOPER</span>
                          <span className="psd-spec-val">Thota Sujith Reddy</span>
                        </div>
                        <div>
                          <span className="psd-spec-label">KEY BENCHMARK</span>
                          <span className="psd-spec-val">{metrics[0]?.value ? `${metrics[0].value} ${metrics[0].label}` : 'Production SLA'}</span>
                        </div>
                      </div>
                    </div>

                    <div className="psd-hero-visual">
                      {heroImage ? (
                        <img
                          src={heroImage}
                          alt={`${project.title} illustration`}
                          className="psd-hero-img"
                          loading="eager"
                        />
                      ) : (
                        <FallbackVisualGraphic />
                      )}
                    </div>
                  </section>

                  {/* Block 2: Circular Telemetry Gauges */}
                  {benchmarks?.length > 0 && (
                    <section className="psd-gauges-grid">
                      {benchmarks.map((b) => (
                        <BenchmarkGauge
                          key={b.label}
                          label={b.label}
                          value={b.value}
                          percent={b.percent}
                          tone={b.tone}
                          reducedMotion={Boolean(prefersReducedMotion)}
                        />
                      ))}
                    </section>
                  )}

                  {/* Block 3: Text-Only Tech Stack + Key Engineering Highlights */}
                  <section className="psd-card psd-card--fill">
                    {stack.length > 0 && (
                      <div className="psd-stack-block">
                        <div className="psd-card-header">
                          <span className="psd-eyebrow">
                            <Layers size={12} /> Technology Stack
                          </span>
                          {pipeline.length > 0 && (
                            <button type="button" className="psd-link-btn" onClick={jumpToPipeline}>
                              <span>Inspect {pipeline.length}-stage pipeline</span>
                              <ArrowRight size={12} />
                            </button>
                          )}
                        </div>
                        <div className="psd-tech-grid">
                          {stack.map((t, i) => {
                            const label = typeof t === 'string' ? t : t?.name || t;
                            return (
                              <span key={label + i} className="psd-tech-pill">
                                <span>{label}</span>
                              </span>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    <div className="psd-divider" />

                    <div className="psd-hl-section">
                      <div className="psd-card-header">
                        <span className="psd-eyebrow">
                          <ShieldCheck size={12} /> Key Engineering Outcomes
                        </span>
                      </div>
                      <div className="psd-highlights">
                        {highlights.map((hl) => (
                          <div className="psd-hl-item" key={hl.title}>
                            <div className="psd-hl-top">
                              <div className="psd-hl-title-wrap">
                                <span className="psd-hl-icon"><CheckCircle2 size={13} /></span>
                                <strong>{hl.title}</strong>
                              </div>
                              <span className={`psd-hl-badge psd-hl-badge--${hl.tone || 'green'}`}>
                                {hl.badge}
                              </span>
                            </div>
                            <p>{hl.body}</p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* TAB 2: PIPELINE (Streamlined 3-zone layout: Header strip + Timeline + Stage Transform & Budget) */}
              {tabMeta[tab]?.key === 'Pipeline' && (
                <div className="psd-tab-pane">
                  {/* Slim Execution Control Header */}
                  <div className="psd-pipe-topbar">
                    <span className="psd-eyebrow">
                      <Activity size={12} /> Execution Pipeline · {pipeline.length} Stages
                    </span>
                    <button
                      type="button"
                      className={`psd-trace-btn${isTracing ? ' active' : ''}`}
                      onClick={() => setIsTracing((v) => !v)}
                    >
                      <Play size={10} fill="currentColor" />
                      <span>{isTracing ? 'Tracing…' : 'Run Trace'}</span>
                    </button>
                  </div>

                  {/* Connected 4-Stage Timeline */}
                  <section className="psd-stage-timeline">
                    {pipeline.map((step, idx) => {
                      const Icon = step.icon;
                      const isActive = activeStage === idx;
                      const isLast = idx === pipeline.length - 1;
                      return (
                        <div key={step.id + idx} className="psd-stage-row">
                          <div className="psd-stage-spine">
                            <button
                              type="button"
                              aria-label={`Select stage ${idx + 1}: ${step.name}`}
                              className={`psd-stage-dot${isActive ? ' active' : ''}`}
                              style={{ '--stage-accent': step.color }}
                              onClick={() => { setIsTracing(false); setActiveStage(idx); }}
                            >
                              {idx + 1}
                            </button>
                            {!isLast && <span className={`psd-stage-rail${activeStage > idx ? ' passed' : ''}`} />}
                          </div>

                          <div
                            className={`psd-stage-card${isActive ? ' active' : ''}`}
                            style={{ '--stage-accent': step.color }}
                            onClick={() => { setIsTracing(false); setActiveStage(idx); }}
                          >
                            <div className="psd-stage-head">
                              <div className="psd-stage-title-wrap">
                                <span
                                  className="psd-stage-icon-wrap"
                                  style={{ color: step.color, background: `color-mix(in srgb, ${step.color} 13%, transparent)` }}
                                >
                                  <Icon size={14} />
                                </span>
                                <h4 className="psd-stage-title">{step.name}</h4>
                                <span className="psd-stage-role">{step.role}</span>
                              </div>
                              <span className="psd-stage-lat">
                                <Clock size={10} /> {step.latency}
                              </span>
                            </div>
                            <p className="psd-stage-note">{step.note}</p>
                          </div>
                        </div>
                      );
                    })}
                  </section>

                  {/* Unified Bottom Card: Active Stage I/O Transform + Latency Bar */}
                  <section className="psd-card">
                    {activeStageObj && (
                      <>
                        <div className="psd-card-header">
                          <span className="psd-eyebrow">
                            <Terminal size={12} /> Stage 0{activeStage + 1} Data Transform · {activeStageObj.name}
                          </span>
                          <span className="psd-card-count">{activeStageObj.latencyWeight}% budget</span>
                        </div>
                        <div className="psd-inspector-flow">
                          <div className="psd-insp-box">
                            <span className="psd-insp-lbl">INPUT</span>
                            <code className="psd-insp-code">{activeStageObj.inputSample}</code>
                          </div>
                          <div className="psd-insp-mid" style={{ color: activeStageObj.color }}>
                            <span className="psd-insp-op" style={{
                              color: activeStageObj.color,
                              background: `color-mix(in srgb, ${activeStageObj.color} 12%, transparent)`
                            }}>
                              {activeStageObj.opLabel}
                            </span>
                            <ArrowRight size={13} />
                          </div>
                          <div className="psd-insp-box psd-insp-box--out">
                            <span className="psd-insp-lbl psd-insp-lbl--ok">OUTPUT</span>
                            <code className="psd-insp-code">{activeStageObj.outputSample}</code>
                          </div>
                        </div>
                      </>
                    )}

                    <div className="psd-lat-section">
                      <div className="psd-lat-bar" role="img" aria-label="Stage latency distribution">
                        {pipeline.map((step, i) => (
                          <button
                            key={step.id + i}
                            type="button"
                            title={`${step.name}: ${step.latency} (${step.latencyWeight}%)`}
                            className={`psd-lat-seg${activeStage === i ? ' active' : ''}`}
                            style={{ width: `${step.latencyWeight}%`, background: step.color }}
                            onClick={() => { setIsTracing(false); setActiveStage(i); }}
                          />
                        ))}
                      </div>
                      <div className="psd-lat-inline">
                        {pipeline.map((step, i) => (
                          <button
                            type="button"
                            key={step.id + i}
                            className={`psd-lat-dot-btn${activeStage === i ? ' active' : ''}`}
                            onClick={() => { setIsTracing(false); setActiveStage(i); }}
                          >
                            <span className="psd-lat-swatch" style={{ background: step.color }} />
                            <span className="psd-lat-lbl">{step.name}</span>
                            <span className="psd-lat-ms">{step.latency}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {/* TAB 3: ARCHITECTURE (Spacious SVG Topology + 2x2 Clean Cards + Guarantees) */}
              {tabMeta[tab]?.key === 'Architecture' && architecture && (
                <div className="psd-tab-pane">
                  <ArchitectureDiagram
                    layers={architecture}
                    zoneLabel={architectureZone}
                    activeIndex={activeLayer}
                    onSelectLayer={setActiveLayer}
                  />

                  <section className="psd-arch-list">
                    {architecture.map((layer, idx) => {
                      const isActive = activeLayer === idx;
                      return (
                        <div
                          key={layer.code || idx}
                          className={`psd-arch-card${isActive ? ' active' : ''}`}
                          onClick={() => setActiveLayer(idx)}
                          onMouseEnter={() => setActiveLayer(idx)}
                        >
                          <div className="psd-arch-top">
                            <div className="psd-arch-title-row">
                              <span className="psd-arch-badge">{layer.code}</span>
                              <h4 className="psd-arch-title">{layer.title}</h4>
                            </div>
                            <span className="psd-arch-role">{layer.role}</span>
                          </div>
                          <p className="psd-arch-text">{layer.body}</p>
                          {layer.capabilities?.length > 0 && (
                            <div className="psd-arch-caps">
                              {layer.capabilities.map((cap) => (
                                <span key={cap} className="psd-arch-cap">{cap}</span>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </section>

                  <section className="psd-guar-grid">
                    {guarantees.map((g) => (
                      <div key={g.label} className="psd-guar-card">
                        <span className="psd-guar-lbl">{g.label}</span>
                        <span className="psd-guar-val">{g.value}</span>
                      </div>
                    ))}
                  </section>
                </div>
              )}

              {/* TAB 4: CODE */}
              {tabMeta[tab]?.key === 'Code' && codeFiles && (
                <div className="psd-tab-pane">
                  <SyntaxCodeBlock
                    files={codeFiles}
                    sampleIO={sampleIO}
                    traceScenarios={traceScenarios}
                  />
                </div>
              )}

            </motion.div>
          </AnimatePresence>
        </div>

        {/* ── FOOTER (exact calm match with CertificationPanel .cv-footer) ── */}
        <footer className="psd-footer">
          <div className="psd-footer-card">
            <div className="psd-footer-text">
              <span className="psd-footer-title">Project Deployment</span>
              <span className="psd-footer-sub">{deploymentSub}</span>
            </div>
            <div className="psd-footer-actions">
              {sourceUrl && sourceUrl !== '#' && (
                <a href={sourceUrl} target="_blank" rel="noreferrer" className="psd-btn psd-btn-ghost">
                  <FaGithub size={13} />
                  <span>GitHub</span>
                </a>
              )}
              {demoUrl && demoUrl !== '#' ? (
                <a href={demoUrl} target="_blank" rel="noreferrer" className="psd-btn psd-btn-primary">
                  <Globe size={13} />
                  <span>Live Demo</span> <span aria-hidden>→</span>
                </a>
              ) : (
                <span className="psd-internal-badge">
                  <Lock size={11} />
                  <span>Internal Build</span>
                </span>
              )}
            </div>
          </div>
        </footer>
      </motion.aside>
      <ProjectDrawerStyles />
    </div>,
    document.body
  );
}

function ProjectDrawerStyles() {
  return (
    <style>{`
      /* ── Design tokens matching CertificationPanel.css, tokens.css & ProjectCard.css ── */
      .psd-panel {
        --psd-panel-w: 660px;
        --psd-bg: var(--bg-secondary, #ffffff);
        --psd-soft: #f6f7f9;
        --psd-card: #ffffff;
        --psd-ink: #0b0b0f;
        --psd-secondary: #374151;
        --psd-muted: #5b6270;
        --psd-line: #e6e8ec;
        --psd-accent: #2563eb;
        --psd-accent-lite: rgba(37, 99, 235, 0.1);
        --psd-green: #047857;
        --psd-green-bg: #ecfdf5;
        --psd-green-border: #c7f0de;
        --psd-stage-bg: #eef2f6;
        --psd-stage-dot: rgba(15, 23, 42, 0.075);
      }

      /* ── Overlay ── */
      .psd-root {
        position: fixed;
        inset: 0;
        z-index: 99999;
        font-family: var(--font-sans, "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif);
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
      }

      .psd-root *, .psd-root button {
        font-family: inherit;
      }

      .psd-backdrop {
        position: fixed;
        inset: 0;
        background: rgba(11, 11, 15, 0.52);
        backdrop-filter: blur(6px);
        -webkit-backdrop-filter: blur(6px);
      }

      :root[data-tier="low"] .psd-backdrop {
        backdrop-filter: none;
        -webkit-backdrop-filter: none;
      }

      /* ── Drawer Panel ── */
      .psd-panel {
        position: fixed;
        top: 0;
        right: 0;
        bottom: 0;
        width: 100%;
        max-width: var(--psd-panel-w);
        background: var(--psd-bg);
        border-left: 1px solid var(--psd-line);
        box-shadow: -12px 0 40px rgba(0, 0, 0, 0.18);
        display: flex;
        flex-direction: column;
        z-index: 100000;
        overflow: hidden;
        box-sizing: border-box;
        color: var(--psd-ink);
      }

      .psd-panel--mobile {
        max-width: 100%;
        top: auto;
        border-left: none;
        border-top: 1px solid var(--psd-line);
        border-radius: 20px 20px 0 0;
        height: 92dvh;
      }

      .psd-accent-bar {
        height: 3px;
        flex-shrink: 0;
        background: linear-gradient(90deg, var(--psd-accent) 0%, #7c3aed 55%, #06b6d4 100%);
      }

      /* ── HEADER ── */
      .psd-header {
        padding: 14px 20px 12px;
        border-bottom: 1px solid var(--psd-line);
        flex-shrink: 0;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        background: var(--psd-bg);
      }

      .psd-header-left {
        display: flex;
        align-items: center;
        gap: 12px;
        min-width: 0;
        flex: 1;
      }

      .psd-header-chip {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        display: grid;
        place-items: center;
        flex-shrink: 0;
        background: var(--psd-accent-lite);
        color: var(--psd-accent);
      }

      .psd-header-meta {
        min-width: 0;
        flex: 1;
      }

      .psd-category-row {
        display: flex;
        align-items: center;
        gap: 6px;
        margin-bottom: 2px;
      }

      .psd-category-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        font-size: 10.5px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--psd-muted);
      }

      .psd-cat-dot {
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--psd-accent);
      }

      .psd-dot-sep {
        color: var(--psd-muted);
        opacity: 0.5;
        font-size: 11px;
      }

      .psd-status-text {
        font-size: 10.5px;
        font-weight: 600;
        color: var(--psd-muted);
      }

      .psd-title {
        margin: 0;
        font-size: 19px;
        font-weight: 800;
        line-height: 1.22;
        color: var(--psd-ink);
        letter-spacing: -0.02em;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .psd-header-controls {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .psd-pager {
        display: inline-flex;
        align-items: center;
        gap: 2px;
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 999px;
        padding: 2px;
      }

      .psd-pager-btn {
        width: 24px;
        height: 24px;
        border-radius: 50%;
        border: none;
        background: transparent;
        color: var(--psd-muted);
        display: grid;
        place-items: center;
        cursor: pointer;
        padding: 0;
        transition: background 0.15s ease, color 0.15s ease;
      }

      .psd-pager-btn:hover {
        background: var(--psd-card);
        color: var(--psd-ink);
      }

      .psd-pager-count {
        font-size: 10.5px;
        font-weight: 700;
        color: var(--psd-muted);
        padding: 0 5px;
        white-space: nowrap;
      }

      .psd-close {
        width: 30px;
        height: 30px;
        border-radius: 50%;
        border: 1px solid var(--psd-line);
        background: var(--psd-soft);
        color: var(--psd-muted);
        display: grid;
        place-items: center;
        cursor: pointer;
        padding: 0;
        flex-shrink: 0;
        transition: background 0.18s ease, color 0.18s ease, transform 0.18s ease;
      }

      .psd-close:hover {
        background: var(--psd-ink);
        color: var(--psd-bg);
        border-color: var(--psd-ink);
        transform: rotate(90deg) scale(1.05);
      }

      /* ── TABS ── */
      .psd-tabs-bar {
        padding: 8px 20px;
        border-bottom: 1px solid var(--psd-line);
        flex-shrink: 0;
        background: var(--psd-bg);
      }

      .psd-tabs-track {
        display: grid;
        gap: 4px;
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 11px;
        padding: 3px;
      }

      .psd-tab {
        position: relative;
        background: transparent;
        border: none;
        font-size: 12px;
        font-weight: 600;
        color: var(--psd-muted);
        padding: 6px 10px;
        border-radius: 8px;
        cursor: pointer;
        transition: color 0.16s ease;
        text-align: center;
      }

      .psd-tab:hover { color: var(--psd-ink); }
      .psd-tab--active { color: var(--psd-accent); font-weight: 700; }

      .psd-tab-pill-bg {
        position: absolute;
        inset: 0;
        border-radius: 8px;
        background: var(--psd-card);
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
        z-index: 0;
      }

      .psd-tab-label {
        position: relative;
        z-index: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
      }

      /* ── BODY (breathable spacing, zero clutter) ── */
      .psd-body {
        flex: 1;
        min-height: 0;
        overflow: hidden;
        padding: 0;
        display: flex;
        flex-direction: column;
      }

      .psd-content {
        flex: 1;
        min-height: 0;
        overflow-y: auto;
        padding: 14px 20px;
        scrollbar-width: thin;
        scrollbar-color: var(--psd-line) transparent;
        display: flex;
        flex-direction: column;
      }

      .psd-content::-webkit-scrollbar { width: 4px; }
      .psd-content::-webkit-scrollbar-thumb { background: var(--psd-line); border-radius: 4px; }

      .psd-tab-pane {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        gap: 12px;
      }

      /* ── Soft Cards ── */
      .psd-card {
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 14px;
        padding: 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        box-sizing: border-box;
        flex-shrink: 0;
      }

      .psd-card--fill {
        flex: 1;
        min-height: 0;
        justify-content: space-between;
      }

      .psd-card-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-shrink: 0;
      }

      .psd-eyebrow {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 10.5px;
        font-weight: 800;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--psd-muted);
      }

      .psd-card-count {
        font-size: 10.5px;
        font-weight: 600;
        color: var(--psd-muted);
        background: color-mix(in srgb, var(--psd-ink) 6%, transparent);
        padding: 2px 8px;
        border-radius: 999px;
        white-space: nowrap;
      }

      .psd-divider {
        height: 1px;
        background: var(--psd-line);
        width: 100%;
        flex-shrink: 0;
      }

      /* ── OVERVIEW HERO CARD ── */
      .psd-hero-card {
        display: grid;
        grid-template-columns: 1fr 144px;
        gap: 16px;
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 14px;
        padding: 14px 16px;
        align-items: stretch;
        flex-shrink: 0;
      }

      .psd-hero-left {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 10px;
        min-width: 0;
      }

      .psd-about-text {
        margin: 0;
        font-size: 13px;
        line-height: 1.56;
        color: var(--psd-secondary);
      }

      .psd-specs-row {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 10px;
        padding-top: 10px;
        border-top: 1px solid var(--psd-line);
      }

      .psd-spec-label {
        display: block;
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--psd-muted);
        margin-bottom: 2px;
      }

      .psd-spec-val {
        display: block;
        font-size: 12px;
        font-weight: 700;
        color: var(--psd-ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .psd-hero-visual {
        border-radius: 12px;
        border: 1px solid var(--psd-line);
        background: #f1f4f8;
        overflow: hidden;
        display: flex;
        align-items: center;
        justify-content: center;
        min-height: 144px;
      }

      .psd-hero-img {
        width: 100%;
        height: 100%;
        object-fit: cover;
        display: block;
        transition: transform 0.35s cubic-bezier(0.16, 1, 0.3, 1);
      }

      .psd-hero-visual:hover .psd-hero-img {
        transform: scale(1.04);
      }

      .psd-fallback-svg {
        width: 100%;
        height: 100%;
        max-width: 132px;
      }

      /* ── Circular SVG Telemetry Gauges ── */
      .psd-gauges-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        flex-shrink: 0;
      }

      .psd-gauge-card {
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 12px;
        padding: 11px 13px;
        display: flex;
        align-items: center;
        gap: 11px;
        min-width: 0;
      }

      .psd-gauge-ring {
        position: relative;
        flex-shrink: 0;
        display: grid;
        place-items: center;
      }

      .psd-gauge-track { stroke: var(--psd-line); }

      .psd-gauge-pct {
        position: absolute;
        font-size: 9.5px;
        font-weight: 800;
        color: var(--psd-ink);
      }

      .psd-gauge-info {
        display: flex;
        flex-direction: column;
        min-width: 0;
        gap: 1px;
      }

      .psd-gauge-val {
        font-size: 16px;
        font-weight: 800;
        color: var(--psd-ink);
        line-height: 1.15;
        letter-spacing: -0.02em;
      }

      .psd-gauge-lbl {
        font-size: 10.5px;
        font-weight: 600;
        color: var(--psd-muted);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* ── Stack + Highlights (Overview) ── */
      .psd-stack-block,
      .psd-hl-section {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }

      .psd-hl-section {
        flex: 1;
        min-height: 0;
      }

      .psd-link-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        background: transparent;
        border: none;
        padding: 0;
        font-size: 11.5px;
        font-weight: 700;
        color: var(--psd-accent);
        cursor: pointer;
      }

      .psd-link-btn:hover { text-decoration: underline; }

      .psd-tech-grid {
        display: flex;
        flex-wrap: wrap;
        gap: 7px;
      }

      .psd-tech-pill {
        display: inline-flex;
        align-items: center;
        font-size: 12px;
        font-weight: 600;
        padding: 5px 11px;
        color: var(--psd-secondary);
        background: var(--psd-card);
        border: 1px solid var(--psd-line);
        border-radius: 8px;
      }

      .psd-highlights {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        align-items: stretch;
        gap: 10px;
      }

      .psd-hl-item {
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 7px;
        padding: 13px 14px;
        background: var(--psd-card);
        border: 1px solid var(--psd-line);
        border-radius: 11px;
        box-sizing: border-box;
      }

      .psd-hl-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }

      .psd-hl-title-wrap {
        display: flex;
        align-items: center;
        gap: 7px;
        min-width: 0;
      }

      .psd-hl-icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 22px;
        height: 22px;
        border-radius: 6px;
        background: var(--psd-green-bg);
        color: var(--psd-green);
        flex-shrink: 0;
      }

      .psd-hl-item strong {
        font-size: 13px;
        font-weight: 700;
        color: var(--psd-ink);
      }

      .psd-hl-badge {
        font-size: 10px;
        font-weight: 700;
        padding: 2px 7px;
        border-radius: 999px;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .psd-hl-badge--green {
        color: var(--psd-green);
        background: var(--psd-green-bg);
        border: 1px solid var(--psd-green-border);
      }

      .psd-hl-badge--blue {
        color: var(--psd-accent);
        background: var(--psd-accent-lite);
        border: 1px solid rgba(37, 99, 235, 0.25);
      }

      .psd-hl-item p {
        margin: 0;
        font-size: 12px;
        color: var(--psd-muted);
        line-height: 1.5;
      }

      /* ── PIPELINE TAB ── */
      .psd-pipe-topbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 2px 2px 0;
        flex-shrink: 0;
      }

      .psd-trace-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 5px 12px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 700;
        border: 1px solid var(--psd-line);
        background: var(--psd-card);
        color: var(--psd-ink);
        cursor: pointer;
        transition: all 0.16s ease;
      }

      .psd-trace-btn:hover,
      .psd-trace-btn.active {
        background: var(--psd-accent);
        color: #ffffff;
        border-color: var(--psd-accent);
      }

      .psd-stage-timeline {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
      }

      .psd-stage-row {
        flex: 1;
        min-height: 0;
        display: flex;
        gap: 11px;
        align-items: stretch;
      }

      .psd-stage-spine {
        display: flex;
        flex-direction: column;
        align-items: center;
        width: 24px;
        flex-shrink: 0;
        padding-top: 16px;
      }

      .psd-stage-dot {
        width: 23px;
        height: 23px;
        border-radius: 50%;
        border: 1.5px solid var(--psd-line);
        background: var(--psd-card);
        color: var(--psd-ink);
        font-size: 10.5px;
        font-weight: 800;
        display: grid;
        place-items: center;
        cursor: pointer;
        flex-shrink: 0;
        padding: 0;
        transition: all 0.2s ease;
      }

      .psd-stage-dot.active {
        background: var(--stage-accent, var(--psd-accent));
        border-color: var(--stage-accent, var(--psd-accent));
        color: #ffffff;
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--stage-accent, var(--psd-accent)) 20%, transparent);
      }

      .psd-stage-rail {
        width: 2px;
        flex: 1;
        min-height: 10px;
        background: var(--psd-line);
        margin: 4px 0;
        border-radius: 2px;
        transition: background 0.25s ease;
      }

      .psd-stage-rail.passed { background: var(--psd-accent); }

      .psd-stage-card {
        flex: 1;
        min-width: 0;
        padding: 12px 15px;
        margin-bottom: 9px;
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 12px;
        cursor: pointer;
        display: flex;
        flex-direction: column;
        justify-content: center;
        gap: 6px;
        transition: border-color 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
      }

      .psd-stage-row:last-child .psd-stage-card { margin-bottom: 0; }

      .psd-stage-card:hover,
      .psd-stage-card.active {
        background: var(--psd-card);
        border-color: var(--stage-accent, var(--psd-accent));
        box-shadow: 0 4px 14px color-mix(in srgb, var(--stage-accent, var(--psd-accent)) 10%, transparent);
      }

      .psd-stage-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .psd-stage-title-wrap {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      .psd-stage-icon-wrap {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 25px;
        height: 25px;
        border-radius: 7px;
        flex-shrink: 0;
      }

      .psd-stage-title {
        margin: 0;
        font-size: 13.5px;
        font-weight: 700;
        color: var(--psd-ink);
        line-height: 1.2;
      }

      .psd-stage-role {
        font-size: 9px;
        font-weight: 800;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: var(--psd-muted);
        background: color-mix(in srgb, var(--psd-ink) 6%, transparent);
        padding: 2px 6px;
        border-radius: 4px;
      }

      .psd-stage-lat {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        font-size: 10.5px;
        font-weight: 700;
        padding: 2.5px 8px;
        border-radius: 999px;
        background: var(--psd-card);
        border: 1px solid var(--psd-line);
        color: var(--psd-ink);
        white-space: nowrap;
        flex-shrink: 0;
      }

      .psd-stage-note {
        margin: 0;
        font-size: 12.2px;
        color: var(--psd-muted);
        line-height: 1.48;
      }

      /* Live Stage Data Transform Inspector */
      .psd-inspector-flow {
        display: grid;
        grid-template-columns: 1fr auto 1fr;
        gap: 8px;
        align-items: center;
      }

      .psd-insp-box {
        background: var(--psd-card);
        border: 1px solid var(--psd-line);
        border-radius: 9px;
        padding: 8px 10px;
        min-width: 0;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .psd-insp-box--out {
        border-color: color-mix(in srgb, var(--psd-green) 35%, var(--psd-line));
      }

      .psd-insp-lbl {
        font-size: 8.5px;
        font-weight: 800;
        letter-spacing: 0.06em;
        color: var(--psd-muted);
      }

      .psd-insp-lbl--ok { color: var(--psd-green); }

      .psd-insp-code {
        font-family: var(--font-mono, ui-monospace, monospace);
        font-size: 11px;
        color: var(--psd-ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .psd-insp-mid {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        flex-shrink: 0;
      }

      .psd-insp-op {
        font-size: 9.5px;
        font-weight: 700;
        padding: 2px 8px;
        border-radius: 999px;
        white-space: nowrap;
      }

      /* Latency Bar + Compact Inline Legend */
      .psd-lat-section {
        display: flex;
        flex-direction: column;
        gap: 7px;
        padding-top: 4px;
        border-top: 1px solid var(--psd-line);
      }

      .psd-lat-bar {
        display: flex;
        height: 8px;
        border-radius: 999px;
        overflow: hidden;
        gap: 2px;
        background: var(--psd-card);
        padding: 1.5px;
        border: 1px solid var(--psd-line);
      }

      .psd-lat-seg {
        height: 100%;
        border: none;
        padding: 0;
        border-radius: 999px;
        cursor: pointer;
        opacity: 0.8;
        transition: opacity 0.15s ease;
      }

      .psd-lat-seg:hover,
      .psd-lat-seg.active { opacity: 1; }

      .psd-lat-inline {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }

      .psd-lat-dot-btn {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        background: transparent;
        border: none;
        padding: 2px 4px;
        border-radius: 6px;
        cursor: pointer;
        font-size: 11px;
        color: var(--psd-muted);
        transition: color 0.15s ease;
      }

      .psd-lat-dot-btn:hover,
      .psd-lat-dot-btn.active {
        color: var(--psd-ink);
        font-weight: 700;
      }

      .psd-lat-swatch {
        width: 7px;
        height: 7px;
        border-radius: 50%;
        flex-shrink: 0;
      }

      .psd-lat-lbl { white-space: nowrap; }
      .psd-lat-ms { font-weight: 700; opacity: 0.85; }

      /* ── ARCHITECTURE TAB & SVG TOPOLOGY ── */
      .psd-topo-card {
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 14px;
        padding: 12px 14px 10px;
        flex-shrink: 0;
      }

      .psd-topo-dot {
        width: 6.5px;
        height: 6.5px;
        border-radius: 50%;
        background: var(--psd-accent);
        display: inline-block;
      }

      .psd-topo-canvas {
        border-radius: 10px;
        border: 1px solid var(--psd-line);
        background-color: var(--psd-stage-bg);
        background-image: radial-gradient(var(--psd-stage-dot) 1px, transparent 1px);
        background-size: 14px 14px;
        padding: 6px;
      }

      .psd-topo-svg {
        width: 100%;
        height: auto;
        display: block;
      }

      .psd-svg-zone {
        fill: rgba(37, 99, 235, 0.04);
        stroke: rgba(37, 99, 235, 0.32);
        stroke-width: 1;
        stroke-dasharray: 4 3;
      }

      .psd-svg-zone-pill {
        fill: var(--psd-card);
        stroke: rgba(37, 99, 235, 0.35);
        stroke-width: 1;
      }

      .psd-svg-zone-label {
        font-size: 8px;
        font-weight: 800;
        letter-spacing: 0.08em;
        fill: var(--psd-accent);
      }

      .psd-svg-wire {
        stroke: #94a3b8;
        stroke-width: 1.5;
        stroke-dasharray: 4 3;
        animation: psdWireFlow 1.6s linear infinite;
      }

      .psd-svg-wire.active {
        stroke: #2563eb;
        stroke-width: 2;
      }

      .psd-svg-feedback-wire {
        stroke: #cbd5e1;
        stroke-width: 1.25;
        stroke-dasharray: 3 3;
      }

      .psd-svg-proto-pill {
        fill: var(--psd-card);
        stroke: var(--psd-line);
        stroke-width: 1;
      }

      @keyframes psdWireFlow {
        to { stroke-dashoffset: -14; }
      }

      @media (prefers-reduced-motion: reduce) {
        .psd-svg-wire { animation: none; }
        .psd-svg-packet { display: none; }
      }

      .psd-svg-arrowhead { fill: #94a3b8; }

      .psd-svg-proto {
        font-size: 8px;
        font-weight: 700;
        fill: var(--psd-muted);
      }

      .psd-svg-proto.active { fill: var(--psd-accent); }

      .psd-svg-node {
        fill: var(--psd-card);
        stroke: var(--psd-line);
        stroke-width: 1.25;
        transition: stroke 0.16s ease, filter 0.16s ease;
      }

      .psd-svg-node-group:hover .psd-svg-node,
      .psd-svg-node.active {
        stroke: #2563eb;
        stroke-width: 1.75;
        filter: drop-shadow(0 4px 10px rgba(37, 99, 235, 0.14));
      }

      .psd-svg-fo {
        font-family: var(--font-sans, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif);
        display: flex;
        flex-direction: column;
        justify-content: center;
        height: 100%;
        overflow: hidden;
      }

      .psd-svg-fo-title {
        font-size: 10.5px;
        font-weight: 700;
        color: var(--psd-ink);
        line-height: 1.2;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
      }

      .psd-svg-fo-role {
        font-size: 8px;
        font-weight: 600;
        color: var(--psd-muted);
        margin-top: 2px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      /* Architecture Layer Cards (2x2 clean grid) */
      .psd-arch-list {
        flex: 1;
        min-height: 0;
        display: grid;
        grid-template-columns: repeat(2, 1fr);
        grid-auto-rows: 1fr;
        gap: 10px;
      }

      .psd-arch-card {
        display: flex;
        flex-direction: column;
        justify-content: space-between;
        gap: 8px;
        padding: 13px 15px;
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 12px;
        cursor: pointer;
        min-width: 0;
        transition: border-color 0.18s ease, background 0.18s ease, box-shadow 0.18s ease;
      }

      .psd-arch-card:hover,
      .psd-arch-card.active {
        background: var(--psd-card);
        border-color: var(--psd-accent);
        box-shadow: 0 4px 14px rgba(37, 99, 235, 0.08);
      }

      .psd-arch-top {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .psd-arch-title-row {
        display: flex;
        align-items: center;
        gap: 8px;
        min-width: 0;
      }

      .psd-arch-badge {
        font-size: 10px;
        font-weight: 800;
        color: var(--psd-accent);
        background: var(--psd-accent-lite);
        padding: 3px 7px;
        border-radius: 6px;
        flex-shrink: 0;
        letter-spacing: 0.04em;
      }

      .psd-arch-card.active .psd-arch-badge {
        background: var(--psd-accent);
        color: #ffffff;
      }

      .psd-arch-title {
        margin: 0;
        font-size: 13px;
        font-weight: 700;
        color: var(--psd-ink);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .psd-arch-role {
        font-size: 10px;
        font-weight: 600;
        color: var(--psd-muted);
        white-space: nowrap;
      }

      .psd-arch-text {
        margin: 0;
        font-size: 12px;
        color: var(--psd-muted);
        line-height: 1.5;
      }

      .psd-arch-caps {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }

      .psd-arch-cap {
        font-size: 10px;
        font-weight: 600;
        padding: 2.5px 8px;
        border-radius: 999px;
        background: var(--psd-card);
        border: 1px solid var(--psd-line);
        color: var(--psd-ink);
      }

      /* Guarantees Bento Strip */
      .psd-guar-grid {
        display: grid;
        grid-template-columns: repeat(3, 1fr);
        gap: 10px;
        flex-shrink: 0;
      }

      .psd-guar-card {
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 11px;
        padding: 10px 13px;
        display: flex;
        flex-direction: column;
        gap: 3px;
      }

      .psd-guar-lbl {
        font-size: 9.5px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: var(--psd-muted);
      }

      .psd-guar-val {
        font-size: 12.5px;
        font-weight: 700;
        color: var(--psd-ink);
      }

      /* ── CODE TAB & SYNTAX HIGHLIGHTER ── */
      .psd-code-wrap {
        display: flex;
        flex-direction: column;
        gap: 12px;
        flex: 1;
        min-height: 0;
      }

      .psd-code-box {
        flex: 1;
        min-height: 0;
        display: flex;
        flex-direction: column;
        border-radius: 14px;
        border: 1px solid var(--psd-line);
        overflow: hidden;
        background: var(--psd-card);
      }

      .psd-code-header {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 9px 13px;
        border-bottom: 1px solid var(--psd-line);
        background: var(--psd-soft);
        flex-wrap: wrap;
        flex-shrink: 0;
      }

      .psd-code-dots { display: flex; gap: 5px; flex-shrink: 0; }
      .psd-dot-red   { width: 9px; height: 9px; border-radius: 50%; background: #ef4444; }
      .psd-dot-yellow{ width: 9px; height: 9px; border-radius: 50%; background: #f59e0b; }
      .psd-dot-green { width: 9px; height: 9px; border-radius: 50%; background: #10b981; }

      .psd-code-tabs {
        display: flex;
        gap: 4px;
        flex: 1;
        min-width: 0;
        overflow-x: auto;
        scrollbar-width: none;
      }

      .psd-code-tabs::-webkit-scrollbar { display: none; }

      .psd-code-filetab {
        font-family: var(--font-mono, ui-monospace, monospace);
        font-size: 11.5px;
        font-weight: 600;
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid transparent;
        background: transparent;
        color: var(--psd-muted);
        cursor: pointer;
        white-space: nowrap;
        transition: all 0.14s ease;
      }

      .psd-code-filetab:hover { color: var(--psd-ink); }

      .psd-code-filetab.active {
        background: var(--psd-card);
        color: var(--psd-accent);
        border-color: var(--psd-line);
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
      }

      .psd-code-meta {
        display: flex;
        align-items: center;
        gap: 7px;
        flex-shrink: 0;
      }

      .psd-code-runtime {
        font-size: 10px;
        font-weight: 700;
        color: var(--psd-muted);
        padding: 2.5px 7px;
        border-radius: 5px;
        background: color-mix(in srgb, var(--psd-ink) 5%, transparent);
      }

      .psd-copy-btn {
        display: inline-flex;
        align-items: center;
        gap: 4px;
        padding: 4px 10px;
        border-radius: 6px;
        font-size: 11px;
        font-weight: 600;
        border: 1px solid var(--psd-line);
        background: var(--psd-card);
        color: var(--psd-ink);
        cursor: pointer;
        transition: all 0.15s ease;
      }

      .psd-copy-btn:hover {
        background: var(--psd-ink);
        color: var(--psd-bg);
        border-color: var(--psd-ink);
      }

      .psd-code-body {
        flex: 1;
        min-height: 0;
        margin: 0;
        padding: 14px 0;
        font-family: var(--font-mono, 'JetBrains Mono', 'Fira Code', monospace);
        font-size: 12.2px;
        line-height: 1.58;
        color: var(--psd-ink);
        overflow: auto;
        white-space: pre;
      }

      .psd-code-statusbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 6px 14px;
        font-family: var(--font-mono, ui-monospace, monospace);
        font-size: 10px;
        font-weight: 600;
        color: var(--psd-muted);
        background: var(--psd-soft);
        border-top: 1px solid var(--psd-line);
        flex-shrink: 0;
      }

      .psd-hl-code { display: table; width: 100%; }
      .psd-hl-line { display: table-row; }
      .psd-hl-line:hover { background: rgba(37, 99, 235, 0.04); }

      .psd-hl-ln {
        display: table-cell;
        width: 38px;
        padding: 0 12px 0 14px;
        text-align: right;
        color: #94a3b8;
        font-size: 10.5px;
        user-select: none;
      }

      .psd-hl-txt {
        display: table-cell;
        padding-right: 16px;
      }

      /* GitHub Light syntax palette */
      .psd-tok-keyword   { color: #cf222e; font-weight: 600; }
      .psd-tok-string    { color: #0a3069; }
      .psd-tok-comment   { color: #6e7781; font-style: italic; }
      .psd-tok-func      { color: #8250df; }
      .psd-tok-number    { color: #0550ae; }
      .psd-tok-const     { color: #953800; }
      .psd-tok-decorator { color: #0550ae; font-weight: 600; }
      .psd-tok-key       { color: #0550ae; font-weight: 600; }
      .psd-tok-punct     { color: #6e7781; }

      /* Sample Execution Trace Card */
      .psd-io-card {
        background: var(--psd-soft);
        border: 1px solid var(--psd-line);
        border-radius: 13px;
        padding: 12px 14px;
        display: flex;
        flex-direction: column;
        gap: 9px;
        flex-shrink: 0;
      }

      .psd-io-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        flex-wrap: wrap;
      }

      .psd-io-scenarios {
        display: inline-flex;
        gap: 3px;
        background: var(--psd-card);
        border: 1px solid var(--psd-line);
        border-radius: 999px;
        padding: 2px;
      }

      .psd-io-scen-btn {
        font-size: 10.5px;
        font-weight: 700;
        padding: 3px 10px;
        border-radius: 999px;
        border: none;
        background: transparent;
        color: var(--psd-muted);
        cursor: pointer;
        transition: background 0.15s ease, color 0.15s ease;
      }

      .psd-io-scen-btn.active {
        background: var(--psd-accent);
        color: #ffffff;
      }

      .psd-io-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 9px;
      }

      .psd-io-pane {
        background: var(--psd-card);
        border: 1px solid var(--psd-line);
        border-radius: 9px;
        padding: 9px 11px;
        display: flex;
        flex-direction: column;
        gap: 4px;
        min-width: 0;
      }

      .psd-io-pane--out {
        border-color: color-mix(in srgb, var(--psd-green) 32%, var(--psd-line));
      }

      .psd-io-pane-lbl {
        font-size: 9px;
        font-weight: 800;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--psd-muted);
      }

      .psd-io-pane-lbl--ok { color: var(--psd-green); }

      .psd-io-pre {
        margin: 0;
        font-family: var(--font-mono, ui-monospace, monospace);
        font-size: 11px;
        line-height: 1.48;
        color: var(--psd-ink);
        white-space: pre-wrap;
        word-break: break-word;
      }

      /* ── FOOTER (exact calm match with CertificationPanel .cv-footer) ── */
      .psd-footer {
        padding: 10px 20px 14px;
        border-top: 1px solid var(--psd-line);
        background: var(--psd-bg);
        flex-shrink: 0;
      }

      .psd-footer-card {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        width: 100%;
        padding: 10px 14px;
        background: color-mix(in srgb, var(--psd-accent) 4%, var(--psd-soft));
        border: 1px solid color-mix(in srgb, var(--psd-accent) 18%, var(--psd-line));
        border-radius: 10px;
        box-sizing: border-box;
      }

      .psd-footer-text {
        display: flex;
        flex-direction: column;
        gap: 2px;
        min-width: 0;
      }

      .psd-footer-title {
        font-size: 12.5px;
        font-weight: 700;
        color: var(--psd-ink);
        line-height: 1.2;
      }

      .psd-footer-sub {
        font-size: 11px;
        color: var(--psd-muted);
        line-height: 1.3;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }

      .psd-footer-actions {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-shrink: 0;
      }

      .psd-internal-badge {
        display: inline-flex;
        align-items: center;
        gap: 5px;
        padding: 6px 12px;
        font-size: 11px;
        font-weight: 700;
        border-radius: 8px;
        background: color-mix(in srgb, var(--psd-ink) 6%, transparent);
        color: var(--psd-muted);
        border: 1px solid var(--psd-line);
      }

      .psd-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 7px 13px;
        font-size: 12px;
        font-weight: 700;
        border-radius: 8px;
        text-decoration: none;
        transition: background 0.2s ease, color 0.2s ease, transform 0.2s ease;
        cursor: pointer;
        border: none;
      }

      .psd-btn span {
        transition: transform 0.2s ease;
        display: inline-block;
      }

      .psd-btn-primary { background: var(--psd-accent); color: #ffffff; }
      .psd-btn-primary:hover { filter: brightness(1.08); transform: translateY(-1px); }
      .psd-btn-primary:hover span { transform: translateX(2px); }

      .psd-btn-ghost {
        background: var(--psd-card);
        color: var(--psd-ink);
        border: 1px solid var(--psd-line);
      }

      .psd-btn-ghost:hover {
        background: var(--psd-ink);
        color: var(--psd-bg);
        border-color: var(--psd-ink);
      }

      /* ── RESPONSIVE ── */
      @media (max-width: 620px) {
        .psd-header, .psd-tabs-bar, .psd-footer {
          padding-left: 14px;
          padding-right: 14px;
        }
        .psd-content {
          padding: 12px 14px;
        }
        .psd-hero-card { grid-template-columns: 1fr; }
        .psd-hero-visual { min-height: 144px; max-height: 170px; }
        .psd-specs-row { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .psd-gauges-grid,
        .psd-highlights,
        .psd-arch-list,
        .psd-guar-grid,
        .psd-io-grid { grid-template-columns: 1fr; }
        .psd-inspector-flow { grid-template-columns: 1fr; }
        .psd-insp-mid { flex-direction: row; justify-content: flex-start; gap: 6px; }
        .psd-code-body { max-height: 260px; }
        .psd-code-runtime { display: none; }
        .psd-pager-count { display: none; }
        .psd-footer-card { flex-direction: column; align-items: stretch; }
        .psd-footer-actions { justify-content: space-between; }
      }

      /* ── DARK MODE (matches tokens.css & CertificationPanel.css) ── */
      :root[data-theme="dark"] .psd-panel,
      [data-theme="dark"] .psd-panel,
      .dark .psd-panel {
        --psd-bg: var(--bg-secondary, #18191d);
        --psd-soft: var(--bg-primary, #0f1115);
        --psd-card: #141820;
        --psd-ink: #ffffff;
        --psd-secondary: #cbd5e1;
        --psd-muted: #94a3b8;
        --psd-line: rgba(255, 255, 255, 0.12);
        --psd-accent: #3b82f6;
        --psd-accent-lite: rgba(59, 130, 246, 0.16);
        --psd-green: #4ade80;
        --psd-green-bg: rgba(22, 163, 74, 0.16);
        --psd-green-border: rgba(22, 163, 74, 0.32);
        --psd-stage-bg: #0b0d12;
        --psd-stage-dot: rgba(255, 255, 255, 0.08);
      }

      :root[data-theme="dark"] .psd-hero-visual,
      [data-theme="dark"] .psd-hero-visual,
      .dark .psd-hero-visual {
        border-color: rgba(255, 255, 255, 0.14);
        box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
      }

      :root[data-theme="dark"] .psd-hero-img,
      [data-theme="dark"] .psd-hero-img,
      .dark .psd-hero-img {
        filter: brightness(0.95) contrast(1.03);
      }

      :root[data-theme="dark"] .psd-tab-pill-bg,
      [data-theme="dark"] .psd-tab-pill-bg,
      .dark .psd-tab-pill-bg {
        background: #222632;
      }

      :root[data-theme="dark"] .psd-svg-wire,
      [data-theme="dark"] .psd-svg-wire,
      .dark .psd-svg-wire { stroke: #475569; }

      :root[data-theme="dark"] .psd-svg-feedback-wire,
      [data-theme="dark"] .psd-svg-feedback-wire,
      .dark .psd-svg-feedback-wire { stroke: #334155; }

      :root[data-theme="dark"] .psd-svg-zone-label,
      [data-theme="dark"] .psd-svg-zone-label,
      .dark .psd-svg-zone-label { fill: #60a5fa; }

      :root[data-theme="dark"] .psd-hl-ln,
      [data-theme="dark"] .psd-hl-ln,
      .dark .psd-hl-ln { color: #64748b; }

      /* GitHub Dark syntax palette */
      :root[data-theme="dark"] .psd-tok-keyword,
      [data-theme="dark"] .psd-tok-keyword,
      .dark .psd-tok-keyword { color: #ff7b72; }
      :root[data-theme="dark"] .psd-tok-string,
      [data-theme="dark"] .psd-tok-string,
      .dark .psd-tok-string { color: #a5d6ff; }
      :root[data-theme="dark"] .psd-tok-comment,
      [data-theme="dark"] .psd-tok-comment,
      .dark .psd-tok-comment { color: #8b949e; }
      :root[data-theme="dark"] .psd-tok-func,
      [data-theme="dark"] .psd-tok-func,
      .dark .psd-tok-func { color: #d2a8ff; }
      :root[data-theme="dark"] .psd-tok-number,
      [data-theme="dark"] .psd-tok-number,
      .dark .psd-tok-number { color: #79c0ff; }
      :root[data-theme="dark"] .psd-tok-const,
      [data-theme="dark"] .psd-tok-const,
      .dark .psd-tok-const { color: #ffa657; }
      :root[data-theme="dark"] .psd-tok-decorator,
      [data-theme="dark"] .psd-tok-decorator,
      .dark .psd-tok-decorator,
      :root[data-theme="dark"] .psd-tok-key,
      [data-theme="dark"] .psd-tok-key,
      .dark .psd-tok-key { color: #79c0ff; }
      :root[data-theme="dark"] .psd-tok-punct,
      [data-theme="dark"] .psd-tok-punct,
      .dark .psd-tok-punct { color: #8b949e; }
    `}</style>
  );
}
