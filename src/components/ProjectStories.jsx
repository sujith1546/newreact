import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useInView, useReducedMotion } from "framer-motion";

const DURATION = 3200;

const rise = (delay = 0) => ({
  initial: { opacity: 0, y: 14 },
  animate: { opacity: 1, y: 0 },
  transition: { delay, type: "spring", stiffness: 240, damping: 20 },
});
const draw = (delay = 0, duration = 0.7) => ({
  initial: { pathLength: 0, opacity: 0 },
  animate: { pathLength: 1, opacity: 1 },
  transition: { delay, duration, ease: "easeInOut" },
});

const Card = ({ x, y, w, h, fill = "var(--st-surface)" }) => (
  <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke="var(--st-line)" />
);
const T = ({ x, y, size = 11, fill = "var(--st-ink)", children }) => (
  <text x={x} y={y} fontSize={size} fill={fill} textAnchor="middle">{children}</text>
);

/* ---------- Financial sentiment ---------- */

const Headline = () => (
  <>
    {[2, 1].map((n) => (
      <g key={n} opacity="0.5">
        <motion.g {...rise(n * 0.1)}>
          <Card x={30 + n * 14} y={52 - n * 16} w={280 - n * 28} h={92} />
        </motion.g>
      </g>
    ))}
    <motion.g {...rise(0.35)}>
      <Card x={30} y={56} w={280} h={96} />
      <T x={170} y={80} size={10} fill="var(--st-muted)">Sample headline</T>
      <T x={170} y={108} size={14}>Company shares surge after</T>
      <T x={170} y={128} size={14}>strong quarterly profit</T>
    </motion.g>
  </>
);

const TOKENS = [["shares", 52], ["surge", 130], ["strong", 210], ["profit", 288]];
const Tokens = () => (
  <>
    {[
      ["M130 112C130 40 288 40 288 112", 0.7],
      ["M52 112C52 68 130 68 130 112", 0.95],
      ["M210 112C210 76 288 76 288 112", 1.2],
    ].map(([d, at], i) => (
      <motion.path key={d} d={d} stroke="var(--st-blue)" strokeWidth={3 - i * 0.6} {...draw(at)} />
    ))}
    {TOKENS.map(([word, x], i) => (
      <motion.g key={word} {...rise(i * 0.12)}>
        <Card x={x - 34} y={112} w={68} h={34} />
        <T x={x} y={133} size={12}>{word}</T>
      </motion.g>
    ))}
    <motion.g {...rise(1.5)}>
      <T x={170} y={178} fill="var(--st-muted)">Attention links related words</T>
    </motion.g>
  </>
);

const Classify = () => (
  <>
    <motion.g {...rise()}>
      <rect x="14" y="78" width="88" height="44" rx="14" fill="var(--st-pill-bg)" />
      <T x={58} y={105} size={12} fill="var(--st-pill-ink)">FinBERT</T>
    </motion.g>
    {[
      ["Positive", 1, "var(--st-green)"],
      ["Neutral", 0.22, "#94a3b8"],
      ["Negative", 0.1, "var(--st-danger)"],
    ].map(([label, v, color], i) => {
      const y = 44 + i * 56;
      return (
        <g key={label}>
          <motion.path d={`M102 100C130 100 126 ${y} 152 ${y}`} stroke={color} strokeWidth="2" {...draw(0.2 + i * 0.1)} />
          <text x="160" y={y - 7} fontSize="11" fill="var(--st-ink)">{label}</text>
          <rect x="160" y={y} width="164" height="9" rx="4.5" fill="var(--st-track)" />
          <motion.rect
            x="160"
            y={y}
            height="9"
            rx="4.5"
            fill={color}
            initial={{ width: 0 }}
            animate={{ width: 164 * v * 0.9 }}
            transition={{ delay: 0.8 + i * 0.12, duration: 0.9, ease: "easeOut" }}
          />
        </g>
      );
    })}
  </>
);

const Accuracy = () => (
  <>
    <circle cx="96" cy="100" r="62" stroke="var(--st-track)" strokeWidth="14" />
    <motion.circle
      cx="96"
      cy="100"
      r="62"
      stroke="var(--st-blue)"
      strokeWidth="14"
      strokeLinecap="round"
      transform="rotate(-90 96 100)"
      initial={{ pathLength: 0 }}
      animate={{ pathLength: 0.87 }}
      transition={{ duration: 1.4, ease: "easeOut" }}
    />
    <motion.g {...rise(0.4)}>
      <T x={96} y={106} size={28}>87%</T>
      <T x={96} y={124} size={10} fill="var(--st-muted)">accuracy</T>
    </motion.g>
    <motion.g {...rise(1)}>
      <Card x={188} y={66} w={138} h={68} />
      <T x={257} y={96} size={20}>20,000+</T>
      <T x={257} y={116} size={10} fill="var(--st-muted)">financial news articles</T>
    </motion.g>
  </>
);

/* ---------- Retail spend prediction ---------- */

const Transactions = () => (
  <>
    {[0, 1, 2, 3].map((i) => (
      <motion.g
        key={i}
        initial={{ opacity: 0, x: -60 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: i * 0.18, type: "spring", stiffness: 200, damping: 20 }}
      >
        <Card x={20} y={22 + i * 42} w={180} h={32} />
        <circle cx="38" cy={38 + i * 42} r="7" fill="var(--st-blue-soft)" />
        <rect x="54" y={34 + i * 42} width={70 - i * 8} height="7" rx="3.5" fill="var(--st-bar-muted)" />
        <rect x="156" y={34 + i * 42} width="30" height="7" rx="3.5" fill="var(--st-blue)" />
      </motion.g>
    ))}
    <motion.g {...rise(0.9)}>
      <T x={266} y={98} size={28}>397k+</T>
      <T x={266} y={118} fill="var(--st-muted)">transactions</T>
    </motion.g>
  </>
);

const Rfm = () => (
  <>
    {[["Recency", "Last purchase"], ["Frequency", "How often"], ["Monetary", "How much"]].map(([name, sub], i) => {
      const x = 62 + i * 108;
      return (
        <motion.g key={name} {...rise(i * 0.25)}>
          <Card x={x - 48} y={30} w={96} h={140} />
          {i === 0 && (
            <>
              <circle cx={x} cy="74" r="22" stroke="var(--st-line)" strokeWidth="4" />
              <motion.path d={`M${x} 60V74L${x + 11} 81`} stroke="var(--st-blue)" strokeWidth="4" strokeLinecap="round" {...draw(0.6)} />
            </>
          )}
          {i > 0 && [0, 1, 2].map((b) => (
            <motion.rect
              key={b}
              x={x - 22 + b * 16}
              y={96 - (18 + b * 12)}
              width="12"
              height={18 + b * 12}
              rx="3"
              fill="var(--st-blue)"
              style={{ originY: 1, transformBox: "fill-box" }}
              initial={{ scaleY: 0 }}
              animate={{ scaleY: 1 }}
              transition={{ delay: 0.5 + i * 0.25 + b * 0.12 }}
            />
          ))}
          <T x={x} y={130} size={12}>{name}</T>
          <T x={x} y={148} size={9.5} fill="var(--st-muted)">{sub}</T>
        </motion.g>
      );
    })}
  </>
);

const Models = () => (
  <>
    <motion.g {...rise()}>
      <Card x={110} y={14} w={120} h={34} />
      <T x={170} y={35}>RFM features</T>
    </motion.g>
    {["XGBoost", "LightGBM", "Random Forest"].map((name, i) => {
      const x = 62 + i * 108;
      return (
        <g key={name}>
          <motion.path d={`M170 48C170 84 ${x} 70 ${x} 106`} stroke="var(--st-blue)" strokeWidth="2" {...draw(0.3 + i * 0.2)} />
          <motion.g {...rise(0.8 + i * 0.2)}>
            <rect x={x - 48} y="106" width="96" height="44" rx="12" fill="var(--st-pill-bg)" />
            <T x={x} y={133} fill="var(--st-pill-ink)">{name}</T>
          </motion.g>
        </g>
      );
    })}
    <motion.g {...rise(1.6)}>
      <T x={170} y={180} fill="var(--st-muted)">Models compared side by side</T>
    </motion.g>
  </>
);

const PAST = "M20 148L52 126L84 136L116 104L148 114L180 88L212 96";
const Forecast = () => (
  <>
    {[60, 105, 150].map((y) => <path key={y} d={`M20 ${y}H320`} stroke="var(--st-line)" />)}
    <rect x="212" y="40" width="108" height="124" rx="8" fill="var(--st-blue-band)" />
    <T x={266} y={180} size={10} fill="var(--st-blue)">Next 30 days</T>
    <motion.path d={PAST} stroke="var(--st-ink)" strokeWidth="3" strokeLinejoin="round" {...draw(0, 1)} />
    <motion.path
      d="M212 96L246 80L282 84L314 62"
      stroke="var(--st-blue)"
      strokeWidth="3"
      strokeDasharray="6 6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 1 }}
    />
    <motion.circle cx="314" cy="62" r="6" fill="var(--st-blue)" {...rise(1.3)} />
    <motion.g {...rise(1.5)}>
      <rect x="20" y="16" width="104" height="44" rx="12" fill="var(--st-pill-bg)" />
      <T x={72} y={39} size={17} fill="var(--st-pill-ink)">0.883</T>
      <T x={72} y={53} size={9} fill="var(--st-pill-muted)">R² score</T>
    </motion.g>
  </>
);

/* ---------- Shared player ---------- */

function Story({ steps, isActive = true, embedded = false }) {
  const ref = useRef(null);
  const visible = useInView(ref, { amount: 0.4 });
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const playing = auto && visible && isActive && !reduce;
  const [, caption, Scene] = steps[step];

  useEffect(() => {
    if (isActive) {
      setStep(0);
      setAuto(true);
    }
  }, [isActive]);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setTimeout(() => setStep((s) => (s + 1) % steps.length), DURATION);
    return () => clearTimeout(id);
  }, [step, playing, steps.length]);

  const stopBubble = (e) => e.stopPropagation();

  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} className={`st${embedded ? " st--embedded" : ""}`}>
        <style>{CSS}</style>
        <div className="st-stage" role="img" aria-label={caption}>
          <AnimatePresence mode="wait">
            <motion.svg
              key={`${step}-${isActive ? "on" : "off"}`}
              viewBox="0 0 340 200"
              fill="none"
              fontWeight="600"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <Scene />
            </motion.svg>
          </AnimatePresence>
        </div>
        <p aria-live={auto && isActive ? "off" : "polite"}>{caption}</p>
        <div
          className="st-tabs"
          onTouchStart={stopBubble}
          onPointerDown={stopBubble}
        >
          {steps.map(([name], i) => (
            <button
              key={name}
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
                  className={i < step || (i === step && !playing) ? "full" : i === step ? "run" : ""}
                />
              </span>
              {name}
            </button>
          ))}
        </div>
      </div>
    </MotionConfig>
  );
}

const SENTIMENT = [
  ["Read", "A financial headline comes in", Headline],
  ["Attend", "Key words are linked together", Tokens],
  ["Classify", "FinBERT scores the sentiment", Classify],
  ["Result", "Tested at 87% accuracy", Accuracy],
];
const RETAIL = [
  ["Data", "UCI transaction data is loaded", Transactions],
  ["Features", "Customer behaviour becomes RFM features", Rfm],
  ["Models", "Several models are benchmarked", Models],
  ["Predict", "30-day customer spend is predicted", Forecast],
];

export const SentimentStory = (props) => <Story steps={SENTIMENT} {...props} />;
export const RetailStory = (props) => <Story steps={RETAIL} {...props} />;

const CSS = `
.st{
  --st-bg:#fff;
  --st-surface:#fff;
  --st-stage-a:#fff;
  --st-stage-b:#eef2f8;
  --st-grid:#dfe4ec;
  --st-ink:#191919;
  --st-muted:#64748b;
  --st-line:#e2e6ee;
  --st-border:#e5e7eb;
  --st-track:#e9edf3;
  --st-bar-muted:#cbd5e1;
  --st-blue:#2563eb;
  --st-blue-soft:#dbe7fd;
  --st-blue-band:#eff4ff;
  --st-green:#16a34a;
  --st-danger:#dc2626;
  --st-pill-bg:#191919;
  --st-pill-ink:#fff;
  --st-pill-muted:#cbd5e1;
  box-sizing:border-box;width:100%;max-width:440px;margin:0 auto;padding:8px 8px 4px;
  border-radius:24px;background:var(--st-bg);color:var(--st-ink);
  border:1px solid var(--st-border);
  box-shadow:0 20px 40px -24px rgba(15,23,42,.35);
  font-family:var(--font-sans,Inter,system-ui,sans-serif)
}
[data-theme="dark"] .st,.dark .st{
  --st-bg:#131720;
  --st-surface:#1a202d;
  --st-stage-a:#181e29;
  --st-stage-b:#0e121a;
  --st-grid:rgba(255,255,255,.07);
  --st-ink:#f8fafc;
  --st-muted:#94a3b8;
  --st-line:rgba(255,255,255,.14);
  --st-border:rgba(255,255,255,.12);
  --st-track:rgba(255,255,255,.1);
  --st-bar-muted:rgba(255,255,255,.22);
  --st-blue:#3b82f6;
  --st-blue-soft:rgba(59,130,246,.22);
  --st-blue-band:rgba(59,130,246,.12);
  --st-green:#22c55e;
  --st-danger:#ef4444;
  --st-pill-bg:#f8fafc;
  --st-pill-ink:#0f172a;
  --st-pill-muted:#475569
}
.st--embedded{max-width:none;margin:0;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.st *{box-sizing:border-box}
.st-stage{position:relative;height:210px;border-radius:16px;border:1px solid var(--st-line);overflow:hidden;background:radial-gradient(120% 90% at 50% 0,var(--st-stage-a),var(--st-stage-b))}
.st-stage::before{content:"";position:absolute;inset:0;background:linear-gradient(var(--st-grid) 1px,transparent 1px) 0 0/22px 22px,linear-gradient(90deg,var(--st-grid) 1px,transparent 1px) 0 0/22px 22px;-webkit-mask:radial-gradient(75% 75% at 50%,#000,transparent);mask:radial-gradient(75% 75% at 50%,#000,transparent);pointer-events:none}
.st-stage svg{position:relative;z-index:1;display:block;width:100%;height:100%}
.st p{margin:10px 2px 4px;font-size:13px;line-height:1.35;font-weight:600;color:var(--st-ink)}
.st-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 2px}
.st-tabs button{min-height:40px;padding:6px 0 4px;border:0;background:none;text-align:left;font-family:inherit;font-size:11px;font-weight:600;color:var(--st-muted);cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.st-tabs button:focus-visible{outline:2px solid var(--st-blue);outline-offset:2px;border-radius:4px}
.st-tabs button[aria-current]{color:var(--st-ink)}
.st-tabs span{display:block;height:3.5px;margin-bottom:6px;border-radius:4px;background:var(--st-border);overflow:hidden}
.st-tabs i{display:block;height:100%;background:var(--st-blue);transform-origin:left;transform:scaleX(0)}
.st-tabs i.full{transform:none}
.st-tabs i.run{animation:st-fill ${DURATION}ms linear both}
@keyframes st-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.st *{animation:none!important}}
`;
