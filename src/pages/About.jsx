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
/* ─── Count-up hook using rAF ─── */
function useCountUp(target, duration = 1000, decimals = 0, trigger = true) {
  const [val, setVal] = useState(0);
  useEffect(() => {
    if (!trigger) return;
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
  const inView = useInView(ref, { once: true, amount: 0.3 });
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
  const inView = useInView(pageRef, { once: true, amount: 0.1 });
  const daysCoding = useDaysCoding('2021-06-01');
  const localTime = useLocalTime();
  const { triggerIsland } = useIsland() || {};
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [timelineExpanded, setTimelineExpanded] = useState(false);
  const [openSpecialty, setOpenSpecialty] = useState(null);
  const [openAboutSections, setOpenAboutSections] = useState({
    snapshot: false,
    specialties: false,
    journey: false,
  });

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
        #about {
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
          #about,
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

        .ab-mob-section {
          min-width: 0;
          width: 100%;
          margin: 0;
          border: 0;
          border-top: 1px solid var(--mob-line);
          border-radius: 0;
          background: transparent;
        }

        .ab-mob-section:last-child {
          border-bottom: 1px solid var(--mob-line);
          border-radius: 0;
        }

        .ab-mob-section:first-child {
          border-radius: 0;
        }

        .ab-mob-section.is-open {
          background: var(--mob-surface-1);
        }

        .ab-mob-section-toggle {
          width: 100%;
          min-height: 74px;
          padding: 12px 0;
          border: 0;
          background: transparent;
          color: inherit;
          font: inherit;
          text-align: left;
          cursor: pointer;
          -webkit-tap-highlight-color: transparent;
        }

        .ab-mob-section-toggle .ab-mob-section-head {
          width: 100%;
          margin: 0;
          align-items: center;
        }

        .ab-mob-section-toggle:focus-visible {
          outline: 2px solid var(--primary-blue);
          outline-offset: -3px;
          border-radius: 12px;
        }

        .ab-mob-section-chevron {
          width: 28px;
          height: 28px;
          flex: 0 0 28px;
          border: 1px solid var(--mob-line);
          border-radius: 50%;
          background: var(--mob-surface-2);
          box-shadow: inset 0 0 0 8px transparent;
          position: relative;
          transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ab-mob-section-chevron::before,
        .ab-mob-section-chevron::after {
          content: '';
          position: absolute;
          top: 13px;
          width: 6px;
          height: 1.5px;
          border-radius: 2px;
          background: var(--mob-muted);
          transition: transform 280ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ab-mob-section-chevron::before {
          left: 7px;
          transform: rotate(45deg);
        }

        .ab-mob-section-chevron::after {
          right: 7px;
          transform: rotate(-45deg);
        }

        .ab-mob-section.is-open .ab-mob-section-chevron {
          background: color-mix(in srgb, var(--primary-blue) 8%, var(--mob-surface-2));
          border-color: color-mix(in srgb, var(--primary-blue) 20%, var(--mob-line));
        }

        .ab-mob-section.is-open .ab-mob-section-chevron::before {
          transform: rotate(-45deg);
        }

        .ab-mob-section.is-open .ab-mob-section-chevron::after {
          transform: rotate(45deg);
        }

        .ab-mob-section-panel {
          display: grid;
          grid-template-rows: 0fr;
          opacity: 0;
          transition:
            grid-template-rows 340ms cubic-bezier(0.22, 1, 0.36, 1),
            opacity 180ms ease;
        }

        .ab-mob-section.is-open .ab-mob-section-panel {
          grid-template-rows: 1fr;
          opacity: 1;
        }

        .ab-mob-section-panel-inner {
          min-height: 0;
          overflow: hidden;
          padding: 0;
          transition: padding-bottom 340ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .ab-mob-section.is-open .ab-mob-section-panel-inner {
          padding-bottom: 16px;
        }

        .ab-mob-section-head {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin: 0 0 8px;
        }

        .ab-mob-section-head p {
          display: flex;
          align-items: center;
          gap: 7px;
          margin: 0;
          color: var(--mob-muted);
          font-size: 9px;
          font-weight: 800;
          letter-spacing: 0.13em;
          text-transform: uppercase;
        }

        .ab-mob-section-head p::before {
          content: "";
          width: 13px;
          height: 1px;
          background: var(--primary-blue);
        }

        .ab-mob-section-head h3 {
          margin: 6px 0 0;
          color: var(--mob-ink);
          font-size: 20px;
          font-weight: 780;
          letter-spacing: -0.038em;
        }

        .ab-mob-section-note {
          color: var(--mob-muted);
          font-size: 10px;
          font-weight: 600;
          white-space: nowrap;
          margin-left: auto;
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

        .ab-mob-specialties .ab-mob-section-head {
          margin: 0;
          padding: 0 4px;
        }

        .ab-mob-specialties .ab-mob-section-head h3 {
          margin-top: 8px;
          font: 700 22px/1.15 var(--font-display, 'Space Grotesk', Inter, sans-serif);
          letter-spacing: -0.035em;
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

        @media (max-width: 360px) {
          .ab-mob-section-toggle {
            min-height: 68px;
            padding: 10px 0;
          }

          .ab-mob-section-head h3 {
            font-size: 18px;
          }

          .ab-mob-section-note {
            font-size: 9.5px;
          }

          .ab-mob-section-panel-inner {
            padding-inline: 0;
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

          .ab-mob-specialties .ab-mob-section-head h3 {
            font-size: 20px;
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
          .ab-mob-section-panel,
          .ab-mob-section-panel-inner,
          .ab-mob-section-chevron,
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
            padding: 24px 0 16px;
            color: #0f172a;
            font-family: Inter, system-ui, sans-serif;
          }

          .ab-mobile-about-sections {
            display: flex;
            flex-direction: column;
            gap: 0;
            margin-top: 20px;
          }

          .mcf-section .ab-mobile-about-sections {
            width: calc(100% + 32px);
            margin-inline: -16px;
          }

          .mcf-section .ab-mob-section-toggle {
            padding-inline: 16px;
          }

          .mcf-section .ab-mob-section-panel-inner {
            padding-inline: 16px;
          }

          .ab-about-header {
            display: flex;
            flex-wrap: wrap;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 28px;
          }

          .ab-about-person {
            display: flex;
            align-items: center;
            gap: 12px;
          }

          .ab-about-photo {
            width: 56px;
            height: 56px;
            border-radius: 50%;
            object-fit: cover;
          }

          .ab-about-name {
            margin: 0 0 4px;
            font-size: 17px;
            font-weight: 700;
          }

          .ab-about-school {
            margin: 0;
            color: #556070;
            font-size: 13px;
          }

          .ab-about-status {
            display: flex;
            align-items: center;
            gap: 8px;
            margin: 0;
            color: #475569;
            font-size: 13px;
            font-weight: 500;
          }

          .ab-about-status::before {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #059669;
            content: "";
          }

          .ab-about-label {
            display: flex;
            align-items: center;
            gap: 8px;
            margin: 0;
            color: #556070;
            font-size: 10.5px;
            font-weight: 800;
            letter-spacing: 0.12em;
            line-height: 1.2;
          }

          .ab-about-label::before {
            width: 16px;
            height: 1px;
            background: #556070;
            content: "";
          }

          .ab-about-title {
            max-width: 360px;
            margin: 16px 0 0;
            font-size: clamp(34px, 9vw, 40px);
            font-weight: 720;
            line-height: 1.08;
            letter-spacing: -0.045em;
          }

          .ab-about-text {
            max-width: 360px;
            margin: 14px 0 0;
            color: #475569;
            font-size: 16px;
            line-height: 1.48;
          }

          .ab-about-actions {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            width: 100%;
            max-width: 368px;
            gap: 10px;
            margin-top: 24px;
          }

          .ab-about-button {
            display: inline-flex;
            height: 48px;
            align-items: center;
            justify-content: center;
            gap: 7px;
            padding: 0 12px;
            border: 1px solid #cbd5e1;
            border-radius: 12px;
            color: #0f172a;
            font-size: 13px;
            font-weight: 600;
            text-decoration: none;
            white-space: nowrap;
          }

          .ab-about-button--primary {
            border-color: #0f172a;
            background: #0f172a;
            color: #fff;
          }

          .ab-about-copy {
            display: flex;
            height: 40px;
            align-items: center;
            gap: 8px;
            margin-top: 2px;
            padding: 0;
            border: 0;
            background: none;
            color: #556070;
            font: 500 13px Inter, system-ui, sans-serif;
            cursor: pointer;
          }

          .ab-about-copy:focus-visible,
          .ab-about-button:focus-visible {
            outline: 2px solid #0f172a;
            outline-offset: 3px;
          }

          .ab-about-meta {
            margin-top: 28px;
            padding-top: 20px;
            border-top: 1px solid #d5dde8;
          }

          .ab-about-stack {
            margin: 0 0 8px;
            font-size: 14px;
            font-weight: 600;
            line-height: 1.7;
          }

          .ab-about-days {
            margin: 0;
            color: #556070;
            font-size: 13px;
          }

          .ab-about-days strong {
            color: #0f172a;
          }
        }
      `}</style>

      {embedMode ? (
        <section className="ab-mobile-about" aria-label="About Sujith" ref={pageRef}>
          <header className="ab-about-header">
            <div className="ab-about-person">
              <img
                className="ab-about-photo"
                src="/profile_photo.webp"
                alt="Sujith Thota"
                width="56"
                height="56"
                loading="lazy"
                decoding="async"
              />
              <div>
                <p className="ab-about-name">Sujith Thota</p>
                <p className="ab-about-school">B.Tech CSE · VIT Vellore</p>
              </div>
            </div>
            <p className="ab-about-status">Open to roles</p>
          </header>

          <p className="ab-about-label">01.1 · DATA SCIENCE &amp; FULL STACK</p>
          <h1 className="ab-about-title">I build<br />intelligent products.</h1>
          <p className="ab-about-text">
            From applied machine learning to reliable APIs and polished mobile-first experiences, I turn complex ideas into useful products.
          </p>

          <div className="ab-about-actions">
            <a className="ab-about-button ab-about-button--primary" href={`mailto:${PORTFOLIO_EMAIL}`}>
              Let’s talk <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a
              className="ab-about-button"
              href="/resume.pdf"
              target="_blank"
              rel="noopener"
            >
              View resume
            </a>
          </div>

          <button className="ab-about-copy" type="button" onClick={handleCopyEmail}>
            <Copy size={15} aria-hidden="true" />
            <span aria-live="polite">{copiedEmail ? 'Email copied' : 'Copy email address'}</span>
          </button>

          <div className="ab-about-meta">
            <p className="ab-about-stack">Python · TensorFlow · React · FastAPI · SQL</p>
            <p className="ab-about-days"><strong>{daysCoding.toLocaleString()}+</strong> days coding</p>
          </div>
          <div className="ab-mobile-about-sections">
          <section className={`ab-mob-section${openAboutSections.snapshot ? ' is-open' : ''}`} aria-label="Profile statistics">
            <button
              type="button"
              className="ab-mob-section-toggle"
              aria-expanded={openAboutSections.snapshot}
              aria-controls="about-snapshot-panel"
              onClick={() => setOpenAboutSections((current) => ({ ...current, snapshot: !current.snapshot }))}
            >
              <span className="ab-mob-section-head">
                <span>
                  <p>01.2 · Snapshot</p>
                  <h3>At a glance</h3>
                </span>
                <span className="ab-mob-section-note">Experience · work · study</span>
                <span className="ab-mob-section-chevron" aria-hidden="true" />
              </span>
            </button>
            <div className="ab-mob-section-panel" id="about-snapshot-panel" aria-hidden={!openAboutSections.snapshot}>
              <div className="ab-mob-section-panel-inner">
            <div className="ab-mob-ledger">
              <div className="ab-mob-cell">
                <div className="ab-mob-stat-top">
                  <span className="ab-mob-stat-icon"><Clock size={15} aria-hidden="true" /></span>
                  <strong>{countYears.toFixed(1)}<small>yrs</small></strong>
                </div>
                <span>Engineering experience</span>
              </div>
              <div className="ab-mob-cell ab-mob-cell--green">
                <div className="ab-mob-stat-top">
                  <span className="ab-mob-stat-icon"><Folder size={15} aria-hidden="true" /></span>
                  <strong>{countProjects}<small>+</small></strong>
                </div>
                <span>Web &amp; AI projects</span>
              </div>
              <div className="ab-mob-cell">
                <div className="ab-mob-stat-top">
                  <span className="ab-mob-stat-icon"><Target size={15} aria-hidden="true" /></span>
                  <strong>{countDsa}<small>+</small></strong>
                </div>
                <span>DSA problems solved</span>
              </div>
              <div className="ab-mob-cell ab-mob-cell--green">
                <div className="ab-mob-stat-top">
                  <span className="ab-mob-stat-icon"><GraduationCap size={16} aria-hidden="true" /></span>
                  <strong>{countCgpa.toFixed(1)}</strong>
                </div>
                <span>Computer Science CGPA</span>
              </div>
            </div>
              </div>
            </div>
          </section>

          <section className={`ab-mob-section ab-mob-specialties${openAboutSections.specialties ? ' is-open' : ''}`} aria-label="Areas of expertise">
            <button
              type="button"
              className="ab-mob-section-toggle"
              aria-expanded={openAboutSections.specialties}
              aria-controls="about-specialties-panel"
              onClick={() => setOpenAboutSections((current) => ({ ...current, specialties: !current.specialties }))}
            >
              <span className="ab-mob-section-head">
                <span>
                  <p>01.3 · Specialties</p>
                  <h3>What I work on</h3>
                </span>
                <span className="ab-mob-section-chevron" aria-hidden="true" />
              </span>
            </button>
            <div className="ab-mob-section-panel" id="about-specialties-panel" aria-hidden={!openAboutSections.specialties}>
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
          </section>

          <section className={`ab-mob-section${openAboutSections.journey ? ' is-open' : ''}`} aria-label="Career timeline">
            <button
              type="button"
              className="ab-mob-section-toggle"
              aria-expanded={openAboutSections.journey}
              aria-controls="about-journey-panel"
              onClick={() => setOpenAboutSections((current) => ({ ...current, journey: !current.journey }))}
            >
              <span className="ab-mob-section-head">
                <span>
                  <p>01.4 · The journey</p>
                  <h3>Education &amp; milestones</h3>
                </span>
                <span className="ab-mob-section-chevron" aria-hidden="true" />
              </span>
            </button>
            <div className="ab-mob-section-panel" id="about-journey-panel" aria-hidden={!openAboutSections.journey}>
              <div className="ab-mob-section-panel-inner">
            <ol className="ab-mob-journey-strip" aria-label="Timeline overview">
              <li className="ab-mob-journey-stop">
                <span className="ab-mob-journey-dot" aria-hidden="true" />
                <time>2017–21</time>
                <span>Foundations</span>
              </li>
              <li className="ab-mob-journey-stop">
                <span className="ab-mob-journey-dot" aria-hidden="true" />
                <time>2021–25</time>
                <span>VIT Vellore</span>
              </li>
              <li className="ab-mob-journey-stop">
                <span className="ab-mob-journey-dot" aria-hidden="true" />
                <time>NOW</time>
                <span>AI &amp; product</span>
              </li>
            </ol>
            <div className="ab-mob-timeline">
              <button
                type="button"
                className="ab-mob-tl-toggle"
                aria-expanded={timelineExpanded}
                aria-controls="about-career-timeline"
                onClick={() => setTimelineExpanded((value) => !value)}
              >
                <span className="ab-mob-tl-icon"><Calendar size={16} aria-hidden="true" /></span>
                <span className="ab-mob-tl-copy">
                  <strong>{timelineExpanded ? 'Hide timeline' : 'Explore my journey'}</strong>
                  <span>Education, specialization &amp; what’s next</span>
                </span>
                <ChevronDown className="ab-mob-tl-chevron" size={17} aria-hidden="true" />
              </button>
              <div
                className={`ab-mob-timeline-content${timelineExpanded ? ' is-open' : ''}`}
                id="about-career-timeline"
                aria-hidden={!timelineExpanded}
              >
                <div className="ab-mob-timeline-panel">
                  <div className="ab-mob-milestones">
                    <article className="ab-mob-milestone">
                      <span className="ab-mob-milestone-index">01</span>
                      <div className="ab-mob-milestone-copy">
                        <time>2017 — 2021</time>
                        <strong>Built strong foundations</strong>
                        <p>Core study habits, problem solving, mathematics, and the first steps into software engineering.</p>
                      </div>
                    </article>
                    <article className="ab-mob-milestone ab-mob-milestone--green">
                      <span className="ab-mob-milestone-index">02</span>
                      <div className="ab-mob-milestone-copy">
                        <time>2021 — 2025</time>
                        <strong>Computer Science at VIT Vellore</strong>
                        <p>Specialized across data science, full-stack development, applied AI, and production-focused projects.</p>
                      </div>
                    </article>
                    <article className="ab-mob-milestone">
                      <span className="ab-mob-milestone-index">03</span>
                      <div className="ab-mob-milestone-copy">
                        <time>Now</time>
                        <strong>Turning ideas into useful products</strong>
                        <p>Building reliable AI systems and polished digital experiences while exploring impactful opportunities.</p>
                      </div>
                    </article>
                  </div>
                </div>
              </div>
            </div>
              </div>
            </div>
          </section>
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
