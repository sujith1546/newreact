import React, { useEffect, useRef } from 'react';
import { animate, stagger, svg } from 'animejs';
import lottie from 'lottie-web/build/player/lottie_light';
import { glideToElement } from '../../lib/mobileSmoothScroll';
import useReplayInView from '../../hooks/useReplayInView';

const TONES = { foundation: '#2457d6', gpa: '#0e7a55', mpc: '#a9500f', neural: '#5b3bd1' };

/* Anime.js: a route through the towns, which draws itself. Tap a stop to jump. */
export function Route({ data, onPick, still }) {
  const ref = useRef(null);
  const seen = useReplayInView(ref, { amount: 0.45, disabled: Boolean(still) });
  const points = data.map((item, i) => ({
    item,
    x: data.length > 1 ? 48 + (i * 256) / (data.length - 1) : 176,
    y: [52, 34, 52, 34][i % 4],
    labelY: i % 2 === 1 ? 18 : 76,
    town: String(item.location || item.shortYear).split(',').pop().trim(),
  }));
  const path = points.map((p, i) => {
    if (!i) return `M${p.x} ${p.y}`;
    const before = points[i - 1];
    const middle = (before.x + p.x) / 2;
    return `C${middle} ${before.y} ${middle} ${p.y} ${p.x} ${p.y}`;
  }).join(' ');

  useEffect(() => {
    if (still || !ref.current) return undefined;
    const node = ref.current;
    const line = node.querySelector('.ed-route-line');
    const stops = node.querySelectorAll('.ed-route-stop');
    if (!line || !stops.length) return undefined;
    if (!seen) {
      // Reset cleanly while fully offscreen so re-entering from top OR bottom draws from 0
      stops.forEach((s) => { s.style.opacity = '0'; s.style.transform = 'translateY(6px)'; });
      return undefined;
    }
    const running = [
      animate(svg.createDrawable(line), { draw: ['0 0', '0 1'], duration: 1600, delay: 200, ease: 'inOutQuad' }),
      animate(stops, { opacity: [0, 1], translateY: [6, 0], duration: 500, delay: stagger(380, { start: 200 }), ease: 'outCubic' }),
    ];
    return () => running.forEach((animation) => animation.revert());
  }, [seen, still, path]);

  return (
    <svg ref={ref} className="ed-route" viewBox="0 0 352 92" role="group" aria-label="Where I studied">
      <path d={path} className="ed-route-track" />
      <path d={path} className="ed-route-line" />
      {points.map(({ item, x, y, labelY, town }, i) => (
        <g
          key={item.id}
          className="ed-route-stop"
          style={{ color: TONES[item.graphicType] }}
          role="button"
          tabIndex={0}
          aria-label={`${town}: jump to ${item.stage}`}
          onClick={() => onPick(i)}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onPick(i); } }}
        >
          <rect x={x - 40} y={Math.min(y, labelY) - 16} width="80" height="54" fill="transparent" />
          <circle cx={x} cy={y} r="9" fill="currentColor" opacity=".14" />
          <circle cx={x} cy={y} r="4.5" fill="#fff" stroke="currentColor" strokeWidth="2.5" />
          <text x={x} y={labelY} textAnchor="middle">{town}</text>
        </g>
      ))}
    </svg>
  );
}

/* Lenis (shared on-demand helper): eased glide for taps only, zero idle rAF loop. */
export function useGlide(scrollContainerRef, still) {
  return (element) => {
    if (!element) return;
    glideToElement(element, {
      containerEl: scrollContainerRef?.current || null,
      duration: 0.85,
      instant: Boolean(still),
    });
  };
}

/* Lottie: a small tick that draws when it comes into view. */
const transform = { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } };
const ease = { i: { x: [0.3], y: [1] }, o: { x: [0.6], y: [0] } };
const frames = (from, to, a, b) => ({ a: 1, k: [{ t: from, s: a, ...ease }, { t: to, s: b }] });
const layer = (ind, scale, shapes) => ({
  ddd: 0, ind, ty: 4, ip: 0, op: 60, st: 0, sr: 1,
  ks: { p: { a: 0, k: [50, 50, 0] }, a: { a: 0, k: [0, 0, 0] }, s: scale, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
  shapes: [{ ty: 'gr', it: [...shapes, transform] }],
});
const TICK = {
  v: '5.7.0', fr: 60, ip: 0, op: 60, w: 100, h: 100,
  layers: [
    layer(1, { a: 0, k: [100, 100, 100] }, [
      { ty: 'sh', ks: { a: 0, k: { c: false, v: [[-20, 2], [-6, 16], [22, -13]], i: [[0, 0], [0, 0], [0, 0]], o: [[0, 0], [0, 0], [0, 0]] } } },
      { ty: 'tm', s: { a: 0, k: 0 }, e: frames(20, 48, [0], [100]), o: { a: 0, k: 0 }, m: 1 },
      { ty: 'st', c: { a: 0, k: [1, 1, 1, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 11 }, lc: 2, lj: 2 },
    ]),
    layer(2, frames(0, 26, [0, 0, 100], [100, 100, 100]), [
      { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [96, 96] } },
      { ty: 'fl', c: { a: 0, k: [0.055, 0.478, 0.333, 1] }, o: { a: 0, k: 100 } },
    ]),
  ],
};

export function Tick({ still }) {
  const ref = useRef(null);
  const player = useRef(null);
  const seen = useReplayInView(ref, { amount: 0.6, disabled: Boolean(still) });
  useEffect(() => {
    player.current = lottie.loadAnimation({ container: ref.current, renderer: 'svg', loop: false, autoplay: false, animationData: structuredClone(TICK) });
    return () => player.current.destroy();
  }, []);
  useEffect(() => {
    if (!player.current) return;
    if (still) player.current.goToAndStop(59, true);
    else if (seen) player.current.goToAndPlay(0, true);
    else player.current.goToAndStop(0, true);
  }, [seen, still]);
  return <span ref={ref} className="ed-tick" aria-hidden="true" />;
}
