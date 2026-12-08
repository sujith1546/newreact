import React, { useState, useEffect, useRef, useLayoutEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Briefcase, Users, CreditCard, MessageSquare, ArrowLeft, Send, Check, Loader2, HelpCircle
} from 'lucide-react';
import ScrollReveal from '../components/ui/ScrollReveal';
import { RollingText } from '../components/ui/RollingText';
import EmailDomainSuggest from '../components/ui/EmailDomainSuggest';
import CharacterCounter from '../components/ui/CharacterCounter';
import { computePow, generateChallenge } from '../utils/sha256pow';
import { runBotCheck } from '../utils/botDetector';
import { getGlobalTracker } from '../utils/behaviorTracker';
import { contactFormLimiter } from '../utils/rateLimiter';
import { logSecurityEvent } from '../lib/auditLogger';
import { fireContactSuccessConfetti } from '../utils/confetti';
import ContactFaqDrawer from '../components/ui/ContactFaqDrawer';
import ContactMobile from './ContactMobile';

const DESKS = [
  {
    id: 'rec',
    tag: 'REC',
    title: 'Hiring / Recruiting',
    desc: "You've got a role and want to know if I'm a fit.",
    icon: Briefcase,
    color: 'rgba(59, 130, 246, 0.1)',
    iconColor: '#3b82f6',
    placeholder: 'Tell me about the role, team, location, or tech stack...'
  },
  {
    id: 'col',
    tag: 'COL',
    title: 'Collaboration',
    desc: 'You want to build or ship something together.',
    icon: Users,
    color: 'rgba(16, 185, 129, 0.1)',
    iconColor: '#10b981',
    placeholder: 'What are we building? Share your ideas, repo, or vision...'
  },
  {
    id: 'frl',
    tag: 'FRL',
    title: 'Freelance / Client work',
    desc: 'You have a project and a budget to talk through.',
    icon: CreditCard,
    color: 'rgba(139, 92, 246, 0.1)',
    iconColor: '#8b5cf6',
    placeholder: 'Describe your project, desired timeline, and scope...'
  },
  {
    id: 'gen',
    tag: 'GEN',
    title: 'Just saying hi',
    desc: 'Question, feedback, or something else entirely.',
    icon: MessageSquare,
    color: 'rgba(6, 182, 212, 0.1)',
    iconColor: '#06b6d4',
    placeholder: 'Say hello or ask anything!'
  }
];

function getSessionToken() {
  let token = sessionStorage.getItem('x-portfolio-session');
  if (!token || token.length < 16) {
    token = 'sess_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    sessionStorage.setItem('x-portfolio-session', token);
  }
  return token;
}

function useIsMobile(max = 768) {
  const [m, setM] = useState(() => typeof window !== 'undefined' && window.matchMedia(`(max-width:${max}px)`).matches);
  useEffect(() => {
    const q = window.matchMedia(`(max-width:${max}px)`);
    const on = (e) => setM(e.matches);
    q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, [max]);
  return m;
}

export default function Contact({ embedMode = false }) {
  const isMobileScreen = useIsMobile(900);
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 900);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 900);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const [selectedDesk, setSelectedDesk] = useState(null);
  const [activeMobileDesk, setActiveMobileDesk] = useState('gen');
  const [mobileRequestedDesk, setMobileRequestedDesk] = useState(null);
  const [committed, setCommitted] = useState(false); // false | true | "closing"
  const [isFaqOpen, setIsFaqOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    email: '',
    message: '',
    company: '',
    _catch: '',
    website_url_hp: ''
  });
  const [touched, setTouched] = useState({});
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState('idle');
  const [submitError, setSubmitError] = useState('');

  const cardRefs = useRef({});
  const panelRef = useRef(null);
  const rectRef = useRef(null);
  const pageMountTimeRef = useRef(Date.now());

  const activeDeskKey = isMobile ? activeMobileDesk : selectedDesk;
  const activeDeskObj = DESKS.find(d => d.id === activeDeskKey) || DESKS[3];

  // ── Intelligent Multi-Stage Confetti on Message Delivery ──
  useEffect(() => {
    if (status === 'sent') {
      const timer = setTimeout(() => {
        let origin = { x: 0.5, y: isMobile ? 0.45 : 0.42 };
        const checkIcon = document.querySelector('.contact-success-icon');
        if (checkIcon) {
          const rect = checkIcon.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            origin = {
              x: (rect.left + rect.width / 2) / window.innerWidth,
              y: (rect.top + rect.height / 2) / window.innerHeight,
            };
          }
        }
        fireContactSuccessConfetti({
          deskColor: activeDeskObj?.iconColor,
          origin,
        });
      }, 70);

      return () => clearTimeout(timer);
    }
  }, [status, isMobile, activeDeskObj]);

  // ── FLIP morph: card → panel (Desktop Only) ──
  const playMorphIn = useCallback(() => {
    if (isMobile) return;
    const panel = panelRef.current;
    if (!panel || !rectRef.current) return;
    const end = panel.getBoundingClientRect();
    const start = rectRef.current;
    const dx = start.left - end.left;
    const dy = start.top - end.top;
    const sx = start.width / end.width;
    const sy = Math.max(start.height / end.height, 0.15);
    panel.style.transformOrigin = 'top left';
    panel.style.transition = 'none';
    panel.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
    void panel.offsetHeight; // force reflow
    requestAnimationFrame(() => {
      panel.style.transition = 'transform 0.48s cubic-bezier(0.22, 1, 0.36, 1)';
      panel.style.transform = 'translate(0px, 0px) scale(1, 1)';
    });
  }, [isMobile]);

  const playMorphOut = useCallback((onDone) => {
    if (isMobile) { onDone(); return; }
    const panel = panelRef.current;
    if (!panel || !rectRef.current) { onDone(); return; }
    const end = panel.getBoundingClientRect();
    const start = rectRef.current;
    const dx = start.left - end.left;
    const dy = start.top - end.top;
    const sx = start.width / end.width;
    const sy = Math.max(start.height / end.height, 0.15);
    panel.style.transformOrigin = 'top left';
    panel.style.transition = 'transform 0.38s cubic-bezier(0.32, 0, 0.67, 0)';
    panel.style.transform = `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`;
    setTimeout(onDone, 380);
  }, [isMobile]);

  useLayoutEffect(() => {
    if (!isMobile && committed === true) playMorphIn();
  }, [committed, selectedDesk, playMorphIn, isMobile]);

  const chooseDesk = (id) => {
    const el = cardRefs.current[id];
    if (el) rectRef.current = el.getBoundingClientRect();
    setSelectedDesk(id);
    setForm({ name: '', email: '', message: '', company: '', _catch: '', website_url_hp: '' });
    setTouched({});
    setErrors({});
    setSubmitError('');
    setStatus('idle');
    setCommitted(true);
    pageMountTimeRef.current = Date.now();
  };

  const goBack = () => {
    setCommitted('closing');
    playMorphOut(() => {
      setCommitted(false);
      setSelectedDesk(null);
      setStatus('idle');
    });
  };

  const validateField = (name, value) => {
    let err = '';
    if (name === 'name' && !value.trim()) err = 'Full name is required';
    if (name === 'email') {
      if (!value.trim()) err = 'Email address is required';
      else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())) err = 'Please enter a valid email address';
    }
    if (name === 'message') {
      if (!value.trim()) err = 'Message is required';
      else if (value.trim().length < 10) err = 'Message must be at least 10 characters';
    }
    return err;
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm(prev => ({ ...prev, [name]: value }));
    if (touched[name]) {
      setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({ ...prev, [name]: validateField(name, value) }));
  };

  const handleSubmit = async (e) => {
    if (e) e.preventDefault();

    const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

    // ── Layer 1: Client-side rate limiter (Relaxed on localhost for testing) ─────────────────────────
    if (!isLocal) {
      const rateCheck = contactFormLimiter.tryConsume();
      if (!rateCheck.allowed) {
        setSubmitError(`Too many submissions. Please wait ${rateCheck.retryAfter}s before trying again.`);
        return;
      }
    }

    // ── Layer 2: Honeypot trap ────────────────────────────────────
    if (form._catch || form.website_url_hp) {
      // Bot filled a hidden field — silently fake success
      logSecurityEvent('HONEYPOT_TRIGGERED', { form_id: 'contact' }, 'medium').catch(() => {});
      setTimeout(() => setStatus('sent'), 600);
      return;
    }

    // ── Layer 3: Timing trap (< 1.5s = bot speed, relaxed on localhost) ────────────────
    if (!isLocal && Date.now() - pageMountTimeRef.current < 1500) {
      setSubmitError('Verification failed: automated submission speed detected.');
      logSecurityEvent('TIMING_TRAP_TRIGGERED', { elapsed: Date.now() - pageMountTimeRef.current }, 'medium').catch(() => {});
      return;
    }

    // ── Layer 4: Behavioral anomaly check ─────────────────────────
    const tracker = getGlobalTracker();
    const { humanScore, isHuman, reasons: behaviorReasons } = tracker.evaluate();
    if (!isHuman) {
      logSecurityEvent('BEHAVIOR_ANOMALY_DETECTED', { humanScore, reasons: behaviorReasons }, 'high').catch(() => {});
      // Silently fake success to not reveal detection
      setTimeout(() => setStatus('sent'), 800);
      return;
    }

    // ── Layer 5: Bot fingerprint check ────────────────────────────
    const { isBot, score: botScore, signals } = await runBotCheck({
      logFn: logSecurityEvent,
    });
    if (isBot) {
      // Silently fake success — don't reveal detection to attacker
      setTimeout(() => setStatus('sent'), 600);
      return;
    }

    // ── Standard validation ───────────────────────────────────────
    const errName = validateField('name', form.name);
    const errEmail = validateField('email', form.email);
    const errMessage = validateField('message', form.message);
    setTouched({ name: true, email: true, message: true });
    setErrors({ name: errName, email: errEmail, message: errMessage });
    if (errName || errEmail || errMessage) return;
    setStatus('sending');
    setSubmitError('');
    try {
      // Background SHA-256 PoW challenge (difficulty=2, ~50-150ms, invisible to user)
      const challenge = generateChallenge(form.email.trim());
      const { nonce, hash } = await computePow(challenge, 2);

      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'x-portfolio-session': getSessionToken()
        },
        body: JSON.stringify({
          name: form.name.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
          inquiry_type: activeDeskObj.title,
          company: form.company.trim(),
          pow_nonce: nonce,
          pow_hash: hash,
          human_score: humanScore,
          bot_score: botScore,
        })
      });
      if (!res.ok) throw new Error('Failed to deliver message. Please try again.');
      setStatus('sent');
      tracker.reset();
    } catch (err) {
      console.error('Submission error:', err);
      setSubmitError(err.message || 'Network error occurred');
      setStatus('idle');
    }
  };

  const renderContactFormFields = () => (
    <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '13px' }}>
      <input type="text" name="_catch" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0, pointerEvents: 'none' }} value={form._catch} onChange={handleChange} />
      <input type="text" name="website_url_hp" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: '1px', height: '1px', opacity: 0, pointerEvents: 'none' }} value={form.website_url_hp} onChange={handleChange} />
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Your name *</label>
        <input name="name" value={form.name} onChange={handleChange} onBlur={handleBlur} placeholder="Thota Sujith Reddy" style={{ backgroundColor: 'var(--bg-primary)', border: touched.name && errors.name ? '1px solid #ef4444' : '1px solid var(--border-color)', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', color: 'var(--text-primary)', outline: 'none' }} />
        {touched.name && errors.name && <span style={{ fontSize: '11px', color: '#ef4444' }}>{errors.name}</span>}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Your email *</label>
        <EmailDomainSuggest name="email" value={form.email} onChange={handleChange} onBlur={handleBlur} placeholder="sujithreddy1546@gmail.com" className={touched.email && errors.email ? 'has-error' : ''} style={{ backgroundColor: 'var(--bg-primary)', border: touched.email && errors.email ? '1px solid #ef4444' : '1px solid var(--border-color)', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', color: 'var(--text-primary)', outline: 'none', width: '100%', boxSizing: 'border-box' }} />
        {touched.email && errors.email && <span style={{ fontSize: '11px', color: '#ef4444' }}>{errors.email}</span>}
      </div>
      {(activeDeskObj.id === 'rec' || activeDeskObj.id === 'frl') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
          <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Company / Organization (Optional)</label>
          <input name="company" value={form.company} onChange={handleChange} placeholder="e.g. Acme Corp" style={{ backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', color: 'var(--text-primary)', outline: 'none' }} />
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <label style={{ fontSize: '11px', fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Message *</label>
          <CharacterCounter currentLength={form.message.length} maxLength={500} />
        </div>
        <textarea name="message" rows={4} maxLength={500} value={form.message} onChange={handleChange} onBlur={handleBlur} placeholder={activeDeskObj.placeholder} style={{ backgroundColor: 'var(--bg-primary)', border: touched.message && errors.message ? '1px solid #ef4444' : '1px solid var(--border-color)', borderRadius: '8px', padding: '10px 12px', fontSize: '13px', color: 'var(--text-primary)', outline: 'none', resize: 'none' }} />
        {touched.message && errors.message && <span style={{ fontSize: '11px', color: '#ef4444' }}>{errors.message}</span>}
      </div>
      {submitError && (
        <div style={{ padding: '8px 12px', borderRadius: '8px', backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.25)', color: '#ef4444', fontSize: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span>{submitError}</span>
          <button type="button" onClick={handleSubmit} style={{ background: '#ef4444', color: '#fff', border: 'none', padding: '3px 8px', borderRadius: '6px', fontSize: '11px', fontWeight: 700, cursor: 'pointer' }}>Retry</button>
        </div>
      )}
      <button type="submit" disabled={status === 'sending'} style={{ height: '42px', borderRadius: '10px', backgroundColor: '#0f172a', color: '#ffffff', fontSize: '13.5px', fontWeight: 700, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', marginTop: '4px', boxShadow: '0 4px 14px rgba(15, 23, 42, 0.25)' }}>
        {status === 'sending' ? (<><Loader2 size={16} className="spin" style={{ animation: 'spin 1s linear infinite' }} /> Sending...</>) : (<><Send size={15} /> Send message</>)}
      </button>
    </form>
  );

  const handleMobileSend = useCallback(async (payload) => {
    const isLocal = typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    if (!isLocal) {
      const rateCheck = contactFormLimiter.tryConsume();
      if (!rateCheck.allowed) {
        throw new Error(`Too many submissions. Please wait ${rateCheck.retryAfter}s.`);
      }
    }

    const tracker = getGlobalTracker();
    const { humanScore, isHuman, reasons: behaviorReasons } = tracker.evaluate();
    if (!isHuman) {
      logSecurityEvent('BEHAVIOR_ANOMALY_DETECTED', { humanScore, reasons: behaviorReasons }, 'high').catch(() => {});
      return;
    }

    const { isBot, score: botScore } = await runBotCheck({ logFn: logSecurityEvent });
    if (isBot) return;

    const challenge = generateChallenge(payload.email);
    const { nonce, hash } = await computePow(challenge, 2);

    const res = await fetch('/api/contact', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-portfolio-session': getSessionToken(),
      },
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        message: payload.message,
        inquiry_type: payload.topicTitle,
        company: payload.extraValue || '',
        pow_nonce: nonce,
        pow_hash: hash,
        human_score: humanScore,
        bot_score: botScore,
      }),
    });

    if (!res.ok) throw new Error('Failed to deliver message. Please try again.');
    tracker.reset();
    fireContactSuccessConfetti({
      deskColor: payload.color,
      origin: { x: 0.5, y: 0.45 },
    });
  }, []);

  if (isMobileScreen) {
    return (
      <div
        className="contact-mobile-wrapper"
        style={{
          height: 'auto',
          width: '100%',
          overflow: 'visible',
        }}
      >
        <ContactMobile
          onOpenFaq={() => setIsFaqOpen(true)}
          onSend={handleMobileSend}
          requestedDesk={mobileRequestedDesk}
          onRequestedDeskHandled={() => setMobileRequestedDesk(null)}
          embedMode={embedMode}
        />
        <ContactFaqDrawer
          isOpen={isFaqOpen}
          onClose={() => setIsFaqOpen(false)}
          onSelectDesk={(deskId) => {
            setIsFaqOpen(false);
            setMobileRequestedDesk(deskId || 'gen');
          }}
        />
      </div>
    );
  }

  return (
    <ScrollReveal>
      <style>{`
        /* ── RollingText styles (Contact) ── */
        .rolling-text-root {
          display: inline-block;
          max-width: 100%;
          text-align: center;
          font-size: clamp(20px, 3vw, 32px);
          font-weight: 800;
          letter-spacing: -0.04em;
          line-height: 1;
          text-transform: uppercase;
          --rolling-accent: var(--primary-blue, #007bff);
        }
      `}</style>
      <div style={{ maxWidth: '780px', margin: '0 auto', padding: isMobile ? '12px 12px 100px' : '8px 16px 32px', minHeight: '75vh', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', marginBottom: isMobile ? '18px' : '26px' }}>
          <div style={{ marginBottom: '8px' }}>
            <RollingText text="GET IN TOUCH" speed={0.06} duration={3} />
          </div>
          <p style={{ fontSize: isMobile ? '13px' : '14.5px', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px', letterSpacing: '-0.01em' }}>
            Let's route this to the right desk.
          </p>
          <p style={{ fontSize: isMobile ? '12px' : '13px', color: 'var(--text-secondary)', margin: '0 auto', maxWidth: '500px', lineHeight: 1.55 }}>
            Pick what best describes why you're reaching out to send a message directly.
          </p>
        </div>

        {isMobile ? (
          <div style={{ maxWidth: '480px', margin: '0 auto', width: '100%' }}>
            <AnimatePresence mode="wait">
              {selectedDesk === null ? (
                <motion.div
                  key="mobile-desk-cards"
                  initial={{ opacity: 0, y: 16, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -16, scale: 0.97 }}
                  transition={{ type: "spring", stiffness: 380, damping: 30 }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
                >
                  {DESKS.map((desk, idx) => {
                    const IconComp = desk.icon;
                    return (
                      <motion.div
                        key={desk.id}
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.05, type: "spring", stiffness: 400, damping: 28 }}
                        onClick={() => chooseDesk(desk.id)}
                        whileHover={{ scale: 1.015 }}
                        whileTap={{ scale: 0.97 }}
                        style={{
                          backgroundColor: 'var(--bg-secondary)',
                          border: '1px solid var(--border-color)',
                          borderRadius: '14px',
                          padding: '16px 14px',
                          cursor: 'pointer',
                          display: 'flex',
                          flexDirection: 'column',
                          justifyContent: 'space-between',
                          minHeight: '95px',
                          boxShadow: '0 3px 12px rgba(0, 0, 0, 0.025)'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                          <div style={{ width: '30px', height: '30px', borderRadius: '8px', backgroundColor: desk.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: desk.iconColor }}>
                            <IconComp size={15} />
                          </div>
                          <span style={{ fontSize: '9.5px', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>{desk.tag}</span>
                        </div>
                        <div>
                          <h3 style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 3px', letterSpacing: '-0.01em' }}>{desk.title}</h3>
                          <p style={{ fontSize: '11.5px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.4 }}>{desk.desc}</p>
                        </div>
                      </motion.div>
                    );
                  })}

                  {/* Slim FAQ Row (Mobile Mockup Match) */}
                  <motion.div
                    whileHover={{ scale: 1.01 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setIsFaqOpen(true)}
                    style={{
                      backgroundColor: 'var(--bg-secondary)',
                      border: '1px dashed var(--border-color)',
                      borderRadius: '14px',
                      padding: '12px 14px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '10px',
                      marginTop: '2px',
                      boxShadow: '0 2px 8px rgba(0, 0, 0, 0.02)',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <div
                        style={{
                          width: '30px',
                          height: '30px',
                          borderRadius: '8px',
                          backgroundColor: 'var(--bg-primary)',
                          border: '1px solid var(--border-color)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: 'var(--text-secondary)',
                          flexShrink: 0,
                        }}
                      >
                        <HelpCircle size={15} />
                      </div>
                      <div>
                        <h4 style={{ fontSize: '12.5px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>
                          Have a quick question first?
                        </h4>
                        <p style={{ fontSize: '10.5px', color: 'var(--text-secondary)', margin: '2px 0 0', lineHeight: 1.3 }}>
                          Response time, availability, and rates
                        </p>
                      </div>
                    </div>
                    <div
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '3px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        color: 'var(--text-primary)',
                        flexShrink: 0,
                      }}
                    >
                      <span>View FAQ</span>
                      <span style={{ fontSize: '13px' }}>→</span>
                    </div>
                  </motion.div>
                </motion.div>
              ) : (
                <motion.div
                  key={`mobile-form-${selectedDesk}`}
                  initial={{ opacity: 0, y: 22, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: 22, scale: 0.96 }}
                  transition={{ type: "spring", stiffness: 360, damping: 28 }}
                >
                  <motion.button
                    whileTap={{ scale: 0.92 }}
                    type="button"
                    onClick={goBack}
                    style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '12px', fontWeight: 600, cursor: 'pointer', marginBottom: '12px', padding: '4px 6px', marginLeft: '-4px', borderRadius: '6px' }}
                  >
                    <ArrowLeft size={14} /> Choose different option
                  </motion.button>
                  <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '18px', padding: '18px 16px', boxShadow: '0 8px 24px rgba(0, 0, 0, 0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '14px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
                      <div style={{ width: '30px', height: '30px', borderRadius: '8px', backgroundColor: activeDeskObj.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: activeDeskObj.iconColor }}>
                        {React.createElement(activeDeskObj.icon, { size: 15 })}
                      </div>
                      <div>
                        <span style={{ fontSize: '9.5px', fontWeight: 800, color: activeDeskObj.iconColor, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{activeDeskObj.tag}</span>
                        <h2 style={{ fontSize: '15px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{activeDeskObj.title}</h2>
                      </div>
                    </div>
                    {status === 'sent' ? (
                      <div style={{ textAlign: 'center', padding: '20px 8px' }}>
                        <motion.div
                          className="contact-success-icon"
                          initial={{ scale: 0, rotate: -25 }}
                          animate={{ scale: 1, rotate: 0 }}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.92 }}
                          transition={{ type: "spring", stiffness: 450, damping: 18 }}
                          onClick={() => {
                            fireContactSuccessConfetti({ deskColor: activeDeskObj?.iconColor });
                          }}
                          title="Tap for more confetti!"
                          style={{
                            width: '48px',
                            height: '48px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(16, 185, 129, 0.12)',
                            color: '#10b981',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 12px',
                            boxShadow: '0 0 24px rgba(16, 185, 129, 0.25)',
                            cursor: 'pointer',
                          }}
                        >
                          <Check size={26} strokeWidth={2.5} />
                        </motion.div>
                        <h3 style={{ fontSize: '17px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 4px' }}>Message delivered!</h3>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.5 }}>Thank you for reaching out regarding <strong>{activeDeskObj.title}</strong>. I'll get back to you within 24 hours.</p>
                        <button type="button" onClick={() => { contactFormLimiter.reset(); setForm({ name: '', email: '', message: '', company: '', _catch: '' }); setStatus('idle'); setTouched({}); setErrors({}); }} style={{ padding: '8px 18px', borderRadius: '999px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>Send another message</button>
                      </div>
                    ) : renderContactFormFields()}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <div style={{ position: 'relative' }}>
            <div style={{ opacity: committed === true ? 0 : 1, pointerEvents: committed === true ? 'none' : 'auto', transition: 'opacity 0.22s ease' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '12px', maxWidth: '720px', margin: '0 auto' }}>
                {DESKS.map((desk) => {
                  const IconComp = desk.icon;
                  return (
                    <motion.div key={desk.id} ref={(el) => (cardRefs.current[desk.id] = el)} onClick={() => chooseDesk(desk.id)} whileHover={{ scale: 1.015, y: -2 }} whileTap={{ scale: 0.985 }} style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '14px', padding: '18px 16px', cursor: 'pointer', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: '105px', position: 'relative', transition: 'border-color 0.2s ease, box-shadow 0.2s ease', boxShadow: '0 3px 12px rgba(0, 0, 0, 0.025)' }} onMouseEnter={(e) => { e.currentTarget.style.borderColor = 'var(--primary-blue)'; e.currentTarget.style.boxShadow = '0 6px 20px color-mix(in srgb, var(--primary-blue) 12%, transparent)'; }} onMouseLeave={(e) => { e.currentTarget.style.borderColor = 'var(--border-color)'; e.currentTarget.style.boxShadow = '0 3px 12px rgba(0, 0, 0, 0.025)'; }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                        <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: desk.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: desk.iconColor }}><IconComp size={16} /></div>
                        <span style={{ fontSize: '10px', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.08em' }}>{desk.tag}</span>
                      </div>
                      <div>
                        <h3 style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 3px', letterSpacing: '-0.01em' }}>{desk.title}</h3>
                        <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: 0, lineHeight: 1.45 }}>{desk.desc}</p>
                      </div>
                    </motion.div>
                  );
                })}
              </div>

              {/* Slim Secondary FAQ Row (Exact Mockup Match) */}
              <motion.div
                whileHover={{ scale: 1.008 }}
                whileTap={{ scale: 0.992 }}
                onClick={() => setIsFaqOpen(true)}
                style={{
                  marginTop: '12px',
                  maxWidth: '720px',
                  margin: '12px auto 0',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px dashed var(--border-color)',
                  borderRadius: '14px',
                  padding: '14px 18px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '14px',
                  transition: 'border-color 0.2s ease, background-color 0.2s ease, box-shadow 0.2s ease',
                  boxShadow: '0 2px 10px rgba(0, 0, 0, 0.02)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = 'var(--primary-blue)';
                  e.currentTarget.style.boxShadow = '0 4px 14px color-mix(in srgb, var(--primary-blue) 12%, transparent)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-color)';
                  e.currentTarget.style.boxShadow = '0 2px 10px rgba(0, 0, 0, 0.02)';
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: 'var(--bg-primary)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'var(--text-secondary)',
                      flexShrink: 0,
                    }}
                  >
                    <HelpCircle size={16} />
                  </div>
                  <div>
                    <h4 style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.01em' }}>
                      Have a quick question first?
                    </h4>
                    <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '2px 0 0', lineHeight: 1.4 }}>
                      Response time, availability, and rates
                    </p>
                  </div>
                </div>

                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '4px',
                    fontSize: '12.5px',
                    fontWeight: 700,
                    color: 'var(--text-primary)',
                    flexShrink: 0,
                  }}
                >
                  <span>View FAQ</span>
                  <span style={{ fontSize: '14px', transform: 'translateY(-0.5px)' }}>→</span>
                </div>
              </motion.div>
            </div>
            {selectedDesk !== null && (
              <div ref={panelRef} style={{ position: 'absolute', top: 0, left: '50%', marginLeft: '-270px', width: '100%', maxWidth: '540px', zIndex: 10, willChange: 'transform' }}>
                <div style={{ opacity: committed === true ? 1 : 0, transition: 'opacity 0.28s ease 0.18s' }}>
                  <button type="button" onClick={goBack} style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: 'none', border: 'none', color: 'var(--text-secondary)', fontSize: '12.5px', fontWeight: 600, cursor: 'pointer', marginBottom: '16px', padding: '4px 8px', marginLeft: '-8px', borderRadius: '6px' }}><ArrowLeft size={15} /> Choose different option</button>
                  <div style={{ backgroundColor: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: '16px', padding: '22px 20px', boxShadow: '0 12px 36px rgba(0, 0, 0, 0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px', paddingBottom: '14px', borderBottom: '1px solid var(--border-color)' }}>
                      <div style={{ width: '32px', height: '32px', borderRadius: '8px', backgroundColor: activeDeskObj.color, display: 'flex', alignItems: 'center', justifyContent: 'center', color: activeDeskObj.iconColor }}>{React.createElement(activeDeskObj.icon, { size: 16 })}</div>
                      <div>
                        <span style={{ fontSize: '10px', fontWeight: 800, color: activeDeskObj.iconColor, letterSpacing: '0.08em', textTransform: 'uppercase' }}>{activeDeskObj.tag}</span>
                        <h2 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>{activeDeskObj.title}</h2>
                      </div>
                    </div>
                    {status === 'sent' ? (
                      <div style={{ textAlign: 'center', padding: '24px 12px' }}>
                        <motion.div
                          className="contact-success-icon"
                          initial={{ scale: 0, rotate: -25 }}
                          animate={{ scale: 1, rotate: 0 }}
                          whileHover={{ scale: 1.1 }}
                          whileTap={{ scale: 0.92 }}
                          transition={{ type: "spring", stiffness: 450, damping: 18 }}
                          onClick={() => {
                            fireContactSuccessConfetti({ deskColor: activeDeskObj?.iconColor });
                          }}
                          title="Click for more confetti!"
                          style={{
                            width: '52px',
                            height: '52px',
                            borderRadius: '50%',
                            backgroundColor: 'rgba(16, 185, 129, 0.12)',
                            color: '#10b981',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            margin: '0 auto 14px',
                            boxShadow: '0 0 28px rgba(16, 185, 129, 0.28)',
                            cursor: 'pointer',
                          }}
                        >
                          <Check size={28} strokeWidth={2.5} />
                        </motion.div>
                        <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 4px' }}>Message delivered!</h3>
                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', margin: '0 0 16px', lineHeight: 1.5 }}>Thank you for reaching out regarding <strong>{activeDeskObj.title}</strong>. I'll get back to you within 24 hours.</p>
                        <button type="button" onClick={() => { contactFormLimiter.reset(); setForm({ name: '', email: '', message: '', company: '', _catch: '' }); setStatus('idle'); setTouched({}); setErrors({}); }} style={{ padding: '8px 18px', borderRadius: '999px', border: '1px solid var(--border-color)', backgroundColor: 'var(--bg-primary)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 700, cursor: 'pointer' }}>Send another message</button>
                      </div>
                    ) : renderContactFormFields()}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Slide-over FAQ Drawer (Radix Accordion + Motion) */}
        <ContactFaqDrawer
          isOpen={isFaqOpen}
          onClose={() => setIsFaqOpen(false)}
          onSelectDesk={chooseDesk}
        />
      </div>
    </ScrollReveal>
  );
}
