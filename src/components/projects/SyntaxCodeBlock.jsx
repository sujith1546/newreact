import React, { useState, useEffect } from 'react';
import { Copy, Check, Terminal } from 'lucide-react';

const PYTHON_KEYWORDS = new Set([
  'import', 'from', 'as', 'def', 'async', 'await', 'return', 'with',
  'if', 'elif', 'else', 'for', 'in', 'not', 'and', 'or', 'try', 'except',
  'class', 'pass', 'raise', 'True', 'False', 'None', 'lambda', 'print'
]);

/**
 * Lightweight deterministic tokenizer returning typed spans for syntax coloring
 * with zero external bundle dependencies.
 */
function tokenizeLine(line, lang = 'python') {
  const tokens = [];
  const pattern = lang === 'json'
    ? /("(?:\\.|[^"\\])*"\s*:)|("(?:\\.|[^"\\])*")|\b(true|false|null)\b|\b(-?\d+(?:\.\d+)?)\b|([{}[\]:,])/g
    : /(#.*$)|("""[\s\S]*?"""|'''[\s\S]*?'''|f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*')|(@[A-Za-z_]\w*)|\b([A-Za-z_]\w*)(?=\s*\()|\b(\d+(?:\.\d+)?)\b|\b([A-Za-z_]\w*)\b/g;

  let lastIndex = 0;
  let match;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: 'plain', value: line.slice(lastIndex, match.index) });
    }

    if (lang === 'json') {
      if (match[1]) {
        const colonIdx = match[1].lastIndexOf(':');
        tokens.push({ type: 'key', value: match[1].slice(0, colonIdx) });
        tokens.push({ type: 'punct', value: match[1].slice(colonIdx) });
      } else if (match[2]) {
        tokens.push({ type: 'string', value: match[2] });
      } else if (match[3]) {
        tokens.push({ type: 'keyword', value: match[3] });
      } else if (match[4]) {
        tokens.push({ type: 'number', value: match[4] });
      } else if (match[5]) {
        tokens.push({ type: 'punct', value: match[5] });
      }
    } else {
      if (match[1]) {
        tokens.push({ type: 'comment', value: match[1] });
      } else if (match[2]) {
        tokens.push({ type: 'string', value: match[2] });
      } else if (match[3]) {
        tokens.push({ type: 'decorator', value: match[3] });
      } else if (match[4]) {
        const word = match[4];
        tokens.push({ type: PYTHON_KEYWORDS.has(word) ? 'keyword' : 'func', value: word });
      } else if (match[5]) {
        tokens.push({ type: 'number', value: match[5] });
      } else if (match[6]) {
        const word = match[6];
        const isConst = word.length > 1 && word === word.toUpperCase() && /[A-Z]/.test(word);
        const type = PYTHON_KEYWORDS.has(word) ? 'keyword' : isConst ? 'const' : 'plain';
        tokens.push({ type, value: word });
      }
    }

    lastIndex = pattern.lastIndex;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: 'plain', value: line.slice(lastIndex) });
  }

  return tokens;
}

export function HighlightedCode({ code = '', language = 'python', showLineNumbers = true }) {
  const lines = String(code || '').split('\n');

  return (
    <div className="psd-hl-code" data-lang={language}>
      {lines.map((line, i) => {
        const tokens = tokenizeLine(line, language);
        return (
          <div key={i} className="psd-hl-line">
            {showLineNumbers && <span className="psd-hl-ln">{i + 1}</span>}
            <span className="psd-hl-txt">
              {tokens.length === 0 ? ' ' : tokens.map((tok, j) => (
                <span key={j} className={tok.type === 'plain' ? undefined : `psd-tok-${tok.type}`}>
                  {tok.value}
                </span>
              ))}
            </span>
          </div>
        );
      })}
    </div>
  );
}

/**
 * Multi-file IDE-style code block with syntax highlighting, line numbers,
 * runtime metadata badge, interactive trace scenarios, and complexity summary strip.
 */
export default function SyntaxCodeBlock({
  files = [],
  sampleIO = null,
  traceScenarios = null,
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setActiveIdx(0);
    setScenarioIdx(0);
    setCopied(false);
  }, [files]);

  if (!files || files.length === 0) return null;

  const currentFile = files[activeIdx] || files[0];
  const scenarios = Array.isArray(traceScenarios) && traceScenarios.length > 0
    ? traceScenarios
    : sampleIO
      ? [{ label: 'Sample Run', ...sampleIO }]
      : [];
  const activeTrace = scenarios[scenarioIdx] || scenarios[0] || null;

  const handleCopy = () => {
    if (!currentFile.snippet) return;
    navigator.clipboard?.writeText(currentFile.snippet).catch(() => { });
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="psd-code-wrap">
      <div className="psd-code-box">
        <div className="psd-code-header">
          <div className="psd-code-dots" aria-hidden="true">
            <span className="psd-dot-red" />
            <span className="psd-dot-yellow" />
            <span className="psd-dot-green" />
          </div>

          {/* Multi-file switcher tabs */}
          <div className="psd-code-tabs" role="tablist" aria-label="Source files">
            {files.map((file, idx) => (
              <button
                key={file.filename}
                type="button"
                role="tab"
                aria-selected={idx === activeIdx}
                className={`psd-code-filetab${idx === activeIdx ? ' active' : ''}`}
                onClick={() => setActiveIdx(idx)}
              >
                {file.filename}
              </button>
            ))}
          </div>

          <div className="psd-code-meta">
            {currentFile.runtime && (
              <span className="psd-code-runtime">{currentFile.runtime}</span>
            )}
            <button type="button" className="psd-copy-btn" onClick={handleCopy}>
              {copied ? <Check size={12} /> : <Copy size={12} />}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>

        <pre className="psd-code-body">
          <code>
            <HighlightedCode
              code={currentFile.snippet}
              language={currentFile.language || 'python'}
              showLineNumbers
            />
          </code>
        </pre>

        <div className="psd-code-statusbar">
          <span>UTF-8 · {(currentFile.language || 'python').toUpperCase()}</span>
          <span>Module {activeIdx + 1} of {files.length}</span>
        </div>
      </div>

      {/* Live Sample Request -> JSON Output Card with scenario toggle */}
      {activeTrace && (
        <div className="psd-io-card">
          <div className="psd-io-header">
            <span className="psd-eyebrow">
              <Terminal size={13} /> Execution Trace Sample
            </span>

            {scenarios.length > 1 ? (
              <div className="psd-io-scenarios" role="tablist" aria-label="Trace scenario">
                {scenarios.map((sc, i) => (
                  <button
                    key={sc.label}
                    type="button"
                    role="tab"
                    aria-selected={scenarioIdx === i}
                    className={`psd-io-scen-btn${scenarioIdx === i ? ' active' : ''}`}
                    onClick={() => setScenarioIdx(i)}
                  >
                    {sc.label}
                  </button>
                ))}
              </div>
            ) : (
              <span className="psd-card-count">Verified Schema</span>
            )}
          </div>

          <div className="psd-io-grid">
            <div className="psd-io-pane">
              <span className="psd-io-pane-lbl">{activeTrace.requestLabel}</span>
              <pre className="psd-io-pre"><code>{activeTrace.requestPayload}</code></pre>
            </div>
            <div className="psd-io-pane psd-io-pane--out">
              <span className="psd-io-pane-lbl psd-io-pane-lbl--ok">{activeTrace.responseLabel}</span>
              <pre className="psd-io-pre">
                <code>
                  <HighlightedCode code={activeTrace.responsePayload} language="json" showLineNumbers={false} />
                </code>
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
