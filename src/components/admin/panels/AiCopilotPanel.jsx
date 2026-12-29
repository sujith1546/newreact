import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles, Copy, Check, Loader2, Zap, FileText,
  Star, Briefcase, Award, AlertCircle, ShieldCheck, History, Trash2
} from 'lucide-react';

const HISTORY_KEY = 'pcms_copilot_history_v1';

const CONTENT_TYPES = [
  { value: 'project', label: 'Project', icon: Briefcase, prompt: 'Write a punchy 2-3 sentence portfolio project description emphasizing technical impact, architecture, and metrics. 40-65 words.' },
  { value: 'skill', label: 'Skill', icon: Star, prompt: 'Write a concise skill proficiency statement for a portfolio. 1-2 sentences, focus on real-world engineering experience and applications.' },
  { value: 'about', label: 'About Me', icon: FileText, prompt: 'Write a compelling About Me paragraph for a Data Scientist & Full-Stack Developer portfolio. 60-80 words, first person, professional and impactful.' },
  { value: 'experience', label: 'Experience', icon: Zap, prompt: 'Transform this into a powerful resume-style bullet point with strong action verb and quantifiable outcome. One crisp sentence.' },
  { value: 'cert', label: 'Certification', icon: Award, prompt: 'Write a brief 1-sentence description of this certification highlighting the exact verified competencies.' },
];

const TONES = [
  { id: 'impact', label: 'Impact', hint: 'Lead with measurable business outcomes and engineering metrics.' },
  { id: 'concise', label: 'Concise', hint: 'Tight, scannable, zero fluff, crisp technical nouns.' },
  { id: 'technical', label: 'Technical', hint: 'Highlight architecture, stack depth, latency, and trade-offs.' },
];

const TEMPLATES = [
  { label: 'Project Hero', icon: Briefcase, color: '#10B981', text: 'Built a privacy-first RAG pipeline using Gemini 2.5 Flash and ChromaDB to analyze financial SMS patterns with sub-2s SLA and 99.4% precision.' },
  { label: 'Skills Summary', icon: Star, color: '#6366F1', text: 'Specialized in Python, PyTorch, LangChain, and ChromaDB for end-to-end LLM application engineering and production vector search architectures.' },
  { label: 'Experience Bullet', icon: Zap, color: '#F59E0B', text: 'Engineered distributed microservices with FastAPI and Celery, cutting API latency by 35% across 200k daily requests.' },
  { label: 'Achievement', icon: Award, color: '#EC4899', text: 'Ranked in top 1% across national technical hackathons, delivering automated fraud detection models with 94.8% ROC-AUC score.' },
];

function loadHistory() {
  try {
    const raw = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
}

export default function AiCopilotPanel() {
  const [inputText, setInputText] = useState('');
  const [contentType, setContentType] = useState(CONTENT_TYPES[0]);
  const [tone, setTone] = useState(TONES[0]);
  const [result, setResult] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);
  const [history, setHistory] = useState(loadHistory);

  const pushHistory = (entry) => {
    const next = [entry, ...history].slice(0, 10);
    setHistory(next);
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
  };

  const clearHistory = () => {
    setHistory([]);
    try { localStorage.removeItem(HISTORY_KEY); } catch {}
  };

  const handleEnhance = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setError('');
    setResult('');
    try {
      const resp = await fetch('/api/admin-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemPrompt: 'You are an elite tech portfolio copywriter for a software engineer & AI/ML practitioner. Output ONLY the requested copy — no quotes, no filler, no markdown wrappers.',
          prompt: `${contentType.prompt}\nTone: ${tone.hint}\n\nDraft input:\n"${inputText.trim()}"`,
          maxTokens: 240,
          temperature: 0.35,
        }),
      });
      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data?.error || 'Server AI proxy unavailable. Ensure GROQ_API_KEY is set on the server.');
      }
      const text = (data?.text || '').trim();
      setResult(text);
      if (text) {
        pushHistory({
          id: Date.now(),
          type: contentType.label,
          tone: tone.label,
          text,
          ts: new Date().toISOString(),
        });
      }
    } catch (e) {
      setError(e.message || 'AI generation failed. Check server configuration.');
    }
    setLoading(false);
  };

  const handleCopy = (text = result, id = 'output') => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
  };

  return (
    <div className="ac-page">
      <div className="ac-bar">
        <div className="ac-bar-left">
          <p className="ac-desc">Draft portfolio copy via server-proxied Groq AI</p>
          <span className={`ac-pill ${error ? 'is-red' : 'is-green'}`}>
            {error ? <AlertCircle size={11} /> : <ShieldCheck size={11} />}
            {error ? 'Error' : 'Proxied'}
          </span>
        </div>
        <div className="ac-bar-right">
          <div className="ac-seg" role="tablist" aria-label="Content target">
            {CONTENT_TYPES.map((ct) => (
              <button
                key={ct.value}
                type="button"
                role="tab"
                aria-selected={contentType.value === ct.value}
                className={`ac-seg-btn${contentType.value === ct.value ? ' is-active' : ''}`}
                onClick={() => setContentType(ct)}
              >
                {ct.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <section className="ac-card">
        <div className="ac-card-head">
          <span className="ac-card-title">
            <Sparkles size={13} style={{ color: '#8B5CF6' }} aria-hidden="true" />
            Copywriting Studio
          </span>
          <div className="ac-seg" style={{ height: 24 }}>
            {TONES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTone(t)}
                className={`ac-seg-btn${tone.id === t.id ? ' is-active' : ''}`}
                style={{ height: 18, fontSize: 10, padding: '0 7px' }}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>
        <div className="ac-card-body">
          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && inputText.trim() && !loading) {
                e.preventDefault();
                handleEnhance();
              }
            }}
            placeholder="Paste rough bullets, metrics, or draft notes… (Ctrl+Enter to polish)"
            rows={4}
            style={{
              width: '100%',
              padding: '9px 11px',
              borderRadius: 8,
              border: '1px solid var(--pcms-line)',
              background: 'var(--pcms-panel-2)',
              color: 'var(--pcms-text)',
              fontSize: 12.5,
              lineHeight: 1.55,
              resize: 'vertical',
              outline: 'none',
              boxSizing: 'border-box',
              fontFamily: 'inherit',
            }}
          />

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
            <span className="ac-mono" style={{ fontSize: 10.5, color: 'var(--pcms-muted-2)' }}>
              {inputText.length} chars · {contentType.label} · {tone.label}
            </span>
            <button
              type="button"
              className="ac-btn is-primary"
              onClick={handleEnhance}
              disabled={loading || !inputText.trim()}
            >
              {loading ? <Loader2 size={12.5} className="spin" /> : <Sparkles size={12.5} />}
              <span>{loading ? 'Generating…' : 'Polish Copy'}</span>
            </button>
          </div>

          {error && (
            <div style={{ padding: '8px 10px', borderRadius: 8, background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.22)', color: '#EF4444', fontSize: 11.5, display: 'flex', alignItems: 'center', gap: 6 }}>
              <AlertCircle size={13} style={{ flexShrink: 0 }} />
              {error}
            </div>
          )}

          <AnimatePresence>
            {result && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                style={{
                  padding: '11px 12px',
                  borderRadius: 9,
                  background: 'var(--pcms-panel-2)',
                  border: '1px solid var(--pcms-line)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className="ac-pill is-accent" style={{ height: 19, fontSize: 9.5 }}>Output</span>
                  <button type="button" className="ac-btn" style={{ height: 23, fontSize: 10.5, padding: '0 8px' }} onClick={() => handleCopy(result, 'output')}>
                    {copiedId === 'output' ? <Check size={11} color="#10B981" /> : <Copy size={11} />}
                    {copiedId === 'output' ? 'Copied' : 'Copy'}
                  </button>
                </div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.6, color: 'var(--pcms-text)', whiteSpace: 'pre-wrap' }}>
                  {result}
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      <div className="ac-grid-2">
        <section className="ac-card">
          <div className="ac-card-head">
            <span className="ac-card-title">
              <FileText size={13} style={{ color: '#F59E0B' }} aria-hidden="true" />
              Starter Drafts
            </span>
            <span className="ac-card-meta">Click to load</span>
          </div>
          <div className="ac-card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 8 }}>
              {TEMPLATES.map((t) => (
                <button
                  key={t.label}
                  type="button"
                  onClick={() => setInputText(t.text)}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'flex-start',
                    gap: 4,
                    padding: '9px 11px',
                    borderRadius: 9,
                    background: 'var(--pcms-panel-2)',
                    border: '1px solid var(--pcms-line)',
                    cursor: 'pointer',
                    textAlign: 'left',
                    fontFamily: 'inherit',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 600, color: 'var(--pcms-text)' }}>
                    <t.icon size={12.5} style={{ color: t.color }} aria-hidden="true" />
                    {t.label}
                  </span>
                  <span style={{ fontSize: 11, color: 'var(--pcms-muted)', lineHeight: 1.38, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {t.text}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="ac-card">
          <div className="ac-card-head">
            <span className="ac-card-title">
              <History size={13} style={{ color: '#6366F1' }} aria-hidden="true" />
              Recent Drafts
            </span>
            {history.length > 0 && (
              <button type="button" className="ac-icon-btn" style={{ width: 22, height: 22, border: 'none', background: 'transparent' }} onClick={clearHistory} title="Clear history" aria-label="Clear draft history">
                <Trash2 size={12} />
              </button>
            )}
          </div>
          <div className="ac-card-body" style={{ paddingTop: 4, paddingBottom: 4, gap: 0, maxHeight: 220, overflowY: 'auto' }}>
            {history.length === 0 ? (
              <div className="ac-empty" style={{ padding: '20px 0' }}>Generated drafts appear here.</div>
            ) : history.map((h) => (
              <div key={h.id} className="ac-row">
                <div className="ac-row-main" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center' }}>
                    <span className="ac-pill" style={{ height: 17, fontSize: 9.5, padding: '0 6px' }}>{h.type}</span>
                    <span style={{ fontSize: 10, color: 'var(--pcms-muted-2)' }}>{h.tone}</span>
                  </div>
                  <span style={{ fontSize: 11.5, color: 'var(--pcms-text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: '100%' }}>
                    {h.text}
                  </span>
                </div>
                <button type="button" className="ac-icon-btn" style={{ width: 24, height: 24 }} onClick={() => handleCopy(h.text, h.id)} title="Copy draft" aria-label="Copy draft">
                  {copiedId === h.id ? <Check size={11} color="#10B981" /> : <Copy size={11} />}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
