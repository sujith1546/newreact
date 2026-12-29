import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence, useInView } from 'framer-motion';
import {
  Mail, Download, CheckCircle, Loader2, Zap, GraduationCap, Rocket, Calendar,
  Terminal, Layers, Target, Award, Code2, ArrowRight, Copy, Clock,
  MoreHorizontal, Folder, FileText, ChevronDown,
} from 'lucide-react';
import { FaGithub, FaLinkedin } from 'react-icons/fa';
import ScrollReveal from '../components/ui/ScrollReveal';
import { useLocalTime } from '../hooks/useLocalTime';
import { useIsland } from '../context/IslandContext';
import useReplayInView from '../hooks/useReplayInView';
/* ─── Count-up hook using rAF ─── */
function useCountUp(target, duration = 1000, decimals = 0, trigger = true) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!trigger) {
      setVal(0);
      return undefined;
    }
    let raf;
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      const v = target * (1 - Math.pow(1 - t, 3));
      setVal(parseFloat(v.toFixed(decimals)));
      if (t < 1) raf = requestAnimationFrame(tick);
      else setVal(target);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration, decimals, trigger]);
  return val;
}

/* ─── Live days-coding ─── */
function useDaysCoding(start = '2021-06-01') {
  const [d, setD] = useState(0);
  useEffect(() => {
    const s = new Date(start);
    const upd = () => setD(Math.floor((Date.now() - s) / 86400000));
    upd();
    const t = setInterval(upd, 60000);
    return () => clearInterval(t);
  }, [start]);
  return d;
}

async function copyTextToClipboard(text) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      // Fall back to the legacy copy command.
    }
  }

  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  let copied = false;
  try {
    field.select();
    copied = document.execCommand('copy');
  } finally {
    field.remove();
  }
  if (!copied) throw new Error('The browser rejected the clipboard request.');
}

const PORTFOLIO_EMAIL = 'sujithreddy1546@gmail.com';

/* ─── Stats ─── */
function StatCard({ target, suffix = '', label, decimals = 0, trigger, delay = 0, icon: Icon, color = 'var(--primary-blue)' }) {
  const val = useCountUp(target, 1000, decimals, trigger);
  const display = decimals > 0 ? val.toFixed(decimals) : Math.floor(val);
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={trigger ? { opacity: 1, scale: 1 } : {}}
      transition={{ duration: 0.35, delay, ease: [0.16, 1, 0.3, 1] }}
      className="ab-stat-card"
    >
      <div className="ab-stat-top">
        {Icon && (
          <div className="ab-stat-icon-box" style={{ background: `${color}14`, color: color, borderColor: `${color}28` }}>
            <Icon size={14} />
          </div>
        )}
        <span className="ab-stat-value">
          {display}{suffix}
        </span>
      </div>
      <span className="ab-stat-label">{label}</span>
    </motion.div>
  );
}

/* ─── Career Timeline (Redesigned & Interactive Hover) ─── */
const milestones = [
  { id: 'a', title: "Gudivada", subtitle: "Schooling", meta: "2017 – 2019", badge: "Foundation", status: "done", description: "Academic foundation in Mathematics, Science, and Analytical Problem Solving." },
  { id: 'b', title: "Vijayawada", subtitle: "Intermediate", meta: "2019 – 2021", badge: "Score: 98%", status: "done", description: "Senior Secondary MPC stream (Mathematics, Physics, Chemistry) achieving a 98% distinction mark." },
  { id: 'c', title: "VIT Vellore", subtitle: "B.Tech CS", meta: "2021 – 2025", badge: "CGPA: 8.7", status: "done", description: "Computer Science Engineering degree at VIT Vellore covering Data Structures, Algorithms, OS, DBMS & Networks." },
  { id: 'd', title: "Data science", subtitle: "Specialization", meta: "Current focus", badge: "Active phase", status: "current", description: "Focused on Applied AI, Machine Learning, Deep Learning (TensorFlow/PyTorch), and building scalable REST APIs." },
  { id: 'e', title: "What's next?", subtitle: "Opportunities", meta: "Future roadmap", badge: "Open to roles", status: "future", description: "Open to full-time Software Engineering, AI, and Data Science roles." },
];

function CareerTimeline() {
  const ref = useRef(null);
  const inView = useReplayInView(ref, { amount: 0.25 });
  const [hoveredNode, setHoveredNode] = useState(null);

  const currentIndex = milestones.findIndex((m) => m.status === "current");
  const validIndex = currentIndex >= 0 ? currentIndex : milestones.length - 1;
  const progressPercent = (validIndex / (milestones.length - 1)) * 100;
  const hoveredIndex = hoveredNode ? milestones.findIndex(m => m.id === hoveredNode.id) : -1;

  return (
    <div className="tl-container-clean" ref={ref}>
      <style>{`
        .tl-container-clean {
          position: relative;
          padding-top: 10px;
          width: 100%;
        }

        /* Top Row: Track & Dots */
        .tl-track-row {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          margin-bottom: 14px;
        }

        .tl-line-base {
          position: absolute;
          left: 10%;
          right: 10%;
          top: 50%;
          transform: translateY(-50%);
          height: 2px;
          background: var(--border-color);
          z-index: 1;
          border-radius: 2px;
        }

        .tl-line-progress {
          position: absolute;
          left: 10%;
          top: 50%;
          transform: translateY(-50%);
          height: 2px;
          background: var(--primary-blue);
          z-index: 1;
          border-radius: 2px;
          transition: width 0.8s cubic-bezier(0.16, 1, 0.3, 1);
        }

        .tl-dots-wrap {
          display: flex;
          align-items: center;
          justify-content: space-between;
          width: 100%;
          position: relative;
          z-index: 2;
        }

        .tl-dot-node {
          flex: 1;
          display: flex;
          justify-content: center;
          align-items: center;
          cursor: pointer;
        }

        .tl-dot-shape {
          width: 16px;
          height: 16px;
          border-radius: 50%;
          box-sizing: border-box;
          transition: all 0.25s ease;
        }

        .tl-dot-node:hover .tl-dot-shape,
        .tl-text-col:hover ~ .tl-track-row .tl-dot-shape {
          transform: scale(1.25);
        }

        .tl-dot-shape--done {
          background: var(--bg-secondary);
          border: 2px solid var(--text-muted);
        }

        .tl-dot-shape--current {
          background: var(--primary-blue);
          border: 2px solid var(--primary-blue);
          box-shadow: 0 0 12px color-mix(in srgb, var(--primary-blue) 60%, transparent);
        }

        .tl-dot-shape--future {
          background: var(--bg-secondary);
          border: 2px dashed var(--text-muted);
        }

        /* Bottom Row: Text Columns */
        .tl-text-grid {
          display: flex;
          justify-content: space-between;
          width: 100%;
        }

        .tl-text-col {
          flex: 1;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 0 4px;
          cursor: pointer;
          transition: transform 0.2s ease;
        }

        .tl-text-col:hover {
          transform: translateY(-2px);
        }

        .tl-text-title {
          font-size: 13px;
          font-weight: 700;
          margin: 0 0 2px;
          color: var(--text-primary);
          line-height: 1.25;
        }

        .tl-text-title--current {
          color: var(--primary-blue);
        }

        .tl-text-title--future {
          color: var(--text-muted);
        }

        .tl-text-sub {
          font-size: 11px;
          font-weight: 500;
          color: var(--text-secondary);
          margin: 0 0 2px;
          line-height: 1.2;
        }

        .tl-text-meta {
          font-size: 10.5px;
          font-weight: 600;
          color: var(--text-muted);
          margin: 0 0 6px;
        }

        .tl-text-badge {
          font-size: 10px;
          font-weight: 700;
          border-radius: 999px;
          padding: 3px 9px;
          display: inline-block;
          white-space: nowrap;
        }

        .tl-text-badge--done,
        .tl-text-badge--future {
          color: var(--text-secondary);
          background: var(--bg-primary);
          border: 1px solid var(--border-color);
        }

        .tl-text-badge--current {
          color: var(--primary-blue);
          background: color-mix(in srgb, var(--primary-blue) 12%, transparent);
          border: 1px solid color-mix(in srgb, var(--primary-blue) 30%, transparent);
        }

        @media (max-width: 640px) {
          .tl-track-row { display: none; }
          .tl-text-grid { flex-direction: column; gap: 16px; }
        }
      `}</style>

      {/* Popover Card anchored directly above hovered milestone node */}
      <AnimatePresence>
        {hoveredNode && hoveredIndex >= 0 && (() => {
          let popoverPosStyle = {
            left: `${(hoveredIndex / (milestones.length - 1)) * 80 + 10}%`,
            transform: 'translateX(-50%)'
          };
          if (hoveredIndex === 0) {
            popoverPosStyle = { left: '0px', transform: 'translateX(0%)' };
          } else if (hoveredIndex === milestones.length - 1) {
            popoverPosStyle = { right: '0px', left: 'auto', transform: 'translateX(0%)' };
          }

          return (
            <motion.div
              key={`hover-popover-${hoveredNode.id}`}
              initial={{ opacity: 0, y: 6, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 4, scale: 0.95 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              style={{
                position: 'absolute',
                bottom: 'calc(100% - 4px)',
                zIndex: 100,
                width: 220,
                pointerEvents: 'none',
                ...popoverPosStyle
              }}
            >
              <div style={{
                background: 'var(--bg-secondary)',
                border: '1px solid var(--border-color)',
                borderRadius: 14,
                padding: '10px 12px',
                boxShadow: '0 10px 28px rgba(0,0,0,0.18), 0 0 0 1px color-mix(in srgb, var(--primary-blue) 15%, transparent)',
                backdropFilter: 'blur(12px)',
                position: 'relative'
              }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span className={`tl-text-badge tl-text-badge--${hoveredNode.status}`}>
                    {hoveredNode.badge}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>{hoveredNode.meta}</span>
                </div>
                <p style={{ margin: '3px 0 2px', fontSize: 12.5, fontWeight: 700, color: 'var(--text-primary)' }}>
                  {hoveredNode.title} <span style={{ color: 'var(--primary-blue)', fontWeight: 600 }}>· {hoveredNode.subtitle}</span>
                </p>
                <p style={{ margin: 0, fontSize: 11, color: 'var(--text-secondary)', lineHeight: 1.45 }}>
                  {hoveredNode.description}
                </p>
              </div>
            </motion.div>
          );
        })()}
      </AnimatePresence>

      {/* Top Track Row (Line + Dots) */}
      <div className="tl-track-row">
        <div className="tl-line-base" />
        <motion.div
          className="tl-line-progress"
          initial={{ width: '0%' }}
          animate={inView ? { width: `calc(${progressPercent * 0.8}% )` } : { width: '0%' }}
          transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        />

        <div className="tl-dots-wrap">
          {milestones.map((m, i) => (
            <div
              key={m.title + '-dot'}
              className="tl-dot-node"
              onMouseEnter={() => setHoveredNode(m)}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <motion.div
                className={`tl-dot-shape tl-dot-shape--${m.status}`}
                initial={{ scale: 0 }}
                animate={inView ? { scale: 1 } : { scale: 0 }}
                transition={{ delay: 0.15 + i * 0.08, type: 'spring', stiffness: 350, damping: 20 }}
              />
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Text Columns */}
      <div className="tl-text-grid">
        {milestones.map((m, i) => (
          <motion.div
            key={m.title + '-text'}
            className="tl-text-col"
            onMouseEnter={() => setHoveredNode(m)}
            onMouseLeave={() => setHoveredNode(null)}
            initial={{ opacity: 0, y: 10 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ delay: 0.2 + i * 0.08, duration: 0.35 }}
          >
            <p className={`tl-text-title tl-text-title--${m.status}`}>
              {m.title}
            </p>
            <p className="tl-text-sub">{m.subtitle}</p>
            <p className="tl-text-meta">{m.meta}</p>
            <span className={`tl-text-badge tl-text-badge--${m.status}`}>
              {m.badge}
            </span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}


/* ═══════════════════════════ MAIN ═══════════════════════════ */
export default function About({ onNavClick, embedMode = false }) {
  const pageRef = useRef(null);
  const copyResetTimeoutRef = useRef(null);
  const inView = useReplayInView(pageRef, { amount: 0.1 });
  const daysCoding = useDaysCoding('2021-06-01');
  const localTime = useLocalTime();
  const { triggerIsland } = useIsland() || {};
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [openSpecialty, setOpenSpecialty] = useState(null);
  const countYears = useCountUp(3.5, 1000, 1, inView);
  const countProjects = Math.floor(useCountUp(10, 1000, 0, inView));
  const countDsa = Math.floor(useCountUp(200, 1000, 0, inView));
  const countCgpa = useCountUp(8.7, 1000, 1, inView);

  useEffect(() => () => {
    if (copyResetTimeoutRef.current) clearTimeout(copyResetTimeoutRef.current);
  }, []);

  const handleCopyEmail = async () => {
    try {
      await copyTextToClipboard(PORTFOLIO_EMAIL);

      setCopiedEmail(true);
      if (copyResetTimeoutRef.current) clearTimeout(copyResetTimeoutRef.current);
      copyResetTimeoutRef.current = setTimeout(() => {
        setCopiedEmail(false);
        copyResetTimeoutRef.current = null;
      }, 2000);
    } catch (error) {
      setCopiedEmail(false);
      triggerIsland?.({
        title: 'Unable to copy email',
        subtitle: 'Use the contact link to reach me.',
        icon: <Mail size={15} />,
        color: '#dc2626',
        duration: 2500
      });
      console.error('Unable to copy the portfolio email address.', error);
    }
  };

  return (
    <ScrollReveal>
      <style>{`
        /* ── Height propagation chain for non-scrollable desktop fit ──
           Layout chain: .text-content.wide-content > div.reveal > .ab-page
           Each must be display:flex + flex:1 so that .ab-page flex:1 reaches
           the actual viewport height set by .main-content / scroll-container.
        */
        #about:not(.mcf-section) {
          display: flex;
          flex-direction: column;
          flex: 1 1 0%;
          min-height: 0;
        }

        @media (min-width: 901px) {
          #about {
            height: auto !important;
            flex: 1 1 0% !important;
            overflow: visible;
          }
          .ab-page {
            display: flex;
            flex-direction: column;
            gap: 20px;
            overflow: visible;
          }
          .ab-row2 { padding: 18px 22px 20px; }
          .ab-row3 { padding: 18px 24px; }
        }

        .ab-bento-card:hover {
          transform: translateY(-2px);
          border-color: var(--primary-blue) !important;
          box-shadow: 0 10px 24px -8px color-mix(in srgb, var(--primary-blue) 20%, transparent);
        }

        @media (max-width: 900px) {
          .ab-bento-grid {
            grid-template-columns: 1fr !important;
          }
        }

        /* ── Page shell ── */
        .ab-page {
          width: 100%;
          display: flex;
          flex-direction: column;
          gap: 20px;
          box-sizing: border-box;
          padding-bottom: 24px;
        }

        .ab-header-row {
          display: flex; align-items: center; justify-content: space-between;
          flex-shrink: 0; margin-bottom: 2px;
        }
        .ab-header-row h1 {
          font-size: 22px; font-weight: 700; color: var(--text-primary); margin: 0;
        }
        .ab-header-row p {
          font-size: 12.5px; color: var(--text-secondary); margin: 2px 0 0;
        }

        /* ── Profile Card ── */
        .ab-profile-card {
          position: relative;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 20px;
          padding: 24px;
          display: flex;
          flex-direction: column;
          gap: 20px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.03);
          overflow: hidden;
          width: 100%;
          flex-shrink: 0;
        }

        .ab-card-top {
          display: flex;
          align-items: flex-start;
          gap: 18px;
          width: 100%;
        }

        .ab-avatar-initials {
          width: 58px; height: 58px; border-radius: 50%;
          background: var(--primary-blue, #3b82f6);
          color: #ffffff; font-size: 20px; font-weight: 800;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
          box-shadow: 0 4px 14px rgba(59,130,246,0.3);
          letter-spacing: 0.5px;
        }

        .ab-bio-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 8px; }
        .ab-bio-header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; }

        .ab-bio-name {
          font-size: 15.5px; font-weight: 700;
          color: var(--text-primary); margin: 0; line-height: 1.45; letter-spacing: -0.01em;
        }
        .ab-blue-highlight { color: var(--primary-blue); font-weight: 700; }

        .ab-bio-desc-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 16px;
          margin-top: 2px;
        }
        .ab-bio-desc {
          font-size: 13.5px; line-height: 1.5;
          color: var(--text-secondary); margin: 0; flex: 1;
        }

        .ab-days-badge {
          display: inline-flex; align-items: center; gap: 5px;
          padding: 4px 10px; border-radius: 999px; font-size: 11px; font-weight: 700;
          background: color-mix(in srgb, var(--primary-blue) 10%, transparent);
          border: 1px solid color-mix(in srgb, var(--primary-blue) 25%, transparent);
          color: var(--primary-blue); flex-shrink: 0;
        }
        .ab-zap-pulse { color: #f59e0b; }

        .ab-badges {
          display: flex; gap: 6px; flex-wrap: wrap; justify-content: flex-end;
          align-items: center; flex-shrink: 0; margin-left: auto;
        }
        .ab-badge {
          display: inline-flex; padding: 4px 10px; border-radius: 6px;
          font-size: 11.5px; font-weight: 700; cursor: default;
          transition: transform 0.15s, box-shadow 0.15s;
        }
        .ab-badge:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(0,0,0,0.08); }

        /* Unified Stat Bar */
        .ab-unified-stat-bar {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          background: var(--bg-primary);
          border: 1px solid var(--border-color);
          border-radius: 14px;
          padding: 16px 0;
          width: 100%;
        }

        .ab-stat-col {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 3px;
          border-right: 1px solid var(--border-color);
          padding: 0 12px;
          text-align: center;
        }

        .ab-stat-col--last {
          border-right: none;
        }

        .ab-stat-num {
          font-size: 24px;
          font-weight: 800;
          color: var(--text-primary);
          line-height: 1;
          letter-spacing: -0.02em;
        }

        .ab-stat-lbl {
          font-size: 10.5px;
          font-weight: 700;
          color: var(--text-muted);
          text-transform: uppercase;
          letter-spacing: 0.05em;
        }

        @media (max-width: 640px) {
          .ab-card-top { gap: 12px; }
          .ab-avatar-initials { width: 48px; height: 48px; font-size: 17px; }
          .ab-unified-stat-bar {
            grid-template-columns: repeat(2, 1fr);
            row-gap: 14px;
            padding: 16px 0;
          }
          .ab-stat-col {
            border-right: 1px solid var(--border-color);
          }
          .ab-stat-col:nth-child(2n) {
            border-right: none;
          }
          .ab-stat-col:nth-child(1), .ab-stat-col:nth-child(2) {
            border-bottom: 1px solid var(--border-color);
            padding-bottom: 14px;
          }
        }

        /* ── ROW 2: Timeline ── */
        .ab-row2 {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 16px;
          padding: 14px 20px 16px;
          flex-shrink: 0;
          overflow: visible;
          position: relative;
          z-index: 10;
        }
        .ab-section-label {
          font-size: 13px; font-weight: 700;
          color: var(--text-secondary); margin: 0 0 12px;
          display: flex; align-items: center; gap: 6px;
        }

        /* ── ROW 3: Advanced CTA + Action Buttons ── */
        .ab-row3 {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          background: color-mix(in srgb, var(--primary-blue) 4%, var(--bg-secondary));
          border: 1px solid color-mix(in srgb, var(--primary-blue) 18%, var(--border-color));
          border-radius: 20px;
          padding: 24px 30px;
          flex-shrink: 0;
          box-sizing: border-box;
          overflow: hidden;
          box-shadow: 0 4px 24px rgba(0,0,0,0.03);
          transition: border-color 0.25s ease, box-shadow 0.25s ease;
        }
        .ab-row3:hover {
          border-color: color-mix(in srgb, var(--primary-blue) 35%, var(--border-color));
          box-shadow: 0 10px 32px rgba(0,0,0,0.06);
        }
        .ab-cta-left { display: flex; flex-direction: column; gap: 6px; max-width: 560px; }
        
        .ab-cta-badges-row {
          display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 2px;
        }
        .ab-cta-status-pill {
          display: inline-flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700;
          color: #10b981; background: rgba(16,185,129,0.12); border: 1px solid rgba(16,185,129,0.25);
          padding: 4px 11px; border-radius: 8px; letter-spacing: 0.02em;
        }
        .ab-cta-time-pill {
          display: inline-flex; align-items: center; gap: 5px; font-size: 11px; font-weight: 700;
          color: var(--primary-blue); background: color-mix(in srgb, var(--primary-blue) 10%, transparent);
          border: 1px solid color-mix(in srgb, var(--primary-blue) 25%, transparent);
          padding: 4px 11px; border-radius: 8px;
        }
        .ab-cta-resp-pill {
          display: inline-flex; align-items: center; gap: 4px; font-size: 11px; font-weight: 600;
          color: var(--text-muted);
        }

        .ab-cta-title {
          font-size: 18px; font-weight: 800;
          color: var(--text-primary); margin: 0;
          letter-spacing: -0.015em;
        }
        .ab-cta-sub {
          font-size: 13.5px; color: var(--text-secondary); margin: 0; line-height: 1.5;
        }

        .ab-actions-grid {
          display: flex;
          align-items: center;
          gap: 10px;
          flex-shrink: 0;
        }
        .ab-social-icons-group {
          display: flex; align-items: center; gap: 6px; margin-left: 4px;
        }
        .ab-social-icon-btn {
          width: 36px; height: 36px; border-radius: 10px;
          display: flex; align-items: center; justify-content: center;
          background: var(--bg-primary); color: var(--text-secondary);
          border: 1px solid var(--border-color); text-decoration: none;
          transition: all 0.2s ease;
        }
        .ab-social-icon-btn:hover {
          color: var(--primary-blue); border-color: var(--primary-blue);
          transform: translateY(-2px);
          background: color-mix(in srgb, var(--primary-blue) 8%, transparent);
        }
        .ab-btn-primary {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px;
          padding: 10.5px 22px; border-radius: 10px;
          background: var(--text-primary); color: var(--bg-primary);
          border: none; font-size: 13.5px; font-weight: 700; cursor: pointer;
          transition: all 0.2s ease; text-decoration: none; white-space: nowrap;
          box-shadow: 0 4px 14px rgba(0,0,0,0.1);
        }
        .ab-btn-primary:hover {
          opacity: 0.92; transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(0,0,0,0.15);
        }
        .ab-btn-arrow { transition: transform 0.2s ease; }
        .ab-btn-primary:hover .ab-btn-arrow { transform: translateX(3px); }

        .ab-btn-secondary {
          display: inline-flex; align-items: center; justify-content: center; gap: 7px;
          padding: 10.5px 18px; border-radius: 10px;
          background: var(--bg-primary); color: var(--text-primary);
          border: 1px solid var(--border-color); font-size: 13px; font-weight: 600;
          cursor: pointer; transition: all 0.2s ease; text-decoration: none; white-space: nowrap;
        }
        .ab-btn-secondary:hover {
          border-color: var(--primary-blue);
          color: var(--primary-blue);
          background: color-mix(in srgb, var(--primary-blue) 6%, transparent);
          transform: translateY(-2px);
        }

        /* Days badge */
        .ab-days-badge {
          display: inline-flex; align-items: center; gap: 4px;
          padding: 2px 9px; border-radius: 999px; font-size: 10.5px; font-weight: 600;
          background: color-mix(in srgb, var(--primary-blue) 8%, transparent);
          border: 1px solid color-mix(in srgb, var(--primary-blue) 20%, transparent);
          color: var(--primary-blue);
        }

        /* ── GitHub activity: fill remaining space ── */
        .ab-github-wrapper {
          flex: 1;
          min-height: 0;
          overflow: hidden;
        }
        .ab-github-wrapper > * {
          height: 100%;
        }

        /* ── Dark theme overrides ── */
        [data-theme="dark"] .ab-badge {
          filter: brightness(0.85) saturate(0.8);
        }

        /* ── Mobile: allow natural scroll ── */
        @media (max-width: 900px) {
          #about:not(.mcf-section),
          #about > .text-content.wide-content,
          #about > .text-content.wide-content > .reveal {
            display: block;
            flex: none;
            min-height: unset;
          }
          .ab-page {
            flex: none;
            min-height: unset;
            padding-bottom: 32px;
          }
          .ab-github-wrapper { flex: none; overflow: visible; }
          .ab-github-wrapper > * { height: auto; }
          .ab-row1 { grid-template-columns: 1fr; }
          .ab-bento-grid { grid-template-columns: 1fr !important; gap: 10px !important; }
          .ab-stats-grid { grid-template-columns: repeat(2, 1fr); }
          .ab-actions-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
          .ab-btn-primary, .ab-btn-secondary { padding: 10px 14px; font-size: 12.5px; }
        }

        /* ── Mobile About editorial layout ── */
        .ab-mobile-root {
          display: flex;
          flex-direction: column;
          gap: 20px;
          width: 100%;
          box-sizing: border-box;
          padding-bottom: 8px;
        }

        .ab-mob-hero {
          background: radial-gradient(
            140px circle at 96% 12%,
            color-mix(in srgb, var(--primary-blue) 9%, transparent),
            transparent 74%
          );
          padding: 2px 0 17px;
          border-bottom: 1px solid var(--mob-line);
        }

        .ab-mob-hero-head {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-height: 86px;
          padding: 14px;
          border: 1px solid var(--mob-line);
          border-radius: 15px;
          background: color-mix(in srgb, var(--mob-surface-2) 76%, var(--mob-surface-1));
        }

        .ab-mob-identity {
          display: flex;
          align-items: center;
          flex: 1 1 auto;
          min-width: 0;
          gap: 12px;
        }

        .ab-mob-avatar {
          display: block;
          width: 52px;
          height: 52px;
          flex: 0 0 52px;
          border: 1px solid color-mix(in srgb, var(--primary-blue) 20%, var(--mob-line));
          border-radius: 50%;
          object-fit: cover;
        }

        .ab-mob-identity-copy {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 2px;
        }

        .ab-mob-name {
          margin: 0;
          color: var(--mob-ink);
          font-size: 16px;
          font-weight: 800;
          letter-spacing: -0.025em;
          line-height: 1.2;
        }

        .ab-mob-degree {
          color: var(--mob-muted);
          font-size: 12px;
          line-height: 1.35;
        }

        .ab-mob-open {
          display: inline-flex;
          align-items: center;
          gap: 7px;
          color: var(--accent-secondary);
          font-size: 12px;
          font-weight: 650;
          white-space: nowrap;
        }

        .ab-mob-open-dot {
          width: 7px;
          height: 7px;
          flex: 0 0 7px;
          border-radius: 50%;
          background: var(--accent-secondary);
        }

        .ab-mob-hero-copy {
          margin-top: 18px;
        }

        .ab-mob-overline {
          display: flex;
          align-items: center;
          gap: 8px;
          margin: 0 0 7px;
          color: var(--primary-blue);
          font-size: 10px;
          font-weight: 800;
          letter-spacing: 0.14em;
          text-transform: uppercase;
        }

        .ab-mob-overline::before {
          content: "01";
          font-size: 9px;
          letter-spacing: 0;
          font-variant-numeric: tabular-nums;
        }

        .ab-mob-overline::after {
          content: "";
          width: 22px;
          height: 1px;
          background: var(--primary-blue);
          opacity: 0.55;
        }

        .ab-mob-lead {
          margin: 0;
          max-width: 19ch;
          color: var(--mob-ink);
          font-size: clamp(28px, 8vw, 34px);
          font-weight: 750;
          line-height: 1.06;
          letter-spacing: -0.055em;
        }

        .ab-mob-lead-accent {
          color: var(--primary-blue);
          text-decoration: underline;
          text-decoration-color: color-mix(in srgb, var(--primary-blue) 38%, transparent);
          text-decoration-thickness: 2px;
          text-underline-offset: 4px;
        }

        .ab-mob-sub {
          margin: 9px 0 0;
          max-width: 38ch;
          color: var(--mob-ink-2);
          font-size: 13.5px;
          line-height: 1.52;
        }

        .ab-mob-days {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          margin-top: 12px;
          color: var(--mob-ink-2);
          font-size: 10.5px;
          font-weight: 600;
        }

        .ab-mob-days svg {
          color: var(--primary-blue);
        }

        .ab-mob-tech-row {
          display: flex;
          flex-wrap: wrap;
          gap: 0;
          margin-top: 13px;
        }

        .ab-mob-tech-chip {
          color: var(--mob-ink-2);
          font-size: 10.5px;
          font-weight: 600;
          line-height: 1.6;
        }

        .ab-mob-tech-chip + .ab-mob-tech-chip::before {
          content: "·";
          margin: 0 7px;
          color: var(--mob-muted);
        }

        .ab-mob-actions {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          gap: 5px 18px;
          margin-top: 12px;
        }

        .ab-mob-action {
          display: inline-flex;
          min-width: 0;
          min-height: 38px;
          align-items: center;
          justify-content: center;
          gap: 6px;
          padding: 0;
          border: 0;
          background: transparent;
          color: var(--mob-ink);
          font: inherit;
          font-size: 12px;
          font-weight: 700;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }

        .ab-mob-action svg {
          flex: 0 0 auto;
        }

        .ab-mob-action--primary {
          color: var(--primary-blue);
        }

        .ab-mob-copy-link {
          display: flex;
          min-height: 36px;
          align-items: center;
          justify-content: center;
          gap: 6px;
          margin: 2px auto -4px;
          padding: 0 8px;
          border: 0;
          background: transparent;
          color: var(--primary-blue);
          font: inherit;
          font-size: 11px;
          font-weight: 650;
          cursor: pointer;
        }

        .ab-mobile-about-sections {
          --sec-accent: var(--primary-blue, #1d4ed8);
          --sec-ink: var(--mob-ink, #020617);
          --sec-muted: var(--mob-muted, #475569);
          --sec-line: var(--mob-line, #e2e8f0);
          --sec-bg: var(--mob-surface-1, #ffffff);
          --sec-hover: var(--mob-surface-2, #f8fafc);

          display: flex;
          flex-direction: column;
          gap: 0;
          width: 100%;
          max-width: 100%;
          overflow-x: clip;
          background: var(--sec-bg);
          color: var(--sec-ink);
          border-top: 1px solid var(--sec-line);
          font-family: Inter, system-ui, sans-serif;
        }

        .ab-mob-section {
          min-width: 0;
          width: 100%;
          margin: 0;
          border: 0;
          border-bottom: 1px solid var(--sec-line);
          border-radius: 0;
          background: transparent;
        }

        .ab-mob-section > summary {
          list-style: none;
        }

        .ab-mob-section > summary::-webkit-details-marker {
          display: none;
        }

        .ab-mob-section[open] {
          background: var(--sec-bg);
        }

        .ab-mob-section-toggle {
          display: flex;
          align-items: center;
          gap: 16px;
          width: 100%;
          min-height: 88px;
          padding: 12px 24px;
          box-sizing: border-box;
          border: 0;
          background: transparent;
          color: inherit;
          font: inherit;
          text-align: left;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
          transition: background-color 160ms ease;
        }

        .ab-mob-section-toggle:hover {
          background: var(--sec-hover);
        }

        .ab-mob-section-toggle:focus-visible {
          outline: 2px solid var(--sec-accent);
          outline-offset: -2px;
        }

        .ab-mob-section-num {
          width: 28px;
          flex-shrink: 0;
          font: 500 12px/1.2 "JetBrains Mono", var(--font-mono, monospace);
          color: var(--sec-accent);
        }

        .ab-mob-section-copy {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .ab-mob-section-copy h3 {
          margin: 0;
          color: var(--sec-ink);
          font-size: 17px;
          font-weight: 700;
          line-height: 1.25;
          letter-spacing: -0.2px;
          overflow-wrap: break-word;
        }

        .ab-mob-section-sub {
          color: var(--sec-muted);
          font-size: 13px;
          line-height: 1.35;
          overflow-wrap: break-word;
        }

        .ab-mob-section-arrow {
          flex-shrink: 0;
          color: var(--sec-muted);
          transition: transform 0.2s ease;
        }

        .ab-mob-section[open] .ab-mob-section-arrow {
          transform: rotate(180deg);
        }

        .ab-mob-section-panel {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition:
            grid-template-rows 300ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 180ms ease;
        }

        .ab-mob-section[open] .ab-mob-section-panel {
          grid-template-rows: 1fr;
          opacity: 1;
        }

        .ab-mob-section-panel-inner {
          min-height: 0;
          overflow: hidden;
          padding: 0 24px 0 68px;
          transition: padding-bottom 300ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ab-mob-section[open] .ab-mob-section-panel-inner {
          padding-bottom: 24px;
        }

        #about-intro-panel > .ab-mob-section-panel-inner,
        #about-snapshot-panel > .ab-mob-section-panel-inner,
        #about-journey-panel > .ab-mob-section-panel-inner,
        .ab-mob-section[open] #about-intro-panel > .ab-mob-section-panel-inner,
        .ab-mob-section[open] #about-snapshot-panel > .ab-mob-section-panel-inner,
        .ab-mob-section[open] #about-journey-panel > .ab-mob-section-panel-inner {
          padding: 0;
        }

        /* ── 1.2 At a glance — plain 2x2 hairline grid ── */
        .ab-glance {
          display: grid;
          grid-template-columns: 1fr 1fr;
          margin: 0;
          padding: 12px 20px;
          width: 100%;
          box-sizing: border-box;
          background: var(--sec-bg, #ffffff);
          font-family: Inter, system-ui, sans-serif;
        }

        .ab-glance > div {
          display: flex;
          flex-direction: column-reverse;
          justify-content: center;
          gap: 6px;
          min-height: 100px;
          min-width: 0;
        }

        .ab-glance > div:nth-child(odd) {
          border-right: 1px solid var(--sec-line, #e2e8f0);
          padding-right: 12px;
        }

        .ab-glance > div:nth-child(even) {
          padding-left: 20px;
        }

        .ab-glance > div:nth-child(-n+2) {
          border-bottom: 1px solid var(--sec-line, #e2e8f0);
        }

        .ab-glance dt {
          font-size: 12px;
          color: var(--sec-muted, #475569);
          overflow-wrap: break-word;
        }

        .ab-glance dd {
          margin: 0;
          font-size: 32px;
          line-height: 1;
          font-weight: 600;
          letter-spacing: -1px;
          color: var(--sec-ink, #020617);
          font-variant-numeric: tabular-nums;
        }

        .ab-glance dd small {
          font-size: 14px;
          font-weight: 500;
          letter-spacing: 0;
          color: var(--sec-muted, #475569);
        }

        /* ── 1.4 Education & milestones — vertical timeline + flat journey row ── */
        .ab-journey,
        .ab-journey-more {
          width: 100%;
          box-sizing: border-box;
          font-family: Inter, system-ui, sans-serif;
          color: var(--sec-ink, #020617);
          background: var(--sec-bg, #ffffff);
        }

        .ab-journey {
          list-style: none;
          margin: 0;
          padding: 12px 20px 12px 64px;
        }

        .ab-journey li {
          position: relative;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          min-height: 56px;
          min-width: 0;
          font-size: 15px;
          font-weight: 500;
        }

        .ab-journey li > span:first-child {
          min-width: 0;
          overflow-wrap: break-word;
        }

        .ab-journey li::before {
          content: "";
          position: absolute;
          left: -34px;
          top: calc(50% - 4px);
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #94a3b8;
          z-index: 1;
        }

        .ab-journey li:not(:last-child)::after {
          content: "";
          position: absolute;
          left: -31px;
          top: 50%;
          height: 100%;
          width: 1px;
          background: #cbd5e1;
        }

        .ab-journey .when {
          flex-shrink: 0;
          font: 500 12px "JetBrains Mono", var(--font-mono, monospace);
          color: var(--sec-muted, #475569);
        }

        .ab-journey .now {
          font-weight: 700;
        }

        .ab-journey .now::before {
          background: var(--sec-accent, #1d4ed8);
        }

        .ab-journey .now .when {
          color: var(--sec-accent, #1d4ed8);
        }

        .ab-journey-more {
          border-top: 1px solid var(--sec-line, #e2e8f0);
        }

        .ab-journey-more summary {
          display: flex;
          align-items: center;
          gap: 12px;
          min-height: 72px;
          padding: 12px 20px 12px 64px;
          box-sizing: border-box;
          cursor: pointer;
          list-style: none;
          -webkit-tap-highlight-color: transparent;
        }

        .ab-journey-more summary::-webkit-details-marker {
          display: none;
        }

        .ab-journey-more summary:focus-visible {
          outline: 2px solid var(--sec-accent, #1d4ed8);
          outline-offset: -2px;
        }

        .ab-journey-more .text {
          flex: 1;
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 4px;
        }

        .ab-journey-more strong {
          font-size: 15px;
          color: var(--sec-ink, #020617);
        }

        .ab-journey-more small {
          font-size: 13px;
          color: var(--sec-muted, #475569);
        }

        .ab-journey-more .arrow {
          width: 7px;
          height: 7px;
          margin: 0 4px;
          flex-shrink: 0;
          border-right: 2px solid var(--sec-muted, #475569);
          border-bottom: 2px solid var(--sec-muted, #475569);
          transform: rotate(45deg);
          transition: transform 0.2s ease;
        }

        .ab-journey-more[open] .arrow {
          transform: rotate(225deg);
        }

        .ab-journey-more .body {
          padding: 0 20px 0 64px;
          font-size: 13px;
          line-height: 1.6;
          color: var(--sec-muted, #475569);
        }

        .ab-jm {
          color: var(--sec-muted, #475569);
          font-size: 13px;
          line-height: 1.6;
        }

        .ab-jm section {
          padding: 20px 0;
          border-bottom: 1px solid var(--sec-line, #e2e8f0);
        }

        .ab-jm section:last-child {
          border-bottom: 0;
        }

        .ab-jm p,
        .ab-jm h3 {
          margin: 0 0 4px;
        }

        .ab-jm h3 {
          font-size: 15px;
          font-weight: 700;
          color: var(--sec-ink, #020617);
        }

        .ab-jm .label {
          font-size: 12px;
        }

        .ab-jm strong {
          color: var(--sec-ink, #020617);
        }

        .ab-jm .tools {
          font: 500 12px/1.7 "JetBrains Mono", var(--font-mono, monospace);
          color: var(--sec-ink, #020617);
          overflow-wrap: break-word;
        }

        .ab-jm .next {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
        }

        .ab-jm .next > div {
          min-width: 0;
        }

        .ab-jm a {
          display: inline-flex;
          align-items: center;
          height: 40px;
          padding: 0 18px;
          border-radius: 99px;
          background: var(--mob-ink, #0f172a);
          color: var(--mob-surface-1, #ffffff);
          font-weight: 700;
          text-decoration: none;
          white-space: nowrap;
        }

        .ab-jm a:focus-visible {
          outline: 2px solid var(--sec-accent, #1d4ed8);
          outline-offset: 2px;
        }

        .ab-mob-ledger {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 9px;
        }

        .ab-mob-cell {
          --ab-stat-accent: var(--primary-blue);
          position: relative;
          display: flex;
          min-height: 108px;
          flex-direction: column;
          justify-content: space-between;
          gap: 10px;
          min-width: 0;
          overflow: hidden;
          padding: 12px;
          border: 1px solid color-mix(in srgb, var(--ab-stat-accent) 18%, var(--mob-line));
          border-radius: 15px;
          background:
            linear-gradient(145deg, color-mix(in srgb, var(--ab-stat-accent) 5%, var(--mob-surface-1)), var(--mob-surface-1) 78%);
          box-shadow: var(--elev-1, 0 2px 8px rgba(15, 23, 42, 0.04));
        }

        .ab-mob-cell::after {
          position: absolute;
          top: -34px;
          right: -34px;
          width: 72px;
          height: 72px;
          border: 1px solid color-mix(in srgb, var(--ab-stat-accent) 14%, transparent);
          border-radius: 50%;
          content: "";
          pointer-events: none;
        }

        .ab-mob-cell--green {
          --ab-stat-accent: var(--accent-secondary);
        }

        .ab-mob-stat-top {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
        }

        .ab-mob-stat-icon {
          display: inline-flex;
          width: 29px;
          height: 29px;
          flex: 0 0 29px;
          align-items: center;
          justify-content: center;
          border-radius: 10px;
          background: color-mix(in srgb, var(--ab-stat-accent) 10%, var(--mob-surface-1));
          color: var(--ab-stat-accent);
        }

        .ab-mob-cell strong {
          color: var(--ab-stat-accent);
          font: 700 25px/1 var(--font-display, 'Space Grotesk', Inter, sans-serif);
          letter-spacing: -0.04em;
          font-variant-numeric: tabular-nums;
        }

        .ab-mob-cell strong small {
          margin-left: 3px;
          color: var(--mob-muted);
          font: 600 10px/1 var(--font-sans, Inter, system-ui, sans-serif);
          letter-spacing: 0;
          white-space: nowrap;
        }

        .ab-mob-cell > span {
          color: var(--mob-muted);
          font-size: 10.5px;
          font-weight: 550;
          line-height: 1.3;
        }

        .ab-mob-specialties {
          interpolate-size: allow-keywords;
        }

        .ab-mob-specialty-list {
          border-block: 1px solid var(--mob-line-strong);
        }

        .ab-mob-specialty {
          --ab-specialty-color: var(--primary-blue);
        }

        .ab-mob-specialty--green {
          --ab-specialty-color: var(--accent-secondary);
        }

        .ab-mob-specialty + .ab-mob-specialty {
          border-top: 1px solid var(--mob-line);
        }

        .ab-mob-specialty-summary {
          width: 100%;
          border: 0;
          background: transparent;
          font: inherit;
          display: grid;
          grid-template-columns: 24px minmax(0, 1fr) 16px;
          align-items: center;
          column-gap: 12px;
          min-height: 82px;
          padding: 16px 4px;
          color: var(--mob-ink);
          cursor: pointer;
          text-align: left;
          -webkit-tap-highlight-color: transparent;
        }

        .ab-mob-specialty-summary:active .ab-mob-specialty-title {
          opacity: 0.65;
        }

        .ab-mob-specialty-number {
          color: var(--mob-muted);
          font-size: 13px;
          font-weight: 600;
          line-height: 18px;
          font-variant-numeric: tabular-nums;
        }

        .ab-mob-specialty.is-open .ab-mob-specialty-number {
          color: var(--ab-specialty-color);
        }

        .ab-mob-specialty-label {
          display: block;
          color: var(--ab-specialty-color);
          font-size: 10.5px;
          font-weight: 750;
          letter-spacing: 0.12em;
          line-height: 16px;
          text-transform: uppercase;
        }

        .ab-mob-specialty-title {
          margin: 4px 0 0;
          font: 700 clamp(16.5px, 4.7vw, 18px)/1.25 var(--font-display, 'Space Grotesk', Inter, sans-serif);
          letter-spacing: -0.012em;
        }

        .ab-mob-specialty-toggle {
          width: 7px;
          height: 7px;
          justify-self: center;
          border-right: 1.5px solid var(--mob-muted);
          border-bottom: 1.5px solid var(--mob-muted);
          transform: translateY(-2px) rotate(45deg);
          transition: transform 250ms ease;
        }

        .ab-mob-specialty.is-open .ab-mob-specialty-toggle {
          transform: translateY(2px) rotate(225deg);
        }

        .ab-mob-specialty-summary:focus-visible {
          outline: 2px solid var(--primary-blue);
          outline-offset: -2px;
        }

        .ab-mob-specialty-panel {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition:
            grid-template-rows 320ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 180ms ease;
        }

        .ab-mob-specialty.is-open .ab-mob-specialty-panel {
          grid-template-rows: 1fr;
          opacity: 1;
        }

        .ab-mob-specialty-panel-inner {
          min-height: 0;
          overflow: hidden;
        }

        .ab-mob-specialty-body {
          padding: 0 34px 20px 42px;
          margin-top: -6px;
          color: var(--mob-ink-2);
          font-size: 12.5px;
          line-height: 1.55;
        }

        .ab-mob-specialty-body p {
          margin: 0;
        }

        .ab-mob-specialty-body a {
          display: inline-flex;
          min-height: 44px;
          align-items: center;
          gap: 8px;
          margin-top: 6px;
          color: var(--primary-blue);
          font-weight: 650;
          text-decoration: none;
        }

        .ab-mob-specialty-body a:focus-visible {
          outline: 2px solid var(--primary-blue);
          outline-offset: 3px;
        }

        .ab-mob-timeline {
          overflow: hidden;
          border: 1px solid var(--mob-line);
          border-radius: 18px;
          background: linear-gradient(145deg, var(--mob-surface-1), var(--mob-surface-2));
          box-shadow: var(--elev-1);
        }

        .ab-mob-journey-strip {
          position: relative;
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 6px;
          margin: 0;
          padding: 4px 0 16px;
          list-style: none;
        }

        .ab-mob-journey-strip::before {
          position: absolute;
          z-index: 0;
          top: 11.5px;
          right: 16.666%;
          left: 16.666%;
          height: 2px;
          border-radius: 999px;
          background: linear-gradient(90deg, var(--primary-blue), color-mix(in srgb, var(--primary-blue) 28%, var(--accent-secondary)));
          content: "";
        }

        .ab-mob-journey-stop {
          position: relative;
          display: flex;
          min-width: 0;
          flex-direction: column;
          align-items: center;
          gap: 5px;
        }

        .ab-mob-journey-dot {
          z-index: 1;
          width: 15px;
          height: 15px;
          margin: 0 0 5px;
          border: 4px solid var(--mob-surface-1);
          border-radius: 50%;
          background: var(--primary-blue);
          box-shadow: 0 0 0 1px color-mix(in srgb, var(--primary-blue) 38%, transparent), 0 4px 10px color-mix(in srgb, var(--primary-blue) 18%, transparent);
        }

        .ab-mob-journey-stop time {
          color: var(--primary-blue);
          font-size: 10px;
          font-weight: 800;
          line-height: 1.2;
          text-align: center;
        }

        .ab-mob-journey-stop > span:last-child {
          color: var(--mob-ink-2);
          font-size: 10.5px;
          font-weight: 650;
          line-height: 1.3;
          text-align: center;
        }

        .ab-mob-tl-toggle {
          width: 100%;
          min-height: 68px;
          padding: 10px 12px;
          border: 0;
          background: transparent;
          color: var(--mob-ink);
          font-family: inherit;
          text-align: left;
          display: flex;
          align-items: center;
          gap: 10px;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }

        .ab-mob-tl-icon {
          display: flex;
          width: 38px;
          height: 38px;
          flex: 0 0 38px;
          align-items: center;
          justify-content: center;
          border: 1px solid color-mix(in srgb, var(--primary-blue) 18%, var(--mob-line));
          border-radius: 12px;
          background: color-mix(in srgb, var(--primary-blue) 7%, var(--mob-surface-1));
          color: var(--primary-blue);
        }

        .ab-mob-tl-copy {
          flex: 1;
          min-width: 0;
        }

        .ab-mob-tl-copy strong,
        .ab-mob-tl-copy span {
          display: block;
        }

        .ab-mob-tl-copy strong {
          color: var(--mob-ink);
          font-size: 13.5px;
          font-weight: 750;
        }

        .ab-mob-tl-copy span {
          margin-top: 2px;
          color: var(--mob-muted);
          font-size: 10.5px;
          line-height: 1.35;
        }

        .ab-mob-tl-chevron {
          flex: 0 0 auto;
          color: var(--mob-muted);
          transition: transform 260ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ab-mob-tl-toggle[aria-expanded="true"] .ab-mob-tl-chevron {
          transform: rotate(180deg);
        }

        .ab-mob-timeline-content {
          display: grid;
          grid-template-rows: 0fr;
          border-top: 1px solid transparent;
          opacity: 0;
          transition:
            grid-template-rows 340ms cubic-bezier(0.22, 1, 0.36, 1),
            border-color 220ms ease,
            opacity 180ms ease;
        }

        .ab-mob-timeline-content.is-open {
          grid-template-rows: 1fr;
          border-top-color: var(--mob-line);
          opacity: 1;
        }

        .ab-mob-timeline-panel {
          min-height: 0;
          overflow: hidden;
        }

        .ab-mob-milestones {
          display: grid;
          gap: 8px;
          padding: 10px 10px 12px;
        }

        .ab-mob-milestone {
          position: relative;
          display: grid;
          grid-template-columns: 34px minmax(0, 1fr);
          gap: 10px;
          min-width: 0;
          padding: 12px;
          border: 1px solid var(--mob-line);
          border-radius: 14px;
          background: var(--mob-surface-1);
        }

        .ab-mob-milestone-index {
          display: grid;
          width: 34px;
          height: 34px;
          place-items: center;
          border-radius: 10px;
          background: color-mix(in srgb, var(--primary-blue) 8%, var(--mob-surface-1));
          color: var(--primary-blue);
          font-size: 10px;
          font-weight: 800;
        }

        .ab-mob-milestone--green .ab-mob-milestone-index {
          background: color-mix(in srgb, var(--accent-secondary) 9%, var(--mob-surface-1));
          color: var(--accent-secondary);
        }

        .ab-mob-milestone-copy {
          min-width: 0;
        }

        .ab-mob-milestone-copy time {
          display: block;
          color: var(--mob-muted);
          font-size: 9.5px;
          font-weight: 800;
          letter-spacing: 0.08em;
          text-transform: uppercase;
        }

        .ab-mob-milestone-copy strong {
          display: block;
          margin-top: 3px;
          color: var(--mob-ink);
          font-size: 13px;
          line-height: 1.3;
        }

        .ab-mob-milestone-copy p {
          margin: 5px 0 0;
          color: var(--mob-ink-2);
          font-size: 11.5px;
          line-height: 1.45;
        }

        .ab-mob-action:focus-visible,
        .ab-mob-copy-link:focus-visible,
        .ab-mob-tl-toggle:focus-visible {
          outline: 2px solid var(--primary-blue);
          outline-offset: -2px;
        }

        @media (max-width: 519px) {
          .ab-mob-section-toggle {
            min-height: 88px;
            padding: 12px 16px;
          }

          .ab-mob-section-panel-inner {
            padding-inline: 16px;
          }
        }

        @media (max-width: 360px) {
          .ab-mob-section-toggle {
            min-height: 88px;
            padding: 12px 16px;
          }

          .ab-mob-hero-head {
            min-height: 74px;
            gap: 8px;
            padding: 12px 10px;
          }

          .ab-about-title {
            max-width: 310px;
            font-size: 34px;
          }

          .ab-about-text {
            max-width: 320px;
            font-size: 15px;
            line-height: 1.5;
          }

          .ab-about-actions {
            max-width: 100%;
            gap: 8px;
            margin-top: 22px;
          }

          .ab-about-button {
            height: 46px;
            padding: 0 8px;
            font-size: 12.5px;
          }

          .ab-about-copy {
            height: 40px;
          }

          .ab-mob-specialty-summary {
            grid-template-columns: 22px minmax(0, 1fr) 14px;
            column-gap: 8px;
            min-height: 76px;
          }

          .ab-mob-specialty-label {
            font-size: 9.5px;
          }

          .ab-mob-specialty-title {
            font-size: 15.5px;
          }

          .ab-mob-specialty-body {
            padding: 0 26px 16px 38px;
            font-size: 12px;
          }

          .ab-mob-identity {
            gap: 8px;
          }

          .ab-mob-avatar {
            width: 46px;
            height: 46px;
            flex-basis: 46px;
          }

          .ab-mob-name {
            font-size: 14px;
          }

          .ab-mob-degree {
            font-size: 10px;
          }

          .ab-mob-open {
            gap: 5px;
            font-size: 10px;
          }

          .ab-mob-open-dot {
            width: 6px;
            height: 6px;
            flex-basis: 6px;
          }

          .ab-mob-section-note {
            display: none;
          }

          .ab-mob-journey-strip {
            gap: 3px;
          }

          .ab-mob-journey-dot {
            margin-left: 0;
          }

          .ab-mob-journey-stop time,
          .ab-mob-journey-stop > span:last-child {
            margin-left: 0;
          }

          .ab-mob-tl-toggle {
            min-height: 64px;
            padding-inline: 10px;
          }

          .ab-mob-tl-icon {
            width: 34px;
            height: 34px;
            flex-basis: 34px;
          }

          .ab-mob-milestone {
            grid-template-columns: 30px minmax(0, 1fr);
            gap: 8px;
            padding: 10px;
          }

          .ab-mob-milestone-index {
            width: 30px;
            height: 30px;
          }

          .ab-mob-action {
            gap: 4px;
            font-size: 11px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .ab-mob-tl-chevron,
          .ab-mob-timeline-content,
          .ab-mob-section-toggle,
          .ab-mob-section-panel,
          .ab-mob-section-panel-inner,
          .ab-mob-section-arrow,
          .ab-journey-more .arrow,
          .ab-mob-specialty-panel,
          .ab-mob-specialty-toggle {
            transition: none;
          }
        }

        @media (min-width: 768px) {
          .ab-mobile-about {
            display: none !important;
          }
        }

        @media (max-width: 767px) {
          .ab-mobile-about,
          .ab-mobile-about *,
          .ab-mobile-about *::before,
          .ab-mobile-about *::after {
            box-sizing: border-box;
          }

          .ab-mobile-about {
            display: block;
            width: 100%;
            max-width: none;
            margin: 0;
            padding: 0;
            background: var(--mob-surface-1, #ffffff);
            color: var(--mob-ink, #020617);
            font-family: Inter, system-ui, sans-serif;
          }

          .ab-about-intro {
            width: 100%;
            background: var(--mob-surface-1, #ffffff);
            color: var(--mob-ink, #020617);
            font-family: Inter, system-ui, sans-serif;
          }

          .ab-about-id {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 16px 20px;
            border-bottom: 1px solid var(--mob-line, #e2e8f0);
          }

          .ab-about-id img {
            width: 44px;
            height: 44px;
            border-radius: 50%;
            object-fit: cover;
            flex-shrink: 0;
          }

          .ab-about-id > div {
            flex: 1;
            min-width: 0;
            display: flex;
            flex-direction: column;
            gap: 3px;
          }

          .ab-about-id strong {
            font-size: 15px;
            color: var(--mob-ink, #020617);
            overflow-wrap: break-word;
          }

          .ab-about-id small,
          .ab-about-status {
            font-size: 12px;
            color: var(--mob-muted, #475569);
          }

          .ab-about-status {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-shrink: 0;
            white-space: nowrap;
          }

          .ab-about-status::before {
            content: "";
            width: 7px;
            height: 7px;
            border-radius: 50%;
            background: #10b981;
          }

          .ab-about-main {
            padding: 20px;
            border-bottom: 1px solid var(--mob-line, #e2e8f0);
          }

          .ab-about-main h1 {
            margin: 0;
            font-size: 30px;
            font-weight: 700;
            line-height: 1.2;
            letter-spacing: -0.8px;
            color: var(--mob-ink, #020617);
          }

          .ab-about-main h1 + p {
            margin: 12px 0 0;
            font-size: 14px;
            line-height: 1.65;
            color: var(--mob-muted, #475569);
          }

          .ab-about-actions {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            gap: 8px;
            margin-top: 20px;
          }

          .ab-about-actions a,
          .ab-about-actions button {
            display: inline-flex;
            align-items: center;
            height: 40px;
            border-radius: 99px;
            font: 600 13px Inter, system-ui, sans-serif;
            text-decoration: none;
            cursor: pointer;
            white-space: nowrap;
            -webkit-tap-highlight-color: transparent;
          }

          .ab-about-actions a {
            padding: 0 18px;
            border: 1px solid var(--mob-line-strong, #cbd5e1);
            color: var(--mob-ink, #0f172a);
          }

          .ab-about-actions a.ab-about-primary {
            background: var(--mob-ink, #0f172a);
            border-color: var(--mob-ink, #0f172a);
            color: var(--mob-surface-1, #ffffff);
          }

          .ab-about-actions button {
            margin-left: auto;
            padding: 0;
            border: 0;
            background: none;
            color: var(--mob-muted, #475569);
            font-weight: 400;
          }

          .ab-about-actions a:focus-visible,
          .ab-about-actions button:focus-visible {
            outline: 2px solid var(--primary-blue, #1d4ed8);
            outline-offset: 2px;
          }

          .ab-about-facts {
            margin: 0;
            padding: 0 20px;
          }

          .ab-about-facts dt {
            font-size: 12px;
            color: var(--mob-muted, #475569);
          }

          .ab-about-facts dd {
            margin: 0;
            color: var(--mob-ink, #020617);
          }

          .ab-about-tools {
            padding: 16px 0;
            border-bottom: 1px solid var(--mob-line, #e2e8f0);
          }

          .ab-about-tools dd {
            margin-top: 6px;
            font-size: 13px;
            font-weight: 600;
            line-height: 1.6;
            overflow-wrap: break-word;
          }

          .ab-about-days {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            min-height: 60px;
          }

          .ab-about-days dd {
            font-size: 24px;
            font-weight: 600;
            letter-spacing: -0.5px;
            font-variant-numeric: tabular-nums;
          }

          .ab-mobile-about-sections {
            display: flex;
            flex-direction: column;
            gap: 0;
            width: 100%;
            margin: 0;
          }

          .mcf-section[data-section-id="about"] .ab-mobile-about-sections {
            width: 100%;
            max-width: none;
            margin-inline: 0;
          }
        }
      `}</style>

      {embedMode ? (
        <section className="ab-mobile-about" aria-label="About Sujith" ref={pageRef}>
          <div className="ab-mobile-about-sections">
          <details className="ab-mob-section">
            <summary className="ab-mob-section-toggle">
              <span className="ab-mob-section-num">1.1</span>
              <span className="ab-mob-section-copy">
                <h3>I build intelligent products</h3>
                <span className="ab-mob-section-sub">Data Science &amp; Full Stack</span>
              </span>
              <ChevronDown className="ab-mob-section-arrow" size={18} strokeWidth={2} aria-hidden="true" />
            </summary>
            <div className="ab-mob-section-panel" id="about-intro-panel">
              <div className="ab-mob-section-panel-inner">
                <div className="ab-about-intro">
                  <div className="ab-about-id">
                    <img
                      src="/profile_photo.webp"
                      alt="Portrait of Sujith Thota"
                      width="44"
                      height="44"
                      loading="lazy"
                      decoding="async"
                    />
                    <div>
                      <strong>Sujith Thota</strong>
                      <small>B.Tech CSE · VIT Vellore</small>
                    </div>
                    <span className="ab-about-status">Open to roles</span>
                  </div>

                  <div className="ab-about-main">
                    <h1>I build intelligent products.</h1>
                    <p>
                      From applied machine learning to reliable APIs and polished mobile-first experiences, I turn complex ideas into useful products.
                    </p>
                    <div className="ab-about-actions">
                      <a className="ab-about-primary" href={`mailto:${PORTFOLIO_EMAIL}`}>
                        Let’s talk →
                      </a>
                      <a href="/resume.pdf" target="_blank" rel="noopener">
                        View resume
                      </a>
                      <button type="button" onClick={handleCopyEmail} aria-live="polite">
                        {copiedEmail ? 'Copied' : 'Copy email'}
                      </button>
                    </div>
                  </div>

                  <dl className="ab-about-facts">
                    <div className="ab-about-tools">
                      <dt>Tools</dt>
                      <dd>Python · TensorFlow · React · FastAPI · SQL</dd>
                    </div>
                    <div className="ab-about-days">
                      <dt>Days coding</dt>
                      <dd>{daysCoding.toLocaleString()}+</dd>
                    </div>
                  </dl>
                </div>
              </div>
            </div>
          </details>
          <details className="ab-mob-section">
            <summary className="ab-mob-section-toggle">
              <span className="ab-mob-section-num">1.2</span>
              <span className="ab-mob-section-copy">
                <h3>At a glance</h3>
                <span className="ab-mob-section-sub">Snapshot · Experience, work, study</span>
              </span>
              <ChevronDown className="ab-mob-section-arrow" size={18} strokeWidth={2} aria-hidden="true" />
            </summary>
            <div className="ab-mob-section-panel" id="about-snapshot-panel">
              <div className="ab-mob-section-panel-inner">
                <dl className="ab-glance">
                  <div>
                    <dt>Engineering experience</dt>
                    <dd>{countYears.toFixed(1)}<small> yrs</small></dd>
                  </div>
                  <div>
                    <dt>Web &amp; AI projects</dt>
                    <dd>{countProjects}+</dd>
                  </div>
                  <div>
                    <dt>DSA problems solved</dt>
                    <dd>{countDsa}+</dd>
                  </div>
                  <div>
                    <dt>Computer Science CGPA</dt>
                    <dd>{countCgpa.toFixed(1)}</dd>
                  </div>
                </dl>
              </div>
            </div>
          </details>

          <details className="ab-mob-section ab-mob-specialties">
            <summary className="ab-mob-section-toggle">
              <span className="ab-mob-section-num">1.3</span>
              <span className="ab-mob-section-copy">
                <h3>What I work on</h3>
                <span className="ab-mob-section-sub">Specialties</span>
              </span>
              <ChevronDown className="ab-mob-section-arrow" size={18} strokeWidth={2} aria-hidden="true" />
            </summary>
            <div className="ab-mob-section-panel" id="about-specialties-panel">
              <div className="ab-mob-section-panel-inner">
            <div className="ab-mob-specialty-list">
              <div className={`ab-mob-specialty${openSpecialty === 'data' ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="ab-mob-specialty-summary"
                  aria-expanded={openSpecialty === 'data'}
                  aria-controls="about-specialty-data"
                  onClick={() => setOpenSpecialty((current) => current === 'data' ? null : 'data')}
                >
                  <span className="ab-mob-specialty-number" aria-hidden="true">01</span>
                  <span>
                    <span className="ab-mob-specialty-label">Data &amp; Models</span>
                    <h4 className="ab-mob-specialty-title">Applied AI &amp; Machine Learning</h4>
                  </span>
                  <span className="ab-mob-specialty-toggle" aria-hidden="true" />
                </button>
                <div className="ab-mob-specialty-panel" id="about-specialty-data">
                  <div className="ab-mob-specialty-panel-inner">
                    <div className="ab-mob-specialty-body">
                      <p>Privacy-first RAG pipelines, FinBERT sentiment models, and Scikit-learn / PyTorch workflows.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className={`ab-mob-specialty ab-mob-specialty--green${openSpecialty === 'platforms' ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="ab-mob-specialty-summary"
                  aria-expanded={openSpecialty === 'platforms'}
                  aria-controls="about-specialty-platforms"
                  onClick={() => setOpenSpecialty((current) => current === 'platforms' ? null : 'platforms')}
                >
                  <span className="ab-mob-specialty-number" aria-hidden="true">02</span>
                  <span>
                    <span className="ab-mob-specialty-label">Products &amp; Platforms</span>
                    <h4 className="ab-mob-specialty-title">Full-Stack Architecture</h4>
                  </span>
                  <span className="ab-mob-specialty-toggle" aria-hidden="true" />
                </button>
                <div className="ab-mob-specialty-panel" id="about-specialty-platforms">
                  <div className="ab-mob-specialty-panel-inner">
                    <div className="ab-mob-specialty-body">
                      <p>React, FastAPI, Supabase, and responsive mobile-first frontends built for real-world use.</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className={`ab-mob-specialty${openSpecialty === 'next' ? ' is-open' : ''}`}>
                <button
                  type="button"
                  className="ab-mob-specialty-summary"
                  aria-expanded={openSpecialty === 'next'}
                  aria-controls="about-specialty-next"
                  onClick={() => setOpenSpecialty((current) => current === 'next' ? null : 'next')}
                >
                  <span className="ab-mob-specialty-number" aria-hidden="true">03</span>
                  <span>
                    <span className="ab-mob-specialty-label">Next Chapter</span>
                    <h4 className="ab-mob-specialty-title">Open to meaningful opportunities</h4>
                  </span>
                  <span className="ab-mob-specialty-toggle" aria-hidden="true" />
                </button>
                <div className="ab-mob-specialty-panel" id="about-specialty-next">
                  <div className="ab-mob-specialty-panel-inner">
                    <div className="ab-mob-specialty-body">
                      <p>Interested in Software Engineering, Data Science, and Applied AI roles.</p>
                      <a
                        href="#contact"
                        onClick={(event) => {
                          if (onNavClick) {
                            event.preventDefault();
                            onNavClick('contact');
                          }
                        }}
                      >
                        Let’s talk <span aria-hidden="true">→</span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </div>
              </div>
            </div>
          </details>

          <details className="ab-mob-section">
            <summary className="ab-mob-section-toggle">
              <span className="ab-mob-section-num">1.4</span>
              <span className="ab-mob-section-copy">
                <h3>Education &amp; milestones</h3>
                <span className="ab-mob-section-sub">The journey</span>
              </span>
              <ChevronDown className="ab-mob-section-arrow" size={18} strokeWidth={2} aria-hidden="true" />
            </summary>
            <div className="ab-mob-section-panel" id="about-journey-panel">
              <div className="ab-mob-section-panel-inner">
                <ol className="ab-journey" aria-label="Timeline overview">
                  <li><span>Foundations</span><span className="when">2017–21</span></li>
                  <li><span>VIT Vellore</span><span className="when">2021–25</span></li>
                  <li className="now"><span>AI &amp; product</span><span className="when">Now</span></li>
                </ol>

                <details className="ab-journey-more">
                  <summary>
                    <span className="text">
                      <strong>Explore my journey</strong>
                      <small>Education, specialization &amp; what’s next</small>
                    </span>
                    <span className="arrow" aria-hidden="true" />
                  </summary>
                  <div className="body">
                    <div className="ab-jm">
                      <section>
                        <p className="label">Education</p>
                        <h3>B.Tech, Computer Science</h3>
                        <p>VIT Vellore · 2021–25</p>
                        <p>CGPA <strong>8.7</strong></p>
                        <p>2017–21: Core study habits, problem solving, mathematics, and first steps into software engineering.</p>
                      </section>
                      <section>
                        <p className="label">Specialization</p>
                        <h3>Data Science &amp; Full Stack</h3>
                        <p>Applied machine learning, reliable APIs, production-focused projects, and polished mobile-first experiences.</p>
                        <p className="tools">Python · TensorFlow · React · FastAPI · SQL</p>
                      </section>
                      <section className="next">
                        <div>
                          <p className="label">What’s next</p>
                          <h3>Open to roles</h3>
                          <p>Building reliable AI systems while exploring impactful opportunities.</p>
                        </div>
                        <a href={`mailto:${PORTFOLIO_EMAIL}`}>Let’s talk →</a>
                      </section>
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </details>
          </div>
        </section>
      ) : (
      <div className="ab-page" ref={pageRef}>

        {/* ══════════ Profile Card (Compact & Sleek) ══════════ */}
        <motion.div
          className="ab-profile-card"
          initial={{ opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '16px',
            padding: '16px 20px 0',
            boxShadow: '0 4px 20px rgba(0,0,0,0.03)',
            overflow: 'hidden'
          }}
        >
          {/* Header Row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '38px',
                height: '38px',
                borderRadius: '50%',
                background: 'color-mix(in srgb, var(--primary-blue) 15%, transparent)',
                color: 'var(--primary-blue)',
                fontSize: '14px',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                ST
              </div>
              <div>
                <h2 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0, lineHeight: 1.2 }}>
                  Sujith Thota
                </h2>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: '1px 0 0', fontWeight: 500 }}>
                  B.Tech CSE, VIT Vellore
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <div style={{
                border: '1px solid var(--border-color)',
                borderRadius: '999px',
                padding: '3px 10px',
                fontSize: '11px',
                fontWeight: 600,
                color: 'var(--text-secondary)',
                background: 'var(--bg-primary)'
              }}>
                5+ yrs coding
              </div>
              <button
                type="button"
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  cursor: 'pointer',
                  padding: '2px',
                  display: 'flex',
                  alignItems: 'center'
                }}
              >
                <MoreHorizontal size={16} />
              </button>
            </div>
          </div>

          {/* Main Headline */}
          <h1 style={{
            fontSize: '20px',
            fontWeight: 700,
            lineHeight: 1.35,
            color: 'var(--text-primary)',
            margin: '0 0 6px',
            letterSpacing: '-0.015em',
            maxWidth: '780px'
          }}>
            Data science specialist bridging complex backend systems with sleek, responsive interfaces.
          </h1>

          {/* Subheading */}
          <p style={{
            fontSize: '13px',
            color: 'var(--text-secondary)',
            margin: '0 0 12px',
            fontWeight: 400
          }}>
            Applied ML pipelines, full-stack web apps, and 200+ solved DSA problems.
          </p>

          {/* Tech Badges Row */}
          <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '14px' }}>
            {['Python', 'TensorFlow', 'React', 'FastAPI', 'SQL'].map((tag) => (
              <span
                key={tag}
                style={{
                  padding: '3.5px 11px',
                  borderRadius: '6px',
                  fontSize: '11.5px',
                  fontWeight: 600,
                  color: 'var(--text-secondary)',
                  background: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)'
                }}
              >
                {tag}
              </span>
            ))}
          </div>

          {/* Stat Grid Bar */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, 1fr)',
            borderTop: '1px solid var(--border-color)',
            marginLeft: '-20px',
            marginRight: '-20px',
            background: 'var(--bg-secondary)'
          }}>
            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px 8px',
              borderRight: '1px solid var(--border-color)',
              textAlign: 'center',
              gap: '2px'
            }}>
              <Code2 size={14} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                {countYears.toFixed(1)}
              </span>
              <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
                years coding
              </span>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px 8px',
              borderRight: '1px solid var(--border-color)',
              textAlign: 'center',
              gap: '2px'
            }}>
              <Folder size={14} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                {countProjects}
              </span>
              <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
                projects
              </span>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px 8px',
              borderRight: '1px solid var(--border-color)',
              textAlign: 'center',
              gap: '2px'
            }}>
              <FileText size={14} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                {countDsa}
              </span>
              <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
                DSA solved
              </span>
            </div>

            <div style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px 8px',
              textAlign: 'center',
              gap: '2px'
            }}>
              <GraduationCap size={14} style={{ color: 'var(--text-muted)' }} />
              <span style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>
                {countCgpa.toFixed(1)}
              </span>
              <span style={{ fontSize: '10.5px', color: 'var(--text-muted)', fontWeight: 500 }}>
                CGPA
              </span>
            </div>
          </div>
        </motion.div>

        {/* Bento Grid: Personal Profile & Achievements */}
        <motion.div
          className="ab-bento-grid"
          initial={{ opacity: 0, y: 12 }}
          animate={inView ? { opacity: 1, y: 0 } : {}}
          transition={{ duration: 0.4, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '14px',
            width: '100%'
          }}
        >
          <div className="ab-bento-card" style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            padding: '13px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <div style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: 'color-mix(in srgb, #185fa5 15%, transparent)',
                color: '#185fa5',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <GraduationCap size={16} />
              </div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Academic excellence
              </h3>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.45, margin: 0 }}>
              B.Tech CS student at VIT Vellore (8.7 CGPA) with a 98% distinction mark in senior secondary (MPC).
            </p>
          </div>

          <div className="ab-bento-card" style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            padding: '13px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <div style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: 'color-mix(in srgb, #d93025 15%, transparent)',
                color: '#d93025',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Zap size={16} />
              </div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Passion and work ethic
              </h3>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.45, margin: 0 }}>
              Dedicated developer with 1,000+ continuous days of coding experience and 10+ shipped web and AI apps.
            </p>
          </div>

          <div className="ab-bento-card" style={{
            background: 'var(--bg-secondary)',
            border: '1px solid var(--border-color)',
            borderRadius: '14px',
            padding: '13px 16px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            transition: 'all 0.25s cubic-bezier(0.16, 1, 0.3, 1)',
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
              <div style={{
                width: 30,
                height: 30,
                borderRadius: 8,
                background: 'color-mix(in srgb, #137333 15%, transparent)',
                color: '#137333',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0
              }}>
                <Rocket size={16} />
              </div>
              <h3 style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>
                Career goal and roles
              </h3>
            </div>
            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', lineHeight: 1.45, margin: 0 }}>
              Actively seeking full-time software engineering, data science, and AI roles to build high-impact software.
            </p>
          </div>
        </motion.div>

        {/* ══════════ ROW 2: Career Timeline (collapsible in mobile continuous feed) ══════════ */}
        {embedMode ? (
          <div className="ab-row2" style={{ padding: '12px 14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
              <p className="ab-section-label" style={{ margin: 0 }}>
                <span>Career path and milestones</span>
              </p>
              <button
                type="button"
                aria-expanded={timelineExpanded}
                onClick={() => setTimelineExpanded((v) => !v)}
                style={{
                  border: '1px solid var(--border-color)',
                  background: 'var(--bg-primary)',
                  color: 'var(--primary-blue)',
                  borderRadius: '999px',
                  padding: '5px 11px',
                  fontSize: '11.5px',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                {timelineExpanded ? 'Hide timeline' : 'Expand'}
              </button>
            </div>
            {timelineExpanded && (
              <div style={{ marginTop: 12 }}>
                <CareerTimeline />
              </div>
            )}
          </div>
        ) : (
          <motion.div
            className="ab-row2"
            initial={{ opacity: 0, y: 10 }}
            animate={inView ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 0.4, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
          >
            <p className="ab-section-label">
              <span>Career path and milestones</span>
            </p>
            <CareerTimeline />
          </motion.div>
        )}





      </div>
      )}
    </ScrollReveal>
  );
}
