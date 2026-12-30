import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import useReplayInView from "../../hooks/useReplayInView";

const ease = [0.22, 1, 0.36, 1];

const css = `
.sh{--sh-ink:var(--mob-ink,#0f172a);--sh-mute:var(--mob-muted,#64748b);--sh-ghost:var(--accent-blue,#2563eb);--sh-rule:var(--mob-line,rgba(15,23,42,.09));width:100%;margin:0;text-align:left}
.dark .sh,[data-theme="dark"] .sh{--sh-ink:#f8fafc;--sh-mute:#94a3b8;--sh-ghost:var(--accent-blue,#60a5fa);--sh-rule:rgba(255,255,255,.09)}
.sh-row{display:flex;align-items:baseline;justify-content:space-between;gap:16px}
.sh .sh-title{margin:0 0 -.14em;padding:0;min-width:0;font-size:30px;line-height:1.12;font-weight:700;letter-spacing:-.04em;color:var(--sh-ink)}
.sh-word-clip{display:inline-block;overflow:hidden;vertical-align:top;padding-bottom:.14em}
.sh-word{display:inline-block;white-space:pre;will-change:transform}
.sh-num{flex-shrink:0;font-family:var(--font-mono,ui-monospace,monospace);font-size:26px;line-height:1;font-weight:500;letter-spacing:-.03em;color:var(--sh-ghost);font-variant-numeric:tabular-nums;user-select:none}
.sh-num-slot{display:inline-block;height:1em;overflow:hidden;vertical-align:baseline;line-height:1}
.sh-num-reel{display:flex;flex-direction:column;will-change:transform}
.sh-num-reel>span{display:block;height:1em;line-height:1}
.sh-sub-clip{overflow:hidden;margin-top:6px;padding-bottom:2px}
.sh .sh-sub{margin:0;padding:0;font-size:14px;line-height:1.45;font-weight:400;color:var(--sh-mute);letter-spacing:-.01em;will-change:transform,opacity}
.sh-hairline{position:absolute;left:0;right:0;bottom:0;height:1px;background:var(--sh-rule);transform-origin:left center;pointer-events:none;will-change:transform}
`;

export default function SectionHeader({ index, total = 8, title, subtitle, headingId }) {
  const still = useReducedMotion();
  const ref = useRef(null);
  const inView = useReplayInView(ref, { amount: 0.35, disabled: Boolean(still) });

  const words = String(title || "").split(/\s+/).filter(Boolean);
  const currentNum = String(index).padStart(2, "0");
  const prevNum = String(Math.max(0, Number(index) - 1)).padStart(2, "0");

  const tr = (delay = 0, duration = 0.58) =>
    still ? { duration: 0 } : { duration, delay, ease };

  return (
    <motion.header
      ref={ref}
      className="sh"
      initial={still ? false : "hide"}
      animate={still || inView ? "show" : "hide"}
    >
      <style>{css}</style>

      <div className="sh-row">
        <h2 id={headingId} tabIndex={headingId ? -1 : undefined} className="sh-title">
          {words.map((word, i) => (
            <span key={`${word}-${i}`} className="sh-word-clip">
              <motion.span
                className="sh-word"
                variants={{
                  hide: { y: "112%", opacity: 0.001 },
                  show: { y: "0%", opacity: 1, transition: tr(i * 0.045, 0.56) },
                }}
              >
                {word}
                {i < words.length - 1 ? " " : ""}
              </motion.span>
            </span>
          ))}
        </h2>

        <span className="sh-num" aria-label={`Section ${index} of ${total}`}>
          <span className="sh-num-slot">
            <motion.span
              className="sh-num-reel"
              variants={{
                hide: { y: "0%" },
                show: { y: "-50%", transition: tr(0.08, 0.64) },
              }}
            >
              <span aria-hidden="true">{prevNum}</span>
              <span>{currentNum}</span>
            </motion.span>
          </span>
        </span>
      </div>

      {subtitle && (
        <div className="sh-sub-clip">
          <motion.p
            className="sh-sub"
            variants={{
              hide: { y: "100%", opacity: 0 },
              show: { y: "0%", opacity: 1, transition: tr(Math.min(words.length * 0.045 + 0.04, 0.2), 0.52) },
            }}
          >
            {subtitle}
          </motion.p>
        </div>
      )}

      <motion.span
        className="sh-hairline"
        aria-hidden="true"
        variants={{
          hide: { scaleX: 0 },
          show: { scaleX: 1, transition: tr(0.04, 0.68) },
        }}
      />
    </motion.header>
  );
}
