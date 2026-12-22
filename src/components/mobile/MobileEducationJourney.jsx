import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  animate,
  motion,
  useMotionValueEvent,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useInView,
} from 'framer-motion';
import { ArrowUp, Check, CheckCircle2, GraduationCap, MapPin } from 'lucide-react';
import { useReducedMotion as useAppReducedMotion } from '../../styles/motion';
import { useSectionInView } from '../../context/SectionVisibilityContext';
import useDeviceTier from '../../hooks/useDeviceTier';
import haptic from '../../lib/haptics';
import './MobileEducationJourney.css';

const cn = (...classes) => classes.filter(Boolean).join(' ');

const EASE = [0.22, 1, 0.36, 1];
const SPRING = { type: 'spring', stiffness: 420, damping: 30 };
const stagger = { hide: {}, show: { transition: { staggerChildren: 0.06 } } };
const rise = {
  hide: { opacity: 0, y: 14 },
  show: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.42, ease: EASE },
  },
};
const pop = {
  hide: { opacity: 0, scale: 0.7 },
  show: { opacity: 1, scale: 1, transition: SPRING },
};
const roll = {
  hide: { y: '105%' },
  show: { y: '0%', transition: { duration: 0.5, ease: EASE } },
};

function RollingText({ text = '' }) {
  return (
    <span className="ej-rolling-text">
      <span className="ej-rolling-character">
        <motion.span variants={roll} className="ej-rolling-character-inner">
          {text}
        </motion.span>
      </span>
    </span>
  );
}

function CountUp({ value = '', still }) {
  const ref = useRef(null);
  const seen = useInView(ref, { once: true, amount: 0.8 });
  const match = String(value).match(/^(\d+(?:\.(\d+))?)(.*)$/);
  const target = match ? Number(match[1]) : 0;
  const places = match?.[2]?.length ?? 0;
  const count = useMotionValue(still ? target : 0);
  const shown = useTransform(count, (number) => `${number.toFixed(places)}${match?.[3] ?? ''}`);

  useEffect(() => {
    if (!seen) return undefined;
    if (still) {
      count.set(target);
      return undefined;
    }

    const animation = animate(count, target, { duration: 1.4, ease: EASE });
    return () => animation.stop();
  }, [seen, still, target, count]);

  return (
    <span ref={ref} className="ej-tabular-nums">
      <span className="ej-sr-only">{value}</span>
      <motion.span aria-hidden="true">{match ? shown : value}</motion.span>
    </span>
  );
}

export const DEFAULT_EDUCATION = [
  {
    id: 'primary',
    shortYear: '2009',
    period: '2009–2015',
    stage: 'Primary Education',
    institution: 'Aditya Birla Public School',
    location: 'Thummalapenta',
    result: 'A+',
    highlight: 'Grade 5th · CBSE',
    description: 'Built foundations in reading, writing and mathematics from KG through 5th grade, developing early analytical curiosity.',
    tags: ['Foundation Skills', 'Early Learning', 'School Activities'],
    graphicType: 'foundation',
  },
  {
    id: 'secondary',
    shortYear: '2015',
    period: '2015–2019',
    stage: 'Secondary Education',
    institution: 'Viswabharathi High School',
    location: 'Gudivada',
    result: '10.0 / 10',
    highlight: 'GPA · State Board · Class 1st',
    description: 'Established a strong base in Mathematics, Science and English while taking part in school extracurriculars.',
    tags: ['Perfect GPA', 'Math & Science', 'Extracurriculars'],
    graphicType: 'gpa',
  },
  {
    id: 'intermediate',
    shortYear: '2019',
    period: '2019–2022',
    stage: 'Intermediate · 11th–12th',
    institution: 'Narayana Junior College',
    location: 'Vijayawada',
    result: '92.7%',
    highlight: '927 / 1000 · MPC · State Board',
    description: 'Focused on Mathematics, Physics and Chemistry alongside JEE and EAMCET preparation.',
    checkpoints: [
      {
        label: '1st Year Board Exam (IPE)',
        detail: 'Built the MPC foundation across Mathematics, Physics and Chemistry.',
      },
      {
        label: '2nd Year Finals & Entrance Prep',
        detail: 'Finished 12th at 92.7% alongside JEE and EAMCET.',
      },
    ],
    tags: ['MPC Stream', 'JEE / EAMCET', 'Math & Physics'],
    graphicType: 'mpc',
  },
  {
    id: 'btech',
    shortYear: '2022',
    period: '2022–2026',
    stage: 'Bachelor of Technology',
    institution: 'VIT University',
    location: 'Katpadi, Vellore',
    result: '8.7 / 10',
    highlight: 'CGPA · Computer Science & Engineering',
    status: 'Graduated Aug 2026',
    description: 'Completed a B.Tech in Computer Science & Engineering at VIT University in 2026, with a focus on Data Science, AI and Machine Learning.',
    tags: ['AI & ML', 'DSA & Dev', '3 Projects', '2 Hackathons'],
    graphicType: 'neural',
  },
];

function toList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed)
      ? parsed
      : value.split(',').map((item) => item.trim()).filter(Boolean);
  } catch {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
}

function findStat(stats, expression) {
  return stats.find((stat) => expression.test(String(stat.label || '')))?.value;
}

function cleanScore(value, type) {
  const score = String(value || '').trim();
  const percent = score.match(/\d+(?:\.\d+)?\s*%/);
  const ratio = score.match(/\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?/);

  if (type === 'primary') return score === 'CBSE Foundation' ? '' : score;
  if (type === 'intermediate' && percent) return percent[0];
  if ((type === 'secondary' || type === 'btech') && ratio) return ratio[0];
  return score.replace(/\s*(?:GPA|CGPA)\s*$/i, '').replace(/^CGPA\s*:\s*/i, '').trim();
}

function normalizeStage(item, index) {
  const id = String(item.id || '').toLowerCase();
  const stage = item.stage || item.title || `Education stage ${index + 1}`;
  const kind = id.includes('primary') || index === 0
    ? 'primary'
    : id.includes('secondary') || index === 1
      ? 'secondary'
      : id.includes('intermediate') || index === 2
        ? 'intermediate'
        : id.includes('btech') || /bachelor/i.test(stage) || index === 3
          ? 'btech'
          : 'other';
  const stats = toList(item.backStats || item.back_stats);
  const period = String(item.period || item.year || '');
  const startYear = period.match(/\b(?:19|20)\d{2}\b/)?.[0] || String(item.shortYear || '');
  const shortYear = String(item.shortYear || startYear || item.shortLabel || item.short_label || '');
  const tags = [...toList(item.tags || item.highlights)];
  const scoreSource = String(item.result || item.score || '');
  const explicitHighlight = String(item.highlight || item.highlight_text || '').trim();
  const stateBoard = findStat(stats, /board/i) === 'State' ? 'State Board' : findStat(stats, /board/i);
  let result = item.result ? String(item.result) : cleanScore(item.score, kind);
  let highlight = explicitHighlight.length < 72 && !/[.!?]$/.test(explicitHighlight)
    ? explicitHighlight
    : '';

  if (kind === 'primary') {
    result = result || findStat(stats, /grades|marks/i) || 'A+';
    highlight = highlight || [
      findStat(stats, /grade/i) && `Grade ${findStat(stats, /grade/i)}`,
      findStat(stats, /board/i),
    ].filter(Boolean).join(' · ') || 'Grade 5th · CBSE';
  } else if (kind === 'secondary') {
    result = result || findStat(stats, /gpa|score/i) || '';
    highlight = highlight || ['GPA', stateBoard, findStat(stats, /class/i) && `Class ${findStat(stats, /class/i)}`]
      .filter(Boolean).join(' · ');
  } else if (kind === 'intermediate') {
    result = result || findStat(stats, /marks|score/i) || '';
    const marks = scoreSource.match(/\d+(?:\.\d+)?\s*\/\s*\d+/)?.[0].replace(/\s*\/\s*/, ' / ');
    highlight = highlight || [
      marks || findStat(stats, /marks|score/i),
      findStat(stats, /stream/i),
      stateBoard,
    ].filter(Boolean).join(' · ');
  } else if (kind === 'btech') {
    result = result || findStat(stats, /cgpa|gpa|score/i) || '';
    highlight = highlight || 'CGPA · Computer Science & Engineering';
    [/projects/i, /hackathons?/i].forEach((pattern) => {
      const stat = stats.find((entry) => pattern.test(String(entry.label || '')));
      if (stat) {
        const tag = `${stat.value} ${stat.label}`;
        if (!tags.some((existing) => String(existing).toLowerCase() === tag.toLowerCase())) {
          tags.push(tag);
        }
      }
    });
  }

  const checkpoints = toList(item.checkpoints);
  const defaultCheckpoints = kind === 'intermediate'
    ? DEFAULT_EDUCATION[2].checkpoints
    : [];
  const graphicType = item.graphicType || ({
    primary: 'foundation',
    secondary: 'gpa',
    intermediate: 'mpc',
    btech: 'neural',
  }[kind] || 'foundation');
  const description = kind === 'btech'
    ? DEFAULT_EDUCATION[3].description
    : item.description || '';

  return {
    ...item,
    id: String(item.id ?? index),
    shortYear,
    period: period || DEFAULT_EDUCATION[index]?.period || shortYear,
    stage,
    institution: item.institution || '',
    location: item.location || '',
    result,
    highlight,
    status: item.status || (kind === 'btech' ? DEFAULT_EDUCATION[3].status : ''),
    description,
    checkpoints: checkpoints.length ? checkpoints : defaultCheckpoints,
    tags: tags.length ? tags : (DEFAULT_EDUCATION[index]?.tags || []),
    graphicType,
  };
}

function StageGraphic({ type, isDark, still, pauseAmbient = false }) {
  const main = 'var(--ej-accent-strong)';
  const muted = 'var(--ej-line-strong)';
  const label = 'var(--ej-muted)';
  const hole = 'var(--ej-surface)';
  const text = (x, y, value, props = {}) => (
    <text
      x={x}
      y={y}
      fill={label}
      fontSize="11"
      fontFamily="ui-monospace, monospace"
      {...props}
    >
      {value}
    </text>
  );
  const draw = {
    initial: still ? false : { pathLength: 0 },
    whileInView: { pathLength: 1 },
    viewport: { once: true },
    transition: { duration: still ? 0 : 1.1, ease: EASE },
  };
  const land = (delay) => ({
    initial: still ? false : { scale: 0, opacity: 0 },
    whileInView: { scale: 1, opacity: 1 },
    viewport: { once: true },
    transition: still ? { duration: 0 } : { ...SPRING, delay },
  });
  let art = null;

  if (type === 'foundation') {
    art = (
      <>
        {['KG', '1', '2', '3', '4', '5'].map((grade, index) => (
          <g key={grade}>
            <motion.rect
              x={14 + index * 50}
              width="38"
              rx="5"
              fill={index === 5 ? main : 'transparent'}
              stroke={index === 5 ? main : muted}
              initial={still ? false : { height: 0, y: 70 }}
              whileInView={{ height: 14 + index * 9, y: 56 - index * 9 }}
              viewport={{ once: true }}
              transition={{ duration: still ? 0 : 0.5, delay: index * 0.07 }}
            />
            {text(33 + index * 50, 86, grade, { textAnchor: 'middle' })}
          </g>
        ))}
      </>
    );
  } else if (type === 'gpa') {
    art = (
      <>
        {[22, 48, 74].map((y) => (
          <line key={y} x1="14" x2="302" y1={y} y2={y} stroke={muted} strokeDasharray="2 4" />
        ))}
        <motion.path
          d="M14 74C80 72 130 56 188 38S265 22 298 22"
          stroke={main}
          strokeWidth="2"
          strokeLinecap="round"
          {...draw}
        />
        <motion.circle cx="298" cy="22" r="4.5" fill={main} {...land(1)} />
        {text(14, 92, '2015')}
        {text(302, 92, '2019 · 10.0', { textAnchor: 'end', fill: main })}
      </>
    );
  } else if (type === 'mpc') {
    art = (
      <>
        <line x1="14" x2="302" y1="74" y2="74" stroke={muted} />
        <motion.path
          d="M22 74Q150 -6 296 36"
          stroke={main}
          strokeWidth="2"
          strokeLinecap="round"
          {...draw}
        />
        <motion.circle cx="134" cy="28" r="4.5" fill={hole} stroke={main} strokeWidth="2" {...land(0.45)} />
        <motion.circle cx="296" cy="36" r="4.5" fill={main} {...land(1)} />
        {text(134, 92, '1st Year IPE', { textAnchor: 'middle' })}
        {text(302, 92, '2nd Year', { textAnchor: 'end', fill: main })}
      </>
    );
  } else if (type === 'neural') {
    const layers = [[18, 44, 70], [14, 34, 54, 74], [26, 62], [44]];
    const xs = [30, 112, 198, 286];
    art = (
      <>
        {layers.slice(0, -1).map((layer, layerIndex) => (
          <g key={`edges-${layerIndex}`}>
            {layer.flatMap((y) => layers[layerIndex + 1].map((nextY) => (
              <line
                key={`${y}-${nextY}`}
                x1={xs[layerIndex]}
                y1={y}
                x2={xs[layerIndex + 1]}
                y2={nextY}
                stroke={muted}
                strokeWidth="0.8"
              />
            )))}
          </g>
        ))}
        {layers.map((layer, layerIndex) => (
          <g key={`nodes-${layerIndex}`}>
            {layer.map((y) => (
              <motion.circle
                key={`${layerIndex}-${y}`}
                cx={xs[layerIndex]}
                cy={y}
                r={layerIndex === 3 ? 7 : 4}
                fill={layerIndex === 3 ? main : hole}
                stroke={main}
                strokeWidth="1.4"
                animate={still || pauseAmbient ? undefined : { opacity: [0.4, 1, 0.4] }}
                transition={{ duration: 2.2, delay: layerIndex * 0.3, repeat: Infinity }}
              />
            ))}
          </g>
        ))}
        {!still && !pauseAmbient && (
          [[18, 34, 26, 44], [44, 54, 62, 44], [70, 14, 26, 44]].map((path, index) => (
            <motion.circle
              key={`signal-${index}`}
              r="2.5"
              fill={main}
              initial={{ cx: xs[0], cy: path[0], opacity: 0 }}
              animate={{ cx: xs, cy: path, opacity: [0, 1, 1, 0] }}
              transition={{ duration: 1.8, delay: index * 0.6, repeat: Infinity, ease: 'linear' }}
            />
          ))
        )}
        {text(30, 92, 'Data', { textAnchor: 'middle' })}
        {text(155, 92, 'ML · Deep Learning', { textAnchor: 'middle' })}
        {text(286, 92, 'AI', { textAnchor: 'middle' })}
      </>
    );
  }

  if (!art) return null;
  return (
    <div className={cn('ej-graphic', isDark ? 'is-dark' : 'is-light')}>
      <svg viewBox="0 0 316 98" fill="none" aria-hidden="true">
        {art}
      </svg>
    </div>
  );
}

function MilestoneNode({ threshold, progress, isDark, still, nodeRef }) {
  const on = useTransform(
    progress,
    [Math.max(-0.02, threshold - 0.04), threshold + 0.005],
    [0, 1]
  );
  const ringScale = useTransform(on, [0, 1], [1, 2.4]);
  const ringOpacity = useTransform(on, [0, 0.5, 1], [0, 0.55, 0]);
  const lineOpacity = useTransform(on, [0, 1], [0.2, 1]);

  return (
    <div ref={nodeRef} className={cn('ej-node', isDark ? 'is-dark' : 'is-light')} aria-hidden="true">
      <motion.span
        className="ej-node-connector"
        style={still ? undefined : { opacity: lineOpacity }}
      />
      {!still && (
        <motion.span
          className="ej-node-pulse"
          style={{ scale: ringScale, opacity: ringOpacity }}
        />
      )}
      <span className="ej-node-ring">
        <motion.span
          className="ej-node-core"
          style={still ? undefined : { scale: on, opacity: on }}
        />
      </span>
    </div>
  );
}

function ProgressRing({ progress }) {
  const still = useReducedMotion();
  const fill = useTransform(progress, [0, 1], [0, 1]);
  const [done, setDone] = useState(false);
  useMotionValueEvent(progress, 'change', (value) => setDone(value >= 0.99));
  const Icon = done ? Check : GraduationCap;

  return (
    <div aria-hidden="true" className="ej-progress-ring relative h-10 w-10 shrink-0">
      <svg
        viewBox="0 0 40 40"
        className="ej-progress-ring-svg h-full w-full -rotate-90"
        fill="none"
        stroke="currentColor"
      >
        <circle cx="20" cy="20" r="17" strokeWidth="2.5" opacity="0.15" />
        <motion.circle
          cx="20"
          cy="20"
          r="17"
          strokeWidth="2.5"
          strokeLinecap="round"
          style={{ pathLength: fill }}
        />
      </svg>
      {done && !still && (
        <motion.span
          className="ej-progress-ring-pulse absolute inset-0 rounded-full border border-current"
          initial={{ scale: 1, opacity: 0.7 }}
          animate={{ scale: 1.35, opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      )}
      <motion.span
        key={done ? 'done' : 'cap'}
        className="ej-progress-ring-icon absolute inset-0 flex items-center justify-center"
        initial={still ? false : { scale: 0.3, rotate: -45, opacity: 0 }}
        animate={{ scale: 1, rotate: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 380, damping: 18 }}
      >
        <Icon className="ej-progress-ring-glyph h-[17px] w-[17px]" />
      </motion.span>
    </div>
  );
}

export default function MobileEducationJourney({
  items,
  isDark = true,
  stickyTop = 0,
  className = '',
  embedMode = false,
  scrollContainerRef,
}) {
  const data = useMemo(
    () => (items?.length ? items : DEFAULT_EDUCATION).map(normalizeStage),
    [items]
  );
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const railRef = useRef(null);
  const nodeRefs = useRef([]);
  const itemRefs = useRef([]);
  const still = useAppReducedMotion();
  const sectionVisible = useSectionInView();
  const tier = useDeviceTier();
  const pauseAmbient = still || !sectionVisible || tier === 'low';
  const pillId = useId();
  const [spine, setSpine] = useState({ top: 18, height: 1 });
  const [thresholds, setThresholds] = useState([]);
  const [active, setActive] = useState(0);

  const measure = useCallback(() => {
    const track = trackRef.current;
    const nodes = nodeRefs.current.slice(0, data.length).filter(Boolean);
    if (!track || !nodes.length) return;

    const base = track.getBoundingClientRect().top;
    const centers = nodes.map((node) => {
      const rect = node.getBoundingClientRect();
      return rect.top + rect.height / 2 - base;
    });
    const lastStage = itemRefs.current[data.length - 1];
    const end = lastStage
      ? lastStage.getBoundingClientRect().bottom - base
      : centers[centers.length - 1];
    const height = Math.max(1, end - centers[0]);
    setSpine({ top: centers[0], height });
    setThresholds(centers.map((center) => (center - centers[0]) / height));
  }, [data.length]);

  useEffect(() => {
    measure();
    const track = trackRef.current;
    if (!track) return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    return () => observer.disconnect();
  }, [measure]);

  const { scrollYProgress } = useScroll(
    scrollContainerRef
      ? { container: scrollContainerRef, target: railRef, offset: ['start 41%', 'end 100%'] }
      : { target: railRef, offset: ['start 41%', 'end 100%'] }
  );
  const smooth = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    restDelta: 0.0005,
  });
  const progress = still ? scrollYProgress : smooth;
  const cometY = useTransform(progress, [0, 1], [0, spine.height]);

  useMotionValueEvent(progress, 'change', (value) => {
    let next = 0;
    thresholds.forEach((threshold, index) => {
      if (value >= threshold - 0.04) next = index;
    });
    setActive((previous) => (previous === next ? previous : next));
  });

  const behavior = still ? 'auto' : 'smooth';
  const sub = isDark ? 'ej-sub-dark' : 'ej-sub-light';
  const hair = isDark ? 'ej-hair-dark' : 'ej-hair-light';

  return (
    <section
      ref={sectionRef}
      className={cn('ej-wrap', isDark ? 'is-dark' : 'is-light', className)}
      aria-label="Education journey"
    >
      {!embedMode && (
        <motion.header
          variants={stagger}
          initial={still ? 'show' : 'hide'}
          animate="show"
          className="ej-header"
        >
          <h2><RollingText text="Education Journey" /></h2>
          <motion.p variants={rise} className={sub}>
            {data[0]?.period.split(/[–-]/)[0]?.trim()} to {data[data.length - 1]?.period.split(/[–-]/).slice(-1)[0]?.trim()},
            {' '}from Thummalapenta to a B.Tech in CSE at VIT University.
          </motion.p>
        </motion.header>
      )}

      <motion.nav
        layoutRoot
        aria-label="Education stages"
        style={{ top: typeof stickyTop === 'number' ? `${stickyTop}px` : stickyTop }}
        className={cn('ej-nav', isDark ? 'is-dark' : 'is-light')}
      >
        <div
          className="ej-nav-inner"
          style={{ gridTemplateColumns: `repeat(${data.length}, minmax(0, 1fr)) 44px` }}
        >
          {data.map((item, index) => (
            <motion.button
              key={item.id}
              type="button"
              aria-current={active === index ? 'step' : undefined}
              aria-label={`Jump to ${item.stage}, ${item.shortYear}`}
              initial={still ? 'show' : 'hide'}
              animate="show"
              whileTap={still ? undefined : { scale: 0.9 }}
              onClick={() => {
                haptic.light();
                itemRefs.current[index]?.scrollIntoView({ behavior, block: 'start' });
              }}
              className={cn('ej-year-button', active === index && 'is-active')}
            >
              <span className="ej-year-label">
                {active === index && <span className="ej-year-pill" />}
                <span className={cn('ej-year-text', active === index && 'is-active')}>
                  {item.shortYear}
                </span>
              </span>
            </motion.button>
          ))}
          <ProgressRing progress={progress} />
        </div>
        <div className={cn('ej-progress-track', hair)}>
          <motion.div
            style={{ scaleX: progress }}
            className={cn('ej-progress-fill', isDark ? 'is-dark' : 'is-light')}
          />
        </div>
      </motion.nav>

      <div className="ej-content">
        <div ref={trackRef} className="ej-track">
          <span
            ref={railRef}
            aria-hidden="true"
            style={{ top: spine.top, height: spine.height }}
            className={cn('ej-rail', isDark ? 'is-dark' : 'is-light')}
          />
          <motion.span
            aria-hidden="true"
            style={{ top: spine.top, height: spine.height, scaleY: progress }}
            className={cn('ej-rail-glow', isDark ? 'is-dark' : 'is-light')}
          />
          <motion.span
            aria-hidden="true"
            style={{ top: spine.top, height: spine.height, scaleY: progress }}
            className={cn('ej-rail-active', isDark ? 'is-dark' : 'is-light')}
          />
          {!still && (
            <motion.span
              aria-hidden="true"
              style={{ top: spine.top, y: cometY }}
              className={cn('ej-comet', isDark ? 'is-dark' : 'is-light')}
            >
              <span />
            </motion.span>
          )}

          <ol className="ej-stage-list">
            {data.map((item, index) => {
              return (
                <li
                  key={item.id}
                  ref={(element) => { itemRefs.current[index] = element; }}
                  style={{ scrollMarginTop: `${Number(stickyTop) + 112}px` }}
                  className="ej-stage"
                >
                  <MilestoneNode
                    threshold={thresholds[index] ?? index / Math.max(1, data.length - 1)}
                    progress={progress}
                    isDark={isDark}
                    still={still}
                    nodeRef={(element) => { nodeRefs.current[index] = element; }}
                  />
                  <motion.article
                    variants={stagger}
                    initial={still ? 'show' : 'hide'}
                    whileInView="show"
                    viewport={{ once: true, amount: 0.15 }}
                    className="ej-article"
                  >
                    <motion.p variants={rise} className="ej-period">
                      <RollingText text={item.period} />
                    </motion.p>
                    <motion.p variants={rise} className={cn('ej-stage-label', sub)}>{item.stage}</motion.p>
                    <motion.h3 variants={rise} className="ej-institution">{item.institution}</motion.h3>
                    <motion.p variants={rise} className={cn('ej-location', sub)}>
                      <motion.span
                        variants={{
                          hide: { y: -10, opacity: 0 },
                          show: {
                            y: 0,
                            opacity: 1,
                            transition: { ...SPRING, damping: 12, delay: 0.2 },
                          },
                        }}
                      >
                        <MapPin size={14} aria-hidden="true" />
                      </motion.span>
                      {item.location}
                    </motion.p>

                    <motion.div variants={rise} className="ej-result-block">
                      <p className="ej-result"><CountUp value={item.result} still={still} /></p>
                      {item.highlight && <p className={cn('ej-highlight', sub)}>{item.highlight}</p>}
                      {item.status && (
                        <p className={cn('ej-status', hair)}>
                          <CheckCircle2 size={14} aria-hidden="true" />
                          {item.status}
                        </p>
                      )}
                    </motion.div>

                    <motion.div variants={rise}>
                      <StageGraphic
                        type={item.graphicType}
                        isDark={isDark}
                        still={still}
                        pauseAmbient={pauseAmbient}
                      />
                    </motion.div>

                    <motion.p variants={rise} className={cn('ej-description', sub)}>{item.description}</motion.p>

                    {item.checkpoints?.length > 0 && (
                      <motion.ol variants={stagger} className={cn('ej-checkpoints', hair)}>
                        {item.checkpoints.map((checkpoint, checkpointIndex) => (
                          <motion.li variants={rise} key={checkpoint.label} className="ej-checkpoint">
                            <motion.span variants={pop} className={cn('ej-checkpoint-number', hair)}>
                              {checkpointIndex + 1}
                            </motion.span>
                            <div>
                              <p className="ej-checkpoint-label">{checkpoint.label}</p>
                              <p className={cn('ej-checkpoint-detail', sub)}>{checkpoint.detail}</p>
                            </div>
                          </motion.li>
                        ))}
                      </motion.ol>
                    )}

                    {item.tags?.length > 0 && (
                      <motion.ul variants={stagger} className="ej-tags">
                        {item.tags.map((tag) => (
                          <motion.li variants={pop} key={tag} className={cn(hair, sub)}>{tag}</motion.li>
                        ))}
                      </motion.ul>
                    )}
                  </motion.article>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="ej-back-top">
          <motion.button
            type="button"
            whileTap={still ? undefined : { scale: 0.94 }}
            onClick={() => sectionRef.current?.scrollIntoView({ behavior })}
            className={cn(hair, sub)}
          >
            <motion.span
              animate={still || pauseAmbient ? undefined : { y: [0, -3, 0] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
            >
              <ArrowUp size={16} aria-hidden="true" />
            </motion.span>
            Back to top
          </motion.button>
        </div>
      </div>
    </section>
  );
}
