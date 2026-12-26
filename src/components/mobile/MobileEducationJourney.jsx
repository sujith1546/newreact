import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useScroll,
  useTransform,
} from 'framer-motion';
import {
  ArrowUp,
  Atom,
  BookOpen,
  CheckCircle2,
  Cpu,
  Database,
  FlaskConical,
  MapPin,
  Sigma,
  Sparkles,
} from 'lucide-react';
import { useReducedMotion as useAppReducedMotion } from '../../styles/motion';
import { useSectionInView } from '../../context/SectionVisibilityContext';
import useDeviceTier from '../../hooks/useDeviceTier';
import haptic from '../../lib/haptics';
import './MobileEducationJourney.css';

const cn = (...classes) => classes.filter(Boolean).join(' ');

const EASE = [0.22, 1, 0.36, 1];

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

function getNavLabel(stage, graphicType) {
  if (graphicType === 'foundation') return 'Primary';
  if (graphicType === 'gpa') return 'Secondary';
  if (graphicType === 'mpc') return 'Inter';
  if (graphicType === 'neural') return 'B.Tech';
  return String(stage || '').split(/\s+/)[0] || '';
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
    navLabel: getNavLabel(stage, graphicType),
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

    const animation = animate(count, target, { duration: 1.2, ease: EASE });
    return () => animation.stop();
  }, [seen, still, target, count]);

  return (
    <span ref={ref}>
      <span className="ej-sr-only">{value}</span>
      <motion.span aria-hidden="true">{match ? shown : value}</motion.span>
    </span>
  );
}

const FOUNDATION_GRADES = [
  { label: 'KG', h: 12 },
  { label: '1', h: 17 },
  { label: '2', h: 22 },
  { label: '3', h: 27 },
  { label: '4', h: 32 },
  { label: '5', h: 38 },
];

const GPA_SUBJECTS = [
  { label: 'Math', Icon: Sigma },
  { label: 'Sci', Icon: FlaskConical },
  { label: 'Eng', Icon: BookOpen },
];

const MPC_SUBJECTS = [
  { label: 'Math', Icon: Sigma },
  { label: 'Phys', Icon: Atom },
  { label: 'Chem', Icon: FlaskConical },
];

const NEURAL_FLOW = [
  { label: 'Data', Icon: Database },
  { label: 'ML', Icon: Cpu },
  { label: 'AI', Icon: Sparkles },
];

function StageVisual({ type, still, pauseAmbient }) {
  const [flowStep, setFlowStep] = useState(2);

  useEffect(() => {
    if (type !== 'neural' || pauseAmbient) {
      setFlowStep(2);
      return undefined;
    }
    const timer = window.setInterval(() => {
      setFlowStep((prev) => (prev + 1) % NEURAL_FLOW.length);
    }, 1400);
    return () => window.clearInterval(timer);
  }, [type, pauseAmbient]);

  if (type === 'foundation') {
    return (
      <ul className="ed-steps" aria-hidden="true">
        {FOUNDATION_GRADES.map((grade, index) => (
          <li key={grade.label} className="ed-step">
            <motion.i
              style={{ height: grade.h }}
              initial={still ? false : { scaleY: 0 }}
              whileInView={{ scaleY: 1 }}
              viewport={{ once: true, amount: 0.4 }}
              transition={still ? { duration: 0 } : { duration: 0.45, delay: index * 0.06, ease: EASE }}
            />
            <span>{grade.label}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (type === 'gpa' || type === 'mpc') {
    const subjects = type === 'gpa' ? GPA_SUBJECTS : MPC_SUBJECTS;
    return (
      <ul className="ed-subjects" aria-hidden="true">
        {subjects.map(({ label, Icon }) => (
          <li key={label}>
            <i>
              <Icon size={16} strokeWidth={2} />
            </i>
            <span>{label}</span>
          </li>
        ))}
      </ul>
    );
  }

  if (type === 'neural') {
    return (
      <ul className="ed-flow" aria-hidden="true">
        {NEURAL_FLOW.map(({ label, Icon }, index) => {
          const isLit = flowStep === index;
          return (
            <li key={label}>
              <i>
                <Icon size={16} strokeWidth={2} />
                <motion.b
                  initial={false}
                  animate={{ opacity: isLit ? 1 : 0, scale: isLit ? 1 : 0.86 }}
                  transition={still ? { duration: 0 } : { duration: 0.28, ease: EASE }}
                >
                  <Icon size={16} strokeWidth={2} />
                </motion.b>
              </i>
              <span>{label}</span>
            </li>
          );
        })}
      </ul>
    );
  }

  return null;
}

function NavSegment({ item, index, total, active, progress, still, onJump }) {
  const start = index / Math.max(1, total);
  const end = (index + 1) / Math.max(1, total);
  const segFill = useTransform(progress, [start, end], [0, 1], { clamp: true });

  return (
    <button
      type="button"
      className={active === index ? 'is-active' : undefined}
      aria-current={active === index ? 'step' : undefined}
      aria-label={`Jump to ${item.stage}, ${item.shortYear}`}
      onClick={() => onJump(index)}
    >
      <i aria-hidden="true">
        <motion.em
          style={still ? { scaleX: index <= active ? 1 : 0 } : { scaleX: segFill }}
        />
      </i>
      <b>{item.shortYear}</b>
      <span>{item.navLabel}</span>
    </button>
  );
}

function StageCard({
  item,
  index,
  total,
  progress,
  still,
  pauseAmbient,
  flatMode,
}) {
  const isLast = index >= total - 1;
  const coverStart = (index + 0.15) / Math.max(1, total);
  const coverEnd = (index + 1) / Math.max(1, total);
  const targetScale = 1 - Math.min(0.06, (total - 1 - index) * 0.018);

  const scale = useTransform(
    progress,
    [coverStart, coverEnd],
    [1, isLast ? 1 : targetScale],
    { clamp: true }
  );
  const veilOpacity = useTransform(
    progress,
    [coverStart, coverEnd],
    [0, isLast ? 0 : 0.45],
    { clamp: true }
  );

  const motionStyle = still || flatMode || isLast ? undefined : { scale };

  return (
    <motion.article
      className="ed-card"
      data-kind={item.graphicType}
      style={{ '--i': index, ...motionStyle }}
    >
      <div className="ed-body">
        <div className="ed-meta">
          <span>{item.stage}</span>
          <span>{item.period}</span>
        </div>

        <h3>{item.institution}</h3>

        {item.location && (
          <p className="ed-place">
            <MapPin size={13} aria-hidden="true" />
            <span>{item.location}</span>
          </p>
        )}

        <div className="ed-score">
          <div>
            <div className="ed-result">
              <CountUp value={item.result} still={still} />
            </div>
            {item.highlight && <p className="ed-highlight">{item.highlight}</p>}
            {item.status && (
              <p className="ed-status">
                <CheckCircle2 size={13} aria-hidden="true" />
                <span>{item.status}</span>
              </p>
            )}
          </div>
          <StageVisual type={item.graphicType} still={still} pauseAmbient={pauseAmbient} />
        </div>

        {item.description && <p className="ed-description">{item.description}</p>}

        {item.checkpoints?.length > 0 && (
          <ol className="ed-checkpoints">
            {item.checkpoints.map((checkpoint, cpIndex) => (
              <li key={checkpoint.label}>
                <b>{cpIndex + 1}</b>
                <span>{checkpoint.label}</span>
              </li>
            ))}
          </ol>
        )}

        {item.tags?.length > 0 && (
          <ul className="ed-tags">
            {item.tags.map((tag) => (
              <li key={tag}>{tag}</li>
            ))}
          </ul>
        )}
      </div>

      {!isLast && !flatMode && (
        <motion.span
          className="ed-veil"
          aria-hidden="true"
          style={{ opacity: still ? 0 : veilOpacity }}
        />
      )}
    </motion.article>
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
  const stackRef = useRef(null);
  const markRefs = useRef([]);
  const still = useAppReducedMotion();
  const sectionVisible = useSectionInView();
  const tier = useDeviceTier();
  const pauseAmbient = still || !sectionVisible || tier === 'low';
  const [active, setActive] = useState(0);
  const [flatMode, setFlatMode] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-height: 640px)').matches
  );

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const mq = window.matchMedia('(max-height: 640px)');
    const onChange = (event) => setFlatMode(event.matches);
    setFlatMode(mq.matches);
    if (mq.addEventListener) {
      mq.addEventListener('change', onChange);
      return () => mq.removeEventListener('change', onChange);
    }
    mq.addListener(onChange);
    return () => mq.removeListener(onChange);
  }, []);

  const { scrollYProgress } = useScroll(
    scrollContainerRef
      ? { container: scrollContainerRef, target: stackRef, offset: ['start 25%', 'end 95%'] }
      : { target: stackRef, offset: ['start 25%', 'end 95%'] }
  );

  useMotionValueEvent(scrollYProgress, 'change', (value) => {
    const n = data.length;
    const next = Math.max(0, Math.min(n - 1, Math.floor(value * n)));
    setActive((prev) => (prev === next ? prev : next));
  });

  const behavior = still ? 'auto' : 'smooth';
  const resolvedTop = typeof stickyTop === 'number' ? `${stickyTop}px` : stickyTop;

  const handleJump = (index) => {
    haptic.light();
    setActive(index);
    markRefs.current[index]?.scrollIntoView({ behavior, block: 'start' });
  };

  const startYear = data[0]?.period.split(/[–-]/)[0]?.trim();
  const endYear = data[data.length - 1]?.period.split(/[–-]/).slice(-1)[0]?.trim();

  return (
    <section
      ref={sectionRef}
      className={cn('ed', isDark ? 'is-dark' : 'is-light', className)}
      style={{ '--ed-top': resolvedTop }}
      aria-label="Education journey"
    >
      {!embedMode && (
        <header className="ed-header">
          <h2>Education Journey</h2>
          <p>
            {startYear} to {endYear}, from Thummalapenta to a B.Tech in CSE at VIT University.
          </p>
        </header>
      )}

      <nav className="ed-nav" aria-label="Education stages">
        {data.map((item, index) => (
          <NavSegment
            key={item.id}
            item={item}
            index={index}
            total={data.length}
            active={active}
            progress={scrollYProgress}
            still={still}
            onJump={handleJump}
          />
        ))}
      </nav>

      <div ref={stackRef} className="ed-stack" style={{ '--n': data.length }}>
        {data.map((item, index) => (
          <React.Fragment key={item.id}>
            <span
              className="ed-mark"
              ref={(el) => { markRefs.current[index] = el; }}
              style={{ '--i': index }}
              aria-hidden="true"
            />
            <StageCard
              item={item}
              index={index}
              total={data.length}
              progress={scrollYProgress}
              still={still}
              pauseAmbient={pauseAmbient}
              flatMode={flatMode}
            />
          </React.Fragment>
        ))}
      </div>

      <div className="ed-back-wrap">
        <motion.button
          type="button"
          className="ed-back"
          whileTap={still ? undefined : { scale: 0.96 }}
          transition={{ duration: 0.14 }}
          onClick={() => {
            haptic.light();
            sectionRef.current?.scrollIntoView({ behavior });
          }}
        >
          <span>Back to top</span>
          <i aria-hidden="true">
            <span>
              <ArrowUp size={13} strokeWidth={2.2} aria-hidden="true" />
            </span>
          </i>
        </motion.button>
      </div>
    </section>
  );
}
