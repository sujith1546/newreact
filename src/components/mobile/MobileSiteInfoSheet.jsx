import React, { useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, m, useDragControls } from 'framer-motion';
import {
  Activity,
  ArrowUpRight,
  Check,
  Code2,
  Compass,
  Copy,
  Cpu,
  Database,
  ExternalLink,
  Globe,
  Layers,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import { useTheme } from '../../context/ThemeContext';
import { SITE_INFO_META, SITE_INFO_SECTIONS } from '../../data/siteInfoSpec';
import { SPRINGS, useReducedMotion } from '../../styles/motion';
import './MobileSiteInfoSheet.css';

const SECTION_ICONS = {
  layers: Layers,
  database: Database,
  shield: ShieldCheck,
  compass: Compass,
};

const KPI_ICONS = [
  { Icon: Code2, cls: 'msi-ico-blue' },
  { Icon: Cpu, cls: 'msi-ico-amber' },
  { Icon: Layers, cls: 'msi-ico-violet' },
  { Icon: Smartphone, cls: 'msi-ico-emerald' },
];

/**
 * Swipe-dismissible Site Info bottom sheet displaying verified architecture,
 * technology stack, security configuration, and live client runtime specs.
 */
export default function MobileSiteInfoSheet({
  isOpen,
  onClose,
  sections = SITE_INFO_SECTIONS,
  meta = SITE_INFO_META,
}) {
  const reducedMotion = useReducedMotion();
  const { theme } = useTheme();
  const sheetRef = useRef(null);
  const dragControls = useDragControls();
  const [copiedUrl, setCopiedUrl] = useState(false);

  const { dragY, backdropOpacity } = useBottomSheetBehavior({
    open: isOpen,
    onClose,
    sheetRef,
    sheetKey: 'mobile-site-info',
    dragCloseDistance: 240,
  });

  const runtimeSpecs = useMemo(() => {
    if (!isOpen || typeof window === 'undefined') {
      return [];
    }
    const isStandalone = Boolean(window.matchMedia?.('(display-mode: standalone)').matches);
    return [
      { label: 'Host', value: window.location.host || 'localhost' },
      { label: 'Theme', value: theme === 'dark' ? 'Dark mode' : 'Light mode' },
      { label: 'Viewport', value: `${window.innerWidth} x ${window.innerHeight}` },
      {
        label: 'Runtime',
        value: `${isStandalone ? 'Standalone PWA' : 'Web App'} · ${navigator.onLine ? 'Online' : 'Offline'}`,
      },
    ];
  }, [isOpen, theme]);

  const handleCopyUrl = () => {
    const targetUrl =
      typeof window !== 'undefined' && window.location.origin
        ? window.location.origin
        : meta.productionUrl;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(targetUrl).catch(() => {});
    }
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 1800);
  };

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div className="msi-portal-root">
      <AnimatePresence>
        {isOpen && (
          <React.Fragment key="mobile-site-info-layer">
            <m.div
              key="msi-backdrop"
              className="msi-backdrop"
              style={{ opacity: backdropOpacity }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reducedMotion ? 0.01 : 0.2 }}
              onClick={onClose}
              aria-hidden="true"
            />

            <m.div
              key="msi-sheet"
              ref={sheetRef}
              className="msi-sheet"
              role="dialog"
              aria-modal="true"
              aria-label="Website architecture and technical details"
              tabIndex={-1}
              style={{ y: dragY }}
              initial={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              animate={reducedMotion ? { opacity: 1 } : { y: 0 }}
              exit={reducedMotion ? { opacity: 0 } : { y: '100%' }}
              transition={reducedMotion ? { duration: 0.01 } : SPRINGS.smooth}
              drag={reducedMotion ? false : 'y'}
              dragControls={dragControls}
              dragListener={false}
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={{ top: 0, bottom: 0.45 }}
              onDragEnd={(_, info) => {
                if (info.offset.y > 90 || info.velocity.y > 460) onClose();
              }}
            >
              <div
                className="msi-handle-bar"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <span className="msi-handle" />
              </div>

              <div
                className="msi-head"
                onPointerDown={(e) => {
                  if (!e.target.closest('button')) dragControls.start(e);
                }}
              >
                <div className="msi-head-left">
                  <span className="msi-head-ico" aria-hidden="true">
                    <Globe size={16} />
                  </span>
                  <div>
                    <h3 className="msi-title">Site Info</h3>
                    <p className="msi-sub">
                      <span className="msi-live-dot" />
                      {meta.subtitle}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="msi-close-btn"
                  onClick={onClose}
                  aria-label="Close site info sheet"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="msi-body">
                <div className="msi-overview-card">
                  <div className="msi-overview-head">
                    <strong>{meta.name}</strong>
                    <span className="msi-domain-pill tnum">sujith-thota.vercel.app</span>
                  </div>
                  <p className="msi-overview-desc">{meta.summary}</p>
                </div>

                <div className="msi-kpi-grid tnum">
                  {meta.kpis.map((kpi, idx) => {
                    const entry = KPI_ICONS[idx % KPI_ICONS.length];
                    const KpiIcon = entry.Icon;
                    return (
                      <div key={kpi.label} className="msi-kpi-cell">
                        <KpiIcon size={13} className={entry.cls} aria-hidden="true" />
                        <strong>{kpi.value}</strong>
                        <span>{kpi.label}</span>
                      </div>
                    );
                  })}
                </div>

                <div className="msi-panel">
                  <div className="msi-panel-head">
                    <span className="msi-panel-title">
                      <Activity size={12} aria-hidden="true" /> Live Runtime Session
                    </span>
                    <span className="msi-panel-badge">Client</span>
                  </div>
                  <div className="msi-runtime-grid tnum">
                    {runtimeSpecs.map((spec) => (
                      <div key={spec.label} className="msi-runtime-chip">
                        <span>{spec.label}</span>
                        <strong>{spec.value}</strong>
                      </div>
                    ))}
                  </div>
                </div>

                {sections.map((section) => {
                  const SectionIcon = SECTION_ICONS[section.iconKey] || Layers;
                  return (
                    <div key={section.id} className="msi-panel">
                      <div className="msi-panel-head">
                        <span className="msi-panel-title">
                          <SectionIcon size={12} aria-hidden="true" /> {section.title}
                        </span>
                        {section.badge && (
                          <span className="msi-panel-badge">{section.badge}</span>
                        )}
                      </div>
                      <div className="msi-rows">
                        {section.rows.map((row) => (
                          <div key={`${section.id}-${row.label}`} className="msi-row">
                            <span className="msi-row-label">{row.label}</span>
                            <span className="msi-row-val">{row.value}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}

                <div className="msi-actions">
                  <a
                    href={meta.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="msi-btn-primary"
                  >
                    <Code2 size={14} />
                    <span>Source Repo</span>
                    <ExternalLink size={12} />
                  </a>
                  <button
                    type="button"
                    className="msi-btn-secondary"
                    onClick={handleCopyUrl}
                  >
                    {copiedUrl ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedUrl ? 'Copied URL' : 'Copy Site URL'}</span>
                    <ArrowUpRight size={12} />
                  </button>
                </div>
              </div>
            </m.div>
          </React.Fragment>
        )}
      </AnimatePresence>
    </div>,
    document.body
  );
}
