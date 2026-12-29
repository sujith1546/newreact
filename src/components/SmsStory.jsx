import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from "framer-motion";
import { useRevealReady } from "../context/RevealContext";

const STEPS = ["Receive", "Mask", "Retrieve", "Verdict"];
const CAPTIONS = [
  "A bank-style SMS comes in",
  "Private details are hidden",
  "Related terms are looked up",
  "The message gets a risk verdict",
];
const DURATION = 3000;

/* Spring pop-in, with an optional gentle float afterwards */
const Pop = ({ children, d = 0, float, className = "", style }) => (
  <motion.div
    className={`ss-abs ${className}`}
    style={style}
    initial={{ opacity: 0, scale: 0.7, y: 18 }}
    animate={{ opacity: 1, scale: 1, y: 0 }}
    transition={{ type: "spring", stiffness: 260, damping: 18, delay: d }}
  >
    <div className={float ? "ss-bob" : ""}>{children}</div>
  </motion.div>
);

const Message = () => (
  <div className="ss-msg">
    <small>VM-BANK · sample</small>
    <p>Rs 9,999 debited from a/c 48213907. Click link to reverse.</p>
  </div>
);

/* Each digit funnels into the filter, is processed, then fans out again */
function Mask() {
  const slot = (i) => 122 + i * 24 + (i > 3 ? 10 : 0);
  const start = (i) => 0.35 + i * 0.13;
  const travel = 0.55;

  return (
    <svg className="ss-scene" viewBox="0 0 340 200" fill="none" fontWeight="700" textAnchor="middle">
      {[[10, "Original"], [142, "Masked"]].map(([y, label]) => (
        <g key={label}>
          <rect x="14" y={y} width="312" height="48" rx="14" fill="var(--ss-surface)" stroke="var(--ss-line)" />
          <text x="30" y={y + 28} fontSize="11" fill="var(--ss-muted)" textAnchor="start">{label}</text>
        </g>
      ))}

      {/* guide rails into and out of the filter */}
      {[122, 170, 228].map((x) => (
        <path
          key={x}
          className="ss-flow"
          strokeWidth="1.5"
          strokeDasharray="3 5"
          stroke="var(--ss-rail)"
          d={`M${x} 58C${x} 76 170 68 170 84M170 118C170 134 ${x} 126 ${x} 142`}
        />
      ))}

      {[..."48213907"].map((digit, i) => {
        const x = slot(i);
        const hide = i < 4;
        const t = start(i);
        return (
          <g key={i} fontSize="19">
            <motion.text
              x={x}
              y="41"
              fill="var(--ss-ink)"
              initial={{ opacity: 1 }}
              animate={{ opacity: 0.22 }}
              transition={{ delay: t }}
            >
              {digit}
            </motion.text>

            {/* into the filter */}
            <motion.g
              initial={{ x, y: 34, opacity: 0 }}
              animate={{ x: [x, x, 170], y: [34, 66, 101], scale: [1, 1, 0.3], opacity: [1, 1, 0] }}
              transition={{ delay: t, duration: travel, times: [0, 0.4, 1], ease: "easeIn" }}
            >
              <rect x="-10" y="-13" width="20" height="26" rx="6" fill="var(--ss-blue-soft)" stroke="var(--ss-blue)" />
              <text y="6" fontSize="16" fill="var(--ss-blue-ink)">{digit}</text>
            </motion.g>

            {/* out of the filter */}
            <motion.g
              initial={{ x: 170, y: 101, scale: 0.3, opacity: 0 }}
              animate={{ x, y: 166, scale: 1, opacity: 1 }}
              transition={{ delay: t + travel + 0.12, duration: travel, ease: [0.2, 1.3, 0.4, 1] }}
            >
              {hide ? (
                <>
                  <rect x="-10" y="-13" width="20" height="26" rx="6" fill="var(--ss-blue)" />
                  <circle r="4.5" fill="#fff" />
                </>
              ) : (
                <text y="7" fill="var(--ss-ink)">{digit}</text>
              )}
            </motion.g>
          </g>
        );
      })}

      {/* the filter sits on top, so digits disappear inside it */}
      <motion.rect
        x="94"
        y="84"
        width="152"
        height="34"
        rx="17"
        stroke="var(--ss-blue)"
        strokeWidth="2"
        style={{ transformOrigin: "center", transformBox: "fill-box" }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.6, 0], scale: [1, 1.12, 1.2] }}
        transition={{ delay: 0.8, duration: 0.7, repeat: 2 }}
      />
      <motion.g
        style={{ transformOrigin: "center", transformBox: "fill-box" }}
        initial={{ opacity: 0, scale: 0.6 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 18 }}
      >
        <rect x="94" y="84" width="152" height="34" rx="17" fill="var(--ss-pill-bg)" />
        <path d="M121 93l8 3v5c0 5-3.5 8-8 10-4.5-2-8-5-8-10v-5z" stroke="#60a5fa" strokeWidth="1.8" />
        <text x="178" y="105" fontSize="11.5" fill="var(--ss-pill-ink)">PII filter</text>
      </motion.g>
      <motion.rect
        y="115"
        width="28"
        height="3"
        rx="1.5"
        fill="#60a5fa"
        initial={{ x: 110, opacity: 0 }}
        animate={{ x: [110, 202, 110], opacity: [1, 1, 1] }}
        transition={{ delay: 0.6, duration: 1, repeat: 1 }}
      />
    </svg>
  );
}

const PHRASES = ["debited", "Click link", "reverse"];
const TERMS = ["Unexpected debit", "OTP request", "Phishing link", "KYC expiry", "Reversal scam"];
const HIT = [0, 2, 4]; // row matched by each phrase

/* Phrases from the SMS are wired to their matches in the knowledge base */
function Retrieve() {
  const at = (i) => 0.35 + i * 0.45;
  return (
    <svg className="ss-scene" viewBox="0 0 340 200" fill="none" fontSize="11" fontWeight="600">
      <motion.g initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
        <rect x="190" y="10" width="142" height="180" rx="14" fill="var(--ss-surface)" stroke="var(--ss-line)" />
        <text x="202" y="31" fill="var(--ss-ink)">Knowledge base</text>
        <text x="202" y="44" fill="var(--ss-muted)" fontSize="9">200+ terms</text>
        {TERMS.map((t, row) => {
          const n = HIT.indexOf(row);
          const y = 53 + row * 26;
          return (
            <g key={t}>
              <rect x="198" y={y} width="126" height="22" rx="7" fill="var(--ss-row)" />
              <text x="208" y={y + 15} fontSize="10" fill="var(--ss-muted)">{t}</text>
              {n >= 0 && (
                <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: at(n) + 0.5 }}>
                  <rect x="198" y={y} width="126" height="22" rx="7" fill="var(--ss-blue)" />
                  <text x="208" y={y + 15} fontSize="10" fill="#ffffff">{t}</text>
                </motion.g>
              )}
            </g>
          );
        })}
      </motion.g>

      {PHRASES.map((p, i) => {
        const y = 48 + i * 52;
        const end = 64 + HIT[i] * 26;
        const d = `M106 ${y}C150 ${y} 154 ${end} 198 ${end}`;
        return (
          <g key={p}>
            <motion.path
              d={d}
              stroke="var(--ss-wire)"
              strokeWidth="2"
              initial={{ pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ delay: at(i), duration: 0.55, ease: "easeInOut" }}
            />
            <motion.path
              className="ss-flow"
              d={d}
              stroke="var(--ss-blue)"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeDasharray="3 13"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: at(i) + 0.55 }}
            />
            <motion.g initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.1 }}>
              <rect x="8" y={y - 15} width="98" height="30" rx="9" fill="var(--ss-surface)" stroke="var(--ss-line)" />
              <text x="57" y={y + 4} textAnchor="middle" fill="var(--ss-ink)">{p}</text>
            </motion.g>
            <circle cx="106" cy={y} r="3.5" fill="var(--ss-blue)" />
          </g>
        );
      })}
    </svg>
  );
}

const REASONS = [["Unexpected debit", 0.9], ["Asks you to click", 0.75], ["Pressure to act", 0.55]];
const SHIELD = "M70 28L112 44V82C112 112 94 132 70 142C46 132 28 112 28 82V44Z";

/* Shield draws itself, reasons fill in, then the advice appears */
function Verdict() {
  return (
    <svg className="ss-scene" viewBox="0 0 340 200" fill="none" fontWeight="600">
      <motion.path d={SHIELD} fill="var(--ss-danger-soft)" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.7 }} />
      <motion.path
        d={SHIELD}
        stroke="var(--ss-danger)"
        strokeWidth="3"
        strokeLinejoin="round"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.8, ease: "easeInOut" }}
      />
      <motion.path
        d="M70 62V92M70 108V109"
        stroke="var(--ss-danger)"
        strokeWidth="7"
        strokeLinecap="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.35 }}
      />
      <motion.text
        x="70"
        y="166"
        textAnchor="middle"
        fontSize="15"
        fill="var(--ss-danger-ink)"
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1 }}
      >
        Suspicious
      </motion.text>

      <rect x="136" y="16" width="196" height="128" rx="14" fill="var(--ss-surface)" stroke="var(--ss-line)" />
      <text x="150" y="38" fontSize="11" fill="var(--ss-ink)">Why it was flagged</text>
      {REASONS.map(([label, strength], i) => {
        const y = 58 + i * 28;
        return (
          <motion.g
            key={label}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + i * 0.22 }}
          >
            <text x="150" y={y} fontSize="10" fill="var(--ss-sub)">{label}</text>
            <rect x="150" y={y + 6} width="168" height="6" rx="3" fill="var(--ss-track)" />
            <motion.rect
              x="150"
              y={y + 6}
              height="6"
              rx="3"
              fill="var(--ss-danger)"
              initial={{ width: 0 }}
              animate={{ width: 168 * strength }}
              transition={{ delay: 0.7 + i * 0.22, duration: 0.7, ease: "easeOut" }}
            />
          </motion.g>
        );
      })}

      <motion.g
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 1.5, type: "spring", stiffness: 220, damping: 18 }}
      >
        <rect x="136" y="154" width="196" height="32" rx="10" fill="var(--ss-pill-bg)" />
        <text x="234" y="174" textAnchor="middle" fontSize="11" fill="var(--ss-pill-ink)">Do not click the link</text>
      </motion.g>
    </svg>
  );
}

function Scene({ step }) {
  if (step === 0) {
    return (
      <>
        <i className="ss-halo" />
        <i className="ss-halo" style={{ animationDelay: "1.2s" }} />
        <Pop className="ss-center" d={0.1}><Message /></Pop>
        <Pop style={{ right: 18, top: 16 }} d={0.6} float><span className="ss-chip">New SMS</span></Pop>
      </>
    );
  }
  if (step === 1) return <Mask />;
  if (step === 2) return <Retrieve />;
  return <Verdict />;
}

export default function SmsStory({ isActive = true, embedded = false }) {
  const ref = useRef(null);
  const visible = useInView(ref, { amount: 0.4 });
  const anyVisible = useInView(ref);
  const isRevealed = useRevealReady();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const playing = auto && visible && isActive && isRevealed && !reduce;

  useEffect(() => {
    if (isActive) {
      setStep(0);
      setAuto(true);
    }
  }, [isActive]);

  // Reset cleanly to step 0 only after scrolling completely past the story
  useEffect(() => {
    if (!anyVisible) {
      setStep(0);
      setAuto(true);
    }
  }, [anyVisible]);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setTimeout(() => setStep((s) => (s + 1) % 4), step === 3 ? DURATION + 1500 : DURATION);
    return () => clearTimeout(id);
  }, [step, playing]);

  const stopBubble = (e) => e.stopPropagation();

  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} className={`ss${embedded ? " ss--embedded" : ""}`}>
        <style>{CSS}</style>
        <div className="ss-stage" role="img" aria-label={CAPTIONS[step]}>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${step}-${isActive ? "on" : "off"}-${isRevealed ? "r" : "p"}`}
              className="ss-scene"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
            >
              <Scene step={step} />
            </motion.div>
          </AnimatePresence>
        </div>
        <p className="ss-cap" aria-live={auto && isActive ? "off" : "polite"}>{CAPTIONS[step]}</p>
        <div
          className="ss-tabs"
          onTouchStart={stopBubble}
          onPointerDown={stopBubble}
        >
          {STEPS.map((s, i) => (
            <button
              key={s}
              type="button"
              aria-current={i === step ? "step" : undefined}
              onClick={(e) => {
                e.stopPropagation();
                setStep(i);
                setAuto(false);
              }}
            >
              <span>
                <i
                  key={`${step}-${playing}-${isActive}`}
                  style={i === 3 ? { animationDuration: `${DURATION + 1500}ms` } : undefined}
                  className={i < step || (i === step && !playing) ? "full" : i === step ? "run" : ""}
                />
              </span>
              {s}
            </button>
          ))}
        </div>
      </div>
    </MotionConfig>
  );
}

const CSS = `
.ss{
  --ss-bg:#fff;
  --ss-surface:#fff;
  --ss-stage-a:#fff;
  --ss-stage-b:#eef2f8;
  --ss-grid:#dfe4ec;
  --ss-ink:#191919;
  --ss-sub:#475569;
  --ss-muted:#64748b;
  --ss-line:#e2e6ee;
  --ss-border:#e5e7eb;
  --ss-row:#f4f6fa;
  --ss-track:#f1f3f7;
  --ss-blue:#2563eb;
  --ss-blue-soft:#eff4ff;
  --ss-blue-ink:#1d4ed8;
  --ss-rail:#bfd0f8;
  --ss-wire:#93b4f8;
  --ss-pill-bg:#191919;
  --ss-pill-ink:#fff;
  --ss-danger:#dc2626;
  --ss-danger-soft:#fef2f2;
  --ss-danger-ink:#b91c1c;
  box-sizing:border-box;width:100%;max-width:440px;margin:0 auto;padding:8px 8px 4px;
  border-radius:24px;background:var(--ss-bg);color:var(--ss-ink);
  border:1px solid var(--ss-border);
  box-shadow:0 20px 40px -24px rgba(15,23,42,.35);
  font-family:var(--font-sans,Inter,system-ui,sans-serif)
}
[data-theme="dark"] .ss,.dark .ss{
  --ss-bg:#131720;
  --ss-surface:#1a202d;
  --ss-stage-a:#181e29;
  --ss-stage-b:#0e121a;
  --ss-grid:rgba(255,255,255,.07);
  --ss-ink:#f8fafc;
  --ss-sub:#cbd5e1;
  --ss-muted:#94a3b8;
  --ss-line:rgba(255,255,255,.14);
  --ss-border:rgba(255,255,255,.12);
  --ss-row:rgba(255,255,255,.06);
  --ss-track:rgba(255,255,255,.1);
  --ss-blue:#3b82f6;
  --ss-blue-soft:rgba(59,130,246,.16);
  --ss-blue-ink:#93c5fd;
  --ss-rail:rgba(96,165,250,.38);
  --ss-wire:#60a5fa;
  --ss-pill-bg:#f8fafc;
  --ss-pill-ink:#0f172a;
  --ss-danger:#ef4444;
  --ss-danger-soft:rgba(239,68,68,.16);
  --ss-danger-ink:#fca5a5
}
.ss--embedded{max-width:none;margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.ss *{box-sizing:border-box}
.ss-stage{position:relative;height:210px;overflow:hidden;border-radius:16px;border:1px solid var(--ss-line);background:radial-gradient(120% 90% at 50% 0,var(--ss-stage-a),var(--ss-stage-b))}
.ss-stage::before{content:"";position:absolute;inset:0;background:linear-gradient(var(--ss-grid) 1px,transparent 1px) 0 0/22px 22px,linear-gradient(90deg,var(--ss-grid) 1px,transparent 1px) 0 0/22px 22px;-webkit-mask:radial-gradient(75% 75% at 50%,#000,transparent);mask:radial-gradient(75% 75% at 50%,#000,transparent)}
.ss-scene{position:absolute;inset:0;width:100%;height:100%}
.ss-abs{position:absolute}
.ss-center{inset:0;display:flex;align-items:center;justify-content:center}
.ss-center>div{position:relative}
.ss-msg{width:250px;padding:12px 14px;background:var(--ss-surface);color:var(--ss-ink);border:1px solid var(--ss-line);border-radius:16px 16px 16px 4px;box-shadow:0 14px 28px -14px rgba(0,0,0,.3)}
.ss-msg small{font-size:10px;font-weight:600;color:var(--ss-muted)}
.ss-msg p{margin:4px 0 0;font-size:13.5px;line-height:1.6;color:var(--ss-ink)}
.ss-chip{display:block;padding:6px 11px;border-radius:99px;background:var(--ss-surface);color:var(--ss-ink);border:1px solid var(--ss-line);box-shadow:0 8px 18px -10px rgba(0,0,0,.35);font-size:11px;font-weight:600;white-space:nowrap}
.ss-bob{animation:ss-bob 4s ease-in-out infinite}
.ss-halo{position:absolute;left:50%;top:50%;width:250px;height:100px;margin:-50px 0 0 -125px;border:1px solid #3b82f6;border-radius:20px;opacity:0;animation:ss-halo 2.4s ease-out infinite}
.ss-cap{margin:10px 2px 4px;font-size:13px;line-height:1.35;font-weight:600;color:var(--ss-ink)}
.ss-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 2px}
.ss-tabs button{min-height:40px;padding:6px 0 4px;border:0;background:none;text-align:left;font-family:inherit;font-size:11px;font-weight:600;color:var(--ss-muted);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.ss-tabs button:focus-visible{outline:2px solid var(--ss-blue);outline-offset:2px;border-radius:4px}
.ss-tabs button[aria-current]{color:var(--ss-ink)}
.ss-tabs button>span{display:block;height:3.5px;margin-bottom:6px;border-radius:4px;background:var(--ss-border);overflow:hidden}
.ss-tabs i{display:block;height:100%;background:var(--ss-blue);transform-origin:left;transform:scaleX(0)}
.ss-tabs i.full{transform:none}
.ss-tabs i.run{animation:ss-fill ${DURATION}ms linear both}
.ss-flow{animation:ss-flow .8s linear infinite}
@keyframes ss-flow{to{stroke-dashoffset:-16}}
@keyframes ss-fill{to{transform:scaleX(1)}}
@keyframes ss-bob{50%{translate:0 -5px}}
@keyframes ss-halo{from{opacity:.4}to{opacity:0;transform:scale(1.35,1.8)}}
@media (prefers-reduced-motion:reduce){.ss *{animation:none!important}.ss-halo{display:none}}
`;
