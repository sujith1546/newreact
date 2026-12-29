import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { acquireBodyScrollLock } from "../lib/bodyScrollLock";
import { useReducedMotion } from "../styles/motion";

const TYPES = {
  hiring: {
    title: "Hiring / Recruiting",
    color: "#1d4ed8",
    extra: { label: "Company", placeholder: "e.g. Acme Corp" },
    message: "Role, team, location or tech stack",
    chips: [
      ["Discuss a role", "I would like to discuss a role."],
      ["Availability", "What is your availability?"],
      ["Intro call", "Can we set up an intro call?"],
    ],
  },
  collab: {
    title: "Collaboration",
    color: "#047857",
    extra: { label: "Project link", placeholder: "GitHub or Figma URL" },
    message: "What are we building? Ideas, repo or vision",
    chips: [
      ["Product idea", "I have a product idea to discuss."],
      ["Open source", "I would like to collaborate on open source."],
      ["Hackathon", "Want to team up for a hackathon?"],
    ],
  },
  freelance: {
    title: "Freelance / Client work",
    color: "#6d28d9",
    extra: { label: "Budget / timeline", placeholder: "e.g. MVP in 3 weeks" },
    message: "Project, timeline and scope",
    chips: [
      ["Web app", "I need a web app built."],
      ["AI / ML build", "I need help with an AI / ML build."],
      ["Get a quote", "Could you share a quote?"],
    ],
  },
  hello: {
    title: "Just saying hi",
    color: "#0e7490",
    extra: null,
    message: "Say hello or ask anything",
    chips: [
      ["Portfolio note", "I saw your portfolio."],
      ["Quick question", "I have a quick question."],
      ["Say hello", "Hello! Just saying hi."],
    ],
  },
};

const css = `
.cs-backdrop{position:fixed;inset:0;background:rgba(15,18,25,.4);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);z-index:99990;will-change:opacity;touch-action:none}
.cs-sheet{position:fixed;left:0;right:0;bottom:0;margin:0 auto;max-width:480px;height:334px;max-height:100dvh;
  box-sizing:border-box;display:flex;flex-direction:column;overflow-y:auto;background:#fff;color:#111827;
  border-radius:22px 22px 0 0;box-shadow:0 -12px 32px rgba(15,18,25,.18);z-index:99991;will-change:transform}
.cs-sheet *{box-sizing:border-box}
.cs-sheet button{font-family:inherit;cursor:pointer}
.cs-sheet button:disabled{opacity:.6;cursor:default}
.cs-sheet :focus-visible{outline:2px solid var(--cs-color);outline-offset:2px}
.cs-handle{flex:none;width:36px;height:4px;margin:6px auto 0;border-radius:2px;background:#d9dde4}
.cs-head{flex:none;height:46px;padding:0 16px;display:flex;align-items:center;gap:8px;border-bottom:1px solid #eceef2}
.cs-head h2{flex:1;margin:0;font-size:15px;line-height:20px;font-weight:700;letter-spacing:-.01em;color:inherit}
.cs-reply{display:flex;align-items:center;gap:5px;font-size:11px;color:#5f6775}
.cs-dot{width:6px;height:6px;border-radius:50%;background:#16a34a}
.cs-close{width:32px;height:32px;padding:0;border:0;border-radius:50%;background:#f3f4f6;color:#374151;display:flex;align-items:center;justify-content:center}
.cs-form{flex:1;display:flex;flex-direction:column}
.cs-body{padding:8px 16px 0;display:flex;flex-direction:column;gap:6px}
.cs-row{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.cs-row.cs-one{grid-template-columns:minmax(0,1fr)}
.cs-field{display:flex;flex-direction:column;gap:2px;min-width:0}
.cs-label{display:flex;justify-content:space-between;font-size:11px;line-height:14px;font-weight:600}
.cs-label span{font-weight:400;color:#5f6775}
.cs-field input,.cs-field textarea{width:100%;min-width:0;margin:0;border:1px solid #d9dde4;border-radius:10px;background:#fff;color:#111827;font-family:inherit;font-size:13px}
.cs-field input{height:34px;padding:0 10px}
.cs-field textarea{height:48px;padding:6px 10px;line-height:1.35;resize:none}
.cs-field ::placeholder{color:#6b7280}
.cs-chips{display:flex;flex-wrap:wrap;gap:6px}
.cs-chip{height:26px;padding:0 10px;border:1px solid #d9dde4;border-radius:13px;background:#fff;color:#374151;font-size:11px;font-weight:500}
.cs-foot{flex:none;margin-top:auto;height:52px;padding:0 16px;display:flex;align-items:center;justify-content:space-between;gap:10px;border-top:1px solid #eceef2}
.cs-note{flex:1;font-size:11px;color:#5f6775}
.cs-send{height:36px;padding:0 16px;border:0;border-radius:18px;background:var(--cs-color);color:#fff;display:flex;align-items:center;gap:7px;font-size:13px;font-weight:600}
`;

function Icon({ d }) {
  return (
    <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}

function Sheet({ type, onClose, onSend, backdrop, reduced }) {
  const config = TYPES[type];
  const [form, setForm] = useState({ name: "", extra: "", email: "", message: "" });
  const [note, setNote] = useState("Direct and private");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const addChip = (text) =>
    setForm((f) => ({
      ...f,
      message: (f.message ? `${f.message} ${text}` : text).slice(0, 500),
    }));

  async function submit(e) {
    e.preventDefault();
    const valid =
      form.name.trim() && form.message.trim() && /^\S+@\S+\.\S+$/.test(form.email);
    if (!valid) return setNote("Add your name, a valid email and a message.");
    if (!onSend) return setNote("Sending isn't connected yet.");

    setSending(true);
    setNote("Sending...");
    try {
      await onSend({ type, ...form });
      setForm({ name: "", extra: "", email: "", message: "" });
      setNote("Message sent.");
    } catch {
      setNote("Couldn't send. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <style>{css}</style>
      {backdrop && (
        <motion.div
          className="cs-backdrop"
          onClick={onClose}
          aria-hidden="true"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition: reduced ? { duration: 0.01 } : { duration: 0.28, ease: [0.22, 1, 0.36, 1] } }}
          exit={{ opacity: 0, transition: reduced ? { duration: 0.01 } : { duration: 0.24, ease: [0.4, 0, 1, 1] } }}
        />
      )}
      <motion.section
        className="cs-sheet"
        role="dialog"
        aria-modal={backdrop ? "true" : undefined}
        aria-label={config.title}
        style={{ "--cs-color": config.color }}
        initial={reduced ? { opacity: 0 } : { y: "100%" }}
        animate={reduced ? { opacity: 1, transition: { duration: 0.01 } } : { y: 0, transition: { duration: 0.42, ease: [0.32, 0.72, 0, 1] } }}
        exit={reduced ? { opacity: 0, transition: { duration: 0.01 } } : { y: "100%", transition: { duration: 0.28, ease: [0.32, 0, 0.67, 0] } }}
      >
        <div className="cs-handle" aria-hidden="true" />
        <div className="cs-head">
          <h2>{config.title}</h2>
          <div className="cs-reply"><span className="cs-dot" />Replies &lt;24h</div>
          <button type="button" className="cs-close" aria-label="Close" onClick={onClose}>
            <Icon d="M6 6l12 12M18 6 6 18" />
          </button>
        </div>

        <form className="cs-form" onSubmit={submit} noValidate>
          <div className="cs-body">
            <div className={config.extra ? "cs-row" : "cs-row cs-one"}>
              <label className="cs-field">
                <div className="cs-label">Your name</div>
                <input value={form.name} onChange={set("name")} placeholder="Your name"
                  autoComplete="name" />
              </label>
              {config.extra && (
                <label className="cs-field">
                  <div className="cs-label">{config.extra.label}<span>Optional</span></div>
                  <input value={form.extra} onChange={set("extra")}
                    placeholder={config.extra.placeholder} />
                </label>
              )}
            </div>

            <label className="cs-field">
              <div className="cs-label">Email address</div>
              <input type="email" value={form.email} onChange={set("email")}
                placeholder="you@example.com" autoComplete="email" />
            </label>

            <label className="cs-field">
              <div className="cs-label">Message<span>{form.message.length}/500</span></div>
              <textarea value={form.message} onChange={set("message")} maxLength={500}
                placeholder={config.message} />
            </label>

            <div className="cs-chips">
              {config.chips.map(([label, text]) => (
                <button type="button" className="cs-chip" key={label}
                  onClick={() => addChip(text)}>
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="cs-foot">
            <div className="cs-note" role="status">{note}</div>
            <button type="submit" className="cs-send" disabled={sending}>
              Send message <Icon d="M5 12h14M13 6l6 6-6 6" />
            </button>
          </div>
        </form>
      </motion.section>
    </>
  );
}

export default function ContactSheet({ type, onClose, onSend, backdrop = true }) {
  const reduced = useReducedMotion();
  const active = Boolean(TYPES[type]);

  useEffect(() => {
    if (!active) return undefined;
    return acquireBodyScrollLock();
  }, [active]);

  if (typeof document === "undefined") return null;

  // key resets the form when the visitor switches type
  return createPortal(
    <AnimatePresence>
      {active && (
        <Sheet
          key={type}
          type={type}
          onClose={onClose}
          onSend={onSend}
          backdrop={backdrop}
          reduced={reduced}
        />
      )}
    </AnimatePresence>,
    document.body
  );
}
