import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useInView, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { iconFor, imageFor } from "./skillIcons";
import useReplayInView from "../hooks/useReplayInView";
import "./SkillsConstellation.css";

/* Edit these two if your field names differ */
const readSkill = (s) => ({
  name: s.name ?? s.title ?? s.label ?? "",
  value: Number(s.proficiency ?? s.level ?? s.percentage ?? s.value) || 0,
  description: s.description ?? s.raw?.description ?? "",
  raw: s,
});
const readCategory = (c, i) => ({
  label: c.label ?? c.name ?? c.title ?? c.category ?? `Group ${i + 1}`,
  skills: (c.skills ?? c.items ?? []).map(readSkill),
  raw: c,
});

const O = [180, 200];
/* A category's own `color` wins; otherwise the five theme colours repeat */
const tint = (cat, i) => ({ "--acc": cat.raw.color ?? `var(--skc-cat-${(i % 5) + 1})` });
const SPRING = { type: "spring", stiffness: 150, damping: 19, mass: 0.8 };
const at = ([x, y], r, a) => [x + r * Math.cos(a), y + r * Math.sin(a)];
const turn = (i, n) => -Math.PI / 2 + (i * 2 * Math.PI) / n;

function CountUp({ to, still }) {
  const ref = useRef(null);
  useEffect(() => {
    const show = (v) => ref.current && (ref.current.textContent = `${Math.round(v)}%`);
    if (still) return void show(to);
    const run = animate(0, to, { duration: 0.8, ease: "easeOut", onUpdate: show });
    return () => run.stop();
  }, [to, still]);
  return <strong ref={ref} />;
}

const press = (fn) => ({
  onClick: fn,
  onKeyDown: (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      fn();
    }
  },
});

export default function SkillsConstellation({ categories = [], projects = [], onSelectSkill }) {
  const cats = categories.map(readCategory);
  const [cat, setCat] = useState(-1);
  const [sel, setSel] = useState(null);
  const [taps, setTaps] = useState(0); // replays the ripple on every tap
  const root = useRef(null);
  const still = useReducedMotion();
  const seen = useReplayInView(root, { amount: 0.25, disabled: Boolean(still) });
  const visible = useInView(root);
  const n = cats.length;
  const focus = cat < n ? cat : -1;

  const go = (i) => {
    setCat(i);
    setSel(null);
  };
  const spring = still ? { duration: 0 } : SPRING;
  const picked = focus >= 0 && sel !== null ? cats[focus].skills[sel] : null;

  const PickedIcon = picked ? iconFor(picked.name) : null;
  const pickedImg = picked ? imageFor(picked.raw) : null;

  /* Up to three projects that list the chosen skill */
  const used = picked
    ? projects.filter((p) => p.skills?.some((name) => name === picked.name)).slice(0, 3)
    : [];
  const count = picked ? cats[focus].skills.length : 0;
  const step = (way) => setSel((k) => (k + way + count) % count);

  /* The tapped icon flies from its node into the bar */
  const sheet = useRef(null);
  const [flight, setFlight] = useState(null);
  useLayoutEffect(() => {
    const node = root.current?.querySelector(".skc-node.is-sel .skc-dot");
    const bar = sheet.current;
    const badge = bar?.querySelector(".skc-badge");
    if (still || sel === null || focus < 0 || !node || !badge) return setFlight(null);
    const from = node.getBoundingClientRect();
    setFlight({
      key: `${focus}-${sel}`,
      from: { x: from.left, y: from.top, width: from.width, height: from.height, borderRadius: from.width / 2 },
      /* where the badge will sit once the bar has finished sliding up */
      to: {
        x: bar.offsetLeft + bar.clientLeft + badge.offsetLeft,
        y: window.innerHeight - bar.offsetHeight + bar.clientTop + badge.offsetTop,
        width: badge.offsetWidth,
        height: badge.offsetHeight,
        borderRadius: 12,
      },
    });
  }, [focus, sel, still]);

  useEffect(() => {
    if (!picked) return;
    const close = (e) => e.key === "Escape" && setSel(null);
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [picked]);

  const tabs = useRef(null);
  const [edge, setEdge] = useState({ left: false, right: false });
  const measure = () => {
    const el = tabs.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdge((e) => (e.left === left && e.right === right ? e : { left, right }));
  };

  /* Keep the active tab in the middle of the row, without moving the page */
  useEffect(() => {
    const el = tabs.current;
    const tab = el?.children[focus + 1];
    if (!tab) return;
    el.scrollTo({ left: tab.offsetLeft - (el.clientWidth - tab.offsetWidth) / 2, behavior: still ? "auto" : "smooth" });
  }, [focus, still]);

  useEffect(() => {
    if (!tabs.current || typeof ResizeObserver === "undefined") return undefined;
    const watch = new ResizeObserver(measure);
    watch.observe(tabs.current);
    measure();
    return () => watch.disconnect();
  }, [n]);

  /* Peek along the row once, so people notice there are more categories */
  const touched = useRef(false);
  useEffect(() => {
    const el = tabs.current;
    if (!seen || still || !el) return;
    const peek = (left) => !touched.current && el.scrollTo({ left, behavior: "smooth" });
    const timers = [setTimeout(peek, 1200, 110), setTimeout(peek, 2000, 0)];
    return () => timers.forEach(clearTimeout);
  }, [seen, still]);

  const slide = (way) => {
    touched.current = true;
    tabs.current?.scrollBy({ left: way * tabs.current.clientWidth * 0.6, behavior: still ? "auto" : "smooth" });
  };

  const hubs = cats.map((_, i) =>
    focus < 0 ? at(O, n > 1 ? 116 : 0, turn(i, n)) : i === focus ? O : at(O, 180, turn(i, n))
  );

  const canPortal = typeof document !== "undefined";
  const flyerEl = flight && picked ? (
    <motion.div
      key={flight.key}
      className="skc-flyer"
      aria-hidden="true"
      style={tint(cats[focus], focus)}
      initial={flight.from}
      animate={flight.to}
      transition={{ duration: 0.5, ease: [0.4, 0, 0.2, 1] }}
      onAnimationComplete={() => setFlight(null)}
    >
      {pickedImg ? <img src={pickedImg} alt="" /> : <PickedIcon size={22} />}
    </motion.div>
  ) : null;

  const sheetEl = (
    <AnimatePresence>
      {picked && (
        <motion.div
          ref={sheet}
          className="skc-sheet"
          style={tint(cats[focus], focus)}
          initial={{ y: "110%" }}
          animate={{ y: 0 }}
          exit={{ y: "110%" }}
          transition={spring}
          drag="y"
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.7 }}
          onDragEnd={(_, { offset }) => offset.y > 50 && setSel(null)}
        >
          <span className="skc-grip" aria-hidden="true" />
          <div className="skc-sheet-head">
            <span className="skc-badge" aria-hidden="true" style={{ opacity: flight ? 0 : 1 }}>
              {pickedImg ? <img src={pickedImg} alt="" /> : <PickedIcon size={22} />}
            </span>
            <div>
              <b>{picked.name}</b>
              <small>{cats[focus].label}</small>
            </div>
            <CountUp to={picked.value} still={still} />
            <button type="button" className="skc-close" aria-label="Close" onClick={() => setSel(null)}>
              <X size={18} />
            </button>
          </div>
          <div className="skc-meter">
            <motion.i
              key={picked.name}
              initial={{ scaleX: 0 }}
              animate={{ scaleX: picked.value / 100 }}
              transition={{ duration: still ? 0 : 0.8, delay: still ? 0 : 0.15 }}
            />
          </div>
          {picked.description && <p>{picked.description}</p>}
          {used.length > 0 && (
            <ul className="skc-projects" aria-label={`Projects using ${picked.name}`}>
              {used.map((p) => (
                <li key={p.name}>
                  <a href={p.url} target="_blank" rel="noopener noreferrer">
                    <span>{p.name}</span>
                    <ExternalLink size={15} aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          )}
          <div className="skc-nav">
            {count > 1 && (
              <button type="button" className="skc-step" aria-label="Previous skill" onClick={() => step(-1)}>
                <ChevronLeft size={20} />
              </button>
            )}
            {onSelectSkill ? (
              <button type="button" className="skc-more" onClick={() => onSelectSkill(picked.raw, cats[focus].raw)}>
                View details
              </button>
            ) : (
              <span />
            )}
            {count > 1 && (
              <button type="button" className="skc-step" aria-label="Next skill" onClick={() => step(1)}>
                <ChevronRight size={20} />
              </button>
            )}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <div ref={root} className={`skc${picked ? " has-sheet" : ""}`}>
      <p
        className={`skc-hint${focus >= 0 ? " is-focused" : ""}`}
        style={focus >= 0 ? tint(cats[focus], focus) : undefined}
        aria-live="polite"
      >
        <span className="skc-hint-dot" aria-hidden="true" />
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={focus < 0 ? "overview" : cats[focus].label}
            className="skc-hint-text"
            initial={still ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={still ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: still ? 0 : 0.18, ease: "easeOut" }}
          >
            {focus < 0 ? (
              <>
                <span className="skc-hint-strong">Tap a cluster</span>
                <span className="skc-hint-sep" aria-hidden="true">·</span>
                <span>explore {n > 0 ? `${n} groups` : "skills"}</span>
              </>
            ) : (
              <>
                <span className="skc-hint-strong">{cats[focus].label}</span>
                <span className="skc-hint-sep" aria-hidden="true">·</span>
                <span>tap a skill or swipe</span>
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </p>

      {/* Swipe left or right to move between categories */}
      <motion.div
        className="skc-stage"
        onPanEnd={(_, { offset }) => {
          if (Math.abs(offset.x) < 50 || Math.abs(offset.x) < Math.abs(offset.y) || !n) return;
          go(focus < 0 ? 0 : (focus + (offset.x < 0 ? 1 : n - 1)) % n);
        }}
      >
        <svg viewBox="0 0 360 400" role="group" aria-label="Skill constellation">
          {/* Overview outline joining neighbouring hubs, drawn first so it sits behind */}
          {n > 2 &&
            hubs.map(([x, y], i) => {
              const [nx, ny] = hubs[(i + 1) % n];
              return (
                <motion.line
                  key={`edge-${i}`}
                  className="skc-edge"
                  initial={{ x1: O[0], y1: O[1], x2: O[0], y2: O[1], opacity: 0 }}
                  animate={seen ? { x1: x, y1: y, x2: nx, y2: ny, opacity: focus < 0 ? 1 : 0 } : {}}
                  transition={spring}
                />
              );
            })}

          {cats.map((c, ci) => {
            const hub = hubs[ci];
            const on = focus === ci;
            const away = focus >= 0 && !on;
            const m = c.skills.length;
            const nodes = c.skills.map((s, k) => {
              const a = turn(k, m) + (m === 2 ? Math.PI / 2 : 0);
              const radius = on ? (m > 8 && k % 2 ? 84 : 118) : away ? 14 : 30;
              return { s, Icon: iconFor(s.name), img: imageFor(s.raw), p: at(hub, radius, a), r: on ? 11 + s.value / 10 : away ? 2 : 3 + s.value / 30 };
            });
            return (
              <motion.g key={c.label} style={tint(c, ci)} animate={{ opacity: away ? 0.28 : 1 }}>
                {nodes.map(({ s, p }, k) => (
                  <motion.line
                    key={s.name}
                    className="skc-line"
                    style={{ opacity: on ? 0 : 1 }}
                    initial={{ x1: O[0], y1: O[1], x2: O[0], y2: O[1] }}
                    animate={seen ? { x1: hub[0], y1: hub[1], x2: p[0], y2: p[1] } : {}}
                    transition={{ ...spring, delay: still ? 0 : k * 0.03 }}
                  />
                ))}

                {/* Coloured lines that grow out from the hub when a category opens */}
                {on &&
                  nodes.map(({ s, p }, k) => (
                    <motion.line
                      key={`draw-${s.name}`}
                      className="skc-draw"
                      initial={still ? false : { x1: O[0], y1: O[1], x2: O[0], y2: O[1] }}
                      animate={{ x1: O[0], y1: O[1], x2: p[0], y2: p[1] }}
                      transition={{ duration: still ? 0 : 0.5, delay: still ? 0 : 0.2 + k * 0.07, ease: "easeOut" }}
                    />
                  ))}

                {/* Light travelling from the hub to each skill */}
                {on && visible && !still &&
                  nodes.map(({ s, p }, k) => (
                    <motion.circle
                      key={`pulse-${s.name}`}
                      className="skc-pulse"
                      r="2.5"
                      initial={{ cx: hub[0], cy: hub[1], opacity: 0 }}
                      animate={{ cx: [O[0], p[0]], cy: [O[1], p[1]], opacity: [0, 1, 0] }}
                      transition={{ duration: 1.6, delay: 0.6 + k * 0.25, repeat: Infinity, repeatDelay: 1.2 }}
                    />
                  ))}

                {nodes.map(({ s, p, r, Icon, img }, k) => (
                  <motion.g
                    key={s.name}
                    className={`skc-node${on ? " is-open" : ""}${img ? " has-img" : ""}${on && sel === k ? " is-sel" : ""}`}
                    initial={{ x: O[0], y: O[1], scale: 0 }}
                    animate={seen ? { x: p[0], y: p[1], scale: 1 } : {}}
                    transition={{ ...spring, delay: still ? 0 : ci * 0.06 + k * 0.04 }}
                    whileTap={{ scale: 0.88 }}
                    role="button"
                    tabIndex={on ? 0 : -1}
                    aria-hidden={!on}
                    aria-label={`${s.name}, ${s.value} percent`}
                    {...press(() => {
                      if (!on) return go(ci);
                      setSel(k);
                      setTaps((t) => t + 1);
                    })}
                  >
                    {/* gentle idle float */}
                    <motion.g
                      animate={visible && !still ? { y: [0, -3, 0] } : { y: 0 }}
                      transition={{ duration: 3 + (k % 3) * 0.6, repeat: visible && !still ? Infinity : 0, ease: "easeInOut" }}
                    >
                      {on && sel === k && !still && (
                        <motion.circle
                          key={`ripple-${taps}`}
                          className="skc-ripple"
                          aria-hidden="true"
                          initial={{ r, opacity: 0.8 }}
                          animate={{ r: r + 24, opacity: 0 }}
                          transition={{ duration: 0.7, ease: "easeOut" }}
                        />
                      )}
                      <motion.circle className="skc-dot" initial={{ r: 4 }} animate={{ r }} transition={spring} />
                      {on && (
                        <motion.g
                          className="skc-icon"
                          aria-hidden="true"
                          initial={{ opacity: 0, scale: 0.4 }}
                          animate={{ opacity: 1, scale: 1 }}
                          transition={{ ...spring, delay: still ? 0 : 0.2 + k * 0.05 }}
                        >
                          {img ? (
                            <image href={img} x={-r * 0.65} y={-r * 0.65} width={r * 1.3} height={r * 1.3} />
                          ) : (
                            <Icon x={-r * 0.6} y={-r * 0.6} width={r * 1.2} height={r * 1.2} strokeWidth={2} />
                          )}
                        </motion.g>
                      )}
                      {on && (
                        <g transform="rotate(-90)">
                          <motion.circle
                            className="skc-ring"
                            r={r + 4}
                            initial={{ pathLength: 0 }}
                            animate={{ pathLength: s.value / 100 }}
                            transition={{ duration: still ? 0 : 0.9, delay: still ? 0 : 0.25 + k * 0.05 }}
                          />
                        </g>
                      )}
                      <AnimatePresence>
                        {on && (
                          <motion.text
                            y={r + 18}
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ delay: still ? 0 : 0.2 }}
                          >
                            {s.name}
                          </motion.text>
                        )}
                      </AnimatePresence>
                    </motion.g>
                  </motion.g>
                ))}

                <motion.g
                  className="skc-hub"
                  initial={{ x: O[0], y: O[1], scale: 0 }}
                  animate={seen ? { x: hub[0], y: hub[1], scale: 1 } : {}}
                  transition={spring}
                  whileTap={{ scale: 0.88 }}
                  role="button"
                  tabIndex={0}
                  aria-label={on ? "Show all categories" : `Open ${c.label}`}
                  {...press(() => go(on ? -1 : ci))}
                >
                  {on && !still && visible && (
                    <motion.circle
                      className="skc-halo"
                      initial={{ r: 12, opacity: 0.6 }}
                      animate={{ r: 34, opacity: 0 }}
                      transition={{ duration: 1.8, repeat: Infinity }}
                    />
                  )}
                  <motion.circle className="skc-core" initial={{ r: 7 }} animate={{ r: on ? 12 : 7 }} />
                  {!away && (
                    <text y={on ? 28 : ci === 0 ? -42 : 52}>{c.label}</text>
                  )}
                </motion.g>
              </motion.g>
            );
          })}
        </svg>
      </motion.div>

      {/* Portal sheet & flying icon so parent contain: layout never traps position: fixed */}
      {canPortal ? createPortal(flyerEl, document.body) : flyerEl}
      <div aria-live="polite">
        {canPortal ? createPortal(sheetEl, document.body) : sheetEl}
      </div>

      <div className="skc-bar" onPointerDown={() => (touched.current = true)}>
        {edge.left && (
          <button type="button" className="skc-arrow is-left" aria-label="Show previous categories" onClick={() => slide(-1)}>
            <ChevronLeft size={18} />
          </button>
        )}
        <motion.div
          ref={tabs}
          layoutScroll
          onScroll={measure}
          className={`skc-tabs${edge.left ? " more-left" : ""}${edge.right ? " more-right" : ""}`}
        >
          {[{ label: "All" }, ...cats].map((c, i) => (
            <motion.button
              type="button"
              key={c.label}
              style={i ? tint(c, i - 1) : undefined}
              whileTap={{ scale: 0.95 }}
              aria-pressed={focus === i - 1}
              onClick={() => go(i - 1)}
            >
              {focus === i - 1 && <motion.i layoutId="skc-pill" transition={spring} />}
              <span>{c.label}</span>
            </motion.button>
          ))}
        </motion.div>
        {edge.right && (
          <button type="button" className="skc-arrow is-right" aria-label="Show more categories" onClick={() => slide(1)}>
            <ChevronRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
