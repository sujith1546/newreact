import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowRight, Layers, Pause, Play, X } from 'lucide-react';
import useDeviceTier from '../../hooks/useDeviceTier';
import { useSectionInView } from '../../context/SectionVisibilityContext';
import {
  SiDocker,
  SiFastapi,
  SiGooglegemini,
  SiLangchain,
  SiPostgresql,
  SiPython,
  SiPytorch,
  SiReact,
  SiSupabase,
  SiTensorflow,
  SiTypescript,
} from 'react-icons/si';
import { DURATIONS, PRESS_TAP, SPRINGS, useReducedMotion } from '../../styles/motion';
import { ScrollVelocityContainer, ScrollVelocityRow } from './ScrollVelocity';
import haptic from '../../lib/haptics';
import './CoreArchitectureStack.css';

function ChromaGlyph({ size = 12 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="9.5" cy="12" r="6.2" stroke="currentColor" strokeWidth="2.1" />
      <circle cx="14.5" cy="12" r="6.2" stroke="currentColor" strokeWidth="2.1" opacity="0.72" />
    </svg>
  );
}

const AI_ML_TRACK = [
  {
    id: 'python',
    name: 'Python',
    role: 'Core ML & Backend',
    detail: '92% proficiency powering FastAPI services, NLP workers, and feature pipelines.',
    brand: '#d8b55a',
    Icon: SiPython,
  },
  {
    id: 'pytorch',
    name: 'PyTorch',
    role: 'Deep Learning',
    detail: 'Custom transformer fine-tuning, sentiment classification, and tensor inference.',
    brand: '#c99a45',
    Icon: SiPytorch,
  },
  {
    id: 'gemini',
    name: 'Gemini AI',
    role: 'LLM Reasoning',
    detail: 'Grounded Gemini 2.5 Flash scoring inside privacy-first RAG analyzers.',
    brand: '#edcf72',
    Icon: SiGooglegemini,
  },
  {
    id: 'chromadb',
    name: 'ChromaDB',
    role: 'Vector Retrieval',
    detail: 'Semantic cosine k-NN indexing across 200+ financial fraud taxonomy terms.',
    brand: '#d5ae4e',
    Icon: ChromaGlyph,
  },
  {
    id: 'langchain',
    name: 'LangChain',
    role: 'Agent Orchestration',
    detail: 'Structured document chunking, retrieval chains, and tool-use routing.',
    brand: '#c7a24a',
    Icon: SiLangchain,
  },
  {
    id: 'tensorflow',
    name: 'TensorFlow',
    role: 'Model Training',
    detail: 'Production NLP & deep learning experiments exported across notebooks.',
    brand: '#e2bd66',
    Icon: SiTensorflow,
  },
];

const STACK_INFRA_TRACK = [
  {
    id: 'react',
    name: 'React 19',
    role: 'Frontend Runtime',
    detail: 'Interactive modular interfaces, motion micro-demos, and zero-jank UIs.',
    brand: '#d8b55a',
    Icon: SiReact,
  },
  {
    id: 'typescript',
    name: 'TypeScript',
    role: 'Type Safety',
    detail: 'Strict static contracts keeping API schemas and React state reliable.',
    brand: '#c99a45',
    Icon: SiTypescript,
  },
  {
    id: 'fastapi',
    name: 'FastAPI',
    role: 'Async REST APIs',
    detail: 'Sub-2s Pydantic-validated ML inference endpoints at 600+ req/hr.',
    brand: '#edcf72',
    Icon: SiFastapi,
  },
  {
    id: 'supabase',
    name: 'Supabase',
    role: 'Realtime & Auth',
    detail: 'Postgres storage, live subscriptions, and instant portfolio telemetry.',
    brand: '#d5ae4e',
    Icon: SiSupabase,
  },
  {
    id: 'postgresql',
    name: 'PostgreSQL',
    role: 'Relational Store',
    detail: 'Indexed schemas powering audit logs, credentials, and analytical queries.',
    brand: '#c7a24a',
    Icon: SiPostgresql,
  },
  {
    id: 'docker',
    name: 'Docker',
    role: 'Container Delivery',
    detail: 'Reproducible ML & API runtime environments across local and cloud.',
    brand: '#e2bd66',
    Icon: SiDocker,
  },
];

const ALL_ITEMS = [...AI_ML_TRACK, ...STACK_INFRA_TRACK];

function StackChip({ item, isSelected, onToggle, isClone = false }) {
  const { name, brand, Icon } = item;

  return (
    <button
      type="button"
      tabIndex={isClone ? -1 : 0}
      aria-hidden={isClone || undefined}
      aria-pressed={isClone ? undefined : isSelected}
      title={`${name} — ${item.role}. ${item.detail}`}
      className={`cas-chip${isSelected ? ' is-selected' : ''}`}
      style={{ '--brand': brand }}
      onClick={() => onToggle(item)}
    >
      <span className="cas-ico-box" aria-hidden="true">
        <Icon size={12.5} />
      </span>
      <span className="cas-label">{name}</span>
    </button>
  );
}

/**
 * Lightweight pure-CSS GPU-composited seamless row used on low-power devices
 * (so the 2-row marquee ALWAYS runs smoothly without falling back to a 4-row grid).
 * Uses 3 identical groups translating by -33.3333% for zero-gap wrapping up to 1500px.
 */
function CssMarqueeRow({ items, direction = 1, durationSec = 28, selectedId, onToggle, ariaLabel }) {
  const dirClass = direction >= 0 ? 'is-left' : 'is-right';
  return (
    <div className="cas-viewport" role="region" aria-label={ariaLabel}>
      <div
        className={`cas-css-track ${dirClass}`}
        style={{ '--cas-duration': `${durationSec}s` }}
      >
        {[0, 1, 2].map((copyIdx) => {
          const isClone = copyIdx !== 0;
          return (
            <div
              key={copyIdx}
              aria-hidden={isClone || undefined}
              className="cas-group"
            >
              {items.map((item) => (
                <StackChip
                  key={isClone ? `${item.id}-c${copyIdx}` : item.id}
                  item={item}
                  isSelected={selectedId === item.id}
                  onToggle={onToggle}
                  isClone={isClone}
                />
              ))}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Signature Obsidian Black & Champagne Gold dual-track infinite architecture marquee.
 * - High tier: Scroll-velocity reactive Framer Motion dual-track marquee.
 * - Low tier: Lightweight pure-CSS GPU translate3d 2-row infinite marquee (never a 4-row grid).
 * - Reduced motion: Clean 2-row horizontally scrollable static layout.
 */
export default function CoreArchitectureStack({ onSelectSection }) {
  const rootRef = useRef(null);
  const reduced = useReducedMotion();
  const tier = useDeviceTier();
  const sectionInView = useSectionInView();
  const useCssMarquee = !reduced && tier === 'low';

  const [isOffscreen, setIsOffscreen] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [focusPaused, setFocusPaused] = useState(false);
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const node = rootRef.current;
    if (!node || reduced || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }

    const scrollRoot = document.querySelector('.main-content');
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsOffscreen(!entry.isIntersecting);
        }
      },
      { root: scrollRoot || null, threshold: 0.02 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [reduced]);

  const handleToggleItem = (item) => {
    haptic.light();
    setSelectedId((prev) => (prev === item.id ? null : item.id));
  };

  const selectedItem = selectedId
    ? ALL_ITEMS.find((entry) => entry.id === selectedId) || null
    : null;

  const isPausedState = userPaused || isOffscreen || !sectionInView || Boolean(selectedItem) || focusPaused;

  return (
    <section
      ref={rootRef}
      className={`cas-root${isPausedState ? ' is-paused' : ''}${selectedItem ? ' has-selection' : ''}`}
      aria-label="Core architecture technology stack"
      onFocusCapture={(e) => {
        if (e.target && typeof e.target.matches === 'function' && e.target.matches(':focus-visible')) {
          setFocusPaused(true);
        }
      }}
      onBlurCapture={() => {
        requestAnimationFrame(() => {
          const active = document.activeElement;
          if (!rootRef.current || !active || !rootRef.current.contains(active) || !active.matches?.(':focus-visible')) {
            setFocusPaused(false);
          }
        });
      }}
    >
      <div className="cas-header">
        <div className="cas-title-group">
          <Layers size={12} className="cas-header-ico" aria-hidden="true" />
          <span className="cas-eyebrow">Core Architecture Stack</span>
          <span className="cas-count tnum">{ALL_ITEMS.length}</span>
        </div>

        <div className="cas-controls">
          {!reduced && (
            <button
              type="button"
              className="cas-pause-btn"
              onClick={() => {
                haptic.light();
                setUserPaused((p) => !p);
              }}
              aria-pressed={userPaused}
              aria-label={userPaused ? 'Resume stack animation' : 'Pause stack animation'}
              title={userPaused ? 'Play marquee' : 'Pause marquee'}
            >
              {userPaused ? <Play size={12} /> : <Pause size={12} />}
            </button>
          )}
        </div>
      </div>

      {reduced ? (
        <div className="cas-ribbons cas-ribbons--static">
          <div className="cas-scroll-row" role="list" aria-label="AI and machine learning stack">
            {AI_ML_TRACK.map((item) => (
              <div key={item.id} role="listitem" className="cas-scroll-item">
                <StackChip
                  item={item}
                  isSelected={selectedId === item.id}
                  onToggle={handleToggleItem}
                />
              </div>
            ))}
          </div>
          <div className="cas-scroll-row" role="list" aria-label="Full-stack and infrastructure technologies">
            {STACK_INFRA_TRACK.map((item) => (
              <div key={item.id} role="listitem" className="cas-scroll-item">
                <StackChip
                  item={item}
                  isSelected={selectedId === item.id}
                  onToggle={handleToggleItem}
                />
              </div>
            ))}
          </div>
        </div>
      ) : useCssMarquee ? (
        <div className="cas-ribbons">
          <CssMarqueeRow
            items={AI_ML_TRACK}
            direction={1}
            durationSec={26}
            selectedId={selectedId}
            onToggle={handleToggleItem}
            ariaLabel="AI and machine learning stack"
          />
          <CssMarqueeRow
            items={STACK_INFRA_TRACK}
            direction={-1}
            durationSec={30}
            selectedId={selectedId}
            onToggle={handleToggleItem}
            ariaLabel="Full-stack and infrastructure technologies"
          />
        </div>
      ) : (
        <ScrollVelocityContainer className="cas-ribbons" maxBoost={2.8}>
          {/* Track 1: AI & ML drifting left with scroll velocity boost */}
          <ScrollVelocityRow
            baseVelocity={4.2}
            direction={1}
            paused={isPausedState}
            className="cas-viewport"
            trackClassName="cas-track"
            groupClassName="cas-group"
            aria-label="AI and machine learning stack"
          >
            {(isClone) =>
              AI_ML_TRACK.map((item) => (
                <StackChip
                  key={isClone ? `${item.id}-clone` : item.id}
                  item={item}
                  isSelected={selectedId === item.id}
                  onToggle={handleToggleItem}
                  isClone={isClone}
                />
              ))
            }
          </ScrollVelocityRow>

          {/* Track 2: Full-Stack & Infra drifting opposite with scroll velocity boost */}
          <ScrollVelocityRow
            baseVelocity={3.6}
            direction={-1}
            paused={isPausedState}
            className="cas-viewport"
            trackClassName="cas-track"
            groupClassName="cas-group"
            aria-label="Full-stack and infrastructure technologies"
          >
            {(isClone) =>
              STACK_INFRA_TRACK.map((item) => (
                <StackChip
                  key={isClone ? `${item.id}-clone` : item.id}
                  item={item}
                  isSelected={selectedId === item.id}
                  onToggle={handleToggleItem}
                  isClone={isClone}
                />
              ))
            }
          </ScrollVelocityRow>
        </ScrollVelocityContainer>
      )}

      {/* Interactive Architecture Capability Readout Bar */}
      <AnimatePresence mode="wait">
        {selectedItem && (
          <m.div
            key={selectedItem.id}
            className="cas-readout"
            style={{ '--brand': selectedItem.brand }}
            initial={reduced ? { opacity: 1 } : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={reduced ? { duration: DURATIONS.fast } : SPRINGS.snappy}
          >
            <div className="cas-readout-top">
              <div className="cas-readout-id">
                <span className="cas-readout-ico" aria-hidden="true">
                  <selectedItem.Icon size={14} />
                </span>
                <strong>{selectedItem.name}</strong>
                <span className="cas-readout-role">{selectedItem.role}</span>
              </div>
              <button
                type="button"
                className="cas-readout-close"
                onClick={() => setSelectedId(null)}
                aria-label="Dismiss technology details"
              >
                <X size={13} />
              </button>
            </div>
            <p className="cas-readout-desc">{selectedItem.detail}</p>
            {typeof onSelectSection === 'function' && (
              <div className="cas-readout-foot">
                <m.button
                  type="button"
                  whileTap={reduced ? undefined : PRESS_TAP}
                  className="cas-readout-cta"
                  onClick={() => {
                    haptic.light();
                    setSelectedId(null);
                    onSelectSection('skills');
                  }}
                >
                  <span>Explore in Skills</span>
                  <ArrowRight size={12} aria-hidden="true" />
                </m.button>
              </div>
            )}
          </m.div>
        )}
      </AnimatePresence>
    </section>
  );
}
