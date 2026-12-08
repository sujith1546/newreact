import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  WORLD_BASE_HEIGHT,
  WORLD_BASE_WIDTH,
  WORLD_DOT_COORDS,
  projectLatLng,
} from '../../data/worldDottedPoints';
import useDeviceTier from '../../hooks/useDeviceTier';
import { useReducedMotion } from '../../styles/motion';

/**
 * Lightweight, zero-runtime-GeoJSON SVG Dotted World Map supporting custom markers,
 * compositor-only CSS pulse rings (offscreen & reduced-motion aware), and custom
 * SVG marker overlays.
 */
export default function DottedMap({
  width = WORLD_BASE_WIDTH,
  height = WORLD_BASE_HEIGHT,
  markers = [],
  dotColor,
  markerColor = '#FF6900',
  dotRadius = 0.22,
  stagger = true,
  pulse = false,
  paused = false,
  renderMarkerOverlay,
  onMarkerClick,
  className = '',
  style,
  viewBox,
  ...svgProps
}) {
  const wrapRef = useRef(null);
  const reduced = useReducedMotion();
  const tier = useDeviceTier();
  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return undefined;

    const scrollRoot = document.querySelector('.main-content');
    const io = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setIsInView(Boolean(entry.isIntersecting));
      },
      { root: scrollRoot || null, threshold: 0.02 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, []);

  const dotsPath = useMemo(() => {
    const compactMobile =
      tier === 'low' || (typeof window !== 'undefined' && window.innerWidth <= 500);
    const step = compactMobile ? 4 : 2;
    const r = Number((compactMobile ? dotRadius * 1.28 : dotRadius).toFixed(3));
    const d2 = Number((r * 2).toFixed(3));
    const sx = width / WORLD_BASE_WIDTH;
    const sy = height / WORLD_BASE_HEIGHT;
    const parts = [];

    for (let i = 0; i < WORLD_DOT_COORDS.length; i += step) {
      let baseX = WORLD_DOT_COORDS[i];
      if (!stagger) {
        // Align odd staggered rows back to clean column integers when stagger=false
        const frac = baseX - Math.floor(baseX);
        if (Math.abs(frac - 0.5) < 0.05) baseX = Math.floor(baseX);
      }
      const cx = +(baseX * sx).toFixed(2);
      const cy = +(WORLD_DOT_COORDS[i + 1] * sy).toFixed(2);
      parts.push(`M${(cx - r).toFixed(2)},${cy}a${r},${r} 0 1,0 ${d2},0a${r},${r} 0 1,0 -${d2},0`);
    }

    return parts.join('');
  }, [width, height, dotRadius, stagger, tier]);

  const projectedMarkers = useMemo(() => {
    return markers.map((marker) => {
      const { x, y } = projectLatLng(marker.lat, marker.lng, width, height, stagger);
      return {
        marker,
        x,
        y,
        r: marker.size ?? dotRadius * 2.5,
        color: marker.color || markerColor,
        shouldPulse: marker.pulse ?? pulse,
      };
    });
  }, [markers, width, height, stagger, dotRadius, markerColor, pulse]);

  const allowPulse = !reduced && tier !== 'low' && isInView && !paused;

  return (
    <svg
      ref={wrapRef}
      viewBox={viewBox || `0 0 ${width} ${height}`}
      className={`dm-svg${allowPulse ? '' : ' is-paused'}${className ? ` ${className}` : ''}`}
      style={style}
      {...svgProps}
    >
      {/* Pre-computed landmass grid combined into a single high-speed SVG path */}
      <path d={dotsPath} fill={dotColor || 'currentColor'} />

      {/* Markers, GPU-composited pulse rings, and optional custom overlays */}
      {projectedMarkers.map(({ marker, x, y, r, color, shouldPulse }, index) => (
        <g
          key={marker.id || `marker-${marker.lat}-${marker.lng}-${index}`}
          className={onMarkerClick ? 'dm-marker-interactive' : undefined}
          onClick={onMarkerClick ? () => onMarkerClick(marker) : undefined}
        >
          {shouldPulse && allowPulse && (
            <circle
              cx={x}
              cy={y}
              r={r}
              fill="none"
              stroke={color}
              strokeWidth={r * 0.42}
              className="dm-pulse-ring"
              style={{ transformOrigin: `${x}px ${y}px` }}
            />
          )}

          {/* Core marker dot */}
          <circle cx={x} cy={y} r={r} fill={color} />

          {/* Invisible generous hit target when interactive */}
          {onMarkerClick && (
            <circle cx={x} cy={y} r={Math.max(r * 3.2, 4)} fill="transparent" />
          )}

          {renderMarkerOverlay?.({ marker, x, y, r, color })}
        </g>
      ))}
    </svg>
  );
}

