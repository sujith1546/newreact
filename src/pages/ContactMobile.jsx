import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "framer-motion";
import {
  Briefcase, Users, CreditCard, MessageCircle,
  Mail, CalendarDays, HelpCircle,
  Copy, Check, ChevronRight, ArrowRight,
} from "lucide-react";
import ContactSheet from "../components/ContactSheet";
import { PRESS_TAP, useReducedMotion } from "../styles/motion";
import haptic from "../lib/haptics";
import "./ContactMobile.css";

function LinkedinIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z"/>
    </svg>
  );
}

const CONTACT = {
  email: "sujithreddy1546@gmail.com",
  linkedin: "https://www.linkedin.com/in/thota-sujith-reddy-88a650275/",
  booking: "mailto:sujithreddy1546@gmail.com?subject=Schedule%2015-min%20Call",
};

const MAX = 500;

const TOPICS = [
  {
    key: "hiring",
    deskId: "rec",
    tag: "REC",
    desk: "Hiring desk",
    title: "Hiring / Recruiting",
    selectorDesc: "Roles, internships, interviews",
    selectorNext: "Tell me about the role",
    hint: "You've got a role and want to know if I'm a fit.",
    color: "#3b82f6",
    btnColor: "#2563eb",
    Icon: Briefcase,
    sub: "Share the role, team, and tech stack.",
    placeholder: "Tell me about the role, team, location, or tech stack...",
    extra: { label: "Company", placeholder: "e.g. Acme Corp" },
    starters: [
      { label: "Discuss a role", text: "I'd like to discuss an engineering role with you." },
      { label: "Availability", text: "Are you open to full-time opportunities?" },
      { label: "Intro call", text: "Could we schedule a brief intro call this week?" },
    ],
    subject: "Hiring enquiry",
  },
  {
    key: "collab",
    deskId: "col",
    tag: "COL",
    desk: "Collaboration desk",
    title: "Collaboration",
    selectorDesc: "Projects, open source, ideas",
    selectorNext: "Share your idea",
    hint: "You want to build or ship something together.",
    color: "#10b981",
    btnColor: "#059669",
    Icon: Users,
    sub: "Share your vision, repo, or build idea.",
    placeholder: "What are we building? Share your ideas, repo, or vision...",
    extra: { label: "Project link", placeholder: "GitHub or Figma URL" },
    starters: [
      { label: "Product idea", text: "I have a project idea I'd love to build together." },
      { label: "Open source", text: "Would you like to collaborate on an open-source repo?" },
      { label: "Hackathon", text: "Looking for a teammate for an upcoming build." },
    ],
    subject: "Collaboration idea",
  },
  {
    key: "freelance",
    deskId: "frl",
    tag: "FRL",
    desk: "Freelance desk",
    title: "Freelance / Client work",
    selectorDesc: "Paid work for your team",
    selectorNext: "Describe the work",
    hint: "You have a project and scope to talk through.",
    color: "#8b5cf6",
    btnColor: "#7c3aed",
    Icon: CreditCard,
    sub: "Outline scope, timeline, and deliverables.",
    placeholder: "Describe your project, desired timeline, and scope...",
    extra: { label: "Budget / timeline", placeholder: "e.g. MVP in 3 weeks" },
    starters: [
      { label: "Web app", text: "I need a modern full-stack web app built." },
      { label: "AI / ML build", text: "I need help building an AI or ML workflow." },
      { label: "Get a quote", text: "I'd like a scope and timeline estimate." },
    ],
    subject: "Freelance project",
  },
  {
    key: "hi",
    deskId: "gen",
    tag: "GEN",
    desk: "General desk",
    title: "Just saying hi",
    selectorDesc: "No agenda, just hello",
    selectorNext: "Say hello",
    hint: "Question, feedback, or anything else on your mind.",
    color: "#06b6d4",
    btnColor: "#0891b2",
    Icon: MessageCircle,
    sub: "Question, feedback, or quick note.",
    placeholder: "Say hello or ask anything!",
    extra: null,
    starters: [
      { label: "Portfolio note", text: "Really enjoyed exploring your portfolio!" },
      { label: "Quick question", text: "I have a quick technical question." },
      { label: "Say hello", text: "Just wanted to connect and say hello." },
    ],
    subject: "Hello",
  },
];

const SHEET_TYPE = {
  hiring: "hiring",
  collab: "collab",
  freelance: "freelance",
  hi: "hello",
};

function useIsCompactPhone(max = 767) {
  const [compact, setCompact] = useState(
    () => typeof window !== "undefined" && window.matchMedia(`(max-width: ${max}px)`).matches
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const mq = window.matchMedia(`(max-width: ${max}px)`);
    const onChange = (e) => setCompact(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [max]);

  return compact;
}

/* ---------- redesigned zero-scroll mobile contact page ---------- */
export default function ContactMobile({ onOpenFaq, onSend, requestedDesk, onRequestedDeskHandled, embedMode = false }) {
  const reduced = useReducedMotion();
  const isCompactPhone = useIsCompactPhone(767);
  const [selected, setSelected] = useState(null);
  const [sheetType, setSheetType] = useState(null);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copyToast, setCopyToast] = useState("");
  const [spotlighting, setSpotlighting] = useState(false);
  const copiedTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const spotlightDelayRef = useRef(null);
  const spotlightEndRef = useRef(null);
  const selectedTopic = TOPICS.find((topic) => topic.key === selected)
    || TOPICS.find((topic) => topic.key === "collab")
    || TOPICS[0];

  useEffect(() => () => {
    clearTimeout(copiedTimerRef.current);
    clearTimeout(toastTimerRef.current);
    clearTimeout(spotlightDelayRef.current);
    clearTimeout(spotlightEndRef.current);
  }, []);

  useEffect(() => {
    if (reduced || typeof window === "undefined") return undefined;

    const triggerSpotlight = (delayMs = 520) => {
      clearTimeout(spotlightDelayRef.current);
      clearTimeout(spotlightEndRef.current);
      spotlightDelayRef.current = setTimeout(() => {
        window.__contactSpotlightUntil = 0;
        setSpotlighting(true);
        spotlightEndRef.current = setTimeout(() => setSpotlighting(false), 980);
      }, delayMs);
    };

    if (window.__contactSpotlightUntil > Date.now()) {
      triggerSpotlight(360);
    }

    const onSpotlight = () => triggerSpotlight(560);
    window.addEventListener("contact-spotlight", onSpotlight);
    return () => {
      window.removeEventListener("contact-spotlight", onSpotlight);
      clearTimeout(spotlightDelayRef.current);
    };
  }, [reduced]);

  useEffect(() => {
    if (!requestedDesk) return;
    const match = TOPICS.find((t) => t.deskId === requestedDesk || t.key === requestedDesk);
    if (match) {
      setSelected(match.key);
      setSheetType(SHEET_TYPE[match.key] || "hello");
    }
    onRequestedDeskHandled?.();
  }, [requestedDesk, onRequestedDeskHandled]);

  const openTopic = (t) => {
    haptic.light();
    setSelected(t.key);
    setSheetType(SHEET_TYPE[t.key] || "hello");
  };
  const chooseTicket = (t) => {
    haptic.light();
    setSelected(t.key);
    setSheetType(SHEET_TYPE[t.key] || "hello");
  };
  const close = useCallback(() => {
    setSheetType(null);
    if (!isCompactPhone) setSelected(null);
  }, [isCompactPhone]);

  const handleSheetSend = useCallback(async ({ type, name, extra, email, message }) => {
    if (!onSend) throw new Error("Sending isn't connected yet.");
    const match = TOPICS.find((t) => SHEET_TYPE[t.key] === type) || TOPICS[0];
    await onSend({
      topic: match.key,
      topicTitle: match.title,
      color: match.color,
      name: name.trim(),
      email: email.trim(),
      extraLabel: match.extra?.label || "",
      extraValue: (extra || "").trim(),
      message: message.trim(),
    });
  }, [onSend]);

  const showCopyToast = (message) => {
    setCopyToast(message);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setCopyToast(""), 2000);
  };

  const copyEmail = async () => {
    haptic.light();
    let copied = false;
    try {
      await navigator.clipboard.writeText(CONTACT.email);
      copied = true;
    } catch {
      try {
        const ta = document.createElement("textarea");
        ta.value = CONTACT.email;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        copied = document.execCommand("copy");
        document.body.removeChild(ta);
      } catch {
        copied = false;
      }
    }
    if (copied) {
      setCopiedEmail(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopiedEmail(false), 2000);
      showCopyToast("Email copied");
    } else {
      showCopyToast("Could not copy email");
      window.location.href = `mailto:${CONTACT.email}`;
    }
  };

  if (isCompactPhone) {
    return (
      <div className={`mc mc-redesign${embedMode ? " mc--embedded" : ""}`}>
        {!embedMode && (
          <div className="mc-head">
            <span className="mc-num" aria-hidden="true">08</span>
            <h2>Contact</h2>
          </div>
        )}

        <div className="mc-r-row">
          <span className="mc-r-kicker">GET IN TOUCH</span>
          <span className="mc-r-badge">
            <span className="mc-r-pulse" aria-hidden="true" />
            <span>Replies &lt;24h</span>
          </span>
        </div>

        <h3 className="mc-r-lead">Route to the right desk.</h3>

        <div className="mc-r-inquiry">
          <h4 className="mc-r-inquiry-title" id="mc-r-inquiry-title">WHAT BRINGS YOU HERE?</h4>
          <fieldset className="mc-r-grid" role="radiogroup" aria-labelledby="mc-r-inquiry-title">
            {TOPICS.map((topic) => (
              <label className="mc-r-opt" key={topic.key}>
                <input
                  type="radio"
                  name="reason"
                  value={topic.key}
                  checked={selectedTopic.key === topic.key}
                  onChange={() => chooseTicket(topic)}
                  onClick={() => {
                    if (selectedTopic.key === topic.key) openTopic(topic);
                  }}
                />
                <span className="mc-r-card">
                  <span className="mc-r-tile-top">
                    <span className="mc-r-icon" aria-hidden="true"><topic.Icon size={22} strokeWidth={1.8} /></span>
                    <span className="mc-r-code">{topic.tag}</span>
                  </span>
                  <span className="mc-r-card-copy">
                    <span className="mc-r-label">{topic.title}</span>
                    <span className="mc-r-description">{topic.selectorDesc}</span>
                  </span>
                </span>
                <span className="mc-r-check" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
              </label>
            ))}
          </fieldset>
          <div className="mc-r-hint" aria-live="polite">
            <ArrowRight size={14} aria-hidden="true" />
            <span>Next: <strong>{selectedTopic.selectorNext}</strong></span>
          </div>
        </div>

        <section className={`mc-r-ticket${spotlighting ? " is-spotlight" : ""}`} aria-label={`${selectedTopic.title} contact details`} aria-live="polite">
          <div className="mc-r-meta">
            <span>{selectedTopic.tag}</span>
            <span className="mc-r-separator" aria-hidden="true" />
            <span>{selectedTopic.desk}</span>
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={selectedTopic.key}
              className="mc-r-message"
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: reduced ? 0.01 : 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {selectedTopic.hint}
            </motion.p>
          </AnimatePresence>

          <div className="mc-r-perforation" aria-hidden="true" />

          <div className="mc-r-recipient">
            <span className="mc-r-to">TO</span>
            <span className="mc-r-address">{CONTACT.email}</span>
          </div>

          <div className="mc-r-actions">
            <a
              className="mc-r-write"
              href={`mailto:${CONTACT.email}?subject=${encodeURIComponent(`[${selectedTopic.tag}] ${selectedTopic.title}`)}`}
            >
              <Mail size={18} aria-hidden="true" />
              <span>Write email</span>
            </a>
            <button
              type="button"
              className="mc-r-icon-button"
              onClick={copyEmail}
              aria-label={copiedEmail ? "Email address copied" : "Copy email address"}
              title="Copy email address"
            >
              {copiedEmail ? <Check size={19} aria-hidden="true" /> : <Copy size={19} aria-hidden="true" />}
            </button>
            {CONTACT.linkedin && (
              <a
                className="mc-r-icon-button"
                href={CONTACT.linkedin}
                target="_blank"
                rel="noreferrer"
                aria-label="LinkedIn profile"
                title="LinkedIn profile"
              >
                <LinkedinIcon size={18} />
              </a>
            )}
            {CONTACT.booking && (
              <a
                className="mc-r-icon-button"
                href={CONTACT.booking}
                aria-label="Book a call"
                title="Book a call"
              >
                <CalendarDays size={18} aria-hidden="true" />
              </a>
            )}
          </div>

          <button
            type="button"
            className="mc-r-form-link"
            onClick={() => openTopic(selectedTopic)}
            aria-label={`Open message form for ${selectedTopic.title}`}
          >
            <span>Prefer a message form?</span>
            <strong>Send a message <ArrowRight size={13} aria-hidden="true" /></strong>
          </button>
        </section>

        <div className="mc-r-faq">
          <div>
            <b>Quick question first?</b>
            <span>Availability, response time &amp; rates</span>
          </div>
          <button
            type="button"
            className="mc-r-faq-link"
            onClick={() => {
              haptic.light();
              onOpenFaq?.();
            }}
          >
            FAQ <ArrowRight size={15} aria-hidden="true" />
          </button>
        </div>

        <ContactSheet
          type={sheetType}
          onClose={close}
          onSend={onSend ? handleSheetSend : undefined}
        />

        {typeof document !== "undefined" && createPortal(
          <AnimatePresence>
            {copyToast && (
              <motion.div
                key="copy-toast"
                className="mc-r-toast"
                role="status"
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
                transition={{ duration: reduced ? 0.01 : 0.2 }}
              >
                {copyToast === "Email copied" && <Check size={14} aria-hidden="true" />}
                {copyToast}
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
      </div>
    );
  }

  return (
    <div className={`cm${embedMode ? " cm--embedded" : ""}`}>
      <header className="cm-intro">
        <div className="cm-eyebrow-row">
          <span className="cm-eyebrow">GET IN TOUCH</span>
          <span className="cm-status-badge">
            <span className="cm-live" />
            <span>Replies &lt;24h</span>
          </span>
        </div>
        <h1>Route to the right desk.</h1>
        <p>Select a topic below to message directly, or copy my email.</p>
      </header>

      <section className="cm-direct-bar" aria-label="Direct contact channels">
        <motion.button
          type="button"
          whileTap={reduced ? undefined : PRESS_TAP}
          className="cm-email-pill"
          onClick={copyEmail}
          aria-label="Copy email address"
          title="Tap to copy email"
        >
          <span className="cm-email-ico"><Mail size={13} /></span>
          <span className="cm-email-txt">{CONTACT.email}</span>
          <span className={`cm-copy-tag${copiedEmail ? " ok" : ""}`}>
            {copiedEmail ? <><Check size={10} /> Copied</> : <><Copy size={10} /> Copy</>}
          </span>
        </motion.button>

        <div className="cm-social-actions">
          <a
            className="cm-icon-link"
            href={CONTACT.linkedin}
            target="_blank"
            rel="noreferrer"
            aria-label="LinkedIn"
            title="LinkedIn"
          >
            <LinkedinIcon size={14} />
          </a>
          <a
            className="cm-icon-link cm-icon-link--accent"
            href={CONTACT.booking}
            target="_blank"
            rel="noreferrer"
            aria-label="Book a call"
            title="Schedule a call"
          >
            <CalendarDays size={14} />
          </a>
        </div>
      </section>

      <section className="cm-desks" aria-label="Message desks">
        {TOPICS.slice(0, 1).map((primaryTopic) => {
          const on = selected === primaryTopic.key;
          return (
            <motion.button
              key={primaryTopic.key}
              type="button"
              whileTap={reduced ? undefined : PRESS_TAP}
              aria-haspopup="dialog"
              className={`cm-desk-primary${on ? " on" : ""}${spotlighting ? " is-spotlight" : ""}`}
              style={{ "--c": primaryTopic.color }}
              onClick={() => openTopic(primaryTopic)}
            >
              <div className="cm-desk-primary-top">
                <span className="cm-desk-primary-kicker">Priority desk · {primaryTopic.tag}</span>
                <span className="cm-desk-primary-dot">Direct inbox</span>
              </div>
              <div className="cm-desk-primary-main">
                <span className="cm-desk-primary-ico">
                  <primaryTopic.Icon size={18} aria-hidden="true" />
                </span>
                <div className="cm-desk-primary-copy">
                  <strong>{primaryTopic.title}</strong>
                  <span>{primaryTopic.hint}</span>
                </div>
              </div>
              <span className="cm-desk-primary-cta">
                <span>Start conversation</span>
                <ArrowRight size={14} className="cm-desk-primary-arr" aria-hidden="true" />
              </span>
            </motion.button>
          );
        })}

        <div className="cm-desks-sublist">
          {TOPICS.slice(1).map((t) => {
            const on = selected === t.key;
            return (
              <motion.button
                key={t.key}
                type="button"
                whileTap={reduced ? undefined : PRESS_TAP}
                aria-haspopup="dialog"
                className={`cm-desk-card${on ? " on" : ""}`}
                style={{ "--c": t.color }}
                onClick={() => openTopic(t)}
              >
                <span className="cm-desk-ico">
                  <t.Icon size={16} aria-hidden="true" />
                </span>

                <span className="cm-desk-body">
                  <span className="cm-desk-top">
                    <strong>{t.title}</strong>
                    <span className="cm-desk-tag">{t.tag}</span>
                  </span>
                  <span className="cm-desk-hint">{t.hint}</span>
                </span>

                <span className="cm-desk-arrow" aria-hidden="true">
                  <ChevronRight size={15} />
                </span>
              </motion.button>
            );
          })}
        </div>
      </section>

      <motion.button
        type="button"
        whileTap={reduced ? undefined : PRESS_TAP}
        className="cm-faq"
        onClick={() => {
          haptic.light();
          onOpenFaq?.();
        }}
      >
        <span className="cm-faq-left">
          <HelpCircle size={15} className="cm-faq-ico" aria-hidden="true" />
          <span className="cm-faq-text">
            <strong>Quick question first?</strong>
            <small>Availability, response time &amp; rates</small>
          </span>
        </span>
        <b>View FAQ →</b>
      </motion.button>

      <ContactSheet
        type={sheetType}
        onClose={close}
        onSend={onSend ? handleSheetSend : undefined}
      />
    </div>
  );
}
