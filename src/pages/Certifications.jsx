import React, { useId, useState, useEffect, useRef, useCallback } from 'react';
import ScrollReveal from '../components/ui/ScrollReveal';
import { RollingText } from '../components/ui/RollingText';
import { 
  ChevronRight, ChevronDown,
  ShieldCheck, Copy, Check, ArrowRight
} from 'lucide-react';
import { m } from 'framer-motion';
import useRealtimeData from '../hooks/useRealtimeData';
import MultiStateVerificationBadge from '../components/ui/MultiStateVerificationBadge';
import CertificationPanel from '../components/CertificationPanel';
import { certifications as CERTIFICATIONS_DATA } from '../data/certifications';
import { PRESS_TAP, VARIANTS, VIEWPORT_ONCE, useReducedMotion } from '../styles/motion';
import { useSectionInView } from '../context/SectionVisibilityContext';

const COLORS = {
  accent: {
    headerBg: '#dbeafe',
    badgeBorder: '#1d4ed8',
    badgeIcon: '#1d4ed8',
    pillBorder: '#93c5fd',
    pillColor: '#1d4ed8',
    issuerColor: 'var(--primary-blue, #3b82f6)',
    verifyColor: 'var(--primary-blue, #3b82f6)',
  },
  danger: {
    headerBg: '#fee2e2',
    badgeBorder: '#dc2626',
    badgeIcon: '#dc2626',
    pillBorder: '#fca5a5',
    pillColor: '#dc2626',
    issuerColor: 'var(--primary-blue, #3b82f6)',
    verifyColor: 'var(--primary-blue, #3b82f6)',
  },
  success: {
    headerBg: '#dcfce7',
    badgeBorder: '#16a34a',
    badgeIcon: '#16a34a',
    pillBorder: '#86efac',
    pillColor: '#15803d',
    issuerColor: 'var(--primary-blue, #3b82f6)',
    verifyColor: 'var(--primary-blue, #3b82f6)',
  },
  warning: {
    headerBg: '#fef9c3',
    badgeBorder: '#ca8a04',
    badgeIcon: '#ca8a04',
    pillBorder: '#fde047',
    pillColor: '#854d0e',
    issuerColor: 'var(--primary-blue, #3b82f6)',
    verifyColor: 'var(--primary-blue, #3b82f6)',
  },
};

function CertCard({ cert, isMobile = false, onVerifyClick }) {
  const { id, issuer, title, description, issuedDate, credentialId, icon, color } = cert;
  const c = COLORS[color] || COLORS.accent;

  return (
    <div
      className={`cert-card-container${isMobile ? ' cert-card-mobile' : ''}`}
      onClick={() => {
        if (onVerifyClick) onVerifyClick(id);
      }}
      onMouseEnter={e => {
        if (!isMobile) {
          e.currentTarget.style.transform = 'translateY(-4px)';
          e.currentTarget.style.boxShadow = '0 14px 32px rgba(0,0,0,0.09)';
          e.currentTarget.style.borderColor = 'var(--primary-blue, #2563eb)';
        }
      }}
      onMouseLeave={e => {
        if (!isMobile) {
          e.currentTarget.style.transform = 'translateY(0)';
          e.currentTarget.style.boxShadow = 'none';
          e.currentTarget.style.borderColor = 'var(--border-color, #CBD5E1)';
        }
      }}
      style={{
        cursor: 'pointer',
        WebkitTapHighlightColor: 'transparent',
      }}
    >
      <div
        className={`cert-card-header cert-card-header--${color || 'accent'}`}
        style={{
          padding: isMobile ? '16px 18px 14px' : '20px 22px',
          position: 'relative',
        }}
      >
        <MultiStateVerificationBadge
          issuer={issuer}
          credentialId={credentialId}
          verifyUrl={cert.verifyUrl}
          theme={c}
          isMobile={isMobile}
          onOpenDrawer={() => onVerifyClick && onVerifyClick(id)}
        />

        <div style={{ display: 'flex', alignItems: 'center', gap: isMobile ? '12px' : '16px' }}>
          <div
            className="cert-badge-circle"
            style={{
              width: isMobile ? '46px' : '56px',
              height: isMobile ? '46px' : '56px',
              boxShadow: `0 0 0 2px ${c.badgeBorder}`,
            }}
          >
            <i className={`ti ${icon}`} style={{ fontSize: isMobile ? '22px' : '26px', color: c.badgeIcon }} aria-hidden="true" />
          </div>
          <div style={{ minWidth: 0, flex: 1, paddingRight: isMobile ? '76px' : '90px' }}>
            <p style={{
              margin: '0 0 3px',
              fontSize: isMobile ? '9.5px' : '10.5px',
              fontWeight: '700',
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
              color: c.issuerColor,
              lineHeight: '1',
            }}>{issuer}</p>
            <p style={{
              margin: '0',
              fontSize: isMobile ? '14.5px' : '17px',
              fontWeight: '700',
              color: 'var(--text-primary)',
              lineHeight: '1.3',
            }}>{title}</p>
          </div>
        </div>
      </div>

      <div style={{
        padding: isMobile ? '14px 16px 14px' : '20px 22px 18px',
        display: 'flex',
        flexDirection: 'column',
        flexGrow: 1
      }}>
        <p style={{
          margin: '0 0 16px',
          fontSize: isMobile ? '12px' : '13.5px',
          color: 'var(--text-secondary)',
          lineHeight: '1.55',
          flexGrow: 1,
        }}>{description}</p>

        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderTop: '1px solid var(--border-color)',
          paddingTop: isMobile ? '10px' : '13px',
          marginTop: 'auto',
        }}>
          <div>
            {issuedDate && (
              <p style={{
                margin: '0',
                fontSize: isMobile ? '10px' : '11px',
                color: 'var(--text-muted)',
                fontWeight: '500',
                lineHeight: '1.4',
              }}>Issued {issuedDate}</p>
            )}
            {credentialId && (
              <p style={{
                margin: '2px 0 0',
                fontSize: isMobile ? '9.5px' : '10.5px',
                color: 'var(--text-muted)',
                fontWeight: '600',
                fontFamily: 'var(--font-mono, "JetBrains Mono", "SF Mono", monospace)',
                lineHeight: '1.4',
              }}>ID {credentialId}</p>
            )}
          </div>

          <button
            type="button"
            className="cert-verify-trigger-btn"
            onClick={(e) => {
              e.stopPropagation();
              if (onVerifyClick) onVerifyClick(id);
            }}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: isMobile ? '11px' : '12.5px',
              fontWeight: '700',
              color: c.verifyColor,
              background: 'rgba(59, 130, 246, 0.08)',
              border: '1px solid rgba(59, 130, 246, 0.22)',
              borderRadius: '8px',
              padding: isMobile ? '5px 10px' : '6px 14px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              WebkitTapHighlightColor: 'transparent',
            }}
            onMouseEnter={e => {
              e.currentTarget.style.background = 'var(--primary-blue, #2563eb)';
              e.currentTarget.style.color = '#ffffff';
              e.currentTarget.style.borderColor = 'var(--primary-blue, #2563eb)';
              e.currentTarget.style.boxShadow = '0 4px 14px color-mix(in srgb, var(--primary-blue, #2563eb) 30%, transparent)';
            }}
            onMouseLeave={e => {
              e.currentTarget.style.background = 'rgba(59, 130, 246, 0.08)';
              e.currentTarget.style.color = c.verifyColor;
              e.currentTarget.style.borderColor = 'rgba(59, 130, 246, 0.22)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <ShieldCheck size={isMobile ? 12 : 14} />
            <span>Verify</span>
            <ChevronRight size={isMobile ? 11 : 13} />
          </button>
        </div>
      </div>
    </div>
  );
}

function MobileCertSeal({ cert, selected, index, onSelect }) {
  const uid = useId().replace(/:/g, '');
  const topPath = `mobile-cert-top-${uid}`;
  const bottomPath = `mobile-cert-bottom-${uid}`;
  const upcoming = cert.status === 'upcoming';
  const centerSize = cert.center.length > 5 ? 10.5 : 13;

  return (
    <button
      type="button"
      className={`mobile-cert-seal${selected ? ' is-selected' : ''}${upcoming ? ' is-upcoming' : ''}`}
      style={{ '--seal-delay': `${index * 60}ms` }}
      aria-pressed={selected}
      aria-label={`${cert.title}, ${upcoming ? cert.date : `earned ${cert.date}`}`}
      onClick={onSelect}
    >
      <svg viewBox="0 0 120 120" aria-hidden="true" className="mobile-cert-seal-svg">
        <defs>
          <path id={topPath} d="M 18 60 A 42 42 0 0 1 102 60" />
          <path id={bottomPath} d="M 11 60 A 49 49 0 0 0 109 60" />
        </defs>
        <circle
          cx="60"
          cy="60"
          r="57"
          fill="none"
          stroke="currentColor"
          strokeWidth={selected ? 2.4 : 1.2}
          strokeDasharray={upcoming ? '3.2 2.6' : undefined}
        />
        <circle cx="60" cy="60" r="54" fill="none" stroke="currentColor" strokeWidth="0.7" />
        <circle cx="60" cy="60" r="33" fill="none" stroke="currentColor" strokeWidth={selected ? 1.8 : 1.1} />
        <text fill="currentColor" fontSize="6.4" fontWeight="500" letterSpacing="0.02em">
          <textPath href={`#${topPath}`} startOffset="50%" textAnchor="middle">{cert.ringTop}</textPath>
        </text>
        <text fill="currentColor" fontSize="6.2" fontWeight="500" letterSpacing="0.02em">
          <textPath href={`#${bottomPath}`} startOffset="50%" textAnchor="middle">{cert.ringBottom}</textPath>
        </text>
        <circle cx="14.5" cy="60" r="1.3" fill="currentColor" />
        <circle cx="105.5" cy="60" r="1.3" fill="currentColor" />
        <text x="60" y="59" textAnchor="middle" fill="currentColor" fontSize={centerSize} fontWeight="700" letterSpacing="-0.01em">
          {cert.center}
        </text>
        <text x="60" y="70" textAnchor="middle" fill="currentColor" fontSize="6" letterSpacing="0.04em" className="mobile-cert-year">
          {cert.year}
        </text>
      </svg>
    </button>
  );
}

export default function Certifications({ embedMode = false }) {
  const reduced = useReducedMotion();
  const { data: dbData } = useRealtimeData('certifications', { orderColumn: 'display_order', ascending: true });
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' && window.innerWidth <= 900);
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeCertId, setActiveCertId] = useState(null);
  const [showAllMobile, setShowAllMobile] = useState(false);
  const [copiedCredId, setCopiedCredId] = useState(null);
  const [mobileSelected, setMobileSelected] = useState(0);
  const [mobileAuto, setMobileAuto] = useState(true);
  const trackRef = useRef(null);

  const handleCopyCredentialId = useCallback((e, credId) => {
    e.stopPropagation();
    if (!credId) return;
    setMobileAuto(false);
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(credId).catch(() => {});
    }
    setCopiedCredId(credId);
    setTimeout(() => {
      setCopiedCredId((cur) => (cur === credId ? null : cur));
    }, 1600);
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 900);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const handleClose = useCallback(() => {
    setActiveCertId(null);
  }, []);

  const handleVerify = useCallback((id) => {
    setActiveCertId(id);
  }, []);

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track) return;
    const { scrollLeft, offsetWidth } = track;
    const card = track.querySelector('.cert-mobile-card-slot');
    const step = card ? card.offsetWidth + 12 : offsetWidth * 0.85;
    const idx = Math.round(scrollLeft / step);
    setActiveIdx(Math.min(Math.max(0, idx), certifications.length - 1));
  };

  const scrollTo = (idx) => {
    const track = trackRef.current;
    if (!track) return;
    const cards = track.querySelectorAll('.cert-mobile-card-slot');
    if (cards[idx]) {
      cards[idx].scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
      setActiveIdx(idx);
    }
  };

  const certifications = (dbData && dbData.length > 0)
    ? dbData.map((item, idx) => {
        const t = (item.title || '').toLowerCase();
        const iss = (item.issuer || '').toLowerCase();
        const isGoogle = t.includes('tensorflow') || t.includes('google') || iss.includes('google') || item.id === 'google-tf';
        const isOracle = t.includes('oracle') || t.includes('generative') || iss.includes('oracle') || item.id === 'oracle-genai';

        const base = isGoogle
          ? CERTIFICATIONS_DATA[0]
          : isOracle
          ? CERTIFICATIONS_DATA[1]
          : null;

        if (base) {
          return {
            ...base,
            id: isGoogle ? 'google-tensorflow' : 'oracle-genai',
            description: item.description || base.overview,
            color: isGoogle ? 'accent' : 'danger',
            icon: isGoogle ? 'ti-brand-google' : 'ti-cloud',
          };
        }

        return {
          id: item.id || `cert-${idx}`,
          issuer: item.issuer || 'Global Issuer',
          title: item.title || 'Professional Certificate',
          recipient: 'Thota Sujith Reddy',
          rollNo: '22BDS0250',
          credentialId: item.credentialId || `ID-${idx + 100}`,
          issuedDate: item.date || '2025',
          overview: item.description || 'Verified technical credential.',
          description: item.description || 'Verified technical credential.',
          image: item.badge_image || null,
          verifyUrl: item.credential_url || item.url || '#',
          accent: idx % 2 === 0 ? '#2f6df6' : '#c74634',
          accentSoft: idx % 2 === 0 ? '#eaf1ff' : '#fdeeea',
          icon: item.icon_class || 'ti-award',
          color: idx % 2 === 0 ? 'accent' : 'danger',
        };
      })
    : CERTIFICATIONS_DATA.map((c, idx) => ({
        ...c,
        description: c.overview,
        color: idx % 2 === 0 ? 'accent' : 'danger',
        icon: idx === 0 ? 'ti-brand-google' : 'ti-cloud',
      }));

  const earnedMobileCerts = certifications.length >= 2
    ? certifications.slice(0, 2)
    : [...certifications, ...CERTIFICATIONS_DATA].filter((cert, index, all) =>
        all.findIndex((candidate) => candidate.id === cert.id) === index
      ).slice(0, 2);

  const mobileCerts = [
    ...earnedMobileCerts.map((cert, idx) => ({
      status: 'earned',
      issuer: cert.issuer,
      title: cert.title,
      date: cert.issuedDate,
      id: cert.credentialId,
      url: cert.verifyUrl,
      center: idx === 0 ? 'TF' : 'GenAI',
      year: idx === 0 ? '2024' : '2025',
      ringTop: idx === 0 ? 'Google for Developers' : 'Oracle University',
      ringBottom: idx === 0 ? 'TensorFlow · AI' : 'OCI Generative AI Professional',
    })),
    {
      status: 'upcoming',
      issuer: 'Google Cloud',
      title: 'Professional Machine Learning Engineer',
      date: 'Expected Q1 2027',
      center: 'PMLE',
      year: '2027',
      ringTop: 'Google Cloud',
      ringBottom: 'Professional ML Engineer',
    },
    {
      status: 'upcoming',
      issuer: 'Microsoft',
      title: 'Azure AI Engineer Associate',
      date: 'Expected Q2 2027',
      center: 'AI-102',
      year: '2027',
      ringTop: 'Microsoft',
      ringBottom: 'Azure AI Engineer Associate',
    },
    {
      status: 'upcoming',
      issuer: 'Amazon Web Services',
      title: 'AWS Certified AI Practitioner',
      date: 'Expected Q3 2027',
      center: 'AIF-C01',
      year: '2027',
      ringTop: 'Amazon Web Services',
      ringBottom: 'Certified AI Practitioner',
    },
  ];

  const sectionInView = useSectionInView();

  useEffect(() => {
    if (!isMobile || !mobileAuto || !sectionInView) return undefined;
    if (typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setMobileSelected((current) => (current + 1) % mobileCerts.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [isMobile, mobileAuto, sectionInView, mobileCerts.length]);

  const selectMobileCert = (index) => {
    setMobileAuto(false);
    setMobileSelected(index);
  };

  // Selected certification for the slide panel
  const activeCert = certifications.find((c) => c.id === activeCertId) ?? null;

  return (
    <ScrollReveal className="wide-content">
      <style>{`
        /* Scoped styles for Certifications */
        .cert-desktop-grid {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 20px;
          max-width: 920px;
          margin: 0;
        }

        .cert-card-container {
          background: var(--bg-secondary, #ffffff);
          border: 1.5px solid var(--border-color, #CBD5E1);
          border-radius: 16px;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          height: 100%;
          width: 100%;
          box-sizing: border-box;
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.03);
          transition: transform 0.22s ease, box-shadow 0.22s ease, border-color 0.2s ease;
        }

        .cert-card-container.cert-card-mobile:active {
          transform: scale(0.985);
        }

        [data-theme="dark"] .cert-card-container {
          background: var(--bg-secondary, #161B22);
          border-color: rgba(255, 255, 255, 0.14);
          box-shadow: 0 4px 16px rgba(0, 0, 0, 0.28);
        }

        .cert-card-header {
          position: relative;
          transition: background 0.2s ease;
        }

        .cert-card-header--accent { background: rgba(59, 130, 246, 0.06); }
        .cert-card-header--danger { background: rgba(239, 68, 68, 0.06); }
        .cert-card-header--success { background: rgba(16, 185, 129, 0.06); }
        .cert-card-header--warning { background: rgba(245, 158, 11, 0.06); }

        [data-theme="dark"] .cert-card-header--accent { background: rgba(59, 130, 246, 0.07) !important; }
        [data-theme="dark"] .cert-card-header--danger { background: rgba(239, 68, 68, 0.07) !important; }
        [data-theme="dark"] .cert-card-header--success { background: rgba(16, 185, 129, 0.07) !important; }
        [data-theme="dark"] .cert-card-header--warning { background: rgba(245, 158, 11, 0.07) !important; }

        .cert-badge-circle {
          border-radius: 50%;
          background: #ffffff;
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          transition: background 0.2s ease;
        }

        [data-theme="dark"] .cert-badge-circle {
          background: #161B22 !important;
        }

        /* ── Mobile Carousel Styles ── */
        .cert-mobile-wrap {
          width: 100%;
          display: flex;
          flex-direction: column;
          box-sizing: border-box;
          padding: 4px 0 20px;
        }

        .cert-mobile-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 2px 2px 14px;
          gap: 8px;
        }

        .cert-mobile-title-wrap {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .cert-mobile-icon-box {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          background: rgba(59, 130, 246, 0.12);
          border: 1.2px solid rgba(59, 130, 246, 0.25);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: var(--primary-blue, #3B82F6);
        }

        .cert-mobile-heading {
          font-size: 14px;
          font-weight: 700;
          color: var(--text-primary);
          margin: 0;
          line-height: 1.2;
          letter-spacing: -0.01em;
        }

        .cert-mobile-sub {
          font-size: 10px;
          color: var(--text-muted);
          margin: 1px 0 0;
          line-height: 1.2;
        }

        .cert-mobile-controls {
          display: flex;
          align-items: center;
          gap: 6px;
        }

        .cert-mobile-counter {
          font-size: 10px;
          font-weight: 700;
          color: var(--text-muted);
          background: var(--bg-secondary, #fff);
          border: 1px solid var(--border-color);
          padding: 2px 8px;
          border-radius: 20px;
          letter-spacing: 0.03em;
        }

        .cert-nav-btn {
          width: 28px;
          height: 28px;
          border-radius: 8px;
          border: 1px solid var(--border-color);
          background: var(--bg-secondary);
          color: var(--text-primary);
          display: flex;
          align-items: center;
          justify-content: center;
          cursor: pointer;
          transition: transform 0.15s ease, background 0.15s ease;
          padding: 0;
          -webkit-tap-highlight-color: transparent;
        }

        .cert-nav-btn:active:not(:disabled) {
          transform: scale(0.92);
        }

        .cert-nav-btn:disabled {
          opacity: 0.35;
          cursor: not-allowed;
        }

        .cert-mobile-track {
          display: flex;
          gap: 12px;
          overflow-x: auto;
          scroll-snap-type: x mandatory;
          scroll-padding-left: 2px;
          margin: 0;
          padding: 4px 2px 14px;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: none;
        }

        .cert-mobile-track::-webkit-scrollbar {
          display: none;
        }

        .cert-mobile-card-slot {
          flex: 0 0 85%;
          min-width: 85%;
          max-width: 85%;
          scroll-snap-align: start;
          box-sizing: border-box;
          display: flex;
        }

        .cert-mobile-dots {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          margin-top: 4px;
        }

        .cert-dot {
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: var(--border-color, #CBD5E1);
          border: none;
          padding: 0;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .cert-dot.active {
          background: var(--primary-blue, #3B82F6);
          width: 14px;
          border-radius: 3px;
        }

        /* ── Mobile seal showcase (mobile-only) ── */
        .mobile-cert-showcase {
          width: 100%;
          max-width: 420px;
          margin: 0 auto;
          padding: 10px 8px 20px;
          border: none;
          border-radius: 0;
          box-sizing: border-box;
          text-align: center;
          background: transparent;
          box-shadow: none;
          overflow: visible;
        }

        .mobile-cert-showcase {
          --cert-gold: var(--text-primary);
          --cert-gold-muted: var(--text-muted);
          --cert-black: var(--text-primary);
        }

        .mobile-cert-heading {
          margin: 0;
          max-width: none;
          margin-inline: auto;
          white-space: nowrap;
          font-size: clamp(20px, 5.6vw, 23px);
          line-height: 1.12;
          letter-spacing: -0.028em;
          font-weight: 800;
          text-wrap: balance;
          color: var(--cert-black);
        }

        [data-theme="dark"] .mobile-cert-heading,
        .dark .mobile-cert-heading {
          color: var(--text-primary);
        }

        .mobile-cert-showcase .mobile-cert-heading {
          color: var(--text-primary);
        }

        .mobile-cert-intro {
          max-width: none;
          margin: 10px auto 0;
          white-space: nowrap;
          color: var(--text-muted);
          font-size: 11.5px;
          line-height: 1.55;
          text-wrap: balance;
        }

        .mobile-cert-seals {
          display: flex;
          flex-wrap: wrap;
          justify-content: center;
          column-gap: 12px;
          row-gap: 12px;
          margin-top: 34px;
          padding: 0;
          border-block: none;
        }

        .mobile-cert-seal {
          flex: 0 0 calc(33.333% - 8px);
          max-width: 112px;
          aspect-ratio: 1;
          border: none;
          border-radius: 50%;
          padding: 0;
          background: transparent;
          color: var(--cert-gold);
          cursor: pointer;
          opacity: 0;
          transform: translateY(10px);
          animation: mobile-cert-in 500ms var(--seal-delay, 0ms) ease-out forwards;
          transition: transform 300ms ease, color 300ms ease;
          -webkit-tap-highlight-color: transparent;
        }

        .mobile-cert-seal.is-upcoming {
          color: var(--cert-gold-muted);
        }

        .mobile-cert-seal.is-selected {
          transform: translateY(-4px);
          filter: none;
        }

        .mobile-cert-seal:not(.is-selected):hover,
        .mobile-cert-seal:not(.is-selected):active {
          transform: translateY(-2px);
        }

        .mobile-cert-seal:focus-visible,
        .mobile-cert-tick:focus-visible,
        .mobile-cert-copy:focus-visible,
        .mobile-cert-verify:focus-visible,
        .mobile-cert-view-all:focus-visible {
          outline: 2px solid var(--primary-blue, #2563eb);
          outline-offset: 3px;
        }

        .mobile-cert-seal-svg {
          display: block;
          width: 100%;
          height: 100%;
          overflow: visible;
        }

        .mobile-cert-year {
          opacity: 0.72;
          font-family: var(--font-mono);
        }

        @keyframes mobile-cert-in {
          to { opacity: 1; transform: translateY(0); }
        }

        .mobile-cert-detail {
          position: relative;
          max-width: 340px;
          min-height: 150px;
          margin: 36px auto 0;
          padding: 28px 4px 0;
          border: none;
          border-radius: 0;
          background: transparent;
          box-shadow: none;
        }

        .mobile-cert-detail::before {
          content: '';
          position: absolute;
          top: 0;
          left: 50%;
          width: 44px;
          height: 1px;
          transform: translateX(-50%);
          background: var(--border-color);
          opacity: 1;
        }

        .mobile-cert-status {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 7px;
          min-height: 16px;
          font-family: var(--font-mono);
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--text-muted);
        }

        .mobile-cert-live-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: #22c55e;
          box-shadow: 0 0 0 0 rgba(34, 197, 94, 0.5);
          animation: mobile-cert-pulse 1.8s ease-out infinite;
        }

        .mobile-cert-muted-dot {
          width: 7px;
          height: 7px;
          border-radius: 50%;
          background: var(--cert-gold-muted);
        }

        @keyframes mobile-cert-pulse {
          70% { box-shadow: 0 0 0 7px rgba(34, 197, 94, 0); }
          100% { box-shadow: 0 0 0 0 rgba(34, 197, 94, 0); }
        }

        .mobile-cert-detail-title {
          max-width: 30ch;
          margin: 12px auto 0;
          font-size: 18px;
          line-height: 1.35;
          font-weight: 700;
          letter-spacing: -0.02em;
          text-wrap: balance;
          color: var(--cert-black);
        }

        [data-theme="dark"] .mobile-cert-detail-title,
        .dark .mobile-cert-detail-title {
          color: var(--text-primary);
        }

        .mobile-cert-showcase .mobile-cert-detail-title {
          color: var(--text-primary);
        }

        .mobile-cert-actions {
          display: flex;
          flex-wrap: nowrap;
          align-items: center;
          justify-content: stretch;
          gap: 8px;
          width: 100%;
          max-width: 310px;
          margin: 16px auto 0;
        }

        .mobile-cert-copy,
        .mobile-cert-verify {
          min-height: 38px;
          border-radius: 12px;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          box-sizing: border-box;
          font-size: 11px;
          font-weight: 700;
          -webkit-tap-highlight-color: transparent;
        }

        .mobile-cert-copy {
          flex: 1 1 auto;
          min-width: 0;
          justify-content: flex-start;
          padding: 0 10px;
          border: 1px solid var(--border-color, #dbe2ea);
          background: var(--bg-secondary, #fff);
          color: var(--text-secondary);
          font-family: var(--font-mono);
          cursor: pointer;
          transition: border-color 180ms ease, background 180ms ease, color 180ms ease;
        }

        .mobile-cert-copy-label {
          flex-shrink: 0;
          color: var(--text-muted);
          font-family: inherit;
          font-size: 9px;
          letter-spacing: 0.04em;
          text-transform: uppercase;
        }

        .mobile-cert-copy-value {
          min-width: 0;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          font-size: 10px;
        }

        .mobile-cert-copy.is-copied {
          color: #16a34a;
          border-color: rgba(22, 163, 74, 0.35);
          background: rgba(22, 163, 74, 0.06);
        }

        .mobile-cert-copy:hover {
          border-color: var(--primary-blue, #2563eb);
        }

        .mobile-cert-verify {
          flex: 0 0 auto;
          padding: 0 13px;
          border: 1px solid color-mix(in srgb, var(--primary-blue, #2563eb) 35%, transparent);
          background: color-mix(in srgb, var(--primary-blue, #2563eb) 8%, transparent);
          color: var(--primary-blue, #2563eb);
          text-decoration: none;
          white-space: nowrap;
          transition: background 180ms ease, color 180ms ease, border-color 180ms ease;
        }

        .mobile-cert-verify:hover {
          background: var(--primary-blue, #2563eb);
          border-color: var(--primary-blue, #2563eb);
          color: #fff;
        }

        @media (max-width: 360px) {
          .mobile-cert-actions { gap: 6px; }
          .mobile-cert-copy { padding-inline: 8px; }
          .mobile-cert-verify { padding-inline: 10px; }
          .mobile-cert-copy-value { font-size: 9px; }
        }

        .mobile-cert-not-earned {
          font-size: 12px;
          color: var(--text-muted);
        }

        .mobile-cert-ticks {
          display: flex;
          justify-content: center;
          gap: 6px;
          margin-top: 18px;
        }

        .mobile-cert-tick {
          width: 24px;
          height: 21px;
          border: none;
          background: transparent;
          padding: 9px 0;
          cursor: pointer;
        }

        .mobile-cert-tick span {
          display: block;
          height: 3px;
          border-radius: 3px;
          background: var(--border-color);
          transition: background 300ms ease;
        }

        .mobile-cert-tick.is-active span {
          background: var(--text-primary);
        }

        .mobile-cert-footer {
          margin-top: 24px;
          color: var(--text-muted);
          font-size: 13px;
        }

        .mobile-cert-view-all {
          display: inline-flex;
          align-items: center;
          gap: 6px;
          min-height: 40px;
          margin-top: 4px;
          border: none;
          background: transparent;
          color: var(--text-primary);
          font-size: 13px;
          font-weight: 700;
          cursor: pointer;
        }

        .mobile-cert-view-all svg {
          transition: transform 180ms ease;
        }

        .mobile-cert-view-all:hover svg {
          transform: translateX(3px);
        }

        .mobile-cert-extra {
          display: flex;
          flex-direction: column;
          margin-top: 12px;
          border: 1px solid var(--border-color);
          border-radius: 16px;
          overflow: hidden;
          background: var(--bg-secondary);
          text-align: left;
        }

        .mobile-cert-extra-row {
          width: 100%;
          border: none;
          border-bottom: 1px solid var(--border-color);
          background: transparent;
          color: var(--text-primary);
          padding: 12px;
          text-align: left;
          cursor: pointer;
        }

        .mobile-cert-extra-row:last-child { border-bottom: none; }
        .mobile-cert-extra-row strong,
        .mobile-cert-extra-row span { display: block; }
        .mobile-cert-extra-row strong { font-size: 12.5px; margin-top: 2px; }
        .mobile-cert-extra-row span { color: var(--text-muted); font-size: 10px; }

        @media (prefers-reduced-motion: reduce) {
          .mobile-cert-seal,
          .mobile-cert-live-dot {
            animation: none;
            opacity: 1;
            transform: none;
          }
        }

        /* Groww-inspired Authority Verification Strip & Ledger */
        .mcf-cert-authority {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 10px;
          padding: 10px 13px;
          margin-bottom: 10px;
          border-radius: var(--r-12, 12px);
          background: var(--accent-secondary-soft, rgba(5, 150, 105, 0.1));
          border: 1px solid color-mix(in srgb, var(--accent-secondary, #059669) 24%, transparent);
        }

        .mcf-cert-auth-left {
          display: flex;
          align-items: center;
          gap: 8px;
          min-width: 0;
        }

        .mcf-cert-auth-ico {
          color: var(--accent-secondary, #059669);
          flex-shrink: 0;
        }

        .mcf-cert-auth-copy {
          display: flex;
          flex-direction: column;
          min-width: 0;
        }

        .mcf-cert-auth-copy strong {
          font-size: 11.5px;
          font-weight: 700;
          color: var(--mob-ink, var(--text-primary));
          line-height: 1.2;
        }

        .mcf-cert-auth-copy span {
          font-size: 10px;
          color: var(--mob-ink-2, var(--text-secondary));
        }

        .mcf-cert-auth-count {
          font-family: var(--font-mono);
          font-size: 10.5px;
          font-weight: 700;
          color: var(--accent-secondary, #059669);
          padding: 3px 8px;
          border-radius: 999px;
          background: var(--mob-surface-1, #ffffff);
          border: 1px solid color-mix(in srgb, var(--accent-secondary, #059669) 24%, transparent);
          flex-shrink: 0;
        }

        .mcf-cert-stack {
          display: flex;
          flex-direction: column;
          border: 1px solid var(--mob-line, var(--border-color));
          border-radius: var(--r-20, 20px);
          background: var(--mob-surface-1, var(--bg-secondary));
          overflow: hidden;
          box-shadow: var(--elev-1);
          width: 100%;
        }

        .mcf-cert-row {
          width: 100%;
          text-align: left;
          padding: 13px;
          background: transparent;
          border: none;
          border-bottom: 1px solid var(--mob-line, var(--border-color));
          display: flex;
          align-items: center;
          gap: 11px;
          cursor: pointer;
          color: inherit;
          font-family: inherit;
          box-sizing: border-box;
          -webkit-tap-highlight-color: transparent;
        }

        .mcf-cert-row:last-child {
          border-bottom: none;
        }

        .mcf-cert-row:focus-visible {
          outline: 2px solid var(--accent-primary, #2563eb);
          outline-offset: -2px;
        }

        .mcf-cert-ico {
          width: 38px;
          height: 38px;
          border-radius: var(--r-12, 12px);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
        }

        .mcf-cert-main {
          min-width: 0;
          flex: 1;
          display: flex;
          flex-direction: column;
          gap: 3px;
        }

        .mcf-cert-issuer {
          font-size: 9.5px;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--accent-primary, #2563eb);
        }

        .mcf-cert-title {
          font-size: 13px;
          font-weight: 700;
          color: var(--mob-ink, var(--text-primary));
          line-height: 1.25;
        }

        .mcf-cert-id-row {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 6px;
          margin-top: 1px;
        }

        .mcf-cert-meta {
          font-family: var(--font-mono);
          font-size: 10px;
          color: var(--mob-muted, var(--text-muted));
        }

        .mcf-cert-copy-id {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 2px 7px;
          border-radius: 6px;
          border: 1px solid var(--mob-line, var(--border-color));
          background: var(--mob-surface-2, var(--bg-primary));
          color: var(--mob-ink-2, var(--text-secondary));
          font-family: var(--font-mono);
          font-size: 9.5px;
          font-weight: 600;
          cursor: pointer;
        }

        .mcf-cert-copy-id.is-copied {
          border-color: var(--accent-secondary, #059669);
          color: var(--accent-secondary, #059669);
          background: var(--accent-secondary-soft, rgba(5, 150, 105, 0.1));
        }

        .mcf-cert-verify-pill {
          display: inline-flex;
          align-items: center;
          gap: 4px;
          padding: 6px 10px;
          border-radius: var(--r-pill, 999px);
          background: var(--accent-primary-soft, rgba(37, 99, 235, 0.1));
          color: var(--accent-primary, #2563eb);
          font-size: 11px;
          font-weight: 700;
          flex-shrink: 0;
        }

        .mcf-cert-toggle {
          align-self: center;
          margin-top: 12px;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          padding: 9px 16px;
          border-radius: var(--r-pill, 999px);
          border: 1px solid var(--mob-line-strong, var(--border-color));
          background: var(--mob-surface-1, var(--bg-secondary));
          color: var(--mob-ink, var(--text-primary));
          font-size: 12px;
          font-weight: 600;
          cursor: pointer;
          box-shadow: var(--elev-1);
        }
      `}</style>
      <style>{`
        /* ── RollingText styles (Certifications) ── */
        .rolling-text-root {
          display: inline-block;
          max-width: 100%;
          text-align: left;
          font-size: clamp(20px, 3vw, 32px);
          font-weight: 800;
          letter-spacing: -0.04em;
          line-height: 1;
          text-transform: uppercase;
          --rolling-accent: var(--primary-blue, #007bff);
        }
      `}</style>

      {/* Desktop-only RollingText section title */}
      {!isMobile && (
        <div className="cert-header" style={{ marginBottom: '16px' }}>
          <RollingText text="CERTIFICATIONS" speed={0.05} duration={3} />
          <p style={{ fontSize: '13.5px', color: 'var(--text-secondary)', margin: '8px 0 0' }}>
            Verified technical credentials &amp; professional accreditations
          </p>
        </div>
      )}

      {isMobile ? (
        <div className="mobile-cert-showcase">
          <h1 className="mobile-cert-heading">Certified, and ready to verify.</h1>
          <p className="mobile-cert-intro">
            Google and Oracle credentials · Three in progress
          </p>

          <div className="mobile-cert-seals" role="group" aria-label="Certifications">
            {mobileCerts.map((cert, index) => (
              <MobileCertSeal
                key={`${cert.issuer}-${cert.title}`}
                cert={cert}
                index={index}
                selected={index === mobileSelected}
                onSelect={() => selectMobileCert(index)}
              />
            ))}
          </div>

          <div
            className="mobile-cert-detail"
            key={mobileSelected}
            aria-live={mobileAuto ? 'off' : 'polite'}
          >
            {(() => {
              const cert = mobileCerts[mobileSelected];
              const isEarned = cert.status === 'earned';
              const isCopied = copiedCredId === cert.id;
              return (
                <>
                  <div className="mobile-cert-status">
                    <span className={isEarned ? 'mobile-cert-live-dot' : 'mobile-cert-muted-dot'} aria-hidden="true" />
                    <span>{isEarned ? `${cert.issuer} · ${cert.date}` : `Upcoming · ${cert.date}`}</span>
                  </div>
                  <p className="mobile-cert-detail-title">{cert.title}</p>
                  <div className="mobile-cert-actions">
                    {isEarned && cert.id ? (
                      <>
                        <button
                          type="button"
                          className={`mobile-cert-copy${isCopied ? ' is-copied' : ''}`}
                          onClick={(event) => handleCopyCredentialId(event, cert.id)}
                          aria-label={`Copy credential ID ${cert.id}`}
                        >
                          {isCopied ? <Check size={13} /> : <Copy size={13} />}
                          <span className="mobile-cert-copy-label">{isCopied ? 'Done' : 'ID'}</span>
                          <span className="mobile-cert-copy-value">{isCopied ? 'Copied!' : cert.id}</span>
                        </button>
                        <a
                          className="mobile-cert-verify"
                          href={cert.url || '#'}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Verify <ChevronRight size={13} aria-hidden="true" />
                        </a>
                      </>
                    ) : (
                      <span className="mobile-cert-not-earned">{cert.issuer} · not earned yet</span>
                    )}
                  </div>
                </>
              );
            })()}
          </div>

          <div className="mobile-cert-ticks" aria-label="Credential selection">
            {mobileCerts.map((cert, index) => (
              <button
                type="button"
                key={`${cert.issuer}-tick`}
                className={`mobile-cert-tick${index === mobileSelected ? ' is-active' : ''}`}
                aria-label={`Show ${cert.title}`}
                aria-current={index === mobileSelected ? 'true' : undefined}
                onClick={() => selectMobileCert(index)}
              >
                <span />
              </button>
            ))}
          </div>

          <p className="mobile-cert-footer">2 earned, 3 on the way.</p>
          <button
            type="button"
            className="mobile-cert-view-all"
            aria-expanded={showAllMobile}
            onClick={() => setShowAllMobile((value) => !value)}
          >
            <span>{showAllMobile ? 'Hide credentials' : 'View all credentials'}</span>
            <ArrowRight size={15} aria-hidden="true" />
          </button>

          {showAllMobile && (
            <div className="mobile-cert-extra">
              {certifications.map((cert) => (
                <button
                  type="button"
                  className="mobile-cert-extra-row"
                  key={cert.id}
                  onClick={() => handleVerify(cert.id)}
                >
                  <span>{cert.issuer} · {cert.issuedDate}</span>
                  <strong>{cert.title}</strong>
                </button>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="cert-desktop-grid">
          {certifications.map(cert => (
            <CertCard
              key={cert.id}
              cert={cert}
              isMobile={false}
              onVerifyClick={handleVerify}
            />
          ))}
        </div>
      )}

      {/* ── CERTIFICATION VERIFICATION PANEL (MATCHING CONTACT FAQ DRAWER) ── */}
      <CertificationPanel cert={activeCert} onClose={handleClose} />
    </ScrollReveal>
  );
}
