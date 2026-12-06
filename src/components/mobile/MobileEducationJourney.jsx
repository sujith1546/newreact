import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeft,
  ChevronRight,
  Check,
  CheckCircle2,
  Pause,
  Play,
  Trophy,
  X,
} from 'lucide-react';
import { useReducedMotion } from '../../styles/motion';
import haptic from '../../lib/haptics';
import './MobileEducationJourney.css';

const TOUR_MS = 2800;
const RING_RADIUS = 38;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const GAUGE_TICKS = Array.from({ length: 60 }, (_, index) => {
  const angle = (index / 60) * 2 * Math.PI - Math.PI / 2;
  const innerRadius = 48;
  const outerRadius = index % 5 === 0 ? 55 : 52.5;
  return {
    x1: 60 + innerRadius * Math.cos(angle),
    y1: 60 + innerRadius * Math.sin(angle),
    x2: 60 + outerRadius * Math.cos(angle),
    y2: 60 + outerRadius * Math.sin(angle),
  };
});

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function getYearRange(value) {
  const yearText = String(value || '');
  const years = [...yearText.matchAll(/\b(?:19|20)\d{2}\b/g)].map((match) => Number(match[0]));
  const currentYear = new Date().getFullYear();
  const from = years[0] || currentYear;
  const to = years[1]
    || (/present|current|ongoing/i.test(yearText) ? currentYear : from);

  return {
    from,
    to,
    duration: Math.max(1, to - from),
  };
}

function getScore(item) {
  const text = String(item.score || '').trim();
  const percentMatch = text.match(/(\d+(?:\.\d+)?)\s*%/);
  const ratioMatch = text.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)/);
  const numberMatch = text.match(/\d+(?:\.\d+)?/);

  if (!numberMatch) return null;

  const value = Number(percentMatch?.[1] || ratioMatch?.[1] || numberMatch[0]);
  const denominator = ratioMatch ? Number(ratioMatch[2]) : null;
  const progressValue = Number(item.progress);
  const percent = percentMatch
    ? Number(percentMatch[1])
    : denominator
      ? (value / denominator) * 100
      : Number.isFinite(progressValue)
        ? progressValue
        : null;
  const suffix = percentMatch
    ? 'PERCENT'
    : ratioMatch
      ? `/ ${ratioMatch[2]} ${text.match(/CGPA|GPA/i)?.[0] || ''}`.trim()
      : text.match(/CGPA|GPA/i)?.[0] || 'SCORE';

  return {
    value,
    displayValue: percentMatch?.[1] || ratioMatch?.[1] || numberMatch[0],
    suffix,
    percent: percent == null ? null : clamp(percent, 0, 100),
  };
}

function toList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string') return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : value.split(',').map((item) => item.trim()).filter(Boolean);
  } catch {
    return value.split(',').map((item) => item.trim()).filter(Boolean);
  }
}

function normalizeStage(item, index) {
  const range = getYearRange(item.year);
  const score = getScore(item);
  const stats = toList(item.backStats || item.back_stats);
  const primary = /primary/i.test(`${item.id} ${item.shortLabel || item.short_label || ''}`);
  const fact = primary
    ? { label: 'SCOPE', value: 'KG → 5th grade' }
    : stats.find((stat) => /gpa|cgpa|marks|grade|score|result/i.test(stat.label || ''))
      || stats[0]
      || { label: score ? 'RESULT' : 'DETAIL', value: item.score || item.shortLabel || '—' };
  const labels = toList(item.highlights);
  const shortLabel = item.shortLabel || item.short_label || `Stage ${index + 1}`;

  return {
    ...range,
    id: String(item.id ?? index),
    shortLabel: /intermediate/i.test(shortLabel) ? 'INTER' : shortLabel,
    title: item.title || 'Education milestone',
    institution: item.institution || '',
    location: item.location || '—',
    year: item.year || `${range.from} – ${range.to}`,
    description: item.description || '',
    scoreText: item.score || '',
    score,
    gaugeValue: score ? score.value : range.duration,
    gaugeDisplay: score ? score.displayValue : String(range.duration),
    gaugeSuffix: score ? score.suffix : 'YEARS',
    gaugePercent: score ? score.percent : null,
    factLabel: fact.label || 'DETAIL',
    factValue: fact.value || '—',
    tags: labels.slice(0, 4),
  };
}

function ScoreGauge({ stage, reducedMotion }) {
  const [count, setCount] = useState(0);
  const target = stage.gaugeValue;

  useEffect(() => {
    if (reducedMotion) {
      setCount(target);
      return undefined;
    }

    let frame;
    const start = performance.now();
    const duration = 850;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - ((1 - progress) ** 3);
      setCount(target * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    setCount(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [stage.id, target, reducedMotion]);

  const percent = stage.gaugePercent;
  const activeTicks = percent == null ? 0 : Math.round((percent / 100) * GAUGE_TICKS.length);
  const offset = percent == null
    ? RING_CIRCUMFERENCE
    : RING_CIRCUMFERENCE * (1 - percent / 100);
  const display = stage.score
    ? count.toFixed(stage.gaugeDisplay.includes('.') ? 1 : 0)
    : Math.round(count).toString();

  return (
    <div
      className={`ej-gauge${percent == null ? ' is-unscored' : ''}`}
      role="img"
      aria-label={`${stage.gaugeDisplay} ${stage.gaugeSuffix}`}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <g>
          {GAUGE_TICKS.map((tick, index) => (
            <line
              key={index}
              className={`ej-gauge-tick${index < activeTicks ? ' is-active' : ''}`}
              style={{ transitionDelay: index < activeTicks && !reducedMotion ? `${index * 5}ms` : '0ms' }}
              {...tick}
            />
          ))}
        </g>
        <g className="ej-gauge-ring">
          <circle className="ej-gauge-track" cx="60" cy="60" r={RING_RADIUS} />
          <circle
            className="ej-gauge-progress"
            cx="60"
            cy="60"
            r={RING_RADIUS}
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={offset}
          />
        </g>
      </svg>
      <div className="ej-gauge-copy" aria-hidden="true">
        <span className="ej-gauge-value">{display}</span>
        <span className="ej-gauge-suffix">{stage.gaugeSuffix}</span>
      </div>
    </div>
  );
}

function CompletionCount({ value, decimals = 0, reducedMotion }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (reducedMotion) {
      setCount(value);
      return undefined;
    }

    let frame;
    const start = performance.now();
    const duration = 720;
    const tick = (now) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - ((1 - progress) ** 3);
      setCount(value * eased);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };

    setCount(0);
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [decimals, reducedMotion, value]);

  return <>{count.toFixed(decimals)}</>;
}

export default function MobileEducationJourney({ items = [], embedMode = false }) {
  const stages = useMemo(
    () => items.map((item, index) => normalizeStage(item, index)),
    [items]
  );
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(Math.max(0, stages.length - 1));
  const [playing, setPlaying] = useState(false);
  const [direction, setDirection] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [completionOpen, setCompletionOpen] = useState(false);
  const [confettiKey, setConfettiKey] = useState(0);
  const [previewYear, setPreviewYear] = useState(null);
  const [bubblePosition, setBubblePosition] = useState({ left: 0, pointer: 0 });
  const railRef = useRef(null);
  const scrubRef = useRef(null);
  const bubbleRef = useRef(null);
  const confettiRef = useRef(null);
  const completionRef = useRef(null);
  const pointerRef = useRef(null);
  const suppressClickRef = useRef(false);
  const tabRefs = useRef([]);
  const swipeRef = useRef(null);
  const activeIndexRef = useRef(Math.max(0, stages.length - 1));
  const completionOpenRef = useRef(false);
  const completionReturnFocusRef = useRef(null);
  const completionTimerRef = useRef(null);
  const modalId = React.useId();

  useEffect(() => {
    const next = clamp(activeIndexRef.current, 0, Math.max(0, stages.length - 1));
    activeIndexRef.current = next;
    setActiveIndex(next);
  }, [stages.length]);

  const activeStage = stages[clamp(activeIndex, 0, Math.max(0, stages.length - 1))];
  const totalDuration = stages.reduce((total, stage) => total + stage.duration, 0) || 1;
  const yearRange = stages.length
    ? `${stages[0].from} — ${stages[stages.length - 1].to}`
    : '';

  const openCompletion = useCallback(() => {
    completionTimerRef.current = null;
    if (completionOpenRef.current) return;
    completionReturnFocusRef.current = document.activeElement;
    completionOpenRef.current = true;
    setCompletionOpen(true);
  }, []);

  const closeCompletion = useCallback(() => {
    completionOpenRef.current = false;
    setCompletionOpen(false);
    if (completionTimerRef.current) {
      window.clearTimeout(completionTimerRef.current);
      completionTimerRef.current = null;
    }
  }, []);

  const celebrateCompletion = useCallback(() => {
    setConfettiKey((key) => key + 1);
    haptic.success();
    if (completionTimerRef.current) window.clearTimeout(completionTimerRef.current);
    completionTimerRef.current = window.setTimeout(
      () => {
        completionTimerRef.current = null;
        openCompletion();
      },
      reducedMotion ? 150 : 1300
    );
  }, [openCompletion, reducedMotion]);

  const selectStage = useCallback((
    index,
    { user = true, pauseTour = true, celebrate = true } = {}
  ) => {
    const next = clamp(index, 0, Math.max(0, stages.length - 1));
    const previous = activeIndexRef.current;
    if (next !== previous) {
      activeIndexRef.current = next;
      setDirection(next > previous ? 1 : -1);
      setActiveIndex(next);
      if (next === stages.length - 1 && previous !== next && celebrate) {
        celebrateCompletion();
      } else if (next !== stages.length - 1 && completionTimerRef.current) {
        window.clearTimeout(completionTimerRef.current);
        completionTimerRef.current = null;
      }
    }
    if (pauseTour && user) setPlaying(false);
    if (user) haptic.light();
  }, [celebrateCompletion, stages.length]);

  const updateBubbleAtX = useCallback((rawX) => {
    const scrub = scrubRef.current;
    if (!scrub) return;
    const width = scrub.clientWidth;
    const bubbleWidth = bubbleRef.current?.offsetWidth || 82;
    const x = clamp(rawX, 0, width);
    const center = clamp(x, bubbleWidth / 2, Math.max(bubbleWidth / 2, width - bubbleWidth / 2));
    setBubblePosition({ left: center, pointer: x - center });
  }, []);

  const positionBubbleForStage = useCallback((index) => {
    if (!stages.length || !scrubRef.current) return;
    const before = stages
      .slice(0, index)
      .reduce((total, stage) => total + stage.duration, 0);
    const stage = stages[index];
    if (!stage) return;
    updateBubbleAtX(((before + stage.duration / 2) / totalDuration) * scrubRef.current.clientWidth);
  }, [stages, totalDuration, updateBubbleAtX]);

  useEffect(() => {
    if (isDragging) return undefined;
    const updatePosition = () => positionBubbleForStage(activeIndex);
    updatePosition();
    window.addEventListener('resize', updatePosition);
    return () => window.removeEventListener('resize', updatePosition);
  }, [activeIndex, isDragging, positionBubbleForStage]);

  useEffect(() => {
    if (!playing || stages.length < 2) return undefined;
    if (activeIndex === stages.length - 1) {
      setPlaying(false);
      return undefined;
    }
    const timer = window.setTimeout(() => {
      selectStage(activeIndex + 1, { user: false, pauseTour: false });
    }, TOUR_MS);
    return () => window.clearTimeout(timer);
  }, [playing, activeIndex, selectStage, stages.length]);

  useEffect(() => {
    if (!completionOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      completionRef.current?.querySelector('.ej-completion-continue')?.focus({ preventScroll: true });
    }, 40);

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeCompletion();
        return;
      }
      if (event.key !== 'Tab' || !completionRef.current) return;

      const buttons = completionRef.current.querySelectorAll('button:not([disabled])');
      if (!buttons.length) return;
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown, true);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown, true);
      document.body.style.overflow = previousOverflow;
      const returnFocus = completionReturnFocusRef.current;
      if (returnFocus?.isConnected) {
        window.setTimeout(() => returnFocus.focus?.({ preventScroll: true }), 0);
      }
    };
  }, [closeCompletion, completionOpen]);

  useEffect(() => () => {
    if (completionTimerRef.current) window.clearTimeout(completionTimerRef.current);
  }, []);

  useEffect(() => {
    if (!confettiKey || reducedMotion) return undefined;
    const canvas = confettiRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return undefined;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let frame = 0;
    let last = performance.now();
    let elapsed = 0;
    const ratio = Math.min(2, window.devicePixelRatio || 1);
    const particles = [];
    const palette = ['#2563eb', '#059669', '#60a5fa', '#34d399', '#f59e0b', '#8b5cf6'];

    const resizeCanvas = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width * ratio;
      canvas.height = height * ratio;
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };
    const addBurst = (x, y, count, angle, spread, minSpeed, maxSpeed) => {
      for (let index = 0; index < count; index += 1) {
        const direction = angle + (Math.random() - 0.5) * spread;
        const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
        particles.push({
          x,
          y,
          vx: Math.cos(direction) * speed,
          vy: Math.sin(direction) * speed,
          width: 5 + Math.random() * 6,
          height: 4 + Math.random() * 4,
          rotation: Math.random() * Math.PI * 2,
          spin: (Math.random() - 0.5) * 0.32,
          age: 0,
          lifetime: 100 + Math.random() * 70,
          color: palette[Math.floor(Math.random() * palette.length)],
          round: Math.random() < 0.2,
        });
      }
    };

    resizeCanvas();
    const finalTab = tabRefs.current[stages.length - 1];
    const tabRect = finalTab?.getBoundingClientRect();
    const originX = tabRect ? tabRect.left + tabRect.width / 2 : width / 2;
    const originY = tabRect ? tabRect.top + tabRect.height / 2 : height / 3;
    addBurst(originX, originY, 95, -Math.PI / 2, Math.PI * 0.9, 5, 14);
    addBurst(0, height, 45, -Math.PI / 3, 0.65, 9, 17);
    addBurst(width, height, 45, -((Math.PI * 2) / 3), 0.65, 9, 17);

    const draw = (now) => {
      const delta = Math.min(2.5, (now - last) / 16.67);
      last = now;
      elapsed += delta;
      context.clearRect(0, 0, width, height);

      for (let index = particles.length - 1; index >= 0; index -= 1) {
        const particle = particles[index];
        particle.vx *= 0.985 ** delta;
        particle.vy = particle.vy * (0.985 ** delta) + 0.28 * delta;
        particle.x += particle.vx * delta;
        particle.y += particle.vy * delta;
        particle.rotation += particle.spin * delta;
        particle.age += delta;
        if (particle.age >= particle.lifetime || particle.y > height + 40) {
          particles.splice(index, 1);
          continue;
        }

        context.save();
        context.globalAlpha = Math.min(1, (particle.lifetime - particle.age) / 28);
        context.translate(particle.x, particle.y);
        context.rotate(particle.rotation);
        context.fillStyle = particle.color;
        if (particle.round) {
          context.beginPath();
          context.arc(0, 0, particle.height / 2, 0, Math.PI * 2);
          context.fill();
        } else {
          context.fillRect(-particle.width / 2, -particle.height / 2, particle.width, particle.height);
        }
        context.restore();
      }

      if (particles.length && elapsed < 220) {
        frame = window.requestAnimationFrame(draw);
      } else {
        context.clearRect(0, 0, width, height);
      }
    };

    window.addEventListener('resize', resizeCanvas);
    frame = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('resize', resizeCanvas);
      context.clearRect(0, 0, width, height);
    };
  }, [confettiKey, reducedMotion, stages.length]);

  const getIndexAtX = (clientX) => {
    const segments = railRef.current?.querySelectorAll('.ej-segment');
    if (!segments?.length) return activeIndex;
    for (let index = 0; index < segments.length; index += 1) {
      if (clientX <= segments[index].getBoundingClientRect().right) return index;
    }
    return segments.length - 1;
  };

  const handlePointerDown = (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    pointerRef.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      dragging: false,
    };
  };

  const handlePointerMove = (event) => {
    const pointer = pointerRef.current;
    const scrub = scrubRef.current;
    if (!pointer || !scrub || pointer.id !== event.pointerId) return;

    const dx = event.clientX - pointer.x;
    const dy = event.clientY - pointer.y;
    if (!pointer.dragging && Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) {
      pointer.dragging = true;
      setIsDragging(true);
      setPlaying(false);
      scrub.setPointerCapture?.(event.pointerId);
    }
    if (!pointer.dragging) return;

    event.preventDefault();
    const rect = railRef.current.getBoundingClientRect();
    const x = clamp(event.clientX - rect.left, 0, rect.width);
    const ratio = rect.width ? x / rect.width : 0;
    const start = stages[0]?.from || new Date().getFullYear();
    const end = stages[stages.length - 1]?.to || start;
    const year = Math.round(start + ratio * (end - start));
    setPreviewYear(year);
    updateBubbleAtX(event.clientX - scrub.getBoundingClientRect().left);
    const nextIndex = getIndexAtX(event.clientX);
    if (nextIndex !== activeIndex) selectStage(nextIndex);
  };

  const finishPointer = (event) => {
    const pointer = pointerRef.current;
    if (!pointer || pointer.id !== event.pointerId) return;
    if (pointer.dragging) {
      suppressClickRef.current = true;
      window.setTimeout(() => {
        suppressClickRef.current = false;
      }, 0);
      setIsDragging(false);
      setPreviewYear(null);
    }
    pointerRef.current = null;
  };

  const handleTabKeyDown = (event, index) => {
    const nextIndex = event.key === 'ArrowRight'
      ? Math.min(stages.length - 1, index + 1)
      : event.key === 'ArrowLeft'
        ? Math.max(0, index - 1)
        : null;
    if (nextIndex == null) return;
    event.preventDefault();
    selectStage(nextIndex);
    tabRefs.current[nextIndex]?.focus();
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (stages.length < 2) return;
    if (activeIndexRef.current === stages.length - 1) {
      selectStage(0, { user: false, pauseTour: false, celebrate: false });
    }
    setPlaying(true);
  };

  const replayJourney = () => {
    closeCompletion();
    setPlaying(false);
    selectStage(0, { user: false, pauseTour: false, celebrate: false });
    setPlaying(true);
  };

  const handleDetailPointerDown = (event) => {
    if (event.target.closest('button')) return;
    swipeRef.current = { x: event.clientX, y: event.clientY };
  };

  const handleDetailPointerUp = (event) => {
    const start = swipeRef.current;
    swipeRef.current = null;
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) < 56 || Math.abs(dy) > 40) return;
    selectStage(activeIndex + (dx < 0 ? 1 : -1));
  };

  if (!activeStage) return null;

  const cgpaStage = stages.find((stage) => /cgpa/i.test(stage.scoreText));
  const cgpaValue = cgpaStage?.score?.displayValue || '—';
  const finalStage = stages[stages.length - 1];
  const completionYears = stages.length
    ? Math.max(0, finalStage.to - stages[0].from)
    : 0;
  const completionCgpa = cgpaStage?.score?.value;
  const completionCgpaDecimals = cgpaStage?.score?.displayValue.includes('.') ? 1 : 0;

  return (
    <>
      <section className="ej-wrap" aria-label="Education journey">
        {!embedMode && (
          <header className="ej-header">
            <span className="ej-section-number" aria-hidden="true">04</span>
            <div>
              <h2>Education</h2>
              <p>My academic journey, from foundation to university</p>
            </div>
            <span className="ej-range-chip">{yearRange}</span>
          </header>
        )}
        {embedMode && (
          <div className="ej-range-row">
            <span className="ej-range-chip">{yearRange}</span>
          </div>
        )}

        <div
          ref={scrubRef}
          className={`ej-scrub${isDragging ? ' is-dragging' : ''}${playing ? ' is-playing' : ''}`}
          style={{ '--ej-tour-duration': `${TOUR_MS}ms` }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishPointer}
          onPointerCancel={finishPointer}
        >
          <div
            ref={bubbleRef}
            className="ej-year-bubble"
            style={{
              left: `${bubblePosition.left}px`,
              '--ej-pointer-offset': `${bubblePosition.pointer}px`,
            }}
            aria-hidden="true"
          >
            <span>{previewYear ?? `${activeStage.from} – ${activeStage.to}`}</span>
          </div>

          <div ref={railRef} className="ej-rail" role="tablist" aria-label="Education stages">
            {stages.map((stage, index) => {
              const selected = index === activeIndex;
              const past = index < activeIndex;
              return (
                <div
                  key={stage.id}
                  className="ej-segment"
                  style={{ flex: `${stage.duration} 1 0%` }}
                >
                  <button
                    ref={(node) => { tabRefs.current[index] = node; }}
                    type="button"
                    className={`ej-tab${past ? ' is-past' : ''}`}
                    role="tab"
                    aria-selected={selected}
                    aria-controls="ej-active-stage"
                    tabIndex={selected ? 0 : -1}
                    onClick={() => {
                      if (suppressClickRef.current) return;
                      selectStage(index);
                    }}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                    aria-label={`${stage.title}, ${stage.from} to ${stage.to}`}
                  >
                    <span className="ej-tab-index">
                      {String(index + 1).padStart(2, '0')}
                      {past && <Check size={9} aria-hidden="true" />}
                    </span>
                    <span className="ej-tab-label">{stage.shortLabel}</span>
                  </button>
                  <div className="ej-years" aria-hidden="true">
                    <span>{stage.from}</span>
                    {index === stages.length - 1 && <span>{stage.to}</span>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <section
          className="ej-detail"
          id="ej-active-stage"
          aria-live="polite"
          onPointerDown={handleDetailPointerDown}
          onPointerUp={handleDetailPointerUp}
          onPointerCancel={() => { swipeRef.current = null; }}
        >
          <div className="ej-detail-bar">
            <span>STAGE <b>{String(activeIndex + 1).padStart(2, '0')}</b> / {String(stages.length).padStart(2, '0')}</span>
            <div className="ej-controls">
              <button
                type="button"
                id="ej-play"
                aria-label={playing ? 'Pause the education journey' : 'Play the education journey'}
                aria-pressed={playing}
                onClick={togglePlay}
              >
                {playing ? <Pause size={13} /> : <Play size={13} />}
              </button>
              <button
                type="button"
                aria-label="Previous education stage"
                disabled={activeIndex === 0}
                onClick={() => selectStage(activeIndex - 1)}
              >
                <ChevronLeft size={14} />
              </button>
              <button
                type="button"
                aria-label="Next education stage"
                disabled={activeIndex === stages.length - 1}
                onClick={() => selectStage(activeIndex + 1)}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeStage.id}
              className="ej-stage-copy"
              initial={reducedMotion ? false : { opacity: 0, x: direction * 16, y: 7 }}
              animate={{ opacity: 1, x: 0, y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: direction * -12, y: -4 }}
              transition={reducedMotion ? { duration: 0.01 } : { duration: 0.36, ease: [0.2, 0.9, 0.3, 1] }}
            >
              <h3 className="ej-title">{activeStage.title}</h3>
              <p className="ej-institution">{activeStage.institution}</p>

              <div className="ej-hero">
                <ScoreGauge stage={activeStage} reducedMotion={reducedMotion} />
                <dl className="ej-facts">
                  <div>
                    <dt>DURATION</dt>
                    <dd>{activeStage.from} — {activeStage.to} · {activeStage.duration} yrs</dd>
                  </div>
                  <div>
                    <dt>LOCATION</dt>
                    <dd>{activeStage.location}</dd>
                  </div>
                  <div>
                    <dt>{activeStage.factLabel}</dt>
                    <dd>{activeStage.factValue}</dd>
                  </div>
                </dl>
              </div>

              <p className="ej-description">{activeStage.description}</p>
              {activeStage.tags.length > 0 && (
                <div className="ej-tags">
                  {activeStage.tags.map((tag) => <span key={tag}>{tag}</span>)}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </section>

        <section className="ej-honors" aria-label="Academic honors and specialization">
          <div className="ej-honors-title">
            <span className="ej-honors-icon"><Trophy size={13} aria-hidden="true" /></span>
            <span>ACADEMIC HONORS &amp; SPECIALIZATION</span>
          </div>
          <div className="ej-honors-grid">
            <div>
              <b>{cgpaValue} CGPA</b>
              <span>Top 5% · Convocation Honors</span>
            </div>
            <span className="ej-honors-rule" aria-hidden="true" />
            <div>
              <b>Data Science</b>
              <span>AI, ML &amp; Deep Learning Focus</span>
            </div>
          </div>
        </section>
        <p className="ej-hint">
          DRAG THE BAR · SWIPE THE PANEL <span>· USE ← →</span>
        </p>
      </section>

      {typeof document !== 'undefined' && createPortal(
        <>
          <canvas ref={confettiRef} className="ej-confetti-canvas" aria-hidden="true" />
          <AnimatePresence>
            {completionOpen && (
              <motion.div
                className="ej-completion-overlay"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reducedMotion ? 0.01 : 0.24 }}
              >
                <motion.button
                  type="button"
                  className="ej-completion-scrim"
                  aria-label="Close education completion dialog"
                  onClick={closeCompletion}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                />
                <motion.div
                  ref={completionRef}
                  className="ej-completion-card"
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby={`${modalId}-title`}
                  aria-describedby={`${modalId}-description`}
                  tabIndex={-1}
                  initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 24, scale: 0.94 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 16, scale: 0.96 }}
                  transition={{ duration: reducedMotion ? 0.01 : 0.38, ease: [0.2, 0.9, 0.3, 1] }}
                >
                  <span className="ej-completion-badge">
                    STAGE {String(stages.length).padStart(2, '0')} / {String(stages.length).padStart(2, '0')} · COMPLETE
                  </span>
                  <div className="ej-completion-icon" aria-hidden="true">
                    <CheckCircle2 size={37} strokeWidth={1.6} />
                  </div>
                  <h2 id={`${modalId}-title`}>Education completed</h2>
                  <p id={`${modalId}-description`}>
                    {finalStage.title} · {finalStage.institution}
                  </p>
                  <div className="ej-completion-stats" aria-label="Education summary">
                    <div>
                      <b><CompletionCount value={completionYears} reducedMotion={reducedMotion} /></b>
                      <span>YEARS</span>
                    </div>
                    <div>
                      <b><CompletionCount value={stages.length} reducedMotion={reducedMotion} /></b>
                      <span>STAGES</span>
                    </div>
                    <div>
                      <b>
                        {completionCgpa == null
                          ? '—'
                          : <CompletionCount value={completionCgpa} decimals={completionCgpaDecimals} reducedMotion={reducedMotion} />}
                      </b>
                      <span>CGPA</span>
                    </div>
                  </div>
                  <div className="ej-completion-actions">
                    <button
                      type="button"
                      className="ej-completion-continue"
                      onClick={closeCompletion}
                    >
                      Continue
                    </button>
                    <button
                      type="button"
                      className="ej-completion-replay"
                      onClick={replayJourney}
                    >
                      Replay journey
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>,
        document.body
      )}
    </>
  );
}
