import { useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig, motion, useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  ChevronDown,
  Database,
  Layers,
  MessageSquare,
  Newspaper,
  Receipt,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import SmsStory from "./SmsStory";
import { SentimentStory, RetailStory } from "./ProjectStories";

/* Text between ** ** is shown in bold */
const PROJECTS = [
  {
    category: "AI / ML",
    title: "SMS Finance Analyzer",
    Graphic: SmsStory,
    value: "600+",
    label: "Requests/hr",
    summary:
      "Built a privacy-first RAG pipeline using Gemini 2.5 Flash and ChromaDB to analyze financial SMS patterns. Features a **200+ term knowledge base**, **multi-factor fraud** detection with **automatic PII masking**, and a Streamlit/FastAPI web app processing **600+ requests/hour** with **sub-2s latency**.",
    steps: [
      "Receive the SMS",
      "Mask personal details",
      "Retrieve related terms",
      "Judge fraud risk",
    ],
    tags: ["Python", "ChromaDB", "Gemini API", "Streamlit", "FastAPI", "RAG"],
  },
  {
    category: "AI / ML",
    title: "Financial Sentiment Analysis",
    Graphic: SentimentStory,
    value: "87%",
    label: "Accuracy",
    summary:
      "Fine-tuned a pre-trained FinBERT model on **20,000+ financial news articles** to achieve **87% accuracy** in sentiment classification. Implemented advanced NLP preprocessing, attention masking, and a comprehensive evaluation framework to identify key financial indicators.",
    steps: [
      "Read the news text",
      "Apply attention masking",
      "Classify with FinBERT",
      "Evaluate the results",
    ],
    tags: ["Python", "TensorFlow", "FinBERT", "NLP", "Machine Learning"],
  },
  {
    category: "AI / ML",
    title: "Online Retail Spend Prediction",
    Graphic: RetailStory,
    value: "0.883",
    label: "R2 score",
    summary:
      "Engineered an end-to-end ML pipeline on a massive UCI dataset (**397k+ transactions**) to predict 30-day customer spend, achieving an **R2 of 0.883**. Developed robust RFM-based temporal features and dual prediction pipelines, benchmarked against XGBoost and LightGBM.",
    steps: [
      "Prepare the transactions",
      "Build RFM features",
      "Benchmark the models",
      "Predict 30-day spend",
    ],
    tags: ["Python", "Scikit-learn", "XGBoost", "LightGBM", "Random Forest"],
  },
];

function pickStepIcon(step, index, total) {
  const text = `${step?.label || ""} ${step?.name || ""} ${step?.iconName || ""}`.toLowerCase();
  if (text.includes("sms") || text.includes("message")) return MessageSquare;
  if (text.includes("pii") || text.includes("mask") || text.includes("shield") || text.includes("fraud") || text.includes("guard")) return ShieldCheck;
  if (text.includes("chroma") || text.includes("database") || text.includes("vector") || text.includes("rag")) return Database;
  if (text.includes("gemini") || text.includes("llm") || text.includes("brain") || text.includes("finbert") || text.includes("ai")) return Sparkles;
  if (text.includes("news") || text.includes("article")) return Newspaper;
  if (text.includes("receipt") || text.includes("transaction")) return Receipt;
  if (text.includes("feature") || text.includes("slider") || text.includes("rfm") || text.includes("token")) return SlidersHorizontal;
  if (text.includes("ensemble") || text.includes("layer") || text.includes("model")) return Layers;
  if (text.includes("insight") || text.includes("trend") || text.includes("predict") || text.includes("output")) return TrendingUp;
  if (index === 0) return MessageSquare;
  if (index === total - 1) return TrendingUp;
  return Activity;
}

function compactStepLabel(raw = "") {
  const text = String(raw || "").trim();
  if (!text) return "Step";
  if (/sms input/i.test(text)) return "SMS";
  if (/rag \+ gemini/i.test(text)) return "RAG + AI";
  if (/multi-factor fraud/i.test(text)) return "Fraud";
  if (/structured insights/i.test(text)) return "Insights";
  if (/pii mask/i.test(text)) return "PII mask";
  if (/attention masking/i.test(text)) return "Attention";
  if (/sentiment output/i.test(text)) return "Sentiment";
  if (/feature engineering/i.test(text)) return "Features";
  if (/model ensemble/i.test(text)) return "Ensemble";
  if (/30-day prediction/i.test(text)) return "30d pred";
  if (/news input/i.test(text)) return "News";
  if (/transactions/i.test(text)) return "Txns";
  const words = text.split(/\s+/);
  return words.length > 2 ? words.slice(0, 2).join(" ") : text;
}

function PipelinePanel({ steps, reduced, open, onToggle, panelId }) {
  const [stepIndex, setStepIndex] = useState(0);
  const holdUntilRef = useRef(0);
  const total = steps.length;
  const safeIdx = Math.min(stepIndex, Math.max(0, total - 1));
  const active = steps[safeIdx];

  useEffect(() => {
    setStepIndex(0);
    holdUntilRef.current = 0;
  }, [steps]);

  useEffect(() => {
    if (!open || reduced || total <= 1) return undefined;
    const id = setInterval(() => {
      if (Date.now() > holdUntilRef.current && !document.hidden) {
        setStepIndex((prev) => (prev + 1) % total);
      }
    }, 2200);
    return () => clearInterval(id);
  }, [open, reduced, total]);

  if (!total) return null;

  const progress = total > 1 ? safeIdx / (total - 1) : 1;
  const pad = (n) => String(n).padStart(2, "0");
  const railInset = `${Math.round(50 / total)}%`;

  return (
    <div className={`pmc-pipe${open ? " is-open" : ""}`}>
      <button
        type="button"
        className="pmc-pipe-head"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={onToggle}
      >
        <span>How it works</span>
        <span className="pmc-pipe-step">{pad(safeIdx + 1)} / {pad(total)}</span>
        <ChevronDown size={15} aria-hidden="true" />
      </button>

      <div id={panelId} className="pmc-pipe-collapse" aria-hidden={!open}>
        <div className="pmc-pipe-inner">
          <div className="pmc-pipe-body">
            <div
              className="pmc-pipe-nodes"
              style={{ gridTemplateColumns: `repeat(${total}, minmax(0, 1fr))` }}
            >
              <div
                className="pmc-pipe-rail"
                style={{ left: railInset, right: railInset }}
                aria-hidden="true"
              >
                <i style={{ transform: `scaleX(${progress})` }} />
              </div>

              {steps.map((step, idx) => {
                const Icon = pickStepIcon(step, idx, total);
                const isCurrent = idx === safeIdx;
                const isDone = idx <= safeIdx;
                return (
                  <button
                    key={`${step.title || step.name || idx}-${idx}`}
                    type="button"
                    tabIndex={open ? 0 : -1}
                    className={`pmc-node${isDone ? " is-done" : ""}${isCurrent ? " is-on" : ""}`}
                    aria-pressed={isCurrent}
                    onClick={() => {
                      holdUntilRef.current = Date.now() + 8000;
                      setStepIndex(idx);
                    }}
                  >
                    <span className="pmc-node-ico">
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <span className="pmc-node-lbl">
                      {step.shortLabel || compactStepLabel(step.name || step.label)}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="pmc-pipe-cap" aria-live={open ? "polite" : "off"}>
              <b>{active?.name || active?.label || `Step ${safeIdx + 1}`}</b>
              {active?.note && <p>{active.note}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

const rich = (text) =>
  text.split("**").map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

export default function ProjectCard({ onViewDetails, projects = [] }) {
  const [[index, direction], setPage] = useState([0, 1]);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const p = PROJECTS[index];

  const needle = p.title.toLowerCase();
  const liveMatch = (projects || []).find((item) => {
    const title = String(item?.title || "").trim().toLowerCase();
    if (title === needle) return true;
    if (needle.includes("sms") && title.includes("sms")) return true;
    if (needle.includes("sentiment") && title.includes("sentiment")) return true;
    if (needle.includes("retail") && title.includes("retail")) return true;
    return false;
  });
  const pipelineSteps =
    Array.isArray(liveMatch?.steps) && liveMatch.steps.length > 0
      ? liveMatch.steps
      : p.steps.map((label) => ({ name: label, note: "" }));

  const go = (d) => {
    setOpen(false);
    setPage([(index + d + PROJECTS.length) % PROJECTS.length, d]);
  };

  return (
    <MotionConfig reducedMotion="user">
      <style>{CSS}</style>
      <article className="pmc" aria-label="Featured projects">
        <header className="pmc-top">
          <span className="pmc-cat">{p.category}</span>
          <div className="pmc-nav">
            <button type="button" onClick={() => go(-1)} aria-label="Previous project">
              ‹
            </button>
            <span aria-live="polite">
              {index + 1} of {PROJECTS.length}
            </span>
            <button type="button" onClick={() => go(1)} aria-label="Next project">
              ›
            </button>
          </div>
        </header>

        <div className="pmc-progress" aria-hidden="true">
          {PROJECTS.map((x, i) => (
            <span key={x.title}>
              {i === index && (
                <motion.i
                  layoutId="pmc-mark"
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                />
              )}
            </span>
          ))}
        </div>

        <AnimatePresence mode="wait" initial={false} custom={direction}>
          <motion.div
            key={p.title}
            custom={direction}
            variants={{
              in: (d) => ({ opacity: 0, x: 28 * d }),
              on: { opacity: 1, x: 0 },
              out: (d) => ({ opacity: 0, x: -28 * d }),
            }}
            initial="in"
            animate="on"
            exit="out"
            transition={{ duration: 0.22 }}
          >
            <motion.h3
              onPanEnd={(_, info) => {
                if (Math.abs(info.offset.x) > 60) go(info.offset.x < 0 ? 1 : -1);
              }}
            >
              {p.title}
            </motion.h3>

            <p.Graphic />

            <div className="pmc-metric">
              <p>
                <b>{p.value}</b>
                {p.label}
              </p>
              <button
                type="button"
                className="pmc-details-btn"
                onClick={() => onViewDetails?.(p)}
              >
                <span>View details</span>
                <ArrowRight size={14} strokeWidth={2} aria-hidden="true" />
              </button>
            </div>

            <p className="pmc-summary">{rich(p.summary)}</p>

            <PipelinePanel
              steps={pipelineSteps}
              reduced={reduced}
              open={open}
              onToggle={() => setOpen((prev) => !prev)}
              panelId={`pmc-pipe-panel-${index}`}
            />

            <ul className="pmc-tags">
              {p.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          </motion.div>
        </AnimatePresence>
      </article>
    </MotionConfig>
  );
}

/* Scoped .pmc-* prefix avoids colliding with desktop src/components/projects/ProjectCard.css (.pc) */
const CSS = `
.pmc{
  --pmc-bg:#fff;
  --pmc-soft:#f8f9fa;
  --pmc-on:#fff;
  --pmc-ink:#0f172a;
  --pmc-body:#526077;
  --pmc-muted:#64748b;
  --pmc-line:#e5e7eb;
  --pmc-line-soft:#eef0f4;
  --pmc-btn-line:#e2e6ee;
  --pmc-track:#e9edf3;
  --pmc-mark:#191919;
  --pmc-cat-bg:#eff4ff;
  --pmc-cat-ink:#1d4ed8;
  --pmc-metric:#3346a8;
  --pmc-tag-ink:#475569;
  --pmc-shadow:0 18px 40px -28px rgba(15,23,42,.35);
  box-sizing:border-box;width:100%;margin:0;padding:14px 12px 18px;
  overflow:hidden;border:0;border-bottom:1px solid var(--pmc-line);border-radius:0;
  background:var(--pmc-bg);color:var(--pmc-ink);
  box-shadow:none;
  font-family:var(--font-sans,Inter,system-ui,sans-serif);
  -webkit-font-smoothing:antialiased
}
[data-theme="dark"] .pmc,.dark .pmc{
  --pmc-bg:#131720;
  --pmc-soft:#171b23;
  --pmc-on:#0f1217;
  --pmc-ink:#f8fafc;
  --pmc-body:#cbd5e1;
  --pmc-muted:#94a3b8;
  --pmc-line:rgba(255,255,255,.12);
  --pmc-line-soft:rgba(255,255,255,.09);
  --pmc-btn-line:rgba(255,255,255,.16);
  --pmc-track:rgba(255,255,255,.12);
  --pmc-mark:#f8fafc;
  --pmc-cat-bg:rgba(59,130,246,.16);
  --pmc-cat-ink:#93c5fd;
  --pmc-metric:#93c5fd;
  --pmc-tag-ink:#cbd5e1;
  --pmc-shadow:none
}
@media (min-width:560px){
  .pmc{max-width:520px;margin:12px auto;padding:16px 18px 20px;border:1px solid var(--pmc-line);border-radius:20px}
  .pmc-tags{gap:6px}
  .pmc-tags li{padding:4px 10px;font-size:11.5px;letter-spacing:0}
}
.pmc *{box-sizing:border-box}
.pmc button{font-family:inherit;color:inherit;cursor:pointer;touch-action:manipulation;-webkit-tap-highlight-color:transparent}
.pmc button:focus-visible{outline:2px solid var(--pmc-cat-ink);outline-offset:2px}
.pmc-top,.pmc-nav,.pmc-metric{display:flex;align-items:center;justify-content:space-between}
.pmc-cat{padding:4px 10px;border-radius:99px;background:var(--pmc-cat-bg);color:var(--pmc-cat-ink);font-size:11px;font-weight:700;letter-spacing:.01em}
.pmc-nav{gap:8px;font-size:12px;font-weight:600;color:var(--pmc-muted);font-variant-numeric:tabular-nums}
.pmc-nav button{display:grid;place-items:center;width:34px;height:34px;padding:0;border:1px solid var(--pmc-btn-line);border-radius:50%;background:var(--pmc-bg);color:var(--pmc-ink);font-size:20px;line-height:1;transition:border-color .18s,transform .15s}
.pmc-nav button:active{transform:scale(.92)}
.pmc-progress{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}
.pmc-progress span{position:relative;height:3px;border-radius:3px;background:var(--pmc-track)}
.pmc-progress i{position:absolute;inset:0;border-radius:3px;background:var(--pmc-mark)}
.pmc h3{margin:12px 0 10px;font-size:20px;line-height:1.25;font-weight:700;letter-spacing:-.02em;color:var(--pmc-ink);touch-action:pan-y;user-select:none}
/* the animation sits flush edge-to-edge inside the mobile band */
.pmc .ss,.pmc .st{max-width:none;padding:0;border:0;border-radius:0;background:transparent;box-shadow:none}
.pmc .ss-stage,.pmc .st-stage{border-radius:14px}
.pmc .ss-cap,.pmc .st p{margin:10px 0 4px}
.pmc .ss-tabs,.pmc .st-tabs{padding:0}
.pmc .st-tools{display:none}
.pmc .pmc-metric{margin-top:4px;padding-top:12px;border-top:1px solid var(--pmc-line-soft)}
.pmc .pmc-metric p{display:flex;align-items:baseline;gap:8px;margin:0;font-size:12px;color:var(--pmc-muted)}
.pmc-metric b{font-size:26px;line-height:1;font-weight:800;letter-spacing:-.025em;color:var(--pmc-metric);font-variant-numeric:tabular-nums}
.pmc-metric .pmc-details-btn{display:inline-flex;align-items:center;gap:5px;min-height:44px;padding:0 2px 0 10px;border:0;border-radius:6px;background:none;color:var(--pmc-ink);font-size:13px;font-weight:600;letter-spacing:-.01em;line-height:1;white-space:nowrap;transition:color .18s ease,opacity .15s ease,transform .15s ease}
.pmc-metric .pmc-details-btn span{text-decoration:underline;text-decoration-color:var(--pmc-btn-line);text-decoration-thickness:1.5px;text-underline-offset:4px;transition:text-decoration-color .18s ease}
.pmc-metric .pmc-details-btn svg{flex:0 0 auto;color:var(--pmc-cat-ink);transition:transform .2s cubic-bezier(.22,1,.36,1)}
.pmc-metric .pmc-details-btn:hover{color:var(--pmc-cat-ink)}
.pmc-metric .pmc-details-btn:hover span{text-decoration-color:currentColor}
.pmc-metric .pmc-details-btn:hover svg{transform:translateX(3px)}
.pmc-metric .pmc-details-btn:active{opacity:.7;transform:scale(.97)}
.pmc .pmc-summary{margin:8px 0 12px;font-size:13px;line-height:1.6;color:var(--pmc-body)}
.pmc-summary strong{color:var(--pmc-ink);font-weight:650}
/* Previous collapsible How it works pipeline stepper */
.pmc-pipe{margin-top:4px;border:1px solid var(--pmc-line);border-radius:14px;background:var(--pmc-bg);color:var(--pmc-ink);overflow:hidden}
.pmc .pmc-pipe-head{display:flex;align-items:center;gap:10px;width:100%;min-height:42px;padding:8px 12px;border:0;background:transparent;cursor:pointer;user-select:none;font-size:10.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;text-align:left;color:var(--pmc-ink)}
.pmc-pipe-head span{color:inherit}
.pmc-pipe-head .pmc-pipe-step{margin-left:auto;padding:2px 7px;border:1px solid var(--pmc-line);border-radius:10px;font:600 10px/1.2 var(--font-mono,ui-monospace,monospace);letter-spacing:0;color:var(--pmc-ink)}
.pmc-pipe-head svg{flex-shrink:0;color:var(--pmc-muted);transition:transform .42s cubic-bezier(.22,1,.36,1)}
.pmc-pipe.is-open .pmc-pipe-head svg{transform:rotate(180deg)}
.pmc-pipe-collapse{display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .42s cubic-bezier(.22,1,.36,1),opacity .28s ease}
.pmc-pipe.is-open .pmc-pipe-collapse{grid-template-rows:1fr;opacity:1}
.pmc-pipe-inner{min-height:0;overflow:hidden}
.pmc-pipe-body{border-top:1px solid var(--pmc-line)}
.pmc-pipe-nodes{position:relative;display:grid;margin:12px 6px 10px}
.pmc-pipe-rail{position:absolute;top:17px;height:2px;border-radius:2px;background:var(--pmc-line);overflow:hidden}
.pmc-pipe-rail i{position:absolute;inset:0;display:block;transform-origin:left;background:var(--pmc-ink);transition:transform .6s cubic-bezier(.22,1,.36,1)}
.pmc .pmc-node{position:relative;z-index:1;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 2px;border:0;background:transparent;color:var(--pmc-muted);font-size:9.5px;font-weight:600;line-height:1.2;white-space:nowrap}
.pmc-node-ico{display:flex;align-items:center;justify-content:center;width:36px;height:36px;border:1px solid var(--pmc-line);border-radius:50%;background:var(--pmc-bg);color:var(--pmc-muted);transition:transform .4s cubic-bezier(.34,1.56,.64,1),background-color .25s ease,border-color .25s ease,color .25s ease,box-shadow .25s ease}
.pmc-node-lbl{color:inherit;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.pmc .pmc-node.is-done{color:var(--pmc-ink)}
.pmc-node.is-done .pmc-node-ico{background:var(--pmc-soft);border-color:var(--pmc-ink);color:var(--pmc-ink)}
.pmc-node.is-on .pmc-node-ico{transform:scale(1.1);background:var(--pmc-ink);border-color:var(--pmc-ink);color:var(--pmc-on);box-shadow:0 0 0 4px rgba(107,114,128,.16)}
.pmc-pipe-cap{min-height:54px;padding:9px 12px;border-top:1px solid var(--pmc-line);background:var(--pmc-soft)}
.pmc-pipe-cap b{display:block;font-size:12px;line-height:1.3;font-weight:600;color:var(--pmc-ink)}
.pmc .pmc-pipe-cap p{margin:3px 0 0;font-size:11.5px;line-height:1.45;color:var(--pmc-body)}
.pmc-tags{display:flex;flex-wrap:nowrap;align-items:center;gap:4px;margin:12px 0 0;padding:0;list-style:none;overflow-x:auto;overflow-y:hidden;scrollbar-width:none;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y}
.pmc-tags::-webkit-scrollbar{display:none}
.pmc-tags li{flex:0 0 auto;padding:4px 6.5px;border:1px solid var(--pmc-line);border-radius:99px;background:var(--pmc-soft);font-size:10.5px;font-weight:500;line-height:1.2;letter-spacing:-.012em;white-space:nowrap;color:var(--pmc-tag-ink)}
@media (prefers-reduced-motion:reduce){.pmc-nav button,.pmc-metric .pmc-details-btn,.pmc-metric .pmc-details-btn span,.pmc-metric .pmc-details-btn svg,.pmc-pipe-head svg,.pmc-pipe-collapse,.pmc-pipe-rail i,.pmc-node-ico{transition:none}}
`;
