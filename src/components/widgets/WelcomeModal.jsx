import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { X } from "lucide-react";
import { FaEnvelope, FaLinkedin, FaInstagram } from "react-icons/fa";
import { acquireBodyScrollLock } from "../../lib/bodyScrollLock";

const DESKTOP_TIPS = [
  "Double-click my profile photo to view it large.",
  "Try asking the Atom AI chatbot in the bottom right!",
  "Press Cmd+K or click the ⌘K pill to open Command Search.",
  "Hit the moon icon up top to switch to dark mode.",
];

const MOBILE_TIPS = [
  "Tap the Atom AI chatbot in the bottom corner to ask anything!",
  "Tap 'View projects' below to explore featured builds.",
  "Use the theme toggle up top for dark/light mode.",
  "Tap any project card for live demos and tech stack details.",
];

const LOADING_PHRASES = [
  "Loading portfolio...",
  "Initializing RAG AI...",
  "Fetching projects...",
  "Welcome visitor!"
];

const SOCIAL_LINKS = [
  { label: "Email", href: "mailto:sujithreddy1546@gmail.com", icon: "mail" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/thota-sujith-reddy-88a650275/", icon: "linkedin" },
  { label: "Instagram", href: "https://www.instagram.com/sujith_1546/", icon: "instagram" },
];

const SHORTCUTS_HINT = "Esc to close • Enter to view projects";

function emitWelcomeClosed() {
  if (typeof window === "undefined") return;
  window.__welcomeClosed = true;
  window.dispatchEvent(new CustomEvent("welcome-modal-closed"));
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "GOOD MORNING";
  if (hour < 17) return "GOOD AFTERNOON";
  return "GOOD EVENING";
}

function useVisitInfo() {
  const [visitCount, setVisitCount] = useState(1);
  const [isFirstVisit, setIsFirstVisit] = useState(true);

  useEffect(() => {
    const key = "portfolio_visit_count";
    const prev = parseInt(localStorage.getItem(key) || "0", 10);
    const next = prev + 1;
    localStorage.setItem(key, String(next));
    setVisitCount(next);
    setIsFirstVisit(prev === 0);
  }, []);

  return { visitCount, isFirstVisit };
}

export default function WelcomeModal({ onNavClick }) {
  const [isOpen, setIsOpen] = useState(false);
  const [dontShowAgain, setDontShowAgain] = useState(false);
  const [typed, setTyped] = useState("");
  const [phraseIndex, setPhraseIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [tipIndex, setTipIndex] = useState(0);
  const [tipsPaused, setTipsPaused] = useState(false);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 900);
  const [welcomeTheme, setWelcomeTheme] = useState(() =>
    typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark'
      ? 'dark'
      : 'light'
  );
  const [initialWelcomeSrc] = useState(() => {
    const t =
      typeof document !== 'undefined' && document.documentElement.getAttribute('data-theme') === 'dark'
        ? 'dark'
        : 'light';
    return `/welcome.html?embed&hold&theme=${encodeURIComponent(t)}`;
  });
  const cardRef = useRef(null);
  const iframeRef = useRef(null);
  const hasClosedRef = useRef(false);
  const startedIframeRef = useRef(false);
  const onNavClickRef = useRef(onNavClick);
  onNavClickRef.current = onNavClick;
  const { visitCount, isFirstVisit } = useVisitInfo();
  const location = useLocation();

  const postToWelcome = useCallback((msg) => {
    try {
      iframeRef.current?.contentWindow?.postMessage(msg, window.location.origin);
    } catch {
      // Ignore cross-origin / detached frame errors
    }
  }, []);

  const releaseWelcomeAnim = useCallback(() => {
    if (startedIframeRef.current) return;
    startedIframeRef.current = true;
    postToWelcome({ type: 'welcome-start' });
  }, [postToWelcome]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return undefined;
    const syncTheme = () => {
      const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      setWelcomeTheme(next);
      postToWelcome({ type: 'welcome-theme', theme: next });
    };
    const obs = new MutationObserver(syncTheme);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => obs.disconnect();
  }, [postToWelcome]);

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const activeTips = isMobile ? MOBILE_TIPS : DESKTOP_TIPS;
  const shortcutHint = isMobile ? "Tap anywhere outside to close" : "Esc to close • Enter to view projects";

  useEffect(() => {
    if (hasClosedRef.current) return undefined;
    if (typeof window !== "undefined" && window.__skipWelcomeOnce) {
      emitWelcomeClosed();
      return undefined;
    }
    try {
      const dismissed = localStorage.getItem("welcome_dismissed_forever");
      if (dismissed === "true" || dismissed === "1") {
        emitWelcomeClosed();
        return undefined;
      }
    } catch {
      // Ignore storage access errors
    }
    // Desktop triggers only on Home ('/' or '/home'); mobile renders all sections
    // inside one continuous feed whose URL updates to /education, /skills, etc.
    if (
      !isMobile &&
      location.pathname !== '/' &&
      location.pathname !== '' &&
      location.pathname !== '/home'
    ) {
      emitWelcomeClosed();
      return undefined;
    }

    const preloaderEl = typeof document !== 'undefined' ? document.getElementById('preloader') : null;
    if (isMobile) {
      // Mount mobile iframe IMMEDIATELY behind #preloader (z-index: 999998 < 999999)
      // so it finishes parsing & painting before #preloader starts fading out.
      setIsOpen(true);
      if (!preloaderEl || window.__preloaderDone || window.__preloaderFading) {
        releaseWelcomeAnim();
        return undefined;
      }
      const onPreloaderFading = () => releaseWelcomeAnim();
      window.addEventListener('preloader-fading', onPreloaderFading, { once: true });
      window.addEventListener('preloader-closed', onPreloaderFading, { once: true });
      const fallback = setTimeout(onPreloaderFading, 9500);
      return () => {
        window.removeEventListener('preloader-fading', onPreloaderFading);
        window.removeEventListener('preloader-closed', onPreloaderFading);
        clearTimeout(fallback);
      };
    }

    if (!preloaderEl || window.__preloaderDone) {
      setIsOpen(true);
      return undefined;
    }

    // Desktop waits until #preloader finishes fading out and removes itself before opening WelcomeModal
    let opened = false;
    const onPreloaderClosed = () => {
      if (opened || hasClosedRef.current) return;
      opened = true;
      setIsOpen(true);
    };
    window.addEventListener('preloader-closed', onPreloaderClosed, { once: true });

    // Safety fallback matching preloader max lifetime in case of unusual teardown
    const fallback = setTimeout(() => {
      if (!document.getElementById('preloader') || window.__preloaderDone) {
        onPreloaderClosed();
      }
    }, 9500);

    return () => {
      window.removeEventListener('preloader-closed', onPreloaderClosed);
      clearTimeout(fallback);
    };
  }, [location.pathname, isMobile, releaseWelcomeAnim]);

  // Typewriter typing & erasing effect (desktop modal only)
  useEffect(() => {
    if (!isOpen || isMobile) return;
    const currentPhrase = LOADING_PHRASES[phraseIndex];
    let timer;

    if (isDeleting) {
      // Fast, mechanical delete speed
      timer = setTimeout(() => {
        setTyped(currentPhrase.substring(0, typed.length - 1));
        if (typed.length === 0) {
          setIsDeleting(false);
          setPhraseIndex((phraseIndex + 1) % LOADING_PHRASES.length);
        }
      }, 30);
    } else {
      // Variable typing speed simulating a human (between 40ms and 110ms)
      const humanize = Math.random() * 70 + 40;
      timer = setTimeout(() => {
        setTyped(currentPhrase.substring(0, typed.length + 1));
        if (typed.length === currentPhrase.length) {
          timer = setTimeout(() => setIsDeleting(true), 2000); // Pause for 2s before erasing
        }
      }, humanize);
    }
    return () => clearTimeout(timer);
  }, [isOpen, typed, isDeleting, phraseIndex]);

  // Rotate pro tips every 3.5s, paused while the user is hovering the tip box (desktop modal only)
  useEffect(() => {
    if (!isOpen || isMobile || tipsPaused) return;
    const interval = setInterval(() => {
      setTipIndex((i) => (i + 1) % activeTips.length);
    }, 3500);
    return () => clearInterval(interval);
  }, [isOpen, tipsPaused, activeTips.length]);

  const closeMobileModal = useCallback((action) => {
    hasClosedRef.current = true;
    setIsOpen(false);
    emitWelcomeClosed();
    if (action === "home") {
      if (onNavClickRef.current) {
        onNavClickRef.current("home");
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else if (action === "projects") {
      if (onNavClickRef.current) {
        onNavClickRef.current("projects");
      } else {
        document.getElementById("projects")?.scrollIntoView({ behavior: "smooth" });
      }
    }
  }, []);

  // Mobile iframe close bridge (matches Code 2's postMessage listener)
  useEffect(() => {
    if (!isOpen || !isMobile) return undefined;
    const releaseScroll = acquireBodyScrollLock();

    const onMessage = (e) => {
      const frame = iframeRef.current;
      if (
        frame &&
        e.source === frame.contentWindow &&
        e.origin === window.location.origin &&
        e.data?.type === "welcome-closed"
      ) {
        closeMobileModal(e.data.action);
      }
    };

    window.addEventListener("message", onMessage);
    return () => {
      window.removeEventListener("message", onMessage);
      releaseScroll();
    };
  }, [isOpen, isMobile, closeMobileModal]);

  // Escape to close, lock scroll, basic focus trap (desktop modal only)
  useEffect(() => {
    if (!isOpen || isMobile) return undefined;
    const releaseScroll = acquireBodyScrollLock();
    cardRef.current?.focus();

    const onKey = (e) => {
      if (e.key === "Escape") handleClose();
      if (e.key === "Enter" && document.activeElement === cardRef.current) {
        handleClose();
        onNavClickRef.current?.("projects");
      }
      if (e.key === "Tab" && cardRef.current) {
        const focusables = cardRef.current.querySelectorAll(
          "button, input, [tabindex], a"
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      releaseScroll();
    };
  }, [isOpen, isMobile]);

  const handleClose = () => {
    hasClosedRef.current = true;
    if (dontShowAgain) {
      localStorage.setItem("welcome_dismissed_forever", "true");
    }
    setIsOpen(false);
    emitWelcomeClosed();
  };

  if (!isOpen) return null;

  if (isMobile) {
    return (
      <iframe
        ref={iframeRef}
        id="welcome"
        src={initialWelcomeSrc}
        title="Welcome"
        onLoad={() => {
          // Guard against an invisible full-screen iframe if welcome.html self-closed
          // before the message listener attached.
          try {
            const modalEl = iframeRef.current?.contentDocument?.getElementById("modal");
            if (!modalEl || modalEl.hidden) {
              closeMobileModal();
              return;
            }
          } catch {
            // Ignore cross-origin access errors if ever served from another origin
          }
          postToWelcome({ type: 'welcome-theme', theme: welcomeTheme });
          if (
            startedIframeRef.current ||
            window.__preloaderFading ||
            window.__preloaderDone ||
            !document.getElementById('preloader')
          ) {
            postToWelcome({ type: 'welcome-start' });
          }
        }}
        onError={() => closeMobileModal()}
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100%",
          border: 0,
          background: "transparent",
          zIndex: 999998, // Just below #preloader (999999) so it pre-paints hidden, above all app chrome
          colorScheme: welcomeTheme,
        }}
      />
    );
  }

  return (
    <div
      onClick={handleClose}
      role="presentation"
      className="welcome-overlay"
    >
      <div
        ref={cardRef}
        tabIndex={0}
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-title"
        onClick={(e) => e.stopPropagation()}
        className="welcome-card"
      >
        {/* First-visit confetti dots */}
        {isFirstVisit && (
          <div className="welcome-confetti-container">
            {Array.from({ length: 10 }).map((_, i) => (
              <span
                key={i}
                className="welcome-confetti-dot"
                style={{
                  left: `${8 + i * 9}%`,
                  top: "-6px",
                  animationDelay: `${i * 60}ms`,
                  background: ["#3b82f6", "#22c55e", "#f59e0b"][i % 3],
                }}
              />
            ))}
          </div>
        )}

        {/* Close button */}
        <button
          onClick={handleClose}
          aria-label="Close welcome dialog"
          className="welcome-close-x"
        >
          <X size={16} />
        </button>

        {/* Status pill */}
        <div className="welcome-status-badge">
          <div className="welcome-status-dot-wrap">
            <div className="welcome-status-dot" />
          </div>
          <span>
            Available for Opportunities
          </span>
        </div>

        {/* Eyebrow + headline */}
        <p className="welcome-eyebrow">
          {getGreeting()}
        </p>
        <h2 id="welcome-title" className="welcome-headline">
          Hey, I'm Sujith
        </h2>

        {/* Terminal-style typed badge */}
        <div className="welcome-terminal-badge">
          <span>&gt;_</span>
          <span>{typed}</span>
          <span className="welcome-terminal-cursor" />
        </div>

        {/* Pro tips, auto-rotating, pausable, manually navigable */}
        <div
          onMouseEnter={() => setTipsPaused(true)}
          onMouseLeave={() => setTipsPaused(false)}
          className="welcome-tip-card"
        >
          <div className="welcome-tip-header">
            <p className="welcome-tip-title">💡 Pro tip</p>
            <div className="welcome-tip-nav">
              <button
                onClick={() =>
                  setTipIndex((i) => (i - 1 + activeTips.length) % activeTips.length)
                }
                aria-label="Previous tip"
                className="welcome-tip-nav-btn"
              >
                ‹
              </button>
              <button
                onClick={() => setTipIndex((i) => (i + 1) % activeTips.length)}
                aria-label="Next tip"
                className="welcome-tip-nav-btn"
              >
                ›
              </button>
            </div>
          </div>
          <p className="welcome-tip-text">
            {activeTips[tipIndex % activeTips.length]}
          </p>
          <div className="welcome-tip-dots">
            {activeTips.map((_, i) => (
              <button
                key={i}
                onClick={() => setTipIndex(i)}
                aria-label={`Go to tip ${i + 1}`}
                className={`welcome-tip-dot ${i === tipIndex % activeTips.length ? "active" : ""}`}
              />
            ))}
          </div>
        </div>

        {/* CTAs */}
        <div className="welcome-cta-row">
          <button
            onClick={() => {
              handleClose();
              onNavClick?.("projects");
            }}
            className="welcome-btn-primary"
          >
            View projects
          </button>
          <button
            onClick={handleClose}
            className="welcome-btn-secondary"
          >
            Explore freely
          </button>
        </div>

        {/* Don't show again + quick social links */}
        <div className="welcome-footer">
          <label className="welcome-checkbox-label">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="welcome-checkbox"
            />
            Don't show this again
          </label>

          <div className="welcome-socials">
            {SOCIAL_LINKS.map((link) => (
              <a
                key={link.label}
                href={link.href}
                target="_blank"
                rel="noreferrer"
                aria-label={link.label}
                className="welcome-social-link"
              >
                {link.icon === "mail" ? (
                  <FaEnvelope size={14} />
                ) : link.icon === "linkedin" ? (
                  <FaLinkedin size={14} />
                ) : (
                  <FaInstagram size={14} />
                )}
              </a>
            ))}
          </div>
        </div>

        {/* Keyboard shortcut hint */}
        <p className="welcome-shortcut-hint">{shortcutHint}</p>
      </div>

      <style>{`
        .welcome-overlay {
          position: fixed;
          inset: 0;
          z-index: 10000000;
          display: flex;
          align-items: center;
          justify-content: center;
          background: rgba(0, 0, 0, 0.55);
          backdrop-filter: blur(16px);
          -webkit-backdrop-filter: blur(16px);
          padding: 16px;
          animation: fadeIn 0.25s ease-out forwards;
        }

        .welcome-card {
          position: relative;
          width: 92%;
          max-width: 460px;
          border-radius: 20px;
          background: var(--bg-secondary, #ffffff);
          color: var(--text-primary);
          border: 1px solid rgba(128, 128, 128, 0.2);
          padding: 32px 28px;
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
          outline: none;
          animation: scaleIn 0.35s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }

        [data-theme="dark"] .welcome-card {
          box-shadow: 0 25px 60px rgba(0, 0, 0, 0.5);
          border-color: rgba(255, 255, 255, 0.1);
        }

        .welcome-confetti-container {
          pointer-events: none;
          position: absolute;
          inset: 0;
          overflow: hidden;
          border-radius: 20px;
        }

        .welcome-confetti-dot {
          position: absolute;
          width: 6px;
          height: 6px;
          border-radius: 50%;
          animation: confetti 1.2s ease-out forwards;
        }

        .welcome-close-x {
          position: absolute;
          right: 16px;
          top: 16px;
          display: flex;
          width: 32px;
          height: 32px;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          border: none;
          background: transparent;
          color: var(--text-secondary);
          cursor: pointer;
          transition: all 0.2s;
        }

        .welcome-close-x:hover {
          background: rgba(128, 128, 128, 0.1);
          color: var(--text-primary);
        }

        .welcome-status-badge {
          display: inline-flex;
          align-items: center;
          gap: 10px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 6px 14px;
          font-size: 12.5px;
          font-weight: 600;
          color: var(--text-primary);
          width: fit-content;
          margin-bottom: 20px;
          position: relative;
          overflow: hidden;
          transition: all 0.3s ease;
          box-shadow: 0 2px 10px rgba(0,0,0,0.02);
          cursor: default;
        }

        .welcome-status-badge:hover {
          border-color: #10b981;
          box-shadow: 0 4px 15px rgba(16, 185, 129, 0.12);
          transform: translateY(-1px);
        }

        /* Premium Shine Sweep Effect */
        .welcome-status-badge::before {
          content: '';
          position: absolute;
          top: 0; left: -100%;
          width: 50%;
          height: 100%;
          background: linear-gradient(
            to right,
            transparent,
            rgba(255, 255, 255, 0.6),
            transparent
          );
          transform: skewX(-20deg);
          animation: welcomeShine 5s infinite;
          pointer-events: none;
        }
        [data-theme="dark"] .welcome-status-badge::before {
          background: linear-gradient(
            to right,
            transparent,
            rgba(255, 255, 255, 0.1),
            transparent
          );
        }
        @keyframes welcomeShine {
          0% { left: -100%; }
          15% { left: 200%; }
          100% { left: 200%; }
        }

        /* Advanced Radar Ripple */
        .welcome-status-dot-wrap {
          position: relative;
          width: 8px;
          height: 8px;
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .welcome-status-dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #10b981; 
          z-index: 2;
        }
        .welcome-status-dot-wrap::after {
          content: '';
          position: absolute;
          width: 100%;
          height: 100%;
          border-radius: 50%;
          background: #10b981;
          animation: welcomeRipple 2s infinite cubic-bezier(0.19, 1, 0.22, 1);
          z-index: 1;
        }
        @keyframes welcomeRipple {
          0% { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(3.5); opacity: 0; }
        }

        .welcome-eyebrow {
          margin-bottom: 4px;
          font-size: 11px;
          font-weight: 600;
          letter-spacing: 0.05em;
          color: var(--text-secondary);
          opacity: 0.8;
        }

        .welcome-headline {
          margin-bottom: 12px;
          font-size: 28px;
          font-weight: 800;
          color: var(--text-primary);
          letter-spacing: -0.5px;
        }

        .welcome-terminal-badge {
          margin-bottom: 16px;
          display: inline-flex;
          align-items: center;
          gap: 8px;
          border-radius: 6px;
          background: rgba(59, 130, 246, 0.08);
          padding: 6px 12px;
          font-family: monospace;
          font-size: 13.5px;
          color: #3b82f6;
          border: 1px solid rgba(59, 130, 246, 0.15);
        }

        .welcome-terminal-cursor {
          display: inline-block;
          height: 14px;
          width: 2px;
          background-color: #3b82f6;
          animation: blink 1s step-end infinite;
        }

        .welcome-tip-card {
          margin-bottom: 24px;
          border-radius: 12px;
          border: 1px solid rgba(245, 158, 11, 0.2);
          background: rgba(245, 158, 11, 0.06);
          padding: 14px 18px;
          text-align: left;
        }

        .welcome-tip-header {
          margin-bottom: 4px;
          display: flex;
          align-items: center;
          justify-content: space-between;
        }

        .welcome-tip-title {
          font-size: 12px;
          font-weight: 600;
          color: #d97706;
        }

        .welcome-tip-nav {
          display: flex;
          gap: 4px;
        }

        .welcome-tip-nav-btn {
          border-radius: 4px;
          border: none;
          background: transparent;
          padding: 0 4px;
          color: #d97706;
          cursor: pointer;
          font-weight: 700;
          transition: background 0.2s;
        }

        .welcome-tip-nav-btn:hover {
          background: rgba(245, 158, 11, 0.15);
        }

        .welcome-tip-text {
          font-size: 13px;
          color: var(--text-primary);
          line-height: 1.4;
          white-space: nowrap;
        }

        @media (max-width: 480px) {
          .welcome-tip-text {
            white-space: normal;
          }
        }

        .welcome-tip-dots {
          margin-top: 10px;
          display: flex;
          gap: 4px;
        }

        .welcome-tip-dot {
          height: 4px;
          flex: 1;
          border-radius: 9999px;
          border: none;
          background-color: rgba(245, 158, 11, 0.2);
          cursor: pointer;
          transition: background-color 0.2s;
        }

        .welcome-tip-dot.active {
          background-color: #d97706;
        }

        .welcome-cta-row {
          margin-bottom: 16px;
          display: flex;
          gap: 12px;
        }

        .welcome-btn-primary {
          flex: 1;
          border-radius: 10px;
          background: var(--text-primary);
          color: var(--bg-primary);
          border: none;
          padding: 10px 16px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .welcome-btn-primary:hover {
          filter: brightness(1.1);
          transform: translateY(-1px);
        }

        .welcome-btn-secondary {
          flex: 1;
          border-radius: 10px;
          background: transparent;
          color: var(--text-primary);
          border: 1px solid var(--border-color);
          padding: 10px 16px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s;
        }

        .welcome-btn-secondary:hover {
          background: rgba(128, 128, 128, 0.08);
          transform: translateY(-1px);
        }

        .welcome-footer {
          display: flex;
          align-items: center;
          justify-content: space-between;
          margin-bottom: 12px;
        }

        .welcome-checkbox-label {
          display: flex;
          cursor: pointer;
          align-items: center;
          gap: 8px;
          font-size: 12px;
          color: var(--text-muted);
        }

        .welcome-checkbox {
          width: 14px;
          height: 14px;
          border-radius: 4px;
          border: 1px solid var(--border-color);
          background: transparent;
          cursor: pointer;
        }

        .welcome-socials {
          display: flex;
          gap: 8px;
        }

        .welcome-social-link {
          display: flex;
          width: 28px;
          height: 28px;
          align-items: center;
          justify-content: center;
          border-radius: 50%;
          border: 1px solid var(--border-color);
          color: var(--text-secondary);
          transition: all 0.2s;
        }

        .welcome-social-link:hover {
          border-color: var(--text-primary);
          color: var(--text-primary);
          transform: scale(1.05);
        }

        .welcome-shortcut-hint {
          text-align: center;
          font-size: 11px;
          color: var(--text-muted);
          opacity: 0.7;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.88) translateY(24px); filter: blur(6px); }
          to { opacity: 1; transform: scale(1) translateY(0); filter: blur(0px); }
        }

        @keyframes confetti {
          from { transform: translateY(0) rotate(0deg); opacity: 1; }
          to { transform: translateY(260px) rotate(180deg); opacity: 0; }
        }

        @keyframes blink {
          50% { opacity: 0; }
        }

        @media (max-width: 600px) {
          .welcome-overlay {
            padding: 12px;
            align-items: center;
          }
          .welcome-card {
            width: 95vw !important;
            max-width: 95vw !important;
            border-radius: 20px;
            padding: 22px 18px 18px !important;
            max-height: 85vh;
            overflow-y: auto;
          }
          .welcome-status-badge {
            font-size: 11.5px !important;
            padding: 5px 12px !important;
            margin-bottom: 12px !important;
            max-width: 100% !important;
            white-space: normal !important;
            word-break: break-word !important;
            line-height: 1.3 !important;
          }
          .welcome-eyebrow {
            font-size: 10.5px !important;
            margin-bottom: 2px !important;
          }
          .welcome-headline {
            font-size: 22px !important;
            margin-bottom: 10px !important;
          }
          .welcome-terminal-badge {
            padding: 8px 12px !important;
            font-size: 12px !important;
            margin-bottom: 14px !important;
          }
          .welcome-tip-card {
            padding: 12px 14px !important;
            margin-bottom: 14px !important;
          }
          .welcome-tip-text {
            font-size: 12px !important;
          }
          .welcome-cta-row {
            gap: 8px !important;
            margin-bottom: 14px !important;
          }
          .welcome-btn-primary, .welcome-btn-secondary {
            padding: 10px 14px !important;
            font-size: 12.5px !important;
          }
          .welcome-footer {
            gap: 8px !important;
            font-size: 11px !important;
            margin-bottom: 6px !important;
          }
          .welcome-shortcut-hint {
            font-size: 10px !important;
          }
        }
      `}</style>
    </div>
  );
}
