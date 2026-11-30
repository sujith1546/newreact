import React from 'react';
import { Server, Shield, Database, Cpu } from 'lucide-react';

const NODE_ICONS = [Server, Shield, Database, Cpu];
const NODE_ACCENTS = ['#2563eb', '#7c3aed', '#047857', '#0284c7'];

/**
 * Interactive SVG System Topology Diagram synced with the Architecture layer cards.
 * Features boundary zoning, protocol badges, moving signal packets, and telemetry loop.
 */
export default function ArchitectureDiagram({
  layers = [],
  zoneLabel = 'System Data Flow',
  activeIndex = 0,
  onSelectLayer,
}) {
  if (!layers || layers.length === 0) return null;

  const visibleLayers = layers.slice(0, 4);
  const count = visibleLayers.length;
  const viewW = 620;
  const nodeW = count === 3 ? 160 : 120;
  const gap = count === 3 ? 40 : 32;
  const totalW = count * nodeW + (count - 1) * gap;
  const startX = Math.max(12, (viewW - totalW) / 2);
  const nodeY = 38;
  const nodeH = 74;

  // Highlighted boundary zone wraps the privacy / compute core layers
  const zoneStartIdx = count >= 3 ? 1 : 0;
  const zoneEndIdx = count >= 4 ? 2 : count - 1;
  const zoneX = startX + zoneStartIdx * (nodeW + gap) - 10;
  const zoneW = (zoneEndIdx - zoneStartIdx + 1) * nodeW + (zoneEndIdx - zoneStartIdx) * gap + 20;

  const firstCenter = startX + nodeW / 2;
  const lastCenter = startX + (count - 1) * (nodeW + gap) + nodeW / 2;
  const feedbackY = nodeY + nodeH + 36;

  return (
    <div className="psd-topo-card">
      <div className="psd-card-header" style={{ marginBottom: 8 }}>
        <span className="psd-eyebrow">
          <span className="psd-topo-dot" /> Interactive System Topology
        </span>
        <span className="psd-card-count">Click node to inspect</span>
      </div>

      <div className="psd-topo-canvas">
        <svg
          className="psd-topo-svg"
          viewBox="0 0 620 176"
          role="img"
          aria-label="System architecture topology diagram"
        >
          <defs>
            <marker
              id="psd-arrow-head"
              viewBox="0 0 8 8"
              refX="6"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1 L 7 4 L 1 7 z" className="psd-svg-arrowhead" />
            </marker>
            <marker
              id="psd-arrow-active"
              viewBox="0 0 8 8"
              refX="6"
              refY="4"
              markerWidth="5"
              markerHeight="5"
              orient="auto-start-reverse"
            >
              <path d="M 1 1 L 7 4 L 1 7 z" fill="#2563eb" />
            </marker>
          </defs>

          {/* Trust / Core Computation Boundary Zone */}
          <rect
            x={zoneX}
            y={22}
            width={zoneW}
            height={114}
            rx={12}
            className="psd-svg-zone"
          />
          <rect
            x={zoneX + zoneW / 2 - 74}
            y={8}
            width={148}
            height={17}
            rx={8.5}
            className="psd-svg-zone-pill"
          />
          <text x={zoneX + zoneW / 2} y={19.5} textAnchor="middle" className="psd-svg-zone-label">
            {zoneLabel.toUpperCase()}
          </text>

          {/* Bottom Telemetry & Resilience Feedback Rail */}
          {count > 1 && (
            <g className="psd-svg-feedback-group">
              <path
                d={`M ${lastCenter} ${nodeY + nodeH + 2} L ${lastCenter} ${feedbackY} L ${firstCenter} ${feedbackY} L ${firstCenter} ${nodeY + nodeH + 5}`}
                fill="none"
                className="psd-svg-feedback-wire"
                markerEnd="url(#psd-arrow-head)"
              />
              <rect
                x={(firstCenter + lastCenter) / 2 - 78}
                y={feedbackY - 8.5}
                width={156}
                height={17}
                rx={8.5}
                className="psd-svg-proto-pill"
              />
              <text
                x={(firstCenter + lastCenter) / 2}
                y={feedbackY + 2.5}
                textAnchor="middle"
                className="psd-svg-proto"
              >
                TELEMETRY &amp; RETRY LOOP
              </text>
            </g>
          )}

          {/* Animated Flow Connectors + Protocol Pills between nodes */}
          {visibleLayers.map((layer, idx) => {
            if (idx >= count - 1) return null;
            const x1 = startX + idx * (nodeW + gap) + nodeW;
            const x2 = x1 + gap;
            const midX = (x1 + x2) / 2;
            const cy = nodeY + nodeH / 2;
            const isHighlighted = activeIndex === idx || activeIndex === idx + 1;
            const proto = layer.protocol || 'Async';

            return (
              <g key={`conn-${idx}`}>
                <line
                  x1={x1 + 2}
                  y1={cy}
                  x2={x2 - 5}
                  y2={cy}
                  className={`psd-svg-wire${isHighlighted ? ' active' : ''}`}
                  markerEnd={isHighlighted ? 'url(#psd-arrow-active)' : 'url(#psd-arrow-head)'}
                />
                {isHighlighted && (
                  <circle r={2.6} fill="#2563eb" className="psd-svg-packet">
                    <animateMotion
                      dur="1.4s"
                      repeatCount="indefinite"
                      path={`M ${x1 + 2} ${cy} L ${x2 - 5} ${cy}`}
                    />
                  </circle>
                )}
                <text
                  x={midX}
                  y={nodeY + nodeH + 17}
                  textAnchor="middle"
                  className={`psd-svg-proto${isHighlighted ? ' active' : ''}`}
                >
                  {proto}
                </text>
              </g>
            );
          })}

          {/* Architectural Layer Nodes */}
          {visibleLayers.map((layer, idx) => {
            const x = startX + idx * (nodeW + gap);
            const isActive = activeIndex === idx;
            const accent = NODE_ACCENTS[idx % NODE_ACCENTS.length];
            const Icon = NODE_ICONS[idx % NODE_ICONS.length];
            const label = layer.shortName || layer.title || `Layer ${idx + 1}`;
            const roleText = layer.role || 'Service';

            return (
              <g
                key={layer.code || idx}
                className={`psd-svg-node-group${isActive ? ' active' : ''}`}
                onClick={() => onSelectLayer?.(idx)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={x}
                  y={nodeY}
                  width={nodeW}
                  height={nodeH}
                  rx={11}
                  className={`psd-svg-node${isActive ? ' active' : ''}`}
                />
                {/* Top accent bar */}
                <rect
                  x={x + 1}
                  y={nodeY + 1}
                  width={nodeW - 2}
                  height={3.5}
                  rx={1.5}
                  fill={isActive ? accent : 'transparent'}
                />

                {/* Layer code badge */}
                <rect
                  x={x + 9}
                  y={nodeY + 10}
                  width={29}
                  height={16}
                  rx={5}
                  fill={isActive ? accent : 'rgba(37, 99, 235, 0.12)'}
                />
                <text
                  x={x + 23.5}
                  y={nodeY + 21}
                  textAnchor="middle"
                  fill={isActive ? '#ffffff' : accent}
                  style={{ fontSize: '8.5px', fontWeight: 800, letterSpacing: '0.04em' }}
                >
                  {layer.code || `L0${idx + 1}`}
                </text>

                {/* Crisp Lucide vector icon */}
                <g transform={`translate(${x + nodeW - 22}, ${nodeY + 11})`}>
                  <Icon size={13} color={isActive ? accent : '#64748b'} strokeWidth={2.2} />
                </g>

                {/* Node Name & Role */}
                <foreignObject x={x + 8} y={nodeY + 30} width={nodeW - 16} height={42}>
                  <div className="psd-svg-fo" xmlns="http://www.w3.org/1999/xhtml">
                    <div className="psd-svg-fo-title">{label}</div>
                    <div className="psd-svg-fo-role">{roleText}</div>
                  </div>
                </foreignObject>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
