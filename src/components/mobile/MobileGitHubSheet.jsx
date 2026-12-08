import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useDragControls } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  CheckCircle2,
  Code2,
  ExternalLink,
  GitBranch,
  GitCommit,
  Loader2,
  Star,
  X,
  Zap,
} from 'lucide-react';
import { FaGithub } from 'react-icons/fa';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import { SPRINGS, useReducedMotion } from '../../styles/motion';

const DEFAULT_COMMITS = [
  {
    sha: 'e36daa7',
    message: 'fix(mobile): resolve Framer Motion touch gestures & smooth bottom sheet',
    date: '2026-08-03T11:20:00Z',
    url: 'https://github.com/sujith1546/newreact',
  },
  {
    sha: '9f46d3b',
    message: 'feat: mobile UI optimizations, Dynamic Island polish & Bento metrics',
    date: '2026-08-03T09:45:00Z',
    url: 'https://github.com/sujith1546/newreact',
  },
  {
    sha: '766e710',
    message: 'refactor: simplify dashboard panels and enhance skills radar animations',
    date: '2026-08-02T18:15:00Z',
    url: 'https://github.com/sujith1546/newreact',
  },
  {
    sha: '39b49ca',
    message: 'perf: core theme tokens, responsive layouts and offline PWA cache',
    date: '2026-08-02T14:10:00Z',
    url: 'https://github.com/sujith1546/newreact',
  },
];

function formatGhTimeAgo(dateStr) {
  if (!dateStr) return 'recently';
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return `${Math.max(1, diffSec)}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

/**
 * Swipe-dismissible GitHub activity bottom sheet for mobile viewports.
 * Shares drag, focus-trap, Escape, and back-gesture handling via useBottomSheetBehavior.
 */
export default function MobileGitHubSheet({ isOpen, onClose }) {
  const reducedMotion = useReducedMotion();
  const sheetRef = useRef(null);
  const dragControls = useDragControls();
  const [commits, setCommits] = useState(DEFAULT_COMMITS);
  const [loading, setLoading] = useState(false);

  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: isOpen,
    onClose,
    sheetRef,
    sheetKey: 'mobile-github',
    dragCloseDistance: 240,
  });

  useEffect(() => {
    if (!isOpen) return undefined;
    let active = true;
    setLoading(true);
    fetch('https://api.github.com/users/sujith1546/events/public', {
      headers: { Accept: 'application/vnd.github.v3+json' },
    })
      .then((res) => (res.ok ? res.json() : Promise.reject(res)))
      .then((events) => {
        if (!active || !Array.isArray(events)) return;
        const live = [];
        events
          .filter((e) => e.type === 'PushEvent')
          .forEach((pe) => {
            pe.payload?.commits?.forEach((c) => {
              live.push({
                sha: c.sha ? c.sha.substring(0, 7) : 'head',
                message: c.message || 'Updated repository',
                date: pe.created_at,
                url: `https://github.com/${pe.repo?.name || 'sujith1546/newreact'}/commit/${c.sha}`,
              });
            });
          });
        if (live.length > 0) setCommits(live.slice(0, 5));
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isOpen]);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="mgh-portal-root">
      <AnimatePresence>
        {isOpen && (
          <React.Fragment key="mobile-gh-sheet-layer">
            <m.div
              key="mgh-backdrop"
              className="mgh-backdrop"
              style={{ opacity: backdropOpacity }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
              onClick={onClose}
              aria-hidden="true"
            />
            <m.div
              key="mgh-sheet"
              ref={sheetRef}
              className="mgh-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="GitHub profile and recent commits"
              tabIndex={-1}
              style={{ y: dragY }}
              initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={reducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={reducedMotion ? { duration: 0.01 } : SPRINGS.smooth}
              drag={reducedMotion ? false : 'y'}
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={handleDragEnd}
            >
            <div
              className="mgh-handle-bar"
              onPointerDown={(e) => dragControls.start(e)}
            >
              <span className="mgh-handle" />
            </div>

            <div
              className="mgh-head"
              onPointerDown={(e) => {
                if (!e.target.closest('button')) dragControls.start(e);
              }}
            >
              <div className="mgh-head-left">
                <span className="mgh-head-ico" aria-hidden="true">
                  <FaGithub size={17} />
                </span>
                <div>
                  <h3 className="mgh-title">GitHub Activity</h3>
                  <p className="mgh-sub">
                    <span className="mgh-live-dot" />
                    @sujith1546 · Public stream
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="mgh-close-btn"
                onClick={onClose}
                aria-label="Close GitHub sheet"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mgh-body">
              <div className="mgh-profile-strip">
                <picture>
                  <source srcSet="/IMG_0322.avif" type="image/avif" />
                  <source srcSet="/IMG_0322.webp" type="image/webp" />
                  <img
                    src="/IMG_0322.jpg"
                    alt="Sujith Thota"
                    className="mgh-avatar"
                    width={46}
                    height={46}
                    loading="lazy"
                    decoding="async"
                  />
                </picture>
                <div className="mgh-profile-meta">
                  <div className="mgh-profile-row">
                    <strong>Sujith Thota</strong>
                    <span>@sujith1546</span>
                  </div>
                  <p>AI/ML &amp; Full-Stack Engineer</p>
                  <div className="mgh-pills">
                    <span><GitBranch size={10} /> main active</span>
                    <span><Activity size={10} /> live feed</span>
                  </div>
                </div>
              </div>

              <div className="mgh-kpi-grid tnum">
                <div className="mgh-kpi-cell">
                  <Code2 size={13} className="mgh-ico-blue" />
                  <strong>15+</strong>
                  <span>Repos</span>
                </div>
                <div className="mgh-kpi-cell">
                  <GitCommit size={13} className="mgh-ico-amber" />
                  <strong>200+</strong>
                  <span>Commits</span>
                </div>
                <div className="mgh-kpi-cell">
                  <Star size={13} className="mgh-ico-violet" />
                  <strong>10+</strong>
                  <span>Stars</span>
                </div>
                <div className="mgh-kpi-cell">
                  <CheckCircle2 size={13} className="mgh-ico-emerald" />
                  <strong>100%</strong>
                  <span>CI Pass</span>
                </div>
              </div>

              <div className="mgh-commits-panel">
                <div className="mgh-panel-head">
                  <span><GitCommit size={12} /> Recent commits</span>
                  {loading && <Loader2 size={12} className="mgh-spin" />}
                </div>
                <div className="mgh-commit-rows">
                  {commits.map((c, idx) => (
                    <a
                      key={`${c.sha}-${idx}`}
                      href={c.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mgh-commit-row"
                    >
                      <span className="mgh-sha tnum">{c.sha}</span>
                      <span className="mgh-msg">{c.message}</span>
                      <span className="mgh-time tnum">{formatGhTimeAgo(c.date)}</span>
                      <ArrowUpRight size={12} className="mgh-ext" />
                    </a>
                  ))}
                </div>
              </div>

              <div className="mgh-lang-panel">
                <div className="mgh-panel-head">
                  <span><Zap size={12} /> Primary languages</span>
                  <span className="mgh-muted tnum">4 stacks</span>
                </div>
                <div className="mgh-lang-bar" aria-hidden="true">
                  <span style={{ width: '42%', background: '#2563eb' }} />
                  <span style={{ width: '34%', background: '#f59e0b' }} />
                  <span style={{ width: '15%', background: '#7c3aed' }} />
                  <span style={{ width: '9%', background: '#10b981' }} />
                </div>
                <div className="mgh-lang-legend tnum">
                  <span><i style={{ background: '#2563eb' }} />Python 42%</span>
                  <span><i style={{ background: '#f59e0b' }} />JavaScript 34%</span>
                  <span><i style={{ background: '#7c3aed' }} />TypeScript 15%</span>
                  <span><i style={{ background: '#10b981' }} />HTML/CSS 9%</span>
                </div>
              </div>

              <div className="mgh-actions">
                <a
                  href="https://github.com/sujith1546"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mgh-btn-primary"
                >
                  <FaGithub size={14} />
                  <span>Open GitHub</span>
                  <ExternalLink size={12} />
                </a>
                <a
                  href="https://github.com/sujith1546/newreact"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mgh-btn-secondary"
                >
                  <Code2 size={14} />
                  <span>Source Repo</span>
                  <ArrowUpRight size={12} />
                </a>
              </div>
            </div>
          </m.div>
          </React.Fragment>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
