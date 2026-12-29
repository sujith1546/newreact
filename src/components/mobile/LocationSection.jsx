import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { geoMercator, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import { IconSun, IconMoon } from "@tabler/icons-react";
import useReplayInView from "../../hooks/useReplayInView";
import "./LocationSection.css";

const EASE = [0.22, 1, 0.36, 1];

const HOME = [78.5, 17.4];
const CITIES = [
  { name: "New York", zone: "America/New_York", at: [-74, 40.7] },
  { name: "London", zone: "Europe/London", at: [-0.1, 51.5] },
  { name: "Singapore", zone: "Asia/Singapore", at: [103.8, 1.3], below: true },
];
const W = 360, H = 340;
const projection = geoMercator().rotate([-15, 0]).center([0, 30]).scale(93).translate([180, 178]);

// Draw the land once on a hidden canvas, then keep a dot wherever it is filled.
async function buildDots() {
  const world = (await import("world-atlas/land-110m.json")).default;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  ctx.beginPath();
  geoPath(projection, ctx)(feature(world, world.objects.land));
  ctx.fill();
  const px = ctx.getImageData(0, 0, W, H).data;
  let d = "";
  for (let y = 2; y < H; y += 4)
    for (let x = 2; x < W; x += 4)
      if (px[(y * W + x) * 4 + 3] > 120) d += `M${x} ${y}h.1`;
  return d;
}

const arc = (to) => {
  const [x1, y1] = projection(HOME);
  const [x2, y2] = projection(to);
  const lift = Math.hypot(x2 - x1, y2 - y1) * 0.28;
  return `M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.min(y1, y2) - lift} ${x2} ${y2}`;
};

// Minutes a zone is ahead of (+) or behind (-) India, daylight saving included.
const offset = (now, zone) => {
  const at = (timeZone) => new Date(now.toLocaleString("en-US", { timeZone }));
  return Math.round((at(zone) - at("Asia/Kolkata")) / 60000);
};

const clock = (mins) => {
  const m = (mins + 1440) % 1440;
  const h = Math.floor(m / 60);
  return `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

function Pin({ name, at, active, below }) {
  const [x, y] = projection(at);
  const width = name.length * 6.4 + 14;
  const top = below ? y + 9 : y - 25;
  const mid = Math.min(Math.max(x, width / 2 + 6), W - width / 2 - 6); // keep the label on screen
  const color = "var(--text-primary)";
  return (
    <g>
      <circle cx={x} cy={y} r={active ? 4.5 : 3} fill={color} stroke="var(--surface-1)" strokeWidth="1.5" />
      <rect x={mid - width / 2} y={top} width={width} height="17" rx="8.5" fill="var(--surface-1)" stroke="var(--border)" />
      <text x={mid} y={top + 12} textAnchor="middle" fontSize="11" fill="var(--text-primary)">{name}</text>
    </g>
  );
}

// Your own marker: initials, a pulsing ring and a solid label.
function Me() {
  const [x, y] = projection(HOME);
  return (
    <g>
      <circle className="loc-pulse" cx={x} cy={y} r="13" fill="#D85A30" />
      <circle cx={x} cy={y} r="13" fill="var(--text-primary)" stroke="#D85A30" strokeWidth="2.5" />
      <text x={x} y={y + 3.5} textAnchor="middle" fontSize="10" fontWeight="700" fill="var(--surface-1)">ST</text>
      <rect x={x - 46} y={y - 37} width="92" height="19" rx="9.5" fill="var(--text-primary)" />
      <text x={x} y={y - 24} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--surface-1)">Sujith · India</text>
    </g>
  );
}

export default function LocationSection() {
  const still = useReducedMotion();
  const headRef = useRef(null);
  const headActive = useReplayInView(headRef, { amount: 0.4, disabled: Boolean(still) });
  const [sel, setSel] = useState(0);
  const [dots, setDots] = useState("");
  const [now, setNow] = useState(() => new Date());

  const m = (hide, show, delay = 0, duration = 0.8) => ({
    variants: {
      hide,
      show: { ...show, transition: still ? { duration: 0 } : { duration, delay, ease: EASE } },
    },
  });

  useEffect(() => {
    let alive = true;
    buildDots().then((d) => alive && setDots(d));
    const timer = setInterval(() => setNow(new Date()), 5000);
    return () => { alive = false; clearInterval(timer); };
  }, []);

  const city = CITIES[sel];
  const diff = offset(now, city.zone);
  // You: 9am-10pm IST. Them: 9am-6pm local.
  const from = Math.max(540, 540 - diff);
  const to = Math.min(1320, 1080 - diff);

  return (
    <section className="loc">
      <div className="loc-head-wrap">
        <motion.header
          ref={headRef}
          className="loc-head"
          initial={still ? false : "hide"}
          animate={still || headActive ? "show" : "hide"}
        >
          <div className="loc-head-row">
            <motion.h2 className="loc-head-title" {...m({ opacity: 0, y: 12 }, { opacity: 1, y: 0 })}>
              Based in India
            </motion.h2>

            <motion.span className="loc-head-rule" aria-hidden="true" {...m({ scaleX: 0 }, { scaleX: 1 }, 0.2)} />

            <motion.span
              className="loc-badge-wrap"
              {...m({ opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1 }, 0.4)}
            >
              <svg className="loc-badge-ring" width="40" height="40" viewBox="0 0 40 40" role="img" aria-label="IST timezone, UTC plus 5:30">
                <circle cx="20" cy="20" r="18" fill="var(--loc-tint)" stroke="var(--loc-tint)" strokeWidth="2" />
                <g transform="rotate(-90 20 20)">
                  <motion.circle
                    cx="20" cy="20" r="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"
                    {...m({ pathLength: 0 }, { pathLength: 1 }, 0.55, 0.9)}
                  />
                </g>
                <text x="20" y="24" textAnchor="middle" fontSize="11" fontWeight="700" fill="currentColor">IST</text>
              </svg>
              <span className="loc-badge-dot" aria-hidden="true" />
            </motion.span>
          </div>

          <motion.p className="loc-head-sub" {...m({ opacity: 0, y: 12 }, { opacity: 0.68, y: 0 }, 0.2)}>
            Remote worldwide · UTC+5:30
          </motion.p>
        </motion.header>
      </div>

      <div className="loc-map">
        <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Map with a route from India to ${city.name}`}>
          <path d={dots} className="loc-dots" />
          {CITIES.map((c, i) => (
            <path key={c.name} d={arc(c.at)} className={i === sel ? "loc-arc is-active" : "loc-arc"} />
          ))}
          {CITIES.map((c, i) => <Pin key={c.name} {...c} active={i === sel} />)}
          <Me />
        </svg>
      </div>

      <p className="loc-call" aria-live="polite">
        {to > from
          ? <>Good time to call {city.name}: <b>{clock(from)} – {clock(to)} IST</b></>
          : `No easy overlap with ${city.name}`}
      </p>

      <div className="loc-grid">
      {CITIES.map((c, i) => {
        const d = offset(now, c.zone);
        const hour = Number(now.toLocaleString("en-US", { timeZone: c.zone, hour: "numeric", hourCycle: "h23" }));
        const Icon = hour >= 6 && hour < 18 ? IconSun : IconMoon;
        return (
          <button key={c.name} type="button" className="loc-row" aria-pressed={i === sel} onClick={() => setSel(i)}>
            <span className="loc-name"><Icon size={14} stroke={1.8} aria-hidden="true" />{c.name}</span>
            <span className="loc-time">
              {now.toLocaleTimeString("en-US", { timeZone: c.zone, hour: "numeric", minute: "2-digit" })}
            </span>
            <small>{d < 0 ? "−" : "+"}{Math.floor(Math.abs(d) / 60)}h {Math.abs(d) % 60}m vs IST</small>
          </button>
        );
      })}
      </div>
    </section>
  );
}
