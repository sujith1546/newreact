import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { IconClock, IconMapPin } from "@tabler/icons-react";
import QuickActions from "./QuickActions";
import StatsBand from "./StatsBand";
import HeroActions from "./HeroActions";
import "./HeroCard.css";

const DAYS_CODING = "2,023+";
const STACK = ["Python", "TensorFlow", "React", "FastAPI", "SQL"];
const GRID =
  "M0 32H390M0 64H390M0 96H390M0 128H390M0 160H390M39 0V184M78 0V184M117 0V184M156 0V184M195 0V184M234 0V184M273 0V184M312 0V184M351 0V184";
const LINE =
  "M117 148C135 142 142 134 156 134S180 144 195 142S220 108 234 108S260 120 273 118S298 82 312 82S338 92 351 90S378 66 390 58";
const BARS = [[128, 24], [167, 34], [206, 30], [245, 52], [284, 46], [323, 72], [362, 86]];

const istTime = () =>
  new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata",
  }).format(new Date());

export default function HeroCard({
  photo = "/sujith.jpg",
  resumeUrl = "/Sujith_Thota_Resume.pdf",
  projectsId = "projects",
  onAskAI,
}) {
  const reduceMotion = useReducedMotion();
  const [time, setTime] = useState(istTime);

  useEffect(() => {
    const clock = setInterval(() => setTime(istTime()), 15000);
    return () => clearInterval(clock);
  }, []);

  return (
    <motion.section
      className="hc"
      aria-labelledby="hc-name"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
    >
      <div className="hc-cover">
        <svg viewBox="0 0 390 184" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
          <defs>
            <linearGradient id="hc-area" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="hc-stop-top" />
              <stop offset="1" className="hc-stop-end" />
            </linearGradient>
          </defs>
          <path className="hc-grid" d={GRID} />
          <g className="hc-bars">
            {BARS.map(([x, h]) => (
              <rect key={x} x={x} y={184 - h} width="14" height={h} rx="3" />
            ))}
          </g>
          <path d={`${LINE}V184H117Z`} fill="url(#hc-area)" />
          <motion.path
            className="hc-line"
            d={LINE}
            initial={reduceMotion ? false : { pathLength: 0 }}
            animate={{ pathLength: 1 }}
            transition={{ duration: 1.2, delay: 0.25, ease: "easeInOut" }}
          />
          <path className="hc-guide" d="M312 82V184" />
          <circle className="hc-node" cx="156" cy="134" r="3.5" />
          <circle className="hc-node" cx="234" cy="108" r="3.5" />
          {!reduceMotion && <circle className="hc-pulse" cx="312" cy="82" r="5" />}
          <circle className="hc-point" cx="312" cy="82" r="5" />
        </svg>
        <span className="hc-pill hc-pill-left">
          <span className="hc-dot" />
          Open to roles
        </span>
        <span className="hc-pill hc-pill-right">
          <IconClock size={13} aria-hidden="true" />
          {time} IST
        </span>
      </div>

      <div className="hc-identity">
        <div className="hc-top">
          <img className="hc-photo" src={photo} alt="Portrait of Sujith Thota" width="88" height="88" />
          <div className="hc-quick">
            <QuickActions resumeUrl={resumeUrl} />
          </div>
        </div>
        <h1 id="hc-name" className="hc-name">Sujith Thota</h1>
        <p className="hc-role">Data Science &amp; Full-Stack Engineer</p>
        <p className="hc-place">
          <IconMapPin size={13} aria-hidden="true" />
          VIT University, Vellore · {DAYS_CODING} days coding
        </p>
        <p className="hc-bio">
          Designing reliable AI pipelines, full-stack web applications, and data-driven
          interfaces built to scale.
        </p>
        <ul className="hc-stack" aria-label="Core stack">
          {STACK.map((item) => <li key={item}>{item}</li>)}
        </ul>
      </div>

      <StatsBand />

      <HeroActions projectsId={projectsId} onAskAI={onAskAI} />
    </motion.section>
  );
}
