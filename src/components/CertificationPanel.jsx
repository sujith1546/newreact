import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ShieldCheck,
  X,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Copy,
  Check,
  ZoomIn,
  FileText,
  ExternalLink,
} from 'lucide-react';
import { useReducedMotion } from '../styles/motion';
import './CertificationPanel.css';

function getInitials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'ST';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

/**
 * Props:
 *  cert         - active certification object (unchanged data shape), or null when closed
 *  certs        - array of all certifications for pager navigation
 *  onSelectCert - callback(certId) to switch certificates without closing
 *  onClose      - called when the modal should close
 *  triggerRef   - ref to the clicked certificate card for focus return
 */
export default function CertificationPanel({
  cert,
  certs = [],
  onSelectCert,
  onClose,
  triggerRef,
}) {
  const copyTimerRef = useRef(null);
  const overviewRef = useRef(null);
  const overviewTextRef = useRef(null);
  const reduced = useReducedMotion();
  const [copied, setCopied] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [showPopover, setShowPopover] = useState(false);
  const [isTruncated, setIsTruncated] = useState(false);
  const open = Boolean(cert);

  const currentIndex = cert ? certs.findIndex((c) => c.id === cert.id) : -1;
  const canNavigate = certs.length > 1 && currentIndex !== -1 && typeof onSelectCert === 'function';
  const showReadMore = isTruncated || showPopover;

  const goPrev = useCallback(() => {
    if (!canNavigate) return;
    const prevIdx = (currentIndex - 1 + certs.length) % certs.length;
    onSelectCert(certs[prevIdx].id);
  }, [canNavigate, currentIndex, certs, onSelectCert]);

  const goNext = useCallback(() => {
    if (!canNavigate) return;
    const nextIdx = (currentIndex + 1) % certs.length;
    onSelectCert(certs[nextIdx].id);
  }, [canNavigate, currentIndex, certs, onSelectCert]);

  // Reset transient state when switching certs or closing
  useEffect(() => {
    clearTimeout(copyTimerRef.current);
    setCopied(false);
    setZoomed(false);
    setShowPopover(false);
  }, [cert?.id]);

  useEffect(() => () => clearTimeout(copyTimerRef.current), []);

  // Close cleanly if viewport switches between mobile and desktop
  useEffect(() => {
    if (!open) return undefined;
    const onSwitch = () => {
      setZoomed(false);
      setShowPopover(false);
      onClose?.();
    };
    window.addEventListener('viewport-mode-switching', onSwitch);
    return () => window.removeEventListener('viewport-mode-switching', onSwitch);
  }, [open, onClose]);

  // Measure whether the clamped overview text is actually truncated
  useEffect(() => {
    if (!open || !cert?.overview) {
      setIsTruncated(false);
      return;
    }
    const el = overviewTextRef.current;
    if (!el) return;

    const check = () => {
      setIsTruncated(el.scrollHeight > el.clientHeight + 1);
    };

    const rafId = requestAnimationFrame(check);
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(check) : null;
    ro?.observe(el);
    window.addEventListener('resize', check, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      ro?.disconnect();
      window.removeEventListener('resize', check);
    };
  }, [open, cert?.id, cert?.overview]);

  // Arrow-key navigation between certificates while modal is open
  useEffect(() => {
    if (!open || !canNavigate) return;
    const onKeyDown = (e) => {
      if (zoomed || showPopover) return;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goPrev();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, canNavigate, zoomed, showPopover, goPrev, goNext]);

  // Dismiss "Read more" popover on outside click
  useEffect(() => {
    if (!showPopover) return;
    const onClickOutside = (e) => {
      if (overviewRef.current && !overviewRef.current.contains(e.target)) {
        setShowPopover(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [showPopover]);

  const copyId = async () => {
    if (!cert?.credentialId) return;
    try {
      await navigator.clipboard.writeText(cert.credentialId);
      setCopied(true);
      clearTimeout(copyTimerRef.current);
      copyTimerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: ignore */
    }
  };

  const transition = reduced
    ? { duration: 0.08 }
    : { duration: 0.2, ease: [0.16, 1, 0.3, 1] };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          setZoomed(false);
          setShowPopover(false);
          onClose?.();
        }
      }}
    >
      <AnimatePresence>
        {open && cert && (
          <Dialog.Portal forceMount>
            <div
              className="cv-root"
              style={{
                '--cv-accent': cert.accent || 'var(--primary-blue, #3b82f6)',
                '--cv-accent-soft': cert.accentSoft || 'rgba(59, 130, 246, 0.12)',
              }}
            >
              {/* Backdrop */}
              <Dialog.Overlay forceMount asChild>
                <motion.div
                  className="cv-backdrop"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={transition}
                />
              </Dialog.Overlay>

              {/* Centered Modal */}
              <div className="cv-positioner">
                <Dialog.Content
                  forceMount
                  asChild
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="cv-title"
                  aria-describedby={undefined}
                  onEscapeKeyDown={(e) => {
                    if (zoomed) {
                      e.preventDefault();
                      setZoomed(false);
                    } else if (showPopover) {
                      e.preventDefault();
                      setShowPopover(false);
                    }
                  }}
                  onInteractOutside={(e) => {
                    if (zoomed) e.preventDefault();
                  }}
                  onCloseAutoFocus={(e) => {
                    if (triggerRef?.current?.focus) {
                      e.preventDefault();
                      triggerRef.current.focus();
                    }
                  }}
                >
                  <motion.div
                    className="cv-dialog"
                    initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                    transition={transition}
                  >
                    {/* Compact Header (~56px, one row) */}
                    <header className="cv-header">
                      <div className="cv-header-left">
                        <div className="cv-chip">
                          <ShieldCheck size={17} strokeWidth={2.1} aria-hidden="true" />
                        </div>
                        <div className="cv-header-text">
                          <Dialog.Title id="cv-title" className="cv-title">
                            Certification Verification
                          </Dialog.Title>
                          <p className="cv-subtitle">{cert.issuer}</p>
                        </div>
                      </div>

                      <div className="cv-header-actions">
                        {canNavigate && (
                          <div className="cv-pager" role="group" aria-label="Switch certification">
                            <button
                              type="button"
                              className="cv-pager-btn"
                              aria-label="Previous certification"
                              onClick={goPrev}
                              title="Previous (Left arrow)"
                            >
                              <ChevronLeft size={14} />
                            </button>
                            <span className="cv-pager-count" aria-live="polite">
                              {currentIndex + 1} / {certs.length}
                            </span>
                            <button
                              type="button"
                              className="cv-pager-btn"
                              aria-label="Next certification"
                              onClick={goNext}
                              title="Next (Right arrow)"
                            >
                              <ChevronRight size={14} />
                            </button>
                          </div>
                        )}

                        <Dialog.Close asChild>
                          <button
                            type="button"
                            className="cv-close"
                            aria-label="Close modal"
                          >
                            <X size={15} strokeWidth={2.2} />
                          </button>
                        </Dialog.Close>
                      </div>
                    </header>

                    {/* Body: 2-col grid (1.5fr / 1fr) on desktop with NO inner scroll */}
                    <div className="cv-body">
                      {/* Left Column: Soft Neutral Stage + Non-Overlapping Chips */}
                      {cert.image && (
                        <div
                          className="cv-stage"
                          onContextMenu={(e) => { e.preventDefault(); return false; }}
                          onDragStart={(e) => { e.preventDefault(); return false; }}
                        >
                          <div className="cv-stage-bar cv-stage-bar--top">
                            <span className="cv-stage-chip">
                              <FileText size={11} aria-hidden="true" />
                              <span>Official document</span>
                            </span>
                          </div>

                          <div className="cv-stage-inner">
                            <div className="cv-stage-frame">
                              <img
                                key={cert.id}
                                src={cert.image}
                                alt={`${cert.title} certificate`}
                                className="cv-stage-img"
                                draggable={false}
                                onClick={() => setZoomed(true)}
                                onContextMenu={(e) => { e.preventDefault(); return false; }}
                                onDragStart={(e) => { e.preventDefault(); return false; }}
                              />
                            </div>
                          </div>

                          <div className="cv-stage-bar cv-stage-bar--bottom">
                            <button
                              type="button"
                              className="cv-stage-chip cv-stage-zoom"
                              onClick={() => setZoomed(true)}
                              aria-label={`Zoom in on ${cert.title} certificate`}
                            >
                              <ZoomIn size={12} aria-hidden="true" />
                              <span>Zoom</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Right Column: Compact Flex Stack */}
                      <div className="cv-details">
                        {/* 1. Status Row */}
                        <div className="cv-status-row">
                          <span className="cv-auth">
                            <CheckCircle2 size={14} strokeWidth={2.2} aria-hidden="true" />
                            <span>Authenticity confirmed</span>
                          </span>
                          <span className="cv-badge">Active</span>
                        </div>

                        {/* 2. Recipient Card */}
                        <div className="cv-card cv-recipient-card">
                          <div className="cv-avatar" aria-hidden="true">
                            {getInitials(cert.recipient)}
                          </div>
                          <div className="cv-recipient-meta">
                            <div className="cv-recipient-name">{cert.recipient}</div>
                            {cert.rollNo && (
                              <div className="cv-recipient-roll">{cert.rollNo}</div>
                            )}
                          </div>
                        </div>

                        {/* 3. 2-Column Compact Cards Grid */}
                        <div className="cv-meta-grid">
                          <div className="cv-card cv-meta-span">
                            <span className="cv-field-label">Credential ID</span>
                            <div className="cv-id-row">
                              <code className="cv-code">{cert.credentialId}</code>
                              <button
                                type="button"
                                className={`cv-copy-btn${copied ? ' is-copied' : ''}`}
                                aria-label={copied ? 'Credential ID copied' : 'Copy credential ID'}
                                title={copied ? 'Copied' : 'Copy ID'}
                                onClick={copyId}
                              >
                                {copied ? (
                                  <Check size={13} strokeWidth={2.6} />
                                ) : (
                                  <Copy size={12} />
                                )}
                              </button>
                            </div>
                          </div>

                          <div className="cv-card">
                            <span className="cv-field-label">Issued by</span>
                            <p className="cv-field-value">{cert.issuer}</p>
                          </div>

                          <div className="cv-card">
                            <span className="cv-field-label">Issued date</span>
                            <p className="cv-field-value">{cert.issuedDate}</p>
                          </div>
                        </div>

                        {/* 4. Overview Card (line-clamp-3 + optional popover) */}
                        <div className="cv-card cv-overview-card" ref={overviewRef}>
                          <div className="cv-overview-head">
                            <span className="cv-field-label">Overview</span>
                            {showReadMore && (
                              <button
                                type="button"
                                className="cv-read-more"
                                aria-expanded={showPopover}
                                onClick={() => setShowPopover((v) => !v)}
                              >
                                {showPopover ? 'Hide' : 'Read more'}
                              </button>
                            )}
                          </div>
                          <p ref={overviewTextRef} className="cv-overview-text">{cert.overview}</p>

                          <AnimatePresence>
                            {showPopover && (
                              <motion.div
                                className="cv-popover"
                                role="dialog"
                                aria-label="Full credential overview"
                                initial={{ opacity: 0, y: 6, scale: 0.98 }}
                                animate={{ opacity: 1, y: 0, scale: 1 }}
                                exit={{ opacity: 0, y: 4, scale: 0.98 }}
                                transition={{ duration: 0.14 }}
                              >
                                <div className="cv-popover-head">
                                  <span className="cv-field-label">Full overview</span>
                                  <button
                                    type="button"
                                    className="cv-popover-close"
                                    aria-label="Close overview"
                                    onClick={() => setShowPopover(false)}
                                  >
                                    <X size={12} />
                                  </button>
                                </div>
                                <p className="cv-popover-text">{cert.overview}</p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>

                        {/* 4b. Skills Covered Chips */}
                        {Array.isArray(cert.skills) && cert.skills.length > 0 && (
                          <div className="cv-card cv-skills-card">
                            <span className="cv-field-label">Skills covered</span>
                            <div className="cv-skills-list">
                              {cert.skills.map((skill) => (
                                <span key={skill} className="cv-skill-chip">
                                  {skill}
                                </span>
                              ))}
                            </div>
                          </div>
                        )}

                        {/* 5. Desktop Verify CTA (pushed to bottom with margin-top: auto) */}
                        <a
                          className="cv-btn cv-btn--desktop"
                          href={cert.verifyUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <span>Verify on registry</span>
                          <ExternalLink size={13} strokeWidth={2.2} aria-hidden="true" />
                        </a>
                      </div>
                    </div>

                    {/* Mobile-only pinned verify CTA */}
                    <div className="cv-mobile-cta">
                      <a
                        className="cv-btn"
                        href={cert.verifyUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        <span>Verify on registry</span>
                        <ExternalLink size={13} strokeWidth={2.2} aria-hidden="true" />
                      </a>
                    </div>
                  </motion.div>
                </Dialog.Content>
              </div>

              {/* Full-size Zoom Lightbox */}
              <AnimatePresence>
                {zoomed && cert.image && (
                  <motion.div
                    className="cv-zoom"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Certificate enlarged"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: reduced ? 0.08 : 0.18 }}
                    onClick={() => setZoomed(false)}
                    onContextMenu={(e) => { e.preventDefault(); return false; }}
                    onDragStart={(e) => { e.preventDefault(); return false; }}
                  >
                    <motion.div
                      className="cv-zoom-inner"
                      initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96 }}
                      transition={transition}
                      onClick={(e) => e.stopPropagation()}
                      onContextMenu={(e) => { e.preventDefault(); return false; }}
                      onDragStart={(e) => { e.preventDefault(); return false; }}
                    >
                      <img
                        src={cert.image}
                        alt={`${cert.title} certificate, enlarged`}
                        draggable={false}
                        onContextMenu={(e) => { e.preventDefault(); return false; }}
                        onDragStart={(e) => { e.preventDefault(); return false; }}
                      />
                    </motion.div>
                    <button
                      type="button"
                      className="cv-zoom-close"
                      aria-label="Close zoom"
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoomed(false);
                      }}
                    >
                      <X size={18} strokeWidth={2.2} />
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
