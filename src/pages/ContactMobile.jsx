import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence, useDragControls } from "framer-motion";
import {
  Briefcase, Users, CreditCard, MessageCircle,
  Mail, CalendarDays, HelpCircle, Send, X, Plus,
  Copy, Check, ChevronRight, ArrowRight, ShieldCheck,
} from "lucide-react";
import EmailDomainSuggest from "../components/ui/EmailDomainSuggest";
import CharacterCounter from "../components/ui/CharacterCounter";
import useBottomSheetBehavior from "../hooks/useBottomSheetBehavior";
import { PRESS_TAP, SPRINGS, useReducedMotion } from "../styles/motion";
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

const EMPTY = { name: "", email: "", extra: "", message: "" };
const validEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());

function Field({ id, label, required, error, aside, children }) {
  return (
    <div className={`ms-field${error ? " bad" : ""}`}>
      <label htmlFor={id}>
        <span>{label}{required && <em className="ms-req"> *</em>}</span>
        {aside}
      </label>
      {children}
      <AnimatePresence initial={false}>
        {error && (
          <motion.small
            key="err"
            role="alert"
            initial={{ opacity: 0, y: -3 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -3 }}
            transition={{ duration: 0.14 }}
          >
            {error}
          </motion.small>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------- compact animated floating mobile sheet ---------- */
function MessageSheet({ topic, open, onClose, onSend }) {
  const ref = useRef(null);
  const dragControls = useDragControls();
  const reduced = useReducedMotion();
  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: Boolean(open && topic),
    onClose,
    sheetRef: ref,
    sheetKey: `msg-${topic?.key || "sheet"}`,
  });
  const [form, setForm] = useState(EMPTY);
  const [tried, setTried] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | sending | sent | error
  const [errMsg, setErrMsg] = useState("");
  const [kb, setKb] = useState(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    setTried(false);
    setShaking(false);
    setStatus("idle");
    setErrMsg("");
  }, [open, topic?.key]);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv || !open) return;
    const on = () => setKb(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    on();
    vv.addEventListener("resize", on);
    vv.addEventListener("scroll", on);
    return () => {
      vv.removeEventListener("resize", on);
      vv.removeEventListener("scroll", on);
      setKb(0);
    };
  }, [open]);

  const errors = {
    name: form.name.trim() ? "" : "Full name is required",
    email: validEmail(form.email) ? "" : "Valid email required",
    message: form.message.trim().length >= 10 ? "" : "At least 10 characters",
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggleStarter = (text) =>
    setForm((f) => {
      const cur = f.message.trim();
      if (cur.includes(text)) {
        return {
          ...f,
          message: cur.replace(text, "").replace(/\s{2,}/g, " ").trim(),
        };
      }
      return {
        ...f,
        message: ((cur ? cur + " " : "") + text).slice(0, MAX),
      };
    });

  const submit = async (e) => {
    e.preventDefault();
    setTried(true);
    if (errors.name || errors.email || errors.message) {
      if (!reduced) {
        setShaking(true);
        setTimeout(() => setShaking(false), 320);
      }
      return;
    }
    setStatus("sending");
    setErrMsg("");
    const payload = {
      topic: topic.key,
      topicTitle: topic.title,
      color: topic.color,
      name: form.name.trim(),
      email: form.email.trim(),
      extraLabel: topic.extra?.label || "",
      extraValue: form.extra.trim(),
      message: form.message.trim(),
    };
    try {
      if (onSend) {
        await onSend(payload);
      } else {
        const body = [
          payload.message,
          "",
          `Name: ${payload.name}`,
          `Email: ${payload.email}`,
          payload.extraValue ? `${payload.extraLabel}: ${payload.extraValue}` : "",
        ].filter((l) => l !== "").join("\n");
        window.location.href =
          `mailto:${CONTACT.email}?subject=${encodeURIComponent(`${topic.subject} from ${payload.name}`)}&body=${encodeURIComponent(body)}`;
      }
      setStatus("sent");
    } catch (err) {
      setErrMsg(err?.message || "Couldn't send. Please try again or use Email.");
      setStatus("error");
    }
  };

  const resetForm = () => {
    setForm(EMPTY);
    setTried(false);
    setShaking(false);
    setStatus("idle");
    setErrMsg("");
  };

  const sheetContent = (
    <AnimatePresence>
      {open && topic && (
        <>
          <motion.div
            key="ms-scrim"
            className="ms-scrim"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.12 : 0.22, ease: "easeOut" }}
            style={reduced ? undefined : { opacity: backdropOpacity }}
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.section
            key={`ms-${topic.key}`}
            ref={ref}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={topic.title}
            className="ms-sheet"
            style={{
              "--c": topic.color,
              "--c-btn": topic.btnColor || topic.color,
              ...(kb > 0 ? { bottom: kb } : {}),
              ...(reduced ? {} : { y: dragY }),
            }}
            drag={reduced ? false : "y"}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.42 }}
            onDragEnd={handleDragEnd}
            initial={reduced ? { opacity: 0 } : { y: "100%" }}
            animate={reduced ? { opacity: 1 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: "100%" }}
            transition={reduced ? { duration: 0.14 } : SPRINGS.snappy}
          >
            <div
              className="ms-drag"
              onPointerDown={(e) => dragControls.start(e)}
            >
              <div className="ms-grab"><div className="ms-pill" /></div>
              <div className="ms-head">
                <span className="ms-ico">
                  <topic.Icon size={16} aria-hidden="true" />
                </span>
                <div className="ms-ttl">
                  <div className="ms-ttl-top">
                    <h2>{topic.title}</h2>
                    <span className="ms-tag">{topic.tag}</span>
                  </div>
                </div>
                <span className="ms-live-pill" aria-label="Replies within 24 hours">
                  <span className="cm-live" />
                  <span>&lt;24h</span>
                </span>
                <motion.button
                  whileHover={reduced ? undefined : { scale: 1.07 }}
                  whileTap={reduced ? undefined : { scale: 0.9 }}
                  type="button"
                  className="ms-x"
                  aria-label="Close"
                  onClick={onClose}
                  onPointerDown={(e) => e.stopPropagation()}
                >
                  <X size={14} aria-hidden="true" />
                </motion.button>
              </div>
            </div>

            <AnimatePresence mode="wait">
              {status === "sent" ? (
                <motion.div
                  key="done"
                  className="ms-done"
                  role="status"
                  initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.94, y: 6 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 390, damping: 28 }}
                >
                  <motion.div
                    className="ms-done-icon"
                    aria-hidden="true"
                    initial={reduced ? false : { scale: 0.65, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: "spring", stiffness: 460, damping: 22, delay: 0.05 }}
                  >
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <motion.path
                        d="M5 13l4.5 4.5L19 7"
                        initial={reduced ? false : { pathLength: 0 }}
                        animate={{ pathLength: 1 }}
                        transition={{ duration: 0.34, delay: 0.14, ease: [0.16, 1, 0.3, 1] }}
                      />
                    </svg>
                  </motion.div>
                  <h3>Message delivered!</h3>
                  <p>
                    Thanks for reaching out regarding <strong>{topic.title}</strong>.
                    I&apos;ll reply within 24 hours.
                  </p>
                  <div className="ms-done-actions">
                    <motion.button
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      type="button"
                      className="ms-btn-ghost"
                      onClick={resetForm}
                    >
                      Send another
                    </motion.button>
                    <motion.button
                      whileTap={reduced ? undefined : { scale: 0.97 }}
                      type="button"
                      className="ms-btn-primary"
                      onClick={onClose}
                    >
                      Done
                    </motion.button>
                  </div>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  className="ms-form"
                  onSubmit={submit}
                  noValidate
                  initial={reduced ? false : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18, delay: 0.04, ease: "easeOut" }}
                >
                  <motion.div
                    className="ms-body"
                    animate={shaking ? { x: [0, -5, 5, -3, 3, 0] } : { x: 0 }}
                    transition={{ duration: 0.28 }}
                  >
                    {topic.extra ? (
                      <div className="ms-row">
                        <Field id="ms-name" label="Your name" required error={tried && errors.name}>
                          <input
                            id="ms-name"
                            value={form.name}
                            onChange={set("name")}
                            autoComplete="name"
                            placeholder="Your name"
                            aria-invalid={!!(tried && errors.name)}
                          />
                        </Field>

                        <Field
                          id="ms-extra"
                          label={topic.extra.label}
                          aside={<span className="ms-opt">Optional</span>}
                        >
                          <input
                            id="ms-extra"
                            value={form.extra}
                            onChange={set("extra")}
                            placeholder={topic.extra.placeholder}
                          />
                        </Field>
                      </div>
                    ) : (
                      <Field id="ms-name" label="Your name" required error={tried && errors.name}>
                        <input
                          id="ms-name"
                          value={form.name}
                          onChange={set("name")}
                          autoComplete="name"
                          placeholder="Your name"
                          aria-invalid={!!(tried && errors.name)}
                        />
                      </Field>
                    )}

                    <Field id="ms-email" label="Email address" required error={tried && errors.email}>
                      <EmailDomainSuggest
                        id="ms-email"
                        name="email"
                        value={form.email}
                        onChange={set("email")}
                        placeholder="you@example.com"
                        className={tried && errors.email ? "ms-input-err" : ""}
                        aria-invalid={!!(tried && errors.email)}
                      />
                    </Field>

                    <Field
                      id="ms-msg"
                      label="Message"
                      required
                      aside={<CharacterCounter currentLength={form.message.length} maxLength={MAX} />}
                      error={tried && errors.message}
                    >
                      <textarea
                        id="ms-msg"
                        rows={2}
                        maxLength={MAX}
                        value={form.message}
                        onChange={set("message")}
                        placeholder={topic.placeholder}
                        aria-invalid={!!(tried && errors.message)}
                      />
                    </Field>

                    <div className="ms-prompts" role="group" aria-label="Message starters">
                      {topic.starters.map((s) => {
                        const used = form.message.includes(s.text);
                        return (
                          <motion.button
                            key={s.label}
                            type="button"
                            className={used ? "used" : ""}
                            whileTap={reduced ? undefined : { scale: 0.94 }}
                            onClick={() => toggleStarter(s.text)}
                          >
                            {used ? <Check size={10} aria-hidden="true" /> : <Plus size={10} aria-hidden="true" />}
                            <span>{s.label}</span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </motion.div>

                  <footer className="ms-foot">
                    {status === "error" && <p className="ms-err" role="alert">{errMsg}</p>}
                    <div className="ms-foot-bar">
                      <span className="ms-foot-hint">
                        <ShieldCheck size={12} aria-hidden="true" />
                        <span>Direct &amp; private</span>
                      </span>
                      <motion.button
                        whileHover={reduced || status === "sending" ? undefined : { scale: 1.02 }}
                        whileTap={reduced || status === "sending" ? undefined : { scale: 0.96 }}
                        type="submit"
                        className="ms-send"
                        disabled={status === "sending"}
                      >
                        {status === "sending" ? (
                          <>
                            <span className="ms-spin" aria-hidden="true" />
                            <span>Sending...</span>
                          </>
                        ) : (
                          <>
                            <Send size={12.5} aria-hidden="true" />
                            <span>Send message</span>
                            <ArrowRight size={12.5} className="ms-send-arr" aria-hidden="true" />
                          </>
                        )}
                      </motion.button>
                    </div>
                  </footer>
                </motion.form>
              )}
            </AnimatePresence>
          </motion.section>
        </>
      )}
    </AnimatePresence>
  );

  if (!mounted || typeof document === "undefined") return null;
  return createPortal(sheetContent, document.body);
}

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
  const [lastTopic, setLastTopic] = useState(null);
  const [isMessageSheetOpen, setIsMessageSheetOpen] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [copyToast, setCopyToast] = useState("");
  const copiedTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const selectedTopic = TOPICS.find((topic) => topic.key === selected)
    || TOPICS.find((topic) => topic.key === "collab")
    || TOPICS[0];

  useEffect(() => () => {
    clearTimeout(copiedTimerRef.current);
    clearTimeout(toastTimerRef.current);
  }, []);

  useEffect(() => {
    if (!requestedDesk) return;
    const match = TOPICS.find((t) => t.deskId === requestedDesk || t.key === requestedDesk);
    if (match) {
      setSelected(match.key);
      setLastTopic(match);
      setIsMessageSheetOpen(true);
    }
    onRequestedDeskHandled?.();
  }, [requestedDesk, onRequestedDeskHandled]);

  const openTopic = (t) => {
    haptic.light();
    setSelected(t.key);
    setLastTopic(t);
    setIsMessageSheetOpen(true);
  };
  const chooseTicket = (t) => {
    haptic.light();
    setSelected(t.key);
    setLastTopic(t);
  };
  const close = () => {
    setIsMessageSheetOpen(false);
    if (!isCompactPhone) setSelected(null);
  };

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

        <section className="mc-r-ticket" aria-label={`${selectedTopic.title} contact details`} aria-live="polite">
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

        <MessageSheet
          topic={lastTopic}
          open={isMessageSheetOpen}
          onClose={close}
          onSend={onSend}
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
              className={`cm-desk-primary${on ? " on" : ""}`}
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

      <MessageSheet
        topic={lastTopic}
        open={isMessageSheetOpen}
        onClose={close}
        onSend={onSend}
      />
    </div>
  );
}
