import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useDragControls } from "framer-motion";
import useBottomSheetBehavior from "../hooks/useBottomSheetBehavior";
import { SPRINGS, PRESS_TAP, useReducedMotion } from "../styles/motion";
import "./CategorySheet.css";

const levelOf = (p) => (p >= 85 ? "Expert" : p >= 70 ? "Advanced" : p >= 50 ? "Intermediate" : "Learning");
const LEVELS = [["Expert", 1], ["Advanced", 0.68], ["Intermediate", 0.42], ["Learning", 0.24]];

// 36 fine tick marks around the gauge (68 x 68 box)
const TICKS = Array.from({ length: 36 }, (_, t) => {
  const a = (t * 10 * Math.PI) / 180;
  return { x1: 34 + 31 * Math.cos(a), y1: 34 + 31 * Math.sin(a), x2: 34 + 33.5 * Math.cos(a), y2: 34 + 33.5 * Math.sin(a) };
});
const R = 29;
const C = 2 * Math.PI * R;

export default function CategorySheet({ category, open, onClose, onSelectSkill, onPrev, onNext }) {
  const [ready, setReady] = useState(false);
  const sheetRef = useRef(null);
  const dragControls = useDragControls();
  const reduced = useReducedMotion();

  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: Boolean(open && category),
    onClose,
    sheetRef,
    sheetKey: `cat-${category?.key || "sheet"}`,
  });

  // Replay gauge/bar animations whenever sheet opens or switches category
  useEffect(() => {
    setReady(false);
    if (!open || !category) return undefined;
    if (reduced) {
      setReady(true);
      return undefined;
    }
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setReady(true)));
    return () => cancelAnimationFrame(id);
  }, [open, category?.key, reduced]);

  // Left/Right arrow category paging (Esc & Tab handled by useBottomSheetBehavior)
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === "ArrowRight") onNext?.();
      if (e.key === "ArrowLeft") onPrev?.();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onNext, onPrev]);

  const stats = useMemo(() => {
    if (!category) return null;
    const skills = [...category.skills].sort((a, b) => b.level - a.level);
    const n = skills.length;
    const avg = Math.round(skills.reduce((a, s) => a + s.level, 0) / (n || 1));
    const projects = skills.reduce((a, s) => a + (s.projects || 0), 0);
    const withExp = skills.filter((s) => s.exp > 0);
    const avgExp = withExp.length ? (withExp.reduce((a, s) => a + s.exp, 0) / withExp.length).toFixed(1) : "—";
    const counts = {};
    skills.forEach((s) => { const l = levelOf(s.level); counts[l] = (counts[l] || 0) + 1; });
    return { skills, n, avg, projects: projects || "—", avgExp, counts };
  }, [category]);

  if (typeof document === "undefined") return null;

  const shown = category;
  const Icon = shown?.Icon;
  const showPager = !!(onPrev || onNext);

  return createPortal(
    <AnimatePresence>
      {open && shown && stats && (
        <div className="cs-portal-root">
          <motion.div
            key="cs-scrim"
            className="cs-scrim on"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.08 : 0.22, ease: "easeOut" }}
            style={reduced ? undefined : { opacity: backdropOpacity }}
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.section
            key="cs-sheet"
            ref={sheetRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={`${shown.name} skills`}
            className="cs-sheet"
            style={{
              "--c": shown.color,
              ...(reduced ? {} : { y: dragY }),
            }}
            drag={reduced ? false : "y"}
            dragControls={dragControls}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.42 }}
            onDragEnd={handleDragEnd}
            initial={reduced ? { opacity: 0 } : { y: "100%" }}
            animate={reduced ? { opacity: 1 } : { y: 0 }}
            exit={reduced ? { opacity: 0 } : { y: "100%" }}
            transition={reduced ? { duration: 0.1 } : SPRINGS.snappy}
          >
            <div
              className="cs-dz"
              onPointerDown={(e) => {
                if (!e.target.closest(".cs-cb") && !reduced) {
                  dragControls.start(e);
                }
              }}
            >
              <div className="cs-grab"><div className="cs-pill" /></div>
              <div className="cs-head">
                <span className="cs-ico" aria-hidden="true">
                  {Icon ? <Icon size={18} /> : shown.mark || shown.name[0]}
                </span>
                <div className="cs-tt">
                  <h2>{shown.name}</h2>
                  <p>{stats.n} {stats.n === 1 ? "skill" : "skills"} · <b>{stats.avg}%</b> avg proficiency</p>
                </div>
                {showPager && (
                  <>
                    <button type="button" className="cs-cb" aria-label="Previous category" onClick={onPrev}>‹</button>
                    <button type="button" className="cs-cb" aria-label="Next category" onClick={onNext}>›</button>
                  </>
                )}
                <button type="button" className="cs-cb" aria-label="Close" onClick={onClose}>✕</button>
              </div>
            </div>

            <div className="cs-body" key={shown.key}>
              <div className="cs-hero">
                <div className="cs-hr">
                  <div className="cs-g">
                    <svg viewBox="0 0 68 68" aria-hidden="true">
                      {TICKS.map((t, i) => <line key={i} className="cs-k" {...t} />)}
                      <circle className="cs-t" cx="34" cy="34" r={R} strokeWidth="5" />
                      <circle
                        className="cs-a"
                        cx="34"
                        cy="34"
                        r={R}
                        strokeWidth="5"
                        strokeDasharray={C}
                        strokeDashoffset={ready ? C * (1 - stats.avg / 100) : C}
                      />
                    </svg>
                    <b className="tnum">{stats.avg}<small>%</small></b>
                  </div>
                  <div className="cs-hs">
                    <div><b className="tnum">{stats.n}</b><span>Skills</span></div>
                    <div><b className="tnum">{stats.projects}</b><span>Projects</span></div>
                    <div><b className="tnum">{stats.avgExp}</b><span>Avg exp</span></div>
                  </div>
                </div>
                <div className="cs-dist">
                  <div className="cs-db" aria-hidden="true">
                    {LEVELS.map(([l, op]) => stats.counts[l] ? <i key={l} style={{ flex: stats.counts[l], opacity: op }} /> : null)}
                  </div>
                  <div className="cs-dl">
                    {LEVELS.map(([l, op]) => stats.counts[l] ? (
                      <span key={l}><i style={{ opacity: op }} />{stats.counts[l]} {l}</span>
                    ) : null)}
                  </div>
                </div>
              </div>

              <div className="cs-lh"><span>All {shown.short || shown.name} skills</span><span>Ranked</span></div>

              <div className="cs-list">
                {stats.skills.map((s, k) => {
                  const meta = [];
                  if (s.exp) meta.push(`${s.exp} exp`);
                  if (s.projects) meta.push(`${s.projects} ${s.projects === 1 ? "project" : "projects"}`);
                  return (
                    <motion.button
                      key={s.name}
                      type="button"
                      className="cs-row"
                      whileTap={reduced ? undefined : PRESS_TAP}
                      aria-label={`${s.name}, ${s.level} percent, ${levelOf(s.level)}`}
                      onClick={() => onSelectSkill?.(s, shown)}
                    >
                      <span className="cs-rl"><b>{s.name}</b><span>{meta.join(" · ") || "Skill"}</span></span>
                      <span className="cs-rr"><b className="tnum">{s.level}%</b><em>{levelOf(s.level)}</em></span>
                      <span className="cs-chev" aria-hidden="true">›</span>
                      <span className="cs-bar">
                        <i
                          style={{
                            transform: `scaleX(${ready ? s.level / 100 : 0})`,
                            transitionDelay: reduced ? "0ms" : `${180 + k * 55}ms`,
                          }}
                        />
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            </div>

            <p className="cs-ft">Tap any skill row for <b>project proof</b> &amp; breakdown</p>
          </motion.section>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
