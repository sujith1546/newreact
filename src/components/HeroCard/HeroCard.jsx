import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  IconArrowRight,
  IconCheck,
  IconCopy,
  IconMail,
  IconMapPin,
} from "@tabler/icons-react";
import "./HeroCard.css";

const EMAIL = "sujithreddy1546@gmail.com";
const STACK = ["Python", "TensorFlow", "React", "FastAPI", "SQL"];
const STATS = [
  { value: "8.7", label: "CGPA" },
  { value: "15+", label: "Certifications" },
  { value: "10+", label: "Apps built" },
];
const GRID =
  "M0 24H390M0 48H390M0 72H390M39 0V96M78 0V96M117 0V96M156 0V96M195 0V96M234 0V96M273 0V96M312 0V96M351 0V96";
const LINE = "M117 72L156 66L195 70L234 48L273 54L312 30L351 36L390 14";

export default function HeroCard({ photo = "/sujith.jpg", projectsId = "projects" }) {
  const reduceMotion = useReducedMotion();
  const [copyState, setCopyState] = useState("idle");
  const timer = useRef(null);

  useEffect(() => () => clearTimeout(timer.current), []);

  const exploreWork = () => {
    document.getElementById(projectsId)?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
    });
  };

  const copyEmail = async () => {
    clearTimeout(timer.current);
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
    timer.current = setTimeout(() => setCopyState("idle"), 1800);
  };

  return (
    <motion.section
      className="hc"
      aria-labelledby="hc-name"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <div className="hc-cover">
        <svg viewBox="0 0 390 96" preserveAspectRatio="xMaxYMid slice" aria-hidden="true">
          <path className="hc-grid" d={GRID} />
          <motion.path
            className="hc-line"
            d={LINE}
            initial={reduceMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.1, delay: 0.25, ease: "easeInOut" }}
          />
        </svg>
        <span className="hc-badge">
          <span className="hc-dot" />
          Open to roles
        </span>
      </div>

      <div className="hc-identity">
        <img className="hc-photo" src={photo} alt="Portrait of Sujith Thota" width="88" height="88" />
        <h1 id="hc-name" className="hc-name">Sujith Thota</h1>
        <p className="hc-role">Data Science &amp; Full-Stack Engineer</p>
        <p className="hc-place">
          <IconMapPin size={14} aria-hidden="true" />
          VIT University, Vellore
        </p>
        <p className="hc-bio">
          Designing reliable AI pipelines, full-stack web applications, and data-driven
          interfaces built to scale.
        </p>
        <ul className="hc-stack" aria-label="Core stack">
          {STACK.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </div>

      <dl className="hc-stats">
        {STATS.map((stat) => (
          <div key={stat.label}>
            <dt>{stat.label}</dt>
            <dd>{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="hc-actions">
        <div className="hc-buttons">
          <motion.button
            type="button"
            className="hc-btn hc-btn-primary"
            onClick={exploreWork}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
          >
            Explore work
            <IconArrowRight size={16} aria-hidden="true" />
          </motion.button>
          <motion.a
            className="hc-btn"
            href={`mailto:${EMAIL}`}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
          >
            Hire me
          </motion.a>
        </div>

        <div className="hc-email">
          <IconMail size={16} aria-hidden="true" />
          <span className="hc-address">{EMAIL}</span>
          <button type="button" className="hc-copy" onClick={copyEmail}>
            {copyState === "copied" ? (
              <IconCheck size={15} aria-hidden="true" />
            ) : (
              <IconCopy size={15} aria-hidden="true" />
            )}
            <span aria-live="polite">
              {copyState === "copied" ? "Copied" : copyState === "failed" ? "Failed" : "Copy"}
            </span>
          </button>
        </div>
      </div>
    </motion.section>
  );
}
