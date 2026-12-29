import { useEffect, useRef, useState } from "react";
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useInView,
  useMotionValue,
  useReducedMotion,
  useTransform,
} from "framer-motion";
import { useRevealReady } from "../context/RevealContext";

const BLUE = "#2563eb", INK = "#191919", MUTED = "#64748b", LINE = "#e2e6ee", GREEN = "#16a34a";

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
const dotOrigin = { transformOrigin: "center", transformBox: "fill-box" };

const Card = ({ x, y, w, h, fill = "#fff" }) => (
  <rect x={x} y={y} width={w} height={h} rx="12" fill={fill} stroke={LINE} />
);
const T = ({ x, y, size = 11, fill = INK, children }) => (
  <text x={x} y={y} fontSize={size} fill={fill} textAnchor="middle">{children}</text>
);

/* ---------- Financial sentiment ---------- */

/* Read: a headline is scanned, then split into model-ready tokens */
const PIECES = ["[CLS]", "shares", "surge", "on", "profit", "[SEP]"];
const Headline = () => (
  <>
    <motion.g {...rise()}>
      <Card x={20} y={14} w={300} h={70} />
      <circle cx="38" cy="33" r="4" fill="#dc2626" />
      <text x="48" y="37" fontSize="10" fill={MUTED}>Sample market news</text>
      <text x="34" y="65" fontSize="15" fill={INK}>Shares surge on strong profit</text>
    </motion.g>
    <motion.rect
      y="18"
      width="3"
      height="62"
      rx="1.5"
      fill={BLUE}
      initial={{ attrX: 26, opacity: 0 }}
      animate={{ attrX: 312, opacity: [0, 1, 0] }}
      transition={{ delay: 0.3, duration: 1, ease: "easeInOut" }}
    />
    <motion.path d="M170 84V104" stroke={BLUE} strokeWidth="2" {...draw(1.2, 0.3)} />
    {PIECES.map((piece, i) => {
      const x = 39 + i * 52.4;
      const special = i === 0 || i === 5;
      return (
        <motion.g
          key={piece}
          initial={{ opacity: 0, x: (170 - x) * 0.8, y: -30 }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ delay: 1.35 + i * 0.09, type: "spring", stiffness: 220, damping: 18 }}
        >
          <rect x={x - 24} y="108" width="48" height="30" rx="9" fill={special ? INK : "#fff"} stroke={LINE} />
          <T x={x} y={127} size={10} fill={special ? "#fff" : INK}>{piece}</T>
          <motion.g {...rise(2.1 + i * 0.07)}>
            <rect x={x - 11} y="146" width="22" height="18" rx="6" fill="#e8f0fe" />
            <T x={x} y={159} size={10} fill={BLUE}>1</T>
          </motion.g>
        </motion.g>
      );
    })}
    <motion.g {...rise(2.5)}>
      <T x={170} y={188} size={10} fill={MUTED}>Tokens and attention mask</T>
    </motion.g>
  </>
);

/* Each word's weights in turn, then every word compared in one grid.
   Illustrative values: each row adds up to 100 */
const WORDS = ["Shares", "surge", "on", "strong", "profit"];
const WEIGHTS = [
  [38, 34, 4, 8, 16],
  [24, 30, 3, 13, 30],
  [10, 28, 14, 20, 28],
  [7, 13, 3, 32, 45],
  [12, 27, 3, 24, 34],
];
const SPRING = { type: "spring", stiffness: 180, damping: 20 };

/* Number that rolls to its new value */
function Percent({ value, ...props }) {
  const n = useMotionValue(0);
  const text = useTransform(n, (v) => `${Math.round(v)}%`);
  useEffect(() => {
    const controls = animate(n, value, { duration: 0.6, ease: "easeOut" });
    return () => controls.stop();
  }, [n, value]);
  return <motion.text {...props}>{text}</motion.text>;
}

function WordBars({ focus }) {
  const row = WEIGHTS[focus];
  const top = Math.max(...row);
  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, scale: 0.94 }}>
      <defs>
        <linearGradient id="st-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#60a5fa" />
          <stop offset="1" stopColor="#1d4ed8" />
        </linearGradient>
      </defs>
      <motion.g key={focus} {...rise()}>
        <T x={170} y={18} size={11.5}>{`How much “${WORDS[focus]}” looks at each word`}</T>
      </motion.g>
      {/* focus pill glides between words */}
      <motion.rect
        y="147"
        width="62"
        height="32"
        rx="11"
        fill="none"
        stroke={BLUE}
        strokeWidth="2"
        initial={{ attrX: 11 }}
        animate={{ attrX: 11 + focus * 64 }}
        transition={SPRING}
      />
      {WORDS.map((word, i) => {
        const x = 42 + i * 64;
        const h = row[i] * 2;
        const best = row[i] === top;
        return (
          <g key={word}>
            <rect x={x - 17} y="42" width="34" height="100" rx="9" fill="#e9edf3" />
            <motion.rect
              x={x - 17}
              width="34"
              rx="9"
              fill={best ? "url(#st-bar)" : "#b9cdf8"}
              initial={{ attrY: 142, height: 0 }}
              animate={{ attrY: 142 - h, height: h }}
              transition={SPRING}
            />
            <motion.g initial={{ y: 0 }} animate={{ y: -h }} transition={SPRING}>
              <Percent
                value={row[i]}
                x={x}
                y="136"
                textAnchor="middle"
                fontSize="11.5"
                fontWeight="700"
                fill={best ? BLUE : MUTED}
              />
            </motion.g>
            <rect
              x={x - 29}
              y="150"
              width="58"
              height="26"
              rx="9"
              fill={i === focus ? INK : "#fff"}
              stroke={LINE}
            />
            <T x={x} y={167} fill={i === focus ? "#fff" : INK}>{word}</T>
          </g>
        );
      })}
      <T x={170} y={194} size={9.5} fill={MUTED}>Illustrative attention weights</T>
    </motion.g>
  );
}

function Matrix() {
  const reduce = useReducedMotion();
  const [row, setRow] = useState(-1);

  useEffect(() => {
    if (reduce) return undefined;
    const id = setTimeout(() => setRow((row + 1) % 5), row < 0 ? 1100 : 700);
    return () => clearTimeout(id);
  }, [row, reduce]);

  const best = row < 0 ? -1 : WEIGHTS[row].indexOf(Math.max(...WEIGHTS[row]));

  return (
    <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {WORDS.map((word, r) => (
        <g key={word}>
          <T x={87 + r * 54} y={16} size={10} fill={r === best ? BLUE : INK}>{word}</T>
          <text x="52" y={43 + r * 32} textAnchor="end" fontSize="10" fill={r === row ? BLUE : INK}>{word}</text>
          {WEIGHTS[r].map((v, c) => (
            <motion.g
              key={c}
              style={dotOrigin}
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: row < 0 || r === row ? 1 : 0.35, scale: r === row && c === best ? 1.12 : 1 }}
              transition={{ ...SPRING, delay: row < 0 ? (r + c) * 0.08 : 0 }}
            >
              <rect x={61 + c * 54} y={24 + r * 32} width="52" height="29" rx="8" fill="#fff" />
              <rect x={61 + c * 54} y={24 + r * 32} width="52" height="29" rx="8" fill={BLUE} opacity={v / 45} />
              <T x={87 + c * 54} y={43 + r * 32} size={10.5} fill={v > 23 ? "#fff" : INK}>{v}</T>
            </motion.g>
          ))}
        </g>
      ))}
      {row >= 0 && (
        <motion.rect
          x="58"
          width="274"
          height="33"
          rx="10"
          fill="none"
          stroke={INK}
          strokeWidth="1.5"
          initial={{ attrY: 22 + row * 32 }}
          animate={{ attrY: 22 + row * 32 }}
          transition={SPRING}
        />
      )}
      <T x={170} y={195} size={10} fill={MUTED}>
        {row < 0
          ? "All words compared, in % (illustrative)"
          : `“${WORDS[row]}” looks most at “${WORDS[best]}” (illustrative)`}
      </T>
    </motion.g>
  );
}

function Tokens() {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState(reduce ? 5 : 0);

  useEffect(() => {
    if (reduce || phase >= 5) return undefined;
    const id = setTimeout(() => setPhase(phase + 1), 1100);
    return () => clearTimeout(id);
  }, [phase, reduce]);

  return (
    <AnimatePresence mode="wait">
      {phase < 5 ? <WordBars key="bars" focus={phase} /> : <Matrix key="grid" />}
    </AnimatePresence>
  );
}

/* Classify: the signal climbs 12 encoder layers, then splits into three scores */
const SCORES = [
  ["Positive", 91, GREEN, 46],
  ["Neutral", 6, "#94a3b8", 100],
  ["Negative", 3, "#dc2626", 154],
];
const Classify = () => (
  <>
    <motion.g {...rise()}>
      <rect x="16" y="12" width="118" height="176" rx="16" fill={INK} />
      <T x={75} y={32} fill="#fff">FinBERT</T>
    </motion.g>
    {Array.from({ length: 12 }, (_, i) => (
      <motion.rect
        key={i}
        x="32"
        y={164 - i * 11}
        width="86"
        height="7"
        rx="3.5"
        initial={{ fill: "#3f3f46" }}
        animate={{ fill: ["#3f3f46", "#bfdbfe", "#3b82f6"] }}
        transition={{ delay: 0.3 + i * 0.1, duration: 0.4 }}
      />
    ))}
    {SCORES.map(([label, value, color, y], i) => (
      <g key={label}>
        <motion.path
          d={`M134 100C160 100 154 ${y} 180 ${y}`}
          stroke={color}
          strokeWidth={i ? 2 : 4}
          {...draw(1.5 + i * 0.12, 0.4)}
        />
        <motion.g {...rise(1.7 + i * 0.15)}>
          <Card x={180} y={y - 22} w={146} h={44} />
          <text x="192" y={y - 4} fontSize="11" fill={INK}>{label}</text>
          <Count
            to={value}
            suffix="%"
            delay={1.8}
            x="312"
            y={y - 4}
            fontSize="11"
            fontWeight="700"
            fill={color}
            textAnchor="end"
          />
          <rect x="192" y={y + 6} width="122" height="6" rx="3" fill="#e9edf3" />
          <motion.rect
            x="192"
            y={y + 6}
            height="6"
            rx="3"
            fill={color}
            initial={{ width: 0 }}
            animate={{ width: 1.22 * value }}
            transition={{ delay: 1.8, duration: 1 }}
          />
        </motion.g>
      </g>
    ))}
  </>
);

/* Result: a hero score card, then how it was reached */
const WAVE = "M14 104C44 104 52 86 82 90S126 110 156 96S204 70 232 80S290 62 326 44";
const ROUTE = [
  [62, "20,000+", "news articles"],
  [170, "FinBERT", "fine-tuned"],
  [278, "3 classes", "of sentiment"],
];
const Accuracy = () => (
  <>
    <defs>
      <linearGradient id="st-hero" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#1e3a8a" />
        <stop offset="1" stopColor="#2563eb" />
      </linearGradient>
    </defs>
    <motion.g {...rise()}>
      <rect x="14" y="10" width="312" height="112" rx="18" fill="url(#st-hero)" />
      <Count to={87} suffix="%" delay={0.3} x="86" y="68" fontSize="50" fontWeight="800" fill="#fff" />
      <text x="166" y="45" fontSize="14" fill="#fff">Accuracy</text>
      <text x="166" y="63" fontSize="10.5" fill="#bfdbfe">Sentiment classification</text>
    </motion.g>
    <motion.path
      d={`${WAVE}V104Q326 122 308 122H32Q14 122 14 104Z`}
      fill="#fff"
      initial={{ opacity: 0 }}
      animate={{ opacity: 0.12 }}
      transition={{ delay: 1.2 }}
    />
    <motion.path d={WAVE} stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" {...draw(0.4, 1.3)} />
    <motion.circle
      cx="326"
      cy="44"
      r="4.5"
      fill="#fff"
      style={dotOrigin}
      initial={{ scale: 0 }}
      animate={{ scale: [0, 1.8, 1] }}
      transition={{ delay: 1.7, duration: 0.5 }}
    />

    <motion.path d="M62 146H278" stroke={BLUE} strokeWidth="2" {...draw(1.1, 1)} />
    {ROUTE.map(([x, big, small], i) => (
      <g key={big}>
        <motion.circle
          cx={x}
          cy="146"
          r="10"
          fill={BLUE}
          style={dotOrigin}
          initial={{ scale: 0 }}
          animate={{ scale: [0, 1.3, 1] }}
          transition={{ delay: 1.1 + i * 0.45 }}
        />
        <motion.path
          d={`M${x - 4} 146l3 3 6-6`}
          stroke="#fff"
          strokeWidth="2"
          strokeLinecap="round"
          {...draw(1.3 + i * 0.45, 0.25)}
        />
        <motion.g {...rise(1.2 + i * 0.45)}>
          <T x={x} y={176} size={13}>{big}</T>
          <T x={x} y={192} size={9.5} fill={MUTED}>{small}</T>
        </motion.g>
      </g>
    ))}
  </>
);

/* ---------- Retail spend prediction ---------- */

/* Counts up to a value once */
function Count({ to, digits = 0, suffix = "", delay = 0, ...props }) {
  const reduce = useReducedMotion();
  const n = useMotionValue(reduce ? to : 0);
  const text = useTransform(n, (v) => v.toFixed(digits) + suffix);
  useEffect(() => {
    if (reduce) return undefined;
    const controls = animate(n, to, { delay, duration: 1.4, ease: "easeOut" });
    return () => controls.stop();
  }, [n, to, delay, reduce]);
  return <motion.text textAnchor="middle" {...props}>{text}</motion.text>;
}

/* Data: raw rows are scanned and cleaned */
const Transactions = () => (
  <>
    <motion.g {...rise()}>
      <Card x={14} y={14} w={196} h={172} />
      <text x="28" y="36" fontSize="11" fill={INK}>UCI online retail</text>
    </motion.g>
    {[0, 1, 2, 3, 4].map((i) => {
      const y = 48 + i * 26;
      return (
        <motion.g
          key={i}
          initial={{ opacity: 0, x: -24 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.15 + i * 0.1 }}
        >
          <motion.rect
            x="24"
            y={y}
            width="176"
            height="21"
            rx="6"
            initial={{ fill: "#f4f6fa" }}
            animate={{ fill: i === 2 ? "#fee2e2" : "#e8f0fe" }}
            transition={{ delay: 0.9 + i * 0.25 }}
          />
          <circle cx="36" cy={y + 10.5} r="4" fill="#94a3b8" />
          <rect x="48" y={y + 8} width={52 + (i % 3) * 14} height="5" rx="2.5" fill="#94a3b8" />
          <rect x="140" y={y + 8} width="22" height="5" rx="2.5" fill="#cbd5e1" />
          <motion.path
            d={i === 2 ? `M179 ${y + 6}l9 9M188 ${y + 6}l-9 9` : `M178 ${y + 11}l4 4 8-8`}
            stroke={i === 2 ? "#dc2626" : BLUE}
            strokeWidth="2.2"
            strokeLinecap="round"
            {...draw(1 + i * 0.25, 0.25)}
          />
        </motion.g>
      );
    })}
    <motion.rect
      x="24"
      width="176"
      height="2"
      fill={BLUE}
      initial={{ attrY: 46, opacity: 0 }}
      animate={{ attrY: 176, opacity: [0, 1, 0] }}
      transition={{ delay: 0.8, duration: 1.4, ease: "linear" }}
    />
    <motion.g {...rise(0.5)}>
      <rect x="222" y="54" width="104" height="92" rx="16" fill={INK} />
      <Count to={397} suffix="k+" delay={0.6} x="274" y="100" fontSize="28" fontWeight="800" fill="#fff" />
      <T x={274} y={124} size={10} fill="#cbd5e1">transactions</T>
    </motion.g>
  </>
);

/* Features: one customer's history becomes three numbers */
const RFM = [
  ["R", "Recency", "12 days", 46],
  ["F", "Frequency", "8 orders", 100],
  ["M", "Monetary", "£640", 154],
];
const Rfm = () => (
  <>
    {RFM.map(([key, , , y], i) => (
      <g key={key}>
        <motion.path
          d={`M88 100C130 100 122 ${y} 164 ${y}`}
          stroke="#93b4f8"
          strokeWidth="2"
          {...draw(0.3 + i * 0.25)}
        />
        <motion.circle
          r="4"
          fill={BLUE}
          initial={{ x: 88, y: 100, opacity: 0 }}
          animate={{ x: [88, 126, 164], y: [100, (100 + y) / 2, y], opacity: [0, 1, 0] }}
          transition={{ delay: 0.6 + i * 0.25, duration: 0.8, repeat: 2 }}
        />
      </g>
    ))}
    <motion.g {...rise()}>
      <circle cx="54" cy="94" r="36" fill="#fff" stroke={LINE} />
      <circle cx="54" cy="85" r="9" fill={INK} />
      <path d="M36 114c2-22 34-22 36 0z" fill={INK} />
      <T x={54} y={148} size={10} fill={MUTED}>Sample customer</T>
    </motion.g>
    {RFM.map(([key, name, value, y], i) => (
      <motion.g key={key} {...rise(0.6 + i * 0.25)}>
        <Card x={164} y={y - 22} w={162} h={44} />
        <rect x="172" y={y - 14} width="28" height="28" rx="8" fill={BLUE} />
        <T x={186} y={y + 5} size={13} fill="#fff">{key}</T>
        <text x="210" y={y + 4} fontSize="11" fill={INK}>{name}</text>
        <text x="316" y={y + 4} fontSize="11" fill={BLUE} textAnchor="end">{value}</text>
      </motion.g>
    ))}
  </>
);

/* Models: each one grows its trees */
const BRANCHES = [
  "M0 0L-22 28",
  "M0 0L22 28",
  "M-22 28L-34 56",
  "M-22 28L-10 56",
  "M22 28L10 56",
  "M22 28L34 56",
];
const NODES = [
  [0, 0],
  [-22, 28],
  [22, 28],
  [-34, 56],
  [-10, 56],
  [10, 56],
  [34, 56],
];
const Models = () => (
  <>
    {["XGBoost", "LightGBM", "Random Forest"].map((name, m) => {
      const x = 62 + m * 108;
      const t = m * 0.3;
      return (
        <motion.g key={name} {...rise(t * 0.5)}>
          <Card x={x - 49} y={18} w={98} h={164} />
          <g transform={`translate(${x} 40)`}>
            {BRANCHES.map((d, i) => (
              <motion.path key={d} d={d} stroke="#93b4f8" strokeWidth="2" {...draw(t + 0.3 + i * 0.12, 0.3)} />
            ))}
            {NODES.map(([cx, cy], i) => (
              <motion.circle
                key={i}
                cx={cx}
                cy={cy}
                r={i ? 5 : 7}
                fill={i > 2 ? BLUE : INK}
                style={dotOrigin}
                initial={{ scale: 0 }}
                animate={{ scale: [0, 1.4, 1] }}
                transition={{ delay: t + 0.25 + i * 0.12 }}
              />
            ))}
          </g>
          <T x={x} y={130} size={11}>{name}</T>
          <rect x={x - 36} y="146" width="72" height="5" rx="2.5" fill="#e9edf3" />
          <motion.rect
            x={x - 36}
            y="146"
            height="5"
            rx="2.5"
            fill={BLUE}
            initial={{ width: 0 }}
            animate={{ width: 72 }}
            transition={{ delay: t + 0.3, duration: 1.3 }}
          />
          <motion.g {...rise(t + 1.6)}>
            <T x={x} y={170} size={9.5} fill={GREEN}>✓ Trained</T>
          </motion.g>
        </motion.g>
      );
    })}
  </>
);

/* Predict: history, then the next 30 days */
const PAST = "M20 150L48 128L76 140L104 108L132 120L160 92L196 102";
const NEXT = "M196 102C220 98 228 76 250 82S290 62 318 52";
const Forecast = () => (
  <>
    <defs>
      <linearGradient id="st-area" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={BLUE} stopOpacity="0.22" />
        <stop offset="1" stopColor={BLUE} stopOpacity="0" />
      </linearGradient>
    </defs>
    {[80, 122, 166].map((y) => <path key={y} d={`M20 ${y}H320`} stroke={LINE} />)}
    <motion.rect
      x="196"
      y="44"
      height="122"
      fill="#eff4ff"
      initial={{ width: 0 }}
      animate={{ width: 124 }}
      transition={{ delay: 0.9, duration: 0.6 }}
    />
    <motion.path
      d={`${PAST}V166H20Z`}
      fill="url(#st-area)"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay: 0.7 }}
    />
    <motion.path d={PAST} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" {...draw(0, 0.9)} />
    <motion.path d={NEXT} stroke={BLUE} strokeWidth="3.5" strokeLinecap="round" {...draw(1.2, 0.9)} />
    <motion.circle
      cx="318"
      cy="52"
      r="6"
      fill={BLUE}
      style={dotOrigin}
      initial={{ scale: 0 }}
      animate={{ scale: 1 }}
      transition={{ delay: 2.1, type: "spring" }}
    />
    <motion.circle
      cx="318"
      cy="52"
      r="6"
      stroke={BLUE}
      strokeWidth="2"
      style={dotOrigin}
      initial={{ opacity: 0 }}
      animate={{ scale: [1, 2.6], opacity: [0.8, 0] }}
      transition={{ delay: 2.2, duration: 1.2, repeat: Infinity }}
    />
    <T x={258} y={184} size={10} fill={BLUE}>Next 30 days</T>
    <T x={100} y={184} size={10} fill={MUTED}>Purchase history</T>
    <motion.g {...rise(0.3)}>
      <rect x="20" y="12" width="112" height="48" rx="13" fill={INK} />
      <Count to={0.883} digits={3} delay={1.2} x="76" y="37" fontSize="20" fontWeight="800" fill="#fff" />
      <T x={76} y={52} size={9} fill="#cbd5e1">R² score</T>
    </motion.g>
  </>
);

/* ---------- Shared player ---------- */

function Story({ steps }) {
  const ref = useRef(null);
  const visible = useInView(ref, { amount: 0.4 });
  const anyVisible = useInView(ref);
  const isRevealed = useRevealReady();
  const reduce = useReducedMotion();
  const [step, setStep] = useState(0);
  const [auto, setAuto] = useState(true);
  const playing = auto && visible && isRevealed && !reduce;
  const [, caption, Scene, duration = 3200, tools] = steps[step];

  // Reset cleanly to step 0 only after scrolling completely past the story
  useEffect(() => {
    if (!anyVisible) {
      setStep(0);
      setAuto(true);
    }
  }, [anyVisible]);

  useEffect(() => {
    if (!playing) return undefined;
    const id = setTimeout(() => setStep((s) => (s + 1) % steps.length), duration);
    return () => clearTimeout(id);
  }, [step, playing, duration, steps.length]);

  const stopBubble = (e) => e.stopPropagation();

  return (
    <MotionConfig reducedMotion="user">
      <div ref={ref} className="st">
        <style>{CSS}</style>
        <div className="st-stage" role="img" aria-label={caption}>
          <AnimatePresence mode="wait">
            <motion.svg
              key={`${step}-${isRevealed ? "r" : "p"}`}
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
        <p aria-live={auto ? "off" : "polite"}>{caption}</p>
        {tools && (
          <ul className="st-tools" key={step}>
            {tools.map((tool, i) => (
              <motion.li key={tool} {...rise(i * 0.08)}>{tool}</motion.li>
            ))}
          </ul>
        )}
        <div className="st-tabs" onTouchStart={stopBubble} onPointerDown={stopBubble}>
          {steps.map(([name], i) => (
            <button
              key={name}
              type="button"
              aria-current={i === step ? "step" : undefined}
              onClick={() => {
                setStep(i);
                setAuto(false);
              }}
            >
              <span>
                <i
                  key={`${step}-${playing}`}
                  style={{ animationDuration: `${duration}ms` }}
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
  ["Read", "News text is cleaned and tokenised", Headline, 4200, ["Python", "NLP", "Hugging Face"]],
  ["Attend", "Each word weighs every other word", Tokens, 10500, ["Attention masking", "Transformers"]],
  ["Classify", "Sample scores for this headline", Classify, 4200, ["FinBERT", "TensorFlow", "Softmax"]],
  ["Result", "Tested at 87% accuracy", Accuracy, 4000, ["Machine Learning", "Evaluation"]],
];
const RETAIL = [
  ["Data", "UCI transaction data is cleaned", Transactions, 3800, ["Python", "Pandas", "NumPy"]],
  ["Features", "Customer behaviour becomes RFM features", Rfm, 3800, ["Pandas", "RFM", "Temporal features"]],
  ["Models", "Models are trained and benchmarked", Models, 4000, ["Scikit-learn", "XGBoost", "LightGBM", "Random Forest"]],
  ["Predict", "30-day customer spend is predicted", Forecast, 4200, ["Python", "R² 0.883", "Dual pipelines"]],
];

export const SentimentStory = () => <Story steps={SENTIMENT} />;
export const RetailStory = () => <Story steps={RETAIL} />;

const CSS = `
.st{box-sizing:border-box;width:100%;max-width:440px;margin:0 auto;padding:8px 8px 4px;border-radius:24px;background:#fff;color:#191919;border:1px solid #e5e7eb;box-shadow:0 20px 40px -24px rgba(15,23,42,.35);font-family:var(--font-sans,Inter,sans-serif)}
.st *{box-sizing:border-box}
.st-stage{position:relative;height:210px;border-radius:18px;overflow:hidden;background:radial-gradient(120% 90% at 50% 0,#fff,#eef2f8)}
.st-stage svg{display:block;width:100%;height:100%}
.st p{margin:12px 8px 6px;font-size:14px;font-weight:600;color:#191919}
[data-theme="dark"] .st p,.dark .st p{color:#f8fafc}
.st-tools{display:flex;flex-wrap:wrap;gap:6px;margin:0 8px 8px;padding:0;list-style:none}
.st-tools li{padding:4px 10px;border:1px solid #e2e6ee;border-radius:99px;font-size:11px;font-weight:600;color:#475569}
.st-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:0 8px}
.st-tabs button{min-height:44px;padding:6px 0;border:0;background:none;text-align:left;font-family:inherit;font-size:11px;font-weight:600;color:#64748b;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.st-tabs button:focus-visible{outline:2px solid #2563eb;outline-offset:2px;border-radius:4px}
.st-tabs button[aria-current]{color:#191919}
[data-theme="dark"] .st-tabs button,.dark .st-tabs button{color:#94a3b8}
[data-theme="dark"] .st-tabs button[aria-current],.dark .st-tabs button[aria-current]{color:#f8fafc}
.st-tabs span{display:block;height:4px;margin-bottom:7px;border-radius:4px;background:#e5e7eb;overflow:hidden}
[data-theme="dark"] .st-tabs span,.dark .st-tabs span{background:rgba(255,255,255,.14)}
.st-tabs i{display:block;height:100%;background:#2563eb;transform-origin:left;transform:scaleX(0)}
.st-tabs i.full{transform:none}
.st-tabs i.run{animation:st-fill 3200ms linear both}
@keyframes st-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@media (prefers-reduced-motion:reduce){.st *{animation:none!important}}
`;
