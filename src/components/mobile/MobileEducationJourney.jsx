import React, { useEffect, useMemo, useRef, useState } from 'react';
import { animate, motion, motionValue, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowUp, Atom, BookOpen, BrainCircuit, Database, FlaskConical, MapPin, Sigma, Sparkles } from 'lucide-react';
import { useReducedMotion as useAppReducedMotion } from '../../styles/motion';
import useReplayInView from '../../hooks/useReplayInView';
import haptic from '../../lib/haptics';
import { Route, Tick, useGlide } from './journeyExtras';
import './MobileEducationJourney.css';
const cn = (...classes) => classes.filter(Boolean).join(' ');
const EASE = [0.22, 1, 0.36, 1];
function CountUp({ value = '', still }) {
  const ref = useRef(null);
  const seen = useReplayInView(ref, { amount: 0.6, disabled: Boolean(still) });
  const match = String(value).match(/^(\d+(?:\.(\d+))?)(.*)$/);
  const target = match ? Number(match[1]) : 0;
  const places = match?.[2]?.length ?? 0;
  const count = useMotionValue(still ? target : 0);
  const shown = useTransform(count, (number) => `${number.toFixed(places)}${match?.[3] ?? ''}`);
  useEffect(() => {
    if (still) {
      count.set(target);
      return undefined;
    }
    if (!seen) {
      count.set(0);
      return undefined;
    }
    const animation = animate(count, target, { duration: 1.2, ease: EASE });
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
const SHORT = { foundation: 'School', gpa: 'Secondary', mpc: 'Inter', neural: 'B.Tech' };

function years(period) {
  const found = String(period).match(/(?:19|20)\d{2}/g);
  return found?.length > 1 ? Math.max(1, found[found.length - 1] - found[0]) : 1;
}

// Subjects named in each stage's description.
const SUBJECTS = {
  gpa: [['Math', Sigma], ['Science', FlaskConical], ['English', BookOpen]],
  mpc: [['Math', Sigma], ['Physics', Atom], ['Chem', FlaskConical]],
};

const FOCUS = [['Data', Database], ['ML', BrainCircuit], ['AI', Sparkles]];

function Visual({ item, still }) {
  const visRef = useRef(null);
  const seen = useReplayInView(visRef, { amount: 0.45, disabled: Boolean(still) });
  const show = still || seen;
  const t = (delay = 0, duration = 0.9) => (still ? { duration: 0 } : { duration, delay, ease: EASE });

  if (item.graphicType === 'foundation') {
    return (
      <div ref={visRef} className="ed-steps" aria-label="Kindergarten to grade 5">
        {['KG', '1', '2', '3', '4', '5'].map((grade, i) => (
          <div key={grade} className="ed-step">
            <motion.i
              initial={still ? false : { scaleY: 0 }}
              animate={show ? { scaleY: 1 } : { scaleY: 0 }}
              transition={t(i * 0.07, 0.5)}
              style={{ height: 18 + i * 9 }}
            />
            <span>{grade}</span>
          </div>
        ))}
      </div>
    );
  }

  const pop = (delay) => ({
    initial: still ? false : { opacity: 0, y: 10, scale: 0.8 },
    animate: show ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 10, scale: 0.8 },
    transition: still ? { duration: 0 } : { type: 'spring', stiffness: 320, damping: 22, delay },
  });

  if (SUBJECTS[item.graphicType]) {
    return (
      <ul ref={visRef} className="ed-subjects" aria-label="Main subjects">
        {SUBJECTS[item.graphicType].map(([label, Icon], i) => (
          <motion.li key={label} {...pop(0.15 + i * 0.1)}>
            <i><Icon size={17} strokeWidth={1.8} aria-hidden="true" /></i>
            <span>{label}</span>
          </motion.li>
        ))}
      </ul>
    );
  }

  // B.Tech: Data → ML → AI. A highlight passes from tile to tile.
  const loop = (i) => ({ duration: 3.6, times: [0, 0.08, 0.26, 0.36, 1], delay: i * 0.9, repeat: Infinity, ease: 'easeInOut' });
  return (
    <ul ref={visRef} className="ed-flow" aria-label="Focus: Data, machine learning and AI">
      {FOCUS.map(([label, Icon], i) => (
        <motion.li key={label} {...pop(0.15 + i * 0.12)}>
          <motion.i
            animate={still ? undefined : { y: [0, -4, -4, 0, 0] }}
            transition={loop(i)}
          >
            <Icon size={17} strokeWidth={1.8} aria-hidden="true" />
            {!still && (
              <motion.b animate={{ opacity: [0, 1, 1, 0, 0] }} transition={loop(i)} aria-hidden="true">
                <Icon size={17} strokeWidth={1.8} />
              </motion.b>
            )}
          </motion.i>
          <span>{label}</span>
        </motion.li>
      ))}
    </ul>
  );
}

const clamp = (n) => Math.min(1, Math.max(0, n));
const SOFT = { stiffness: 220, damping: 32, mass: 0.6 };
const list = { hide: {}, show: { transition: { staggerChildren: 0.055, delayChildren: 0.05 } } };
const rise = {
  hide: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 260, damping: 28 } },
};

function Segment({ fill, still }) {
  const smooth = useSpring(fill, SOFT);
  return <i><motion.em style={{ scaleX: still ? fill : smooth }} /></i>;
}

function Card({ item, index, depth, still, cardRef }) {
  const smooth = useSpring(depth, SOFT);
  const source = still ? depth : smooth;
  const scale = useTransform(source, (d) => (still ? 1 : 1 - d * 0.012));
  const veil = useTransform(source, (d) => clamp(d) * 0.55);

  return (
    <motion.article
      ref={cardRef}
      className="ed-card"
      data-kind={item.graphicType}
      style={{ '--i': index, scale }}
    >
      <motion.div
        className="ed-body"
        variants={list}
        initial="show"
        animate="show"
      >
        <motion.div variants={rise} className="ed-meta">
          <span>{item.stage}</span>
          <span>{item.period}</span>
        </motion.div>
        <motion.h3 variants={rise}>{item.institution}</motion.h3>
        <motion.p variants={rise} className="ed-place"><MapPin size={14} aria-hidden="true" />{item.location}</motion.p>

        <motion.div variants={rise} className="ed-score">
          <div>
            <p className="ed-result"><CountUp value={item.result} still={still} /></p>
            {item.highlight && <p className="ed-highlight">{item.highlight}</p>}
            {item.status && (
              <p className="ed-status"><Tick still={still} />{item.status}</p>
            )}
          </div>
          <Visual item={item} still={still} />
        </motion.div>

        <motion.p variants={rise} className="ed-description">{item.description}</motion.p>

        {item.checkpoints?.length > 0 && (
          <motion.ol variants={list} className="ed-checkpoints">
            {item.checkpoints.map((checkpoint, n) => (
              <motion.li variants={rise} key={checkpoint.label}><b>{n + 1}</b>{checkpoint.label}</motion.li>
            ))}
          </motion.ol>
        )}

        <motion.ul variants={list} className="ed-tags">
          {item.tags.map((tag) => <motion.li variants={rise} key={tag}>{tag}</motion.li>)}
        </motion.ul>
      </motion.div>
      <motion.span className="ed-veil" style={{ opacity: veil }} aria-hidden="true" />
    </motion.article>
  );
}

export default function MobileEducationJourney({ items, stickyTop = 0, className = '', scrollContainerRef }) {
  const data = useMemo(() => (items?.length ? items : DEFAULT_EDUCATION).map(normalizeStage), [items]);
  const still = useAppReducedMotion();
  const sectionRef = useRef(null);
  const marks = useRef([]);
  const cards = useRef([]);
  const [active, setActive] = useState(0);
  const top = Number(stickyTop) || 0;

  // Scroll drives motion values directly, so React only re-renders when the active stage changes.
  // Keyed on data.length so Supabase hydration doesn't wipe in-progress bar fills.
  const values = useMemo(
    () => Array.from({ length: data.length }, (_, i) => ({
      fill: motionValue(i === 0 ? 1 : 0),
      depth: motionValue(0),
    })),
    [data.length]
  );

  useEffect(() => {
    const scroller = scrollContainerRef?.current || window;
    let frame = 0;
    let metrics = [];

    // Cache sticky/top/height metrics outside the scroll loop to avoid forced reflows
    const measure = () => {
      const nodes = cards.current.slice(0, data.length);
      const height = window.innerHeight;
      metrics = nodes.map((node) => {
        if (!node) return { sticky: false, rest: height * 0.2, height: 420 };
        const style = getComputedStyle(node);
        return {
          sticky: style.position === 'sticky',
          rest: parseFloat(style.top) || height * 0.2,
          height: node.offsetHeight || 420,
        };
      });
    };

    const update = () => {
      frame = 0;
      const section = sectionRef.current;
      if (section) {
        const sRect = section.getBoundingClientRect();
        // Skip work completely when Education is offscreen in the continuous feed
        if (sRect.bottom < -120 || sRect.top > window.innerHeight + 120) return;
      }
      const nodes = cards.current.slice(0, data.length);
      if (nodes.some((node) => !node)) return;
      if (metrics.length !== nodes.length) measure();
      const rects = nodes.map((node) => node.getBoundingClientRect());
      const startLine = window.innerHeight * 0.78;
      let next = 0;
      let depth = 0;
      for (let i = data.length - 1; i >= 0; i -= 1) {
        const m = metrics[i];
        if (i < data.length - 1 && m.sticky) {
          depth += clamp(1 - (rects[i + 1].top - rects[i].top) / m.height);
        }
        values[i].depth.set(depth);
        const span = Math.max(1, startLine - m.rest);
        const fill = i === 0 ? 1 : clamp((startLine - rects[i].top) / span);
        values[i].fill.set(fill);
        if (!next && fill >= 0.55) next = i;
      }
      setActive((prev) => (prev === next ? prev : next));
    };

    const request = () => { if (!frame) frame = requestAnimationFrame(update); };
    const onResize = () => {
      measure();
      request();
    };
    measure();
    update();
    const settleFrame = requestAnimationFrame(() => {
      measure();
      update();
    });
    scroller.addEventListener('scroll', request, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(settleFrame);
      scroller.removeEventListener('scroll', request);
      window.removeEventListener('resize', onResize);
    };
  }, [data.length, scrollContainerRef, values]);

  const glide = useGlide(scrollContainerRef, still);
  const tap = still ? undefined : { scale: 0.95 };
  const jump = (i) => {
    haptic.light();
    glide(marks.current[i]);
  };

  return (
    <section ref={sectionRef} className={`ed ${className}`} aria-label="Education journey" style={{ '--ed-top': `${top}px` }}>
      <div className="ed-intro">
        <Route data={data} onPick={(i) => jump(i)} still={still} />
      </div>

      <nav className="ed-nav" aria-label="Education stages">
        {data.map((item, i) => (
          <motion.button
            key={item.id}
            type="button"
            whileTap={tap}
            style={{ flexGrow: years(item.period) + 2 }}
            className={i === active ? 'is-active' : ''}
            aria-current={i === active ? 'step' : undefined}
            aria-label={`Jump to ${item.stage}`}
            onClick={() => jump(i)}
          >
            <Segment fill={values[i].fill} still={still} />
            <b>{item.shortYear}</b>
            <span>{SHORT[item.graphicType] || item.stage}</span>
          </motion.button>
        ))}
      </nav>

      <div className="ed-stack" style={{ '--n': data.length }}>
        {data.map((item, i) => (
          <React.Fragment key={item.id}>
            <span ref={(el) => { marks.current[i] = el; }} className="ed-mark" style={{ '--i': i }} aria-hidden="true" />
            <Card
              item={item}
              index={i}
              depth={values[i].depth}
              still={still}
              cardRef={(el) => { cards.current[i] = el; }}
            />
          </React.Fragment>
        ))}
      </div>

      <motion.button
        type="button"
        whileTap={tap}
        className="ed-back"
        onClick={() => glide(sectionRef.current)}
      >
        <ArrowUp size={14} strokeWidth={2} aria-hidden="true" />
        <span>Back to top</span>
      </motion.button>
    </section>
  );
}
