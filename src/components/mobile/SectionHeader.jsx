import { useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";
import useReplayInView from "../../hooks/useReplayInView";

const ease = [0.22, 1, 0.36, 1];

const css = `
.sh{--sh-accent:#1d4ed8;--sh-tint:rgba(29,78,216,.09);width:100%;margin:0 0 16px;text-align:left}
.dark .sh,[data-theme="dark"] .sh{--sh-accent:#6ea8ff;--sh-tint:rgba(110,168,255,.14)}
.sh-row{display:flex;align-items:center;gap:12px}
.sh .sh-title{margin:0;padding:0;min-width:0;font-size:26px;line-height:1.25;font-weight:700;
  letter-spacing:-.025em;color:inherit}
.sh-rule{position:relative;flex:1;height:1px;transform-origin:left}
.sh-rule::before{content:"";position:absolute;inset:0;background:currentColor;opacity:.16}
.sh-rule::after{content:"";position:absolute;left:0;top:-1px;width:28px;max-width:100%;height:3px;
  background:var(--sh-accent)}
.sh-ring{flex:none;overflow:visible;color:var(--sh-accent)}
.sh .sh-sub{margin:4px 0 0;padding:0;font-size:13px;line-height:1.45;opacity:.68}
`;

export default function SectionHeader({ index, total = 8, title, subtitle, headingId }) {
  const still = useReducedMotion();
  const ref = useRef(null);
  const inView = useReplayInView(ref, { amount: 0.4, disabled: Boolean(still) });

  // animation props: from, to, delay, duration
  const m = (hide, show, delay = 0, duration = 0.8) => ({
    variants: {
      hide,
      show: { ...show, transition: still ? { duration: 0 } : { duration, delay, ease } },
    },
  });

  return (
    <motion.header
      ref={ref}
      className="sh"
      initial={still ? false : "hide"}
      animate={still || inView ? "show" : "hide"}
    >
      <style>{css}</style>

      <div className="sh-row">
        <motion.h2
          id={headingId}
          tabIndex={headingId ? -1 : undefined}
          className="sh-title"
          {...m({ opacity: 0, y: 12 }, { opacity: 1, y: 0 })}
        >
          {title}
        </motion.h2>

        <motion.span className="sh-rule" aria-hidden="true" {...m({ scaleX: 0 }, { scaleX: 1 }, 0.2)} />

        <motion.svg className="sh-ring" width="40" height="40" viewBox="0 0 40 40"
          role="img" aria-label={`Section ${index} of ${total}`}
          {...m({ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, 0.4)}>
          <circle cx="20" cy="20" r="18" fill="var(--sh-tint)" stroke="var(--sh-tint)" strokeWidth="2" />
          <g transform="rotate(-90 20 20)">
            <motion.circle cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round"
              {...m({ pathLength: 0 }, { pathLength: index / total }, 0.55, 0.9)} />
          </g>
          <text x="20" y="24" textAnchor="middle" fontSize="12" fontWeight="700" fill="currentColor">
            {String(index).padStart(2, "0")}
          </text>
        </motion.svg>
      </div>

      {subtitle && (
        <motion.p className="sh-sub" {...m({ opacity: 0, y: 12 }, { opacity: 0.68, y: 0 }, 0.2)}>
          {subtitle}
        </motion.p>
      )}
    </motion.header>
  );
}
