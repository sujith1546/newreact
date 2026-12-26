import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Database,
  Layers,
  MessageSquare,
  Newspaper,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import SmsStory from '../components/SmsStory';
import { SentimentStory, RetailStory } from '../components/ProjectStories';
import './MobileProjects.css';

function pickStoryComponent(item) {
  const text = `${item?.title || ''} ${(Array.isArray(item?.tags) ? item.tags.join(' ') : '')}`.toLowerCase();
  if (text.includes('sms') || text.includes('finance analyzer')) return SmsStory;
  if (text.includes('sentiment') || text.includes('finbert')) return SentimentStory;
  if (text.includes('retail') || text.includes('spend prediction') || text.includes('rfm')) return RetailStory;
  return null;
}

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

function useReducedMotionPref() {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return reduced;
}

function pickStepIcon(step, index, total) {
  const text = `${step?.label || ''} ${step?.name || ''} ${step?.iconName || ''}`.toLowerCase();
  if (text.includes('sms') || text.includes('message')) return MessageSquare;
  if (text.includes('pii') || text.includes('mask') || text.includes('shield') || text.includes('fraud') || text.includes('guard')) return ShieldCheck;
  if (text.includes('chroma') || text.includes('database') || text.includes('vector') || text.includes('rag')) return Database;
  if (text.includes('gemini') || text.includes('llm') || text.includes('brain') || text.includes('finbert') || text.includes('ai')) return Sparkles;
  if (text.includes('news') || text.includes('article')) return Newspaper;
  if (text.includes('receipt') || text.includes('transaction')) return Receipt;
  if (text.includes('feature') || text.includes('slider') || text.includes('rfm') || text.includes('token')) return SlidersHorizontal;
  if (text.includes('ensemble') || text.includes('layer') || text.includes('model')) return Layers;
  if (text.includes('insight') || text.includes('trend') || text.includes('predict') || text.includes('output')) return TrendingUp;
  if (index === 0) return MessageSquare;
  if (index === total - 1) return TrendingUp;
  return Activity;
}

function compactStepLabel(raw = '') {
  const text = String(raw || '').trim();
  if (!text) return 'Step';
  if (/sms input/i.test(text)) return 'SMS';
  if (/rag \+ gemini/i.test(text)) return 'RAG + AI';
  if (/multi-factor fraud/i.test(text)) return 'Fraud';
  if (/structured insights/i.test(text)) return 'Insights';
  if (/pii mask/i.test(text)) return 'PII mask';
  if (/attention masking/i.test(text)) return 'Attention';
  if (/sentiment output/i.test(text)) return 'Sentiment';
  if (/feature engineering/i.test(text)) return 'Features';
  if (/model ensemble/i.test(text)) return 'Ensemble';
  if (/30-day prediction/i.test(text)) return '30d pred';
  if (/news input/i.test(text)) return 'News';
  if (/transactions/i.test(text)) return 'Txns';
  const words = text.split(/\s+/);
  return words.length > 2 ? words.slice(0, 2).join(' ') : text;
}

function CountUpStat({ value, reduced }) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const str = String(value || '').trim();
    const match = str.match(/^([^0-9]*)(\d+(?:\.\d+)?)(.*)$/);
    if (!match || reduced) {
      el.textContent = str;
      return undefined;
    }

    const [, prefix, numStr, suffix] = match;
    const target = Number(numStr);
    const decimals = (numStr.split('.')[1] || '').length;
    const duration = 900;
    const t0 = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const k = Math.min((now - t0) / duration, 1);
      const eased = 1 - (1 - k) ** 3;
      const current = target * eased;
      el.textContent = `${prefix}${decimals > 0 ? current.toFixed(decimals) : Math.round(current)}${suffix}`;
      if (k < 1) rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, reduced]);

  return <strong ref={ref}>{value}</strong>;
}

const KEY_FACT_PATTERN = /(200\+\s*term(?:\s+knowledge)?\s*base|auto-?masks?\s+PII|automatic\s+PII\s+masking|multi-factor\s+fraud|sub-2s\s+latency|latency\s+under\s+2s|87%\s*accuracy|20,000\+\s*financial\s+news\s+articles|397k\+\s*transactions|R2\s+of\s+0\.883|600\+\s*requests\/hour)/gi;

function RichDescription({ text }) {
  const parts = useMemo(() => {
    if (!text) return [];
    return String(text).split(KEY_FACT_PATTERN);
  }, [text]);

  return (
    <p className="mp-desc">
      {parts.map((part, idx) =>
        idx % 2 === 1 ? <strong key={idx}>{part}</strong> : part
      )}
    </p>
  );
}

function CoverArt({ type, active }) {
  return (
    <>
      <svg
        className="mp-card-grid"
        viewBox="0 0 393 200"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path d="M18 66H375M18 99H375M18 132H375" />
      </svg>

      {type === 'bars' && (
        <svg
          className={`mp-chart${active ? ' is-active' : ''}`}
          viewBox="0 0 82 66"
          aria-hidden="true"
        >
          <rect y="44" width="10" height="22" rx="4" />
          <rect x="14" y="35" width="10" height="31" rx="4" />
          <rect x="28" y="25" width="10" height="41" rx="4" />
          <rect x="42" y="17" width="10" height="49" rx="4" />
          <rect x="56" y="8" width="10" height="58" rx="4" />
          <rect x="71" y="0" width="11" height="66" rx="4" />
          <polyline
            className="mp-trend"
            points="5,38 19,29 33,19 47,11 61,2 76,-6"
          />
        </svg>
      )}

      {type === 'line' && (
        <svg
          className={`mp-chart mp-chart--line${active ? ' is-active' : ''}`}
          viewBox="0 0 120 64"
          aria-hidden="true"
        >
          <path d="M10 48L36 28L58 38L84 14L110 22" />
          <circle cx="36" cy="28" r="3" />
          <circle cx="84" cy="14" r="3" />
        </svg>
      )}

      {type === 'globe' && (
        <svg
          className="mp-chart mp-chart--globe"
          viewBox="0 0 120 64"
          aria-hidden="true"
        >
          <circle cx="60" cy="32" r="27" />
          <ellipse cx="60" cy="32" rx="12" ry="27" />
          <ellipse cx="60" cy="32" rx="27" ry="10" />
        </svg>
      )}
    </>
  );
}

function PipelinePanel({ steps, reduced, open, onToggle, panelId }) {
  const [stepIndex, setStepIndex] = useState(0);
  const holdUntilRef = useRef(0);
  const total = steps.length;
  const safeIdx = Math.min(stepIndex, Math.max(0, total - 1));
  const active = steps[safeIdx];

  useEffect(() => {
    setStepIndex(0);
    holdUntilRef.current = 0;
  }, [steps]);

  useEffect(() => {
    if (!open || reduced || total <= 1) return undefined;
    const id = setInterval(() => {
      if (Date.now() > holdUntilRef.current && !document.hidden) {
        setStepIndex((prev) => (prev + 1) % total);
      }
    }, 2200);
    return () => clearInterval(id);
  }, [open, reduced, total]);

  if (!total) return null;

  const progress = total > 1 ? safeIdx / (total - 1) : 1;
  const pad = (n) => String(n).padStart(2, '0');
  const railInset = `${Math.round(50 / total)}%`;

  return (
    <div className={`mp-pipe${open ? ' is-open' : ''}`}>
      <button
        type="button"
        className="mp-pipe-head"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span>How it works</span>
        <span className="mp-pipe-step">{pad(safeIdx + 1)} / {pad(total)}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>

      <div id={panelId} className="mp-pipe-collapse" aria-hidden={!open}>
        <div className="mp-pipe-inner">
          <div className="mp-pipe-body">
            <div
              className="mp-pipe-nodes"
              style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
            >
              <div
                className="mp-pipe-rail"
                style={{ left: railInset, right: railInset }}
                aria-hidden="true"
              >
                <i style={{ transform: `scaleX(${progress})` }} />
              </div>

              {steps.map((step, idx) => {
                const Icon = pickStepIcon(step, idx, total);
                const isCurrent = idx === safeIdx;
                const isDone = idx <= safeIdx;
                return (
                  <button
                    key={`${step.title || step.name || idx}-${idx}`}
                    type="button"
                    tabIndex={open ? 0 : -1}
                    className={`mp-node${isDone ? ' is-done' : ''}${isCurrent ? ' is-on' : ''}`}
                    aria-pressed={isCurrent}
                    onClick={() => {
                      holdUntilRef.current = Date.now() + 8000;
                      setStepIndex(idx);
                    }}
                  >
                    <span className="mp-node-ico">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <span className="mp-node-lbl">{step.shortLabel || compactStepLabel(step.name || step.label)}</span>
                  </button>
                );
              })}
            </div>

            <div className="mp-pipe-cap" aria-live={open ? 'polite' : 'off'}>
              <b>{active?.name || active?.label || `Step ${safeIdx + 1}`}</b>
              {active?.note && <p>{active.note}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function MobileProjects({
  projects = [],
  onViewDetails,
  showHeader = true,
  embedded = false,
}) {
  const reduced = useReducedMotionPref();
  const sliderRef = useRef(null);
  const [index, setIndex] = useState(0);
  const [pipeOpen, setPipeOpen] = useState(false);
  const count = projects.length;

  useEffect(() => {
    setIndex((prev) => (prev >= count ? 0 : prev));
  }, [count]);

  useEffect(() => {
    setPipeOpen(false);
  }, [index]);

  const goSlide = useCallback((nextIndex) => {
    const el = sliderRef.current;
    if (!el || !count) return;
    const wrapped = (nextIndex + count) % count;
    el.scrollTo({
      left: wrapped * el.clientWidth,
      behavior: reduced ? 'auto' : 'smooth',
    });
    setIndex(wrapped);
  }, [count, reduced]);

  const handleScroll = useCallback(() => {
    const el = sliderRef.current;
    if (!el || !el.clientWidth) return;
    const next = Math.max(0, Math.min(count - 1, Math.round(el.scrollLeft / el.clientWidth)));
    setIndex((prev) => (prev === next ? prev : next));
  }, [count]);

  if (!count) return null;

  const i = Math.min(index, count - 1);
  const project = projects[i];
  const activeHasStory = Boolean(pickStoryComponent(project));
  const tags = Array.isArray(project.tags) ? project.tags : [];
  const steps = Array.isArray(project.steps) ? project.steps : [];
  const isCompact = pipeOpen && steps.length > 0;
  const pipePanelId = `mp-pipe-panel-${project.id || i}`;

  return (
    <section
      className={`mp${embedded ? ' mp--embedded' : ''}`}
      aria-label="Projects showcase"
    >
      {showHeader && (
        <header className="mp-top-head">
          <div className="mp-heading">
            <h1>Projects</h1>
            <span>{i + 1} of {count}</span>
          </div>
          <p className="mp-sub">Showcase of intelligent digital applications &amp; systems</p>
        </header>
      )}

      <div className={`mp-box${isCompact ? ' is-pipe-open' : ''}`}>
        {!activeHasStory && (
          <div className="mp-count" aria-live="polite">
            {i + 1} of {count}
          </div>
        )}

        <div
          ref={sliderRef}
          className="mp-slider"
          onScroll={handleScroll}
        >
          {projects.map((item, idx) => {
            const Story = pickStoryComponent(item);
            if (Story) {
              return (
                <article className="mp-slide" key={item.id || item.title || idx}>
                  <div className="mp-card mp-card--story">
                    <div className="mp-story-head">
                      <div className="mp-story-meta">
                        {item.category ? (
                          <span className="mp-story-badge">{item.category}</span>
                        ) : (
                          <span />
                        )}
                        <span className="mp-story-count" aria-live={idx === i ? 'polite' : 'off'}>
                          {idx + 1} of {count}
                        </span>
                      </div>
                      <h2 className="mp-story-title">{item.title}</h2>
                    </div>
                    <div className="mp-story-frame">
                      <Story isActive={idx === i} embedded />
                    </div>
                  </div>
                </article>
              );
            }
            return (
              <article className="mp-slide" key={item.id || item.title || idx}>
                <div className="mp-card">
                  <CoverArt type={item.art} active={idx === i} />
                  {item.category && <span className="mp-badge">{item.category}</span>}
                  <h2>{item.title}</h2>
                </div>
              </article>
            );
          })}
        </div>

        {count > 1 && (
          <div className="mp-ctrl">
            <button
              type="button"
              className="mp-arrow"
              aria-label="Previous project"
              onClick={() => goSlide(i - 1)}
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>

            <div className="mp-dots" aria-hidden="true">
              {projects.map((p, k) => (
                <i key={p.id || p.title || k} className={k === i ? 'is-on' : ''} />
              ))}
            </div>

            <button
              type="button"
              className="mp-arrow"
              aria-label="Next project"
              onClick={() => goSlide(i + 1)}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="mp-info" key={project.id || i}>
          <div className="mp-metric">
            <div className="mp-metric-val">
              {project.stat && <CountUpStat value={project.stat} reduced={reduced} />}
              {project.unit && <span>{project.unit}</span>}
            </div>
            <button
              type="button"
              className="mp-details"
              onClick={() => onViewDetails?.(project)}
            >
              <span>View details</span>
              <ArrowRight size={14} aria-hidden="true" />
            </button>
          </div>

          {project.description && <RichDescription text={project.description} />}

          {steps.length > 0 && (
            <PipelinePanel
              steps={steps}
              reduced={reduced}
              open={pipeOpen}
              onToggle={() => setPipeOpen((prev) => !prev)}
              panelId={pipePanelId}
            />
          )}

          {tags.length > 0 && (
            <ul className={`mp-tags${tags.length <= 6 ? ' is-single' : ''}`}>
              {tags.map((tag, idx) => (
                <li key={`${tag}-${idx}`}>{tag}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
