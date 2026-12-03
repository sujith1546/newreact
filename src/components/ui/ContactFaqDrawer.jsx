import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import * as Accordion from '@radix-ui/react-accordion';
import { motion, AnimatePresence, useDragControls } from 'framer-motion';
import { ChevronDown, HelpCircle, X, ArrowUpRight } from 'lucide-react';
import useBottomSheetBehavior from '../../hooks/useBottomSheetBehavior';
import { SPRINGS, useReducedMotion } from '../../styles/motion';

const DESK_COLORS = {
  rec: '#3b82f6',
  col: '#10b981',
  frl: '#8b5cf6',
  gen: '#06b6d4',
};

const FAQ_ITEMS = [
  {
    id: 'roles',
    question: 'What roles or opportunities are you looking for?',
    answer:
      "I'm actively seeking full-time Software Engineer, Frontend / Full-Stack Developer, and Applied AI/ML roles. I have strong experience building responsive, micro-animated web applications (React, Vite, Node, FastAPI) and training/deploying machine learning and vector search systems.",
    actionLabel: 'Open Hiring Desk',
    deskId: 'rec',
  },
  {
    id: 'relocation',
    question: 'Are you open to relocation or remote positions?',
    answer:
      "Yes, absolutely. I'm open to relocating across India (Bengaluru, Hyderabad, Pune, Mumbai, Delhi NCR) as well as global remote opportunities. I'm comfortable collaborating across international time zones with strong async communication.",
    actionLabel: null,
    deskId: null,
  },
  {
    id: 'freelance',
    question: 'What is your turnaround for freelance / client projects?',
    answer:
      'Turnaround depends on scope, but typical production-ready web apps, custom landing pages, or AI integrations ship within 1 to 4 weeks. Every project is delivered with clean architecture, mobile-first responsiveness, and deployment support.',
    actionLabel: 'Discuss a Project',
    deskId: 'frl',
  },
  {
    id: 'rates',
    question: 'How do your rates and pricing work?',
    answer:
      'For full-time roles, I am open to standard competitive compensation packages based on role scope. For client projects, I offer milestone-based fixed pricing or weekly retainers with clear deliverables agreed upfront.',
    actionLabel: 'Discuss a budget',
    deskId: 'frl',
  },
  {
    id: 'response-time',
    question: 'How fast can I expect a response?',
    answer:
      'I monitor messages daily and aim to reply within 24 hours. For direct inquiries, submitting a note via any of the desks routes directly to my primary inbox.',
    actionLabel: 'Say hello',
    deskId: 'gen',
  },
  {
    id: 'collaboration',
    question: 'Are you interested in open-source or hackathon collabs?',
    answer:
      "Always! If you're building an exciting AI tool, open-source repository, or preparing for high-impact hackathons, I love teaming up with passionate builders.",
    actionLabel: 'Collaborate together',
    deskId: 'col',
  },
];

export default function ContactFaqDrawer({ isOpen, onClose, onSelectDesk }) {
  const [openItem, setOpenItem] = useState('roles');
  const [mounted, setMounted] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && window.matchMedia('(max-width: 900px)').matches
  );
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const sheetRef = useRef(null);
  const dragControls = useDragControls();
  const reduced = useReducedMotion();
  const { dragY, backdropOpacity, handleDragEnd } = useBottomSheetBehavior({
    open: Boolean(isOpen && isMobile),
    onClose,
    sheetRef,
    sheetKey: 'contact-faq',
  });

  useEffect(() => {
    setMounted(true);
    const mq = window.matchMedia('(max-width: 900px)');
    const onChange = (e) => setIsMobile(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Desktop Escape + body scroll lock (mobile handled cleanly by useBottomSheetBehavior)
  useEffect(() => {
    if (!isOpen || isMobile) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onCloseRef.current?.();
    };
    window.addEventListener('keydown', handleKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, isMobile]);

  if (!mounted || typeof document === 'undefined') return null;

  const panelVariants = reduced
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0.14 } }
    : isMobile
      ? { initial: { y: '100%' }, animate: { y: 0 }, exit: { y: '100%' }, transition: SPRINGS.snappy }
      : { initial: { x: '100%' }, animate: { x: 0 }, exit: { x: '100%' }, transition: { type: 'spring', damping: 30, stiffness: 320, mass: 0.9 } };

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 99999 }}>
          {/* Backdrop Overlay */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.12 : 0.22, ease: 'easeOut' }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: isMobile ? 'rgba(15, 23, 42, 0.44)' : 'rgba(0, 0, 0, 0.55)',
              backdropFilter: isMobile ? 'blur(8px)' : 'blur(6px)',
              WebkitBackdropFilter: isMobile ? 'blur(8px)' : 'blur(6px)',
              ...(isMobile && !reduced ? { opacity: backdropOpacity } : {}),
            }}
          />

          {/* Slide-over Drawer (Desktop) / Bottom Sheet (Mobile matching ContactMobile) */}
          <motion.div
            ref={sheetRef}
            tabIndex={-1}
            {...panelVariants}
            drag={isMobile && !reduced ? 'y' : false}
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0.05, bottom: 0.42 }}
            onDragEnd={isMobile ? handleDragEnd : undefined}
            role="dialog"
            aria-modal="true"
            aria-label="Frequently Asked Questions"
            style={
              isMobile
                ? {
                    position: 'fixed',
                    left: 0,
                    right: 0,
                    bottom: 0,
                    margin: '0 auto',
                    width: '100%',
                    maxWidth: '500px',
                    height: 'auto',
                    maxHeight: '49dvh',
                    backgroundColor: 'var(--bg-secondary)',
                    borderTop: '1px solid var(--border-color)',
                    borderLeft: '1px solid var(--border-color)',
                    borderRight: '1px solid var(--border-color)',
                    borderRadius: '24px 24px 0 0',
                    boxShadow: '0 -16px 44px rgba(15, 23, 42, 0.16)',
                    paddingBottom: 'env(safe-area-inset-bottom, 0px)',
                    display: 'flex',
                    flexDirection: 'column',
                    overflow: 'hidden',
                    zIndex: 100000,
                    boxSizing: 'border-box',
                    ...(reduced ? {} : { y: dragY }),
                  }
                : {
                    position: 'fixed',
                    top: 0,
                    right: 0,
                    bottom: 0,
                    width: '100%',
                    maxWidth: '460px',
                    backgroundColor: 'var(--bg-secondary)',
                    borderLeft: '1px solid var(--border-color)',
                    boxShadow: '-10px 0 40px rgba(0, 0, 0, 0.22)',
                    display: 'flex',
                    flexDirection: 'column',
                    zIndex: 100000,
                    boxSizing: 'border-box',
                  }
            }
          >
            {isMobile && (
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute',
                  inset: '0 0 auto 0',
                  height: '68px',
                  pointerEvents: 'none',
                  borderRadius: '24px 24px 0 0',
                  background: 'linear-gradient(180deg, color-mix(in srgb, var(--primary-blue, #3b82f6) 9%, transparent), transparent)',
                }}
              />
            )}

            {/* Drawer / Sheet Header */}
            <div
              onPointerDown={isMobile ? (e) => dragControls.start(e) : undefined}
              style={{
                position: 'relative',
                zIndex: 1,
                touchAction: isMobile ? 'none' : undefined,
                cursor: isMobile ? 'grab' : undefined,
                borderBottom: '1px solid var(--border-color)',
                flexShrink: 0,
              }}
            >
              {isMobile && (
                <div style={{ padding: '6px 0 3px' }}>
                  <div
                    style={{
                      width: '34px',
                      height: '3.5px',
                      margin: '0 auto',
                      borderRadius: '99px',
                      backgroundColor: 'var(--border-color)',
                    }}
                  />
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: isMobile ? '9px' : '10px',
                  padding: isMobile ? '2px 14px 8px' : '20px 22px 16px',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '9px' : '10px', minWidth: 0, flex: 1 }}>
                  <div
                    style={{
                      width: isMobile ? '31px' : '32px',
                      height: isMobile ? '31px' : '32px',
                      borderRadius: isMobile ? '9px' : '8px',
                      backgroundColor: 'color-mix(in srgb, var(--primary-blue) 12%, transparent)',
                      border: isMobile ? '1px solid color-mix(in srgb, var(--primary-blue) 22%, transparent)' : 'none',
                      color: 'var(--primary-blue)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <HelpCircle size={isMobile ? 16 : 18} />
                  </div>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', minWidth: 0 }}>
                      <h2
                        style={{
                          fontSize: isMobile ? '14.5px' : '16px',
                          fontWeight: 800,
                          color: 'var(--text-primary)',
                          margin: 0,
                          letterSpacing: '-0.02em',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        Frequently Asked Questions
                      </h2>
                      {isMobile && (
                        <span
                          style={{
                            fontSize: '8.5px',
                            fontWeight: 800,
                            letterSpacing: '0.06em',
                            padding: '1.5px 5.5px',
                            borderRadius: '5px',
                            color: 'var(--primary-blue)',
                            backgroundColor: 'color-mix(in srgb, var(--primary-blue) 11%, transparent)',
                            flexShrink: 0,
                          }}
                        >
                          FAQ
                        </span>
                      )}
                    </div>
                    {!isMobile && (
                      <p
                        style={{
                          fontSize: '11.5px',
                          color: 'var(--text-secondary)',
                          margin: '2px 0 0',
                        }}
                      >
                        Quick answers before reaching out
                      </p>
                    )}
                  </div>
                </div>

                {/* Close Button */}
                <motion.button
                  whileHover={{ scale: 1.08 }}
                  whileTap={{ scale: 0.92 }}
                  type="button"
                  onClick={onClose}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label="Close FAQ drawer"
                  style={{
                    width: isMobile ? '27px' : '32px',
                    height: isMobile ? '27px' : '32px',
                    borderRadius: '50%',
                    border: '1px solid var(--border-color)',
                    backgroundColor: isMobile ? 'var(--bg-secondary)' : 'var(--bg-primary)',
                    color: 'var(--text-secondary)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    flexShrink: 0,
                    transition: 'color 0.15s ease, background-color 0.15s ease',
                  }}
                >
                  <X size={isMobile ? 14 : 16} />
                </motion.button>
              </div>
            </div>

            {/* Drawer Body (Scrollable inside drawer without affecting main page) */}
            <div
              style={{
                position: 'relative',
                zIndex: 1,
                flex: 1,
                minHeight: 0,
                overflowY: 'auto',
                padding: isMobile ? '9px 14px 12px' : '16px 20px 30px',
                overscrollBehavior: 'contain',
                WebkitOverflowScrolling: 'touch',
              }}
            >
              {/* Radix UI Accordion with Framer Motion height animation */}
              <Accordion.Root
                type="single"
                collapsible
                value={openItem}
                onValueChange={(val) => setOpenItem(val)}
                style={{
                  backgroundColor: 'var(--bg-primary)',
                  border: '1px solid var(--border-color)',
                  borderRadius: isMobile ? '12px' : '16px',
                  overflow: 'hidden',
                }}
              >
                {FAQ_ITEMS.map((item, index) => {
                  const isOpen = openItem === item.id;
                  const isFirst = index === 0;

                  return (
                    <Accordion.Item
                      key={item.id}
                      value={item.id}
                      style={{
                        borderTop: isFirst ? 'none' : '1px solid var(--border-color)',
                      }}
                    >
                      <Accordion.Header style={{ margin: 0 }}>
                        <Accordion.Trigger
                          style={{
                            width: '100%',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            padding: isMobile ? '10px 13px' : '15px 18px',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            textAlign: 'left',
                            color: isOpen ? 'var(--text-primary)' : 'var(--text-secondary)',
                            transition: 'color 0.15s ease',
                            outline: 'none',
                            userSelect: 'none',
                            WebkitTapHighlightColor: 'transparent',
                          }}
                        >
                          <span
                            style={{
                              fontSize: isMobile ? '12.5px' : '13.5px',
                              fontWeight: 700,
                              letterSpacing: '-0.01em',
                              paddingRight: '12px',
                              color: isOpen ? 'var(--text-primary)' : 'var(--text-secondary)',
                              lineHeight: 1.35,
                            }}
                          >
                            {item.question}
                          </span>

                          {/* Smooth Rotating Chevron */}
                          <motion.div
                            animate={{ rotate: isOpen ? 180 : 0 }}
                            transition={{ type: 'spring', stiffness: 350, damping: 28 }}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '26px',
                              height: '26px',
                              borderRadius: '6px',
                              backgroundColor: isOpen
                                ? 'color-mix(in srgb, var(--primary-blue) 12%, transparent)'
                                : 'transparent',
                              color: isOpen ? 'var(--primary-blue)' : 'var(--text-muted)',
                              flexShrink: 0,
                            }}
                          >
                            <ChevronDown size={15} strokeWidth={2.5} />
                          </motion.div>
                        </Accordion.Trigger>
                      </Accordion.Header>

                      {/* Smooth Animated Height Content with Framer Motion */}
                      <AnimatePresence initial={false}>
                        {isOpen && (
                          <Accordion.Content forceMount asChild>
                            <motion.div
                              key={`content-${item.id}`}
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              transition={{
                                height: { type: 'spring', stiffness: 340, damping: 32 },
                                opacity: { duration: 0.2, ease: 'easeInOut' },
                              }}
                              style={{ overflow: 'hidden' }}
                            >
                              <div
                                style={{
                                  padding: isMobile ? '0 13px 11px' : '0 18px 16px',
                                  fontSize: isMobile ? '11.5px' : '12.5px',
                                  lineHeight: isMobile ? 1.48 : 1.6,
                                  color: 'var(--text-secondary)',
                                }}
                              >
                                <p style={{ margin: isMobile ? '0 0 8px' : '0 0 10px' }}>{item.answer}</p>

                                {/* Interactive Quick Action Chip */}
                                {item.actionLabel && onSelectDesk && (() => {
                                  const chipColor = DESK_COLORS[item.deskId] || 'var(--primary-blue)';
                                  return (
                                    <motion.button
                                      whileHover={{ scale: 1.02 }}
                                      whileTap={{ scale: 0.96 }}
                                      type="button"
                                      onClick={() => {
                                        onClose();
                                        onSelectDesk(item.deskId);
                                      }}
                                      style={{
                                        display: 'inline-flex',
                                        alignItems: 'center',
                                        gap: '5px',
                                        padding: '5px 12px',
                                        borderRadius: '999px',
                                        border: `1px solid color-mix(in srgb, ${chipColor} 30%, transparent)`,
                                        backgroundColor: `color-mix(in srgb, ${chipColor} 10%, transparent)`,
                                        color: chipColor,
                                        fontSize: '11px',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                        marginTop: '2px',
                                        transition: 'all 0.15s ease',
                                      }}
                                    >
                                      <span>{item.actionLabel}</span>
                                      <ArrowUpRight size={12} />
                                    </motion.button>
                                  );
                                })()}
                              </div>
                            </motion.div>
                          </Accordion.Content>
                        )}
                      </AnimatePresence>
                    </Accordion.Item>
                  );
                })}
              </Accordion.Root>

              {/* Bottom Quick Help Card */}
              <div
                style={{
                  marginTop: isMobile ? '10px' : '20px',
                  padding: isMobile ? '10px 12px' : '14px 16px',
                  borderRadius: isMobile ? '11px' : '12px',
                  backgroundColor: 'color-mix(in srgb, var(--primary-blue) 4%, var(--bg-primary))',
                  border: '1px solid color-mix(in srgb, var(--primary-blue) 18%, var(--border-color))',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
                }}
              >
                <div>
                  <h4 style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                    Have another question?
                  </h4>
                  <p style={{ fontSize: '11px', color: 'var(--text-secondary)', margin: '2px 0 0' }}>
                    Send a note directly via the contact form.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectDesk('gen');
                  }}
                  style={{
                    padding: isMobile ? '6px 13px' : '6px 12px',
                    borderRadius: isMobile ? '999px' : '8px',
                    border: 'none',
                    backgroundColor: 'var(--primary-blue)',
                    color: '#ffffff',
                    fontSize: '11px',
                    fontWeight: 700,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  Write message
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
