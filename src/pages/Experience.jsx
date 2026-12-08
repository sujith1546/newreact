import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import ScrollReveal from '../components/ui/ScrollReveal';
import { RollingText } from '../components/ui/RollingText';
import { 
  Briefcase, Loader2, Calendar, Send, FileText, 
  Clock, ArrowRight, Building2, ChevronLeft, ChevronRight, X
} from 'lucide-react';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import useRealtimeData from '../hooks/useRealtimeData';
import useBottomSheetBehavior from '../hooks/useBottomSheetBehavior';
import { SPRINGS, PRESS_TAP, useReducedMotion } from '../styles/motion';
import MobileScrollTimeline from '../components/mobile/MobileScrollTimeline';

export default function Experience({ onNavClick, embedMode = false }) {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth <= 900);
  const { data: experiences, loading } = useRealtimeData('experience', { orderColumn: 'display_order', ascending: true });
  const [selectedItem, setSelectedItem] = useState(null);
  const [activeExpIdx, setActiveExpIdx] = useState(0);
  const trackRef = useRef(null);
  const dsheetRef = useRef(null);
  const dragControls = useDragControls();
  const reduced = useReducedMotion();

  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: Boolean(selectedItem && isMobile),
    onClose: () => setSelectedItem(null),
    sheetRef: dsheetRef,
    sheetKey: `exp-${selectedItem?.id || 'sheet'}`,
  });

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleExpScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const { scrollLeft, offsetWidth } = track;
    const card = track.querySelector('.mexp-snap-card');
    const step = card ? card.offsetWidth + 12 : offsetWidth * 0.85;
    const idx = Math.round(scrollLeft / step);
    setActiveExpIdx(Math.min(Math.max(0, idx), (experiences?.length || 1) - 1));
  };

  const scrollToExp = (idx) => {
    const track = trackRef.current;
    if (!track) return;
    const cards = track.querySelectorAll('.mexp-snap-card');
    if (cards[idx]) {
      cards[idx].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
      setActiveExpIdx(idx);
    }
  };

  return (
    <ScrollReveal>
      <style>{`
        .exp-page {
          width: 100%;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          gap: 24px;
        }
        .exp-header h1 {
          font-size: 28px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0 0 5px;
        }
        .exp-header p {
          font-size: 13.5px;
          color: var(--text-secondary);
          margin: 0;
        }
        
        /* Desktop Empty State */
        .empty-state-card {
          width: 100%;
          box-sizing: border-box;
          background: var(--bg-secondary);
          border: 1px dashed #d1d5db;
          border-radius: 16px;
          padding: 60px 20px;
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          gap: 16px;
        }
        
        .empty-icon-wrap {
          width: 56px;
          height: 56px;
          border-radius: 50%;
          background: #f3f4f6;
          color: #9ca3af;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        
        .empty-title {
          font-size: 16px;
          font-weight: 600;
          color: var(--text-primary);
          margin: 0;
        }
        
        .empty-desc {
          font-size: 14px;
          color: var(--text-secondary);
          max-width: 550px;
          line-height: 1.6;
          margin: 0;
        }

        [data-theme="dark"] .empty-state-card {
          border-color: #374151;
        }
        [data-theme="dark"] .empty-icon-wrap {
          background: #374151;
          color: #6b7280;
        }

        /* Timeline Styles (Desktop Default) */
        .timeline {
          position: relative;
          padding-left: 24px;
          margin-top: 10px;
        }
        .timeline::before {
          content: '';
          position: absolute;
          top: 0; left: 6px; bottom: 0;
          width: 2px;
          background: var(--border-color);
          border-radius: 2px;
        }
        .timeline-item {
          position: relative;
          margin-bottom: 32px;
        }
        .timeline-item:last-child {
          margin-bottom: 0;
        }
        .timeline-dot {
          position: absolute;
          top: 4px; left: -23px;
          width: 10px; height: 10px;
          border-radius: 50%;
          background: var(--primary-blue);
          border: 2px solid var(--bg-primary);
          box-sizing: content-box;
        }
        .timeline-content {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 16px;
          padding: 20px;
        }
        .timeline-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          margin-bottom: 12px;
          flex-wrap: wrap;
          gap: 8px;
        }
        .timeline-title h3 {
          margin: 0 0 4px;
          font-size: 18px;
          font-weight: 700;
          color: var(--text-primary);
        }
        .timeline-title p {
          margin: 0;
          font-size: 14px;
          font-weight: 500;
          color: var(--text-secondary);
        }
        .timeline-date {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 12px;
          font-weight: 600;
          color: var(--text-muted);
          background: var(--bg-primary);
          padding: 4px 10px;
          border-radius: 20px;
          border: 1px solid var(--border-color);
        }
        .timeline-bullets {
          margin: 0; padding-left: 18px;
          color: var(--text-secondary);
          font-size: 14px;
          line-height: 1.6;
        }
        .timeline-bullets li {
          margin-bottom: 6px;
        }
        .timeline-bullets li:last-child {
          margin-bottom: 0;
        }

        /* ========================================================
           ========== MOBILE REDESIGNED SEEKING CARD & TRACK ======
           ======================================================== */
        @media (max-width: 900px) {
          .exp-page {
            height: 100%;
            overflow-y: auto;
            gap: 10px;
            box-sizing: border-box;
            padding: 4px 0 20px;
            -ms-overflow-style: none;
            scrollbar-width: none;
          }
          .exp-page::-webkit-scrollbar { display: none; }
          .exp-header { display: none !important; }

          /* ── Modern Mobile Header ── */
          .exp-mobile-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 2px 2px 10px;
            gap: 8px;
          }

          .exp-mobile-title-wrap {
            display: flex;
            align-items: center;
            gap: 8px;
          }

          .exp-mobile-icon-box {
            width: 28px;
            height: 28px;
            border-radius: 8px;
            background: rgba(59, 130, 246, 0.12);
            border: 1.2px solid rgba(59, 130, 246, 0.25);
            display: flex;
            align-items: center;
            justify-content: center;
            flex-shrink: 0;
            color: var(--primary-blue, #3B82F6);
          }

          .exp-mobile-heading {
            font-size: 14px;
            font-weight: 700;
            color: var(--text-primary);
            margin: 0;
            line-height: 1.2;
            letter-spacing: -0.01em;
          }

          .exp-mobile-sub {
            font-size: 10px;
            color: var(--text-muted);
            margin: 1px 0 0;
            line-height: 1.2;
          }

          .exp-mobile-status-pill {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(16, 185, 129, 0.1);
            border: 1.2px solid rgba(16, 185, 129, 0.3);
            color: #10b981;
            font-size: 9.5px;
            font-weight: 700;
            padding: 3px 9px;
            border-radius: 20px;
            letter-spacing: 0.02em;
            white-space: nowrap;
          }

          .exp-status-dot {
            width: 5px;
            height: 5px;
            border-radius: 50%;
            background: #10b981;
            box-shadow: 0 0 8px #10b981;
            animation: expPulse 2s infinite ease-in-out;
          }

          @keyframes expPulse {
            0%, 100% { transform: scale(1); opacity: 1; }
            50% { transform: scale(1.5); opacity: 0.45; }
          }

          /* ── Dedicated Mobile Seeking Opportunities Card ── */
          .exp-mob-seeking-wrap {
            display: flex;
            flex-direction: column;
            width: 100%;
            padding: 6px 0;
            box-sizing: border-box;
          }

          .exp-mob-seeking-card {
            background: var(--bg-secondary, #FFFFFF);
            border: 1.5px solid var(--border-color, #CBD5E1);
            border-radius: 20px;
            padding: 26px 18px 22px;
            position: relative;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            gap: 12px;
            box-shadow: 0 4px 18px rgba(0, 0, 0, 0.03);
            box-sizing: border-box;
          }

          [data-theme="dark"] .exp-mob-seeking-card {
            background: var(--bg-secondary, #161B22);
            border-color: rgba(255, 255, 255, 0.14);
            box-shadow: 0 6px 24px rgba(0, 0, 0, 0.32);
          }

          .exp-seeking-glow {
            position: absolute;
            top: -40px;
            left: 50%;
            transform: translateX(-50%);
            width: 180px;
            height: 180px;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(59, 130, 246, 0.12), transparent 70%);
            pointer-events: none;
          }

          .exp-seeking-icon-wrap {
            width: 52px;
            height: 52px;
            border-radius: 16px;
            background: rgba(59, 130, 246, 0.1);
            border: 1.5px solid rgba(59, 130, 246, 0.25);
            color: var(--primary-blue, #3B82F6);
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            z-index: 1;
          }

          .exp-seeking-badge {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            background: rgba(16, 185, 129, 0.09);
            border: 1.2px solid rgba(16, 185, 129, 0.28);
            border-radius: 16px;
            padding: 3px 10px;
            font-size: 9.5px;
            font-weight: 700;
            color: #10b981;
            letter-spacing: 0.02em;
          }

          .exp-seeking-title {
            font-size: 17px;
            font-weight: 800;
            color: var(--text-primary);
            letter-spacing: -0.02em;
            margin: 0;
            line-height: 1.25;
          }

          .exp-seeking-desc {
            font-size: 11.5px;
            color: var(--text-secondary);
            line-height: 1.6;
            margin: 0;
            max-width: 320px;
          }

          .exp-sla-bar {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            font-size: 9.5px;
            color: var(--text-muted);
            font-weight: 600;
            padding-top: 2px;
          }

          .exp-mob-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 8px;
            width: 100%;
            margin-top: 4px;
          }

          .exp-mob-action-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            padding: 10px 12px;
            border-radius: 12px;
            font-size: 11.5px;
            font-weight: 700;
            cursor: pointer;
            border: 1px solid;
            transition: transform 0.15s ease;
            -webkit-tap-highlight-color: transparent;
          }

          .exp-mob-action-btn:active {
            transform: scale(0.96);
          }

          .exp-mob-action-btn--primary {
            background: rgba(59, 130, 246, 0.12);
            border-color: rgba(59, 130, 246, 0.3);
            color: var(--primary-blue, #3B82F6);
          }

          .exp-mob-action-btn--secondary {
            background: rgba(16, 185, 129, 0.12);
            border-color: rgba(16, 185, 129, 0.3);
            color: #10b981;
          }

          /* ── Open mobile career overview ── */
          .exp-open-head {
            display: flex;
            align-items: flex-start;
            gap: 14px;
            margin-bottom: 12px;
          }

          .exp-open-number {
            flex: 0 0 auto;
            color: transparent;
            font: 800 56px/0.9 var(--font-display, Inter, sans-serif);
            letter-spacing: -0.04em;
            -webkit-text-stroke: 1.5px var(--mob-line-strong, #cbd5e1);
          }

          .exp-open-head h1 {
            margin: 0;
            color: var(--mob-ink, #0f172a);
            font: 800 26px/1.15 var(--font-display, Inter, sans-serif);
            letter-spacing: -0.02em;
          }

          .exp-open-head p {
            margin: 4px 0 0;
            color: var(--mob-ink-2, #475569);
            font-size: 13px;
            line-height: 1.4;
          }

          .exp-open-status {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            padding: 14px 0;
            border-top: 1px solid var(--mob-line, rgba(15, 23, 42, 0.1));
            border-bottom: 1px solid var(--mob-line, rgba(15, 23, 42, 0.1));
          }

          .exp-open-status-label {
            color: var(--mob-ink-2, #475569);
            font-size: 11px;
            font-weight: 600;
            letter-spacing: 0.08em;
          }

          .exp-open-live {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            color: var(--accent-secondary, #059669);
            font-size: 13px;
            font-weight: 600;
            white-space: nowrap;
          }

          .exp-open-dot {
            position: relative;
            width: 9px;
            height: 9px;
            flex: 0 0 auto;
            border-radius: 50%;
            background: var(--accent-secondary, #059669);
          }

          .exp-open-dot::after {
            position: absolute;
            inset: 0;
            border-radius: inherit;
            background: inherit;
            content: "";
            animation: exp-open-ping 2s ease-out infinite;
          }

          @keyframes exp-open-ping {
            to { transform: scale(2.8); opacity: 0; }
          }

          .exp-open-content {
            --exp-open-bg: var(--mob-surface-1, #ffffff);
            display: flex;
            width: 100%;
            max-width: 560px;
            flex-direction: column;
            margin: 0 auto;
          }

          .mcf-section--paper .exp-open-content {
            --exp-open-bg: var(--mob-band-paper, #f3f6fb);
          }

          .exp-open-statement {
            padding: 22px 0 8px;
          }

          .exp-open-kicker {
            margin-bottom: 12px;
            color: var(--accent-primary, #2563eb);
            font-size: 13px;
            font-weight: 600;
          }

          .exp-open-statement h2 {
            margin: 0;
            color: var(--mob-ink, #0f172a);
            font-size: clamp(20px, 5.6vw, 23px);
            font-weight: 800;
            letter-spacing: -0.028em;
            line-height: 1.12;
            text-wrap: balance;
          }

          .exp-open-statement h2 em {
            background: linear-gradient(
              transparent 62%,
              color-mix(in srgb, var(--accent-secondary, #10b981) 28%, transparent) 0
            );
            font-style: normal;
          }

          .exp-open-statement > p {
            max-width: none;
            margin: 10px 0 0;
            color: var(--mob-ink-2, #475569);
            font-size: 11.5px;
            line-height: 1.55;
          }

          .exp-open-timeline {
            position: relative;
            margin: 24px 0 8px;
            padding-left: 24px;
          }

          .exp-open-item {
            position: relative;
            display: flex;
            flex-direction: column;
            gap: 2px;
            padding: 0 0 14px;
          }

          .exp-open-item:not(:last-child)::after {
            position: absolute;
            top: 10px;
            bottom: -10px;
            left: -19px;
            z-index: 0;
            width: 2px;
            background: repeating-linear-gradient(
              to bottom,
              var(--mob-line-strong, #cbd5e1) 0 4px,
              transparent 4px 8px
            );
            content: "";
          }

          .exp-open-item:last-child {
            padding-bottom: 0;
          }

          .exp-open-item::before {
            position: absolute;
            top: 4px;
            left: -24px;
            z-index: 1;
            width: 12px;
            height: 12px;
            border: 2px solid var(--mob-line-strong, #cbd5e1);
            border-radius: 50%;
            background: var(--exp-open-bg, var(--mob-surface-1, #ffffff));
            box-sizing: border-box;
            content: "";
          }

          .exp-open-item.is-now::before {
            border-color: var(--accent-secondary, #10b981);
            background: var(--accent-secondary, #10b981);
          }

          .exp-open-item strong {
            color: var(--mob-ink, #0f172a);
            font-size: 13.5px;
            font-weight: 700;
          }

          .exp-open-item span {
            color: var(--mob-ink-2, #475569);
            font-size: 11.5px;
            line-height: 1.4;
          }

          .exp-open-actions {
            display: flex;
            align-items: center;
            gap: 18px;
            flex-wrap: wrap;
            margin-top: 20px;
          }

          .exp-open-button {
            display: inline-flex;
            min-height: 42px;
            align-items: center;
            justify-content: center;
            gap: 8px;
            padding: 0 18px;
            border: 0;
            border-radius: 999px;
            background: var(--mob-ink, #0f172a);
            color: var(--mob-surface-1, #ffffff);
            font: 700 12.5px/1 var(--font-sans, Inter, sans-serif);
            cursor: pointer;
            transition: transform 0.2s ease, box-shadow 0.2s ease;
            -webkit-tap-highlight-color: transparent;
          }

          .exp-open-button:hover {
            transform: translateY(-2px);
            box-shadow: var(--elev-2, 0 8px 24px rgba(15, 23, 42, 0.16));
          }

          .exp-open-button-arrow {
            transition: transform 0.2s ease;
          }

          .exp-open-button:hover .exp-open-button-arrow {
            transform: translateX(4px);
          }

          .exp-open-resume {
            padding: 0 0 2px;
            border: 0;
            border-bottom: 2px solid var(--accent-secondary, #10b981);
            background: transparent;
            color: var(--mob-ink, #0f172a);
            font: 600 12.5px/1.3 var(--font-sans, Inter, sans-serif);
            cursor: pointer;
            -webkit-tap-highlight-color: transparent;
          }

          .exp-open-resume:hover {
            color: var(--accent-secondary, #059669);
          }

          .exp-open-sla {
            display: flex;
            align-items: center;
            gap: 6px;
            margin-top: 16px;
            color: var(--mob-ink-2, #475569);
            font-size: 11.5px;
          }

          .exp-open-sla svg {
            flex: 0 0 auto;
            color: var(--accent-secondary, #059669);
          }

          @media (prefers-reduced-motion: reduce) {
            .exp-open-dot::after { animation: none; }
            .exp-open-button,
            .exp-open-button-arrow { transition: none; }
          }

          /* ── Experience Snap Track (When Records Exist) ── */
          .exp-mobile-carousel-section {
            display: flex;
            flex-direction: column;
            width: 100%;
            gap: 8px;
          }

          .exp-mobile-track-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 0 2px;
          }

          .exp-mobile-counter {
            font-size: 10px;
            font-weight: 700;
            color: var(--text-muted);
            background: var(--bg-secondary);
            border: 1px solid var(--border-color);
            padding: 2px 8px;
            border-radius: 20px;
          }

          .exp-mobile-nav-btns {
            display: flex;
            align-items: center;
            gap: 6px;
          }

          .exp-nav-btn {
            width: 28px;
            height: 28px;
            border-radius: 8px;
            border: 1px solid var(--border-color);
            background: var(--bg-secondary);
            color: var(--text-primary);
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            padding: 0;
            transition: transform 0.15s ease;
          }

          .exp-nav-btn:active:not(:disabled) {
            transform: scale(0.92);
          }

          .exp-nav-btn:disabled {
            opacity: 0.35;
            cursor: not-allowed;
          }

          .exp-mobile-track {
            display: flex;
            gap: 12px;
            overflow-x: auto;
            scroll-snap-type: x mandatory;
            scroll-padding-left: 2px;
            margin: 0;
            padding: 4px 2px 14px;
            -webkit-overflow-scrolling: touch;
            -ms-overflow-style: none;
            scrollbar-width: none;
          }

          .exp-mobile-track::-webkit-scrollbar { display: none; }
          .exp-mobile-track::after { content: ''; flex: 0 0 4px; }

          .mexp-snap-card {
            flex: 0 0 85%;
            min-width: 85%;
            max-width: 85%;
            scroll-snap-align: start;
            box-sizing: border-box;
            background: var(--bg-secondary, #FFFFFF);
            border: 1.5px solid var(--border-color, #CBD5E1);
            border-radius: 16px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
            padding: 14px 15px;
            display: flex;
            flex-direction: column;
            cursor: pointer;
            transition: transform 0.15s ease;
            -webkit-tap-highlight-color: transparent;
          }

          .mexp-snap-card:active {
            transform: scale(0.985);
          }

          [data-theme="dark"] .mexp-snap-card {
            background: var(--bg-secondary, #161B22);
            border-color: rgba(255, 255, 255, 0.14);
            box-shadow: 0 4px 18px rgba(0, 0, 0, 0.28);
          }

          .mexp-snap-top {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 8px;
            gap: 6px;
          }

          .mexp-company-badge {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            border-radius: 12px;
            padding: 2.5px 8px;
            background: rgba(59, 130, 246, 0.08);
            border: 1.2px solid rgba(59, 130, 246, 0.25);
            color: var(--primary-blue, #3B82F6);
            font-size: 9.5px;
            font-weight: 700;
          }

          .mexp-tenure-pill {
            display: inline-flex;
            align-items: center;
            gap: 4px;
            font-size: 9.5px;
            color: var(--text-muted);
            font-weight: 600;
          }

          .mexp-snap-role {
            font-size: 14.5px;
            font-weight: 700;
            color: var(--text-primary);
            margin: 0 0 4px;
            line-height: 1.25;
            letter-spacing: -0.015em;
          }

          .mexp-snap-company {
            font-size: 10.5px;
            font-weight: 600;
            color: var(--text-secondary);
            margin: 0 0 8px;
          }

          .mexp-snap-bullets {
            margin: 0 0 10px;
            padding-left: 14px;
            font-size: 10px;
            color: var(--text-secondary);
            line-height: 1.45;
          }

          .mexp-snap-footer {
            margin-top: auto;
            padding-top: 8px;
            border-top: 1px solid var(--border-color);
            display: flex;
            align-items: center;
            justify-content: space-between;
          }

          .mexp-view-link {
            font-size: 10.5px;
            font-weight: 700;
            color: var(--primary-blue, #3B82F6);
            display: inline-flex;
            align-items: center;
            gap: 4px;
          }

          /* ── Bottom Sheet Drawer ── */
          .dsheet-backdrop {
            position: fixed; inset: 0;
            background: rgba(0, 0, 0, 0.55);
            backdrop-filter: blur(4px);
            -webkit-backdrop-filter: blur(4px);
            z-index: 9998;
          }

          .dsheet {
            position: fixed; bottom: 0; left: 0; right: 0;
            background: var(--bg-primary);
            border-top-left-radius: 20px;
            border-top-right-radius: 20px;
            border-top: 1.5px solid var(--border-color);
            max-height: 85vh;
            display: flex; flex-direction: column;
            z-index: 9999;
            box-shadow: 0 -8px 32px rgba(0,0,0,0.3);
            overflow: hidden;
          }

          [data-theme="dark"] .dsheet {
            background: #11151c;
            border-color: rgba(255,255,255,0.12);
          }

          .dsheet-handle {
            width: 36px; height: 4px;
            border-radius: 2px;
            background: var(--border-color);
            margin: 8px auto 4px;
            flex-shrink: 0;
          }

          .dsheet-header {
            display: flex; align-items: flex-start; justify-content: space-between;
            padding: 10px 16px 12px;
            border-bottom: 1px solid var(--border-color);
            gap: 10px;
          }

          .dsheet-title h3 {
            font-size: 15px; font-weight: 800; color: var(--text-primary);
            margin: 0 0 2px; line-height: 1.25;
          }

          .dsheet-title p {
            font-size: 11px; color: var(--text-secondary); margin: 0;
          }

          .dsheet-close {
            width: 28px; height: 28px; border-radius: 8px;
            border: 1px solid var(--border-color); background: var(--bg-secondary);
            color: var(--text-secondary); display: flex; align-items: center; justify-content: center;
            cursor: pointer; padding: 0; flex-shrink: 0;
          }

          .dsheet-body {
            padding: 14px 16px 24px;
            overflow-y: auto;
            display: flex; flex-direction: column; gap: 12px;
          }

          .dsheet-section-title {
            font-size: 10px; font-weight: 800; text-transform: uppercase;
            letter-spacing: 0.06em; color: var(--text-muted); margin: 0 0 6px;
          }

          .dsheet-bullets {
            margin: 0; padding-left: 16px;
            font-size: 11px; color: var(--text-secondary); line-height: 1.6;
          }

          .dsheet-bullets li {
            margin-bottom: 6px;
          }
        }
      `}</style>
      <style>{`
        /* ── RollingText styles (Experience) ── */
        .rolling-text-root {
          display: inline-block;
          max-width: 100%;
          text-align: left;
          font-size: clamp(20px, 3vw, 32px);
          font-weight: 800;
          letter-spacing: -0.04em;
          line-height: 1;
          text-transform: uppercase;
          --rolling-accent: var(--primary-blue, #007bff);
        }
      `}</style>
      
      <div className="exp-page">
        {/* Desktop Header */}
        {!isMobile && (
          <div className="exp-header" style={{ marginBottom: '8px' }}>
            <RollingText text="EXPERIENCE" speed={0.06} duration={3} />
            <p style={{ marginTop: '8px' }}>My professional journey &amp; career timeline</p>
          </div>
        )}

        {/* Standalone mobile header; the continuous feed supplies its own section header. */}
        {isMobile && !embedMode && (
          <div className="exp-open-head">
            <span className="exp-open-number" aria-hidden="true">05</span>
            <div>
              <h1>Experience</h1>
              <p>Professional background, internships, and project roles</p>
            </div>
          </div>
        )}

        {/* The section title is supplied by MobileSectionHeader in the continuous feed. */}
        {isMobile && (
          <div className="exp-open-status">
            <span className="exp-open-status-label">WORK &amp; EXPERIENCE</span>
            <span className="exp-open-live">
              <span className="exp-open-dot" />
              Available
            </span>
          </div>
        )}

        {loading ? (
          isMobile ? (
            <div className="mcf-timeline-skel" aria-busy="true" aria-label="Loading experience timeline">
              <div className="mcf-timeline-skel-card">
                <div className="mcf-shimmer-line" style={{ width: '38%', height: 12 }} />
                <div className="mcf-shimmer-line" style={{ width: '72%', height: 18 }} />
                <div className="mcf-shimmer-line" style={{ width: '90%', height: 12 }} />
              </div>
              <div className="mcf-timeline-skel-card">
                <div className="mcf-shimmer-line" style={{ width: '34%', height: 12 }} />
                <div className="mcf-shimmer-line" style={{ width: '66%', height: 18 }} />
                <div className="mcf-shimmer-line" style={{ width: '84%', height: 12 }} />
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '60px' }}>
              <Loader2 className="spin" size={32} color="var(--primary-blue)" />
            </div>
          )
        ) : (!experiences || experiences.length === 0) ? (
          isMobile ? (
            /* ── Open mobile career overview ── */
            <div className="exp-open-content">
              <motion.div
                className="exp-open-statement"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: reduced ? 0.01 : 0.3 }}
              >
                <div className="exp-open-kicker">Fresher · Open to roles</div>
                <h2>Seeking <em>opportunities.</em></h2>
                <p>
                  I&apos;m building my technical foundation through personal projects and continuous
                  learning, and looking for a real-world environment to apply my skills.
                </p>

                <div className="exp-open-timeline" role="list" aria-label="Current career status">
                  <div className="exp-open-item is-now" role="listitem">
                    <strong>Now</strong>
                    <span>Open to full-time and internship roles</span>
                  </div>
                  <div className="exp-open-item" role="listitem">
                    <strong>Ongoing</strong>
                    <span>Personal projects and continuous learning</span>
                  </div>
                </div>

                <div className="exp-open-actions">
                  <motion.button
                    type="button"
                    whileTap={reduced ? undefined : PRESS_TAP}
                    className="exp-open-button"
                    onClick={() => {
                      if (onNavClick) onNavClick('contact');
                      else window.dispatchEvent(new CustomEvent('navigate-section', { detail: { section: 'contact' } }));
                    }}
                  >
                    Get in touch
                    <ArrowRight size={16} className="exp-open-button-arrow" aria-hidden="true" />
                  </motion.button>
                  <motion.button
                    type="button"
                    whileTap={reduced ? undefined : PRESS_TAP}
                    className="exp-open-resume"
                    onClick={() => window.dispatchEvent(new CustomEvent('open-resume'))}
                  >
                    View resume
                  </motion.button>
                </div>

                <div className="exp-open-sla">
                  <Clock size={14} aria-hidden="true" />
                  <span>Replies within 24 hours</span>
                </div>
              </motion.div>
            </div>
          ) : (
            /* Desktop Empty State */
            <div className="empty-state-card">
              <div className="empty-icon-wrap">
                <Briefcase size={24} />
              </div>
              <h2 className="empty-title">Seeking Opportunities</h2>
              <p className="empty-desc">
                I am currently a fresher, eagerly building my technical foundation through personal projects and continuous learning. I am actively looking for opportunities to apply my skills in a real-world environment.
              </p>
            </div>
          )
        ) : (
          isMobile ? (
            /* ── MOBILE SCROLL-DRAWN VERTICAL TIMELINE ── */
            <MobileScrollTimeline
              items={experiences.map((exp, idx) => {
                let bullets = [];
                try {
                  bullets = Array.isArray(exp.description_bullets)
                    ? exp.description_bullets
                    : (typeof exp.description_bullets === 'string' ? JSON.parse(exp.description_bullets) : []);
                } catch {
                  bullets = [];
                }
                return {
                  id: String(exp.id || idx),
                  badge: exp.company,
                  title: exp.role,
                  subtitle: exp.is_education ? `${exp.company} · Academic` : exp.company,
                  period: `${exp.start_date} – ${exp.end_date || 'Present'}`,
                  summary: bullets?.[0] || 'Engineering deliverables and systems work.',
                  chips: bullets?.slice(1, 3) || [],
                  accent: exp.is_education ? '#10b981' : '#2563eb',
                  actionLabel: 'Inspect role',
                  raw: exp,
                };
              })}
              onSelect={(item) => setSelectedItem(item.raw)}
              renderBadgeIcon={() => <Building2 size={10} />}
            />
          ) : (
            /* Desktop Timeline */
            <div className="timeline">
              {experiences.map((exp) => (
                <div key={exp.id} className="timeline-item">
                  <div className="timeline-dot" />
                  <div className="timeline-content">
                    <div className="timeline-header">
                      <div className="timeline-title">
                        <h3>{exp.role}</h3>
                        <p>{exp.company} {exp.is_education ? '(Education)' : ''}</p>
                      </div>
                      <div className="timeline-date">
                        <Calendar size={14} />
                        {exp.start_date} — {exp.end_date || 'Present'}
                      </div>
                    </div>
                    {(() => {
                      let bullets = [];
                      try {
                        bullets = Array.isArray(exp.description_bullets)
                          ? exp.description_bullets
                          : (typeof exp.description_bullets === 'string' ? JSON.parse(exp.description_bullets) : []);
                      } catch {
                        bullets = [];
                      }
                      return bullets && bullets.length > 0 ? (
                        <ul className="timeline-bullets">
                          {bullets.map((bullet, i) => (
                            <li key={i}>{bullet}</li>
                          ))}
                        </ul>
                      ) : null;
                    })()}
                  </div>
                </div>
              ))}
            </div>
          )
        )}
      </div>

      {/* ── DETAIL BOTTOM SHEET (Mobile, When records exist) ── */}
      {typeof document !== 'undefined' && createPortal(
        <AnimatePresence>
          {selectedItem && (
            <div style={{ position: 'relative', zIndex: 9999 }}>
              <motion.div
                className="dsheet-backdrop"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduced ? 0.1 : 0.2 }}
                style={reduced ? undefined : { opacity: backdropOpacity }}
                onClick={() => setSelectedItem(null)}
              />
              <motion.div
                ref={dsheetRef}
                tabIndex={-1}
                role="dialog"
                aria-modal="true"
                aria-label={selectedItem.role || selectedItem.title}
                className="dsheet"
                initial={reduced ? { opacity: 0 } : { y: '100%' }}
                animate={reduced ? { opacity: 1 } : { y: 0 }}
                exit={reduced ? { opacity: 0 } : { y: '100%' }}
                transition={reduced ? { duration: 0.12 } : SPRINGS.snappy}
                drag={reduced ? false : 'y'}
                dragControls={dragControls}
                dragListener={false}
                dragConstraints={{ top: 0, bottom: 0 }}
                dragElastic={{ top: 0.05, bottom: 0.42 }}
                onDragEnd={handleDragEnd}
                style={reduced ? undefined : { y: dragY }}
              >
                <div
                  onPointerDown={(e) => {
                    if (!reduced) dragControls.start(e);
                  }}
                  style={{ touchAction: 'none', cursor: 'grab' }}
                >
                  <div className="dsheet-handle" />
                </div>

                <div
                  className="dsheet-header"
                  onPointerDown={(e) => {
                    if (!e.target.closest('button') && !reduced) dragControls.start(e);
                  }}
                >
                  <div className="dsheet-title">
                    <h3>{selectedItem.role || selectedItem.title}</h3>
                    <p>{selectedItem.company || 'Experience Record'}</p>
                  </div>
                  <button className="dsheet-close" onClick={() => setSelectedItem(null)} aria-label="Close details">
                    <X size={15} />
                  </button>
                </div>

                <div className="dsheet-body">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 11, color: 'var(--text-muted)' }}>
                    <Calendar size={12} />
                    <span>{selectedItem.start_date} – {selectedItem.end_date || 'Present'}</span>
                    {selectedItem.is_education && <span style={{ color: 'var(--primary-blue)' }}>(Academic Role)</span>}
                  </div>

                  <div>
                    <h4 className="dsheet-section-title">Deliverables &amp; Achievements</h4>
                    {(() => {
                      let bullets = [];
                      try {
                        bullets = Array.isArray(selectedItem.description_bullets)
                          ? selectedItem.description_bullets
                          : (typeof selectedItem.description_bullets === 'string' ? JSON.parse(selectedItem.description_bullets) : []);
                      } catch {
                        bullets = [];
                      }
                      return bullets && bullets.length > 0 ? (
                        <ul className="dsheet-bullets">
                          {bullets.map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                        </ul>
                      ) : (
                        <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                          Verified technical experience entry.
                        </p>
                      );
                    })()}
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </ScrollReveal>
  );
}
