import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Crosshair,
  Ruler,
  X,
} from 'lucide-react';
import { useIsland } from '../../context/IslandContext';
import { useTheme } from '../../context/ThemeContext';
import haptic from '../../lib/haptics';
import {
  formatCompact,
  formatFull,
  formatJson,
  formatMeasure,
  getBoxMetrics,
  getElementUnderPoint,
  getReactChain,
  getSourceLine,
  inspectElement,
  isTypingTarget,
  measureBetween,
  safeCopyToClipboard,
} from './devInspectorUtils';
import './DevInspector.css';

const FORMATS = ['compact', 'full', 'json'];
const LONG_PRESS_MS = 450;
const MOVE_CANCEL_PX = 8;

function formatByMode(spec, mode, changeText) {
  if (!spec) return '';
  if (mode === 'full') return formatFull(spec, changeText);
  if (mode === 'json') return formatJson(spec, changeText);
  return formatCompact(spec, changeText);
}

function OverlayBox({ el, flash }) {
  if (!el || !el.isConnected) return null;
  const { rect, p, m, b } = getBoxMetrics(el);
  if (rect.width === 0 && rect.height === 0) return null;

  const contentRect = {
    top: rect.top + b[0] + p[0],
    left: rect.left + b[3] + p[3],
    width: Math.max(0, rect.width - b[1] - b[3] - p[1] - p[3]),
    height: Math.max(0, rect.height - b[0] - b[2] - p[0] - p[2]),
  };

  const marginRect = {
    top: rect.top - m[0],
    left: rect.left - m[3],
    width: rect.width + m[1] + m[3],
    height: rect.height + m[0] + m[2],
  };

  const parent = el.parentElement;
  const pRect = parent && parent !== document.documentElement ? parent.getBoundingClientRect() : null;
  const leftGap = pRect ? Math.round(rect.left - pRect.left) : 0;
  const rightGap = pRect ? Math.round(pRect.right - rect.right) : 0;
  const topGap = pRect ? Math.round(rect.top - pRect.top) : 0;
  const bottomGap = pRect ? Math.round(pRect.bottom - rect.bottom) : 0;

  const src = getSourceLine(el);
  const chain = getReactChain(el, 1);
  const tag = el.tagName.toLowerCase();
  const cls = typeof el.className === 'string'
    ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2).map((c) => `.${c}`).join('')
    : '';
  const badgeText = `${tag}${el.id ? `#${el.id}` : cls} · ${Math.round(rect.width)}×${Math.round(rect.height)}px`;
  const placeBelow = rect.top < 48;
  const tooltipTop = placeBelow ? Math.min(window.innerHeight - 36, rect.bottom + 8) : Math.max(8, rect.top - 34);
  const tooltipLeft = Math.max(8, Math.min(window.innerWidth - 250, rect.left));

  return (
    <div className="di-overlay-layer" data-dev-inspector="true" aria-hidden="true">
      {/* Margin box */}
      {(m[0] > 0 || m[1] > 0 || m[2] > 0 || m[3] > 0) && (
        <div
          className="di-box-margin"
          style={{
            top: marginRect.top,
            left: marginRect.left,
            width: marginRect.width,
            height: marginRect.height,
          }}
        />
      )}

      {/* Border + Padding box */}
      <div
        className={`di-box-padding${flash ? ' is-flash' : ''}`}
        style={{
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
          borderTopWidth: p[0] + b[0],
          borderRightWidth: p[1] + b[1],
          borderBottomWidth: p[2] + b[2],
          borderLeftWidth: p[3] + b[3],
        }}
      />

      {/* Content box */}
      <div
        className="di-box-content"
        style={{
          top: contentRect.top,
          left: contentRect.left,
          width: contentRect.width,
          height: contentRect.height,
        }}
      />

      {/* Parent edge gap guides */}
      {pRect && pRect.width > rect.width + 6 && leftGap > 2 && leftGap < 240 && (
        <div className="di-guide di-guide-h" style={{ top: rect.top + rect.height / 2, left: pRect.left, width: leftGap }}>
          <span className="di-guide-label">{leftGap}px</span>
        </div>
      )}
      {pRect && pRect.width > rect.width + 6 && rightGap > 2 && rightGap < 240 && (
        <div className="di-guide di-guide-h" style={{ top: rect.top + rect.height / 2, left: rect.right, width: rightGap }}>
          <span className="di-guide-label">{rightGap}px</span>
        </div>
      )}
      {pRect && pRect.height > rect.height + 6 && topGap > 2 && topGap < 240 && (
        <div className="di-guide di-guide-v" style={{ top: pRect.top, left: rect.left + rect.width / 2, height: topGap }}>
          <span className="di-guide-label">{topGap}px</span>
        </div>
      )}
      {pRect && pRect.height > rect.height + 6 && bottomGap > 2 && bottomGap < 240 && (
        <div className="di-guide di-guide-v" style={{ top: rect.bottom, left: rect.left + rect.width / 2, height: bottomGap }}>
          <span className="di-guide-label">{bottomGap}px</span>
        </div>
      )}

      {/* Smart tooltip */}
      <div className="di-tooltip" style={{ top: tooltipTop, left: tooltipLeft }}>
        <span className="di-tooltip-main">{badgeText}</span>
        {(src || chain[0]) && (
          <span className="di-tooltip-sub">{src ? src.file : chain[0]}</span>
        )}
      </div>
    </div>
  );
}

function MeasureOverlay({ measurement }) {
  if (!measurement) return null;
  const { aRect: a, bRect: b, hGap, vGap, overlaps } = measurement;
  const ax = a.left + a.width / 2;
  const ay = a.top + a.height / 2;
  const bx = b.left + b.width / 2;
  const by = b.top + b.height / 2;

  const hLine = hGap > 0
    ? {
        x1: b.left >= a.right ? a.right : b.right,
        x2: b.left >= a.right ? b.left : a.left,
        y: (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2 || (ay + by) / 2,
      }
    : null;
  const vLine = vGap > 0
    ? {
        y1: b.top >= a.bottom ? a.bottom : b.bottom,
        y2: b.top >= a.bottom ? b.top : a.top,
        x: (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2 || (ax + bx) / 2,
      }
    : null;

  return (
    <svg className="di-measure-svg" data-dev-inspector="true" aria-hidden="true">
      <rect x={b.left} y={b.top} width={b.width} height={b.height} className="di-measure-rect-b" />
      {hLine && (
        <>
          <line x1={hLine.x1} y1={hLine.y} x2={hLine.x2} y2={hLine.y} className="di-measure-line" />
          <text x={(hLine.x1 + hLine.x2) / 2} y={hLine.y - 6} className="di-measure-text">{hGap}px</text>
        </>
      )}
      {vLine && (
        <>
          <line x1={vLine.x} y1={vLine.y1} x2={vLine.x} y2={vLine.y2} className="di-measure-line" />
          <text x={vLine.x + 8} y={(vLine.y1 + vLine.y2) / 2 + 4} className="di-measure-text">{vGap}px</text>
        </>
      )}
      {overlaps && (
        <text x={(ax + bx) / 2} y={(ay + by) / 2} className="di-measure-text is-warn">overlap</text>
      )}
    </svg>
  );
}

export default function DevInspector() {
  const { setDevMode } = useTheme();
  const { triggerIsland } = useIsland();

  const [shiftHeld, setShiftHeld] = useState(false);
  const [armed, setArmed] = useState(false);
  const [longPressArmed, setLongPressArmed] = useState(false);
  const [hoverEl, setHoverEl] = useState(null);
  const [selectedEl, setSelectedEl] = useState(null);
  const [measureMode, setMeasureMode] = useState(false);
  const [targetElB, setTargetElB] = useState(null);
  const [format, setFormat] = useState('compact');
  const [changeText, setChangeText] = useState('');
  const [copiedFlash, setCopiedFlash] = useState(false);
  const [borderFlash, setBorderFlash] = useState(false);
  const [manualText, setManualText] = useState('');
  const [pillSide, setPillSide] = useState('right');
  const [, forceTick] = useState(0);

  const longPressTimerRef = useRef(null);
  const touchStartRef = useRef(null);
  const pendingCopyElRef = useRef(null);
  const flashTimerRef = useRef(null);
  const copiedTimerRef = useRef(null);
  const dragStartRef = useRef(null);
  const didDragRef = useRef(false);

  const showToast = useCallback((title, subtitle, ok = true) => {
    triggerIsland?.({
      title,
      subtitle,
      color: ok ? '#10b981' : '#f59e0b',
      duration: 2100,
    });
  }, [triggerIsland]);

  const copyPayload = useCallback(async (el, opts = {}) => {
    const mode = opts.format || format;
    const note = opts.changeText !== undefined ? opts.changeText : changeText;
    const secondEl = opts.targetB !== undefined ? opts.targetB : targetElB;

    let text = '';
    let summary = '';
    if (secondEl && el && secondEl !== el) {
      const m = measureBetween(el, secondEl);
      text = formatMeasure(m, note);
      summary = `ΔX ${m.hGap}px · ΔY ${m.vGap}px`;
    } else {
      const spec = inspectElement(el);
      if (!spec) return;
      text = formatByMode(spec, mode, note);
      summary = `${spec.shortLabel} · ${spec.size.w}×${spec.size.h}px`;
    }

    const res = await safeCopyToClipboard(text);
    setBorderFlash(true);
    clearTimeout(flashTimerRef.current);
    flashTimerRef.current = setTimeout(() => setBorderFlash(false), 380);

    if (res.ok) {
      setCopiedFlash(true);
      clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = setTimeout(() => setCopiedFlash(false), 1200);
      showToast('Copied for AI', summary, true);
    } else {
      setManualText(text);
      showToast('Tap to copy', 'Clipboard blocked — opened manual box', false);
    }
  }, [format, changeText, targetElB, showToast]);

  const selectAndCopy = useCallback((el, { shouldCopy = true } = {}) => {
    if (!el || !el.isConnected) return;
    setSelectedEl(el);
    setTargetElB(null);
    setMeasureMode(false);
    setHoverEl(null);
    if (shouldCopy) {
      void copyPayload(el, { targetB: null });
    }
  }, [copyPayload]);

  const clearSelection = useCallback(() => {
    setSelectedEl(null);
    setTargetElB(null);
    setMeasureMode(false);
    setHoverEl(null);
    setArmed(false);
    setLongPressArmed(false);
    setChangeText('');
    setManualText('');
  }, []);

  // Re-render overlay boxes cleanly on scroll / resize
  useEffect(() => {
    if (!hoverEl && !selectedEl && !targetElB) return undefined;
    let raf = null;
    const onMove = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = null;
        forceTick((t) => t + 1);
      });
    };
    window.addEventListener('scroll', onMove, true);
    window.addEventListener('resize', onMove);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onMove, true);
      window.removeEventListener('resize', onMove);
    };
  }, [hoverEl, selectedEl, targetElB]);

  // Desktop keyboard controls (Shift hold disabled while typing!)
  useEffect(() => {
    const onKeyDown = (e) => {
      const typing = isTypingTarget(e.target) || isTypingTarget(document.activeElement);

      // Alt+Shift+I toggles hands-free Inspect Mode
      if (!typing && e.altKey && e.shiftKey && e.key.toLowerCase() === 'i') {
        e.preventDefault();
        setArmed((prev) => !prev);
        setMeasureMode(false);
        return;
      }

      if (e.key === 'Escape') {
        if (manualText) {
          setManualText('');
        } else if (measureMode) {
          setMeasureMode(false);
          setTargetElB(null);
        } else if (selectedEl || armed || shiftHeld) {
          clearSelection();
          setShiftHeld(false);
        }
        return;
      }

      if (typing) {
        if (shiftHeld) setShiftHeld(false);
        return;
      }

      if (e.key === 'Shift') {
        setShiftHeld(true);
        return;
      }

      if (selectedEl && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
        e.preventDefault();
        if (e.key === 'ArrowUp' && selectedEl.parentElement && selectedEl.parentElement !== document.body) {
          selectAndCopy(selectedEl.parentElement);
        } else if (e.key === 'ArrowDown' && selectedEl.firstElementChild) {
          selectAndCopy(selectedEl.firstElementChild);
        }
      }
    };

    const onKeyUp = (e) => {
      if (e.key === 'Shift') {
        setShiftHeld(false);
        if (!armed && !measureMode) setHoverEl(null);
      }
    };

    const onBlur = () => {
      setShiftHeld(false);
      setHoverEl(null);
    };

    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('keyup', onKeyUp, true);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('keyup', onKeyUp, true);
      window.removeEventListener('blur', onBlur);
    };
  }, [armed, clearSelection, manualText, measureMode, selectAndCopy, selectedEl, shiftHeld]);

  // Mobile long-press gesture (never copies inside timer — copies on touchend for iOS Safari!)
  useEffect(() => {
    const cancelTimer = () => {
      clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    };

    const onTouchStart = (e) => {
      if (armed || measureMode || e.touches.length !== 1) return;
      const t = e.touches[0];
      const target = e.target;
      if (target?.closest?.('[data-dev-inspector="true"]') || isTypingTarget(target)) return;

      touchStartRef.current = { x: t.clientX, y: t.clientY };
      cancelTimer();
      longPressTimerRef.current = setTimeout(() => {
        longPressTimerRef.current = null;
        const el = getElementUnderPoint(t.clientX, t.clientY);
        if (!el) return;
        haptic.medium?.();
        pendingCopyElRef.current = el;
        setLongPressArmed(true);
        setHoverEl(el);
      }, LONG_PRESS_MS);
    };

    const onTouchMove = (e) => {
      if (!touchStartRef.current || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = Math.abs(t.clientX - touchStartRef.current.x);
      const dy = Math.abs(t.clientY - touchStartRef.current.y);
      if (!longPressArmed && (dx > MOVE_CANCEL_PX || dy > MOVE_CANCEL_PX)) {
        cancelTimer();
        touchStartRef.current = null;
        return;
      }
      if (longPressArmed) {
        const el = getElementUnderPoint(t.clientX, t.clientY);
        if (el) {
          pendingCopyElRef.current = el;
          setHoverEl(el);
        }
      }
    };

    const finishTouch = () => {
      cancelTimer();
      touchStartRef.current = null;
      if (longPressArmed && pendingCopyElRef.current) {
        const el = pendingCopyElRef.current;
        pendingCopyElRef.current = null;
        setLongPressArmed(false);
        // Runs directly inside touchend user gesture so iOS Safari allows clipboard writes
        selectAndCopy(el, { shouldCopy: true });
      }
    };

    document.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
    document.addEventListener('touchmove', onTouchMove, { passive: true, capture: true });
    document.addEventListener('touchend', finishTouch, { capture: true });
    document.addEventListener('touchcancel', finishTouch, { capture: true });
    return () => {
      cancelTimer();
      document.removeEventListener('touchstart', onTouchStart, { capture: true });
      document.removeEventListener('touchmove', onTouchMove, { capture: true });
      document.removeEventListener('touchend', finishTouch, { capture: true });
      document.removeEventListener('touchcancel', finishTouch, { capture: true });
    };
  }, [armed, longPressArmed, measureMode, selectAndCopy]);

  useEffect(() => () => {
    clearTimeout(longPressTimerRef.current);
    clearTimeout(flashTimerRef.current);
    clearTimeout(copiedTimerRef.current);
  }, []);

  const shieldActive = shiftHeld || armed || longPressArmed || measureMode;

  const handleShieldMove = (e) => {
    const x = e.clientX ?? e.touches?.[0]?.clientX;
    const y = e.clientY ?? e.touches?.[0]?.clientY;
    if (typeof x !== 'number' || typeof y !== 'number') return;
    const el = getElementUnderPoint(x, y);
    if (!el) return;
    if (measureMode && selectedEl) {
      setTargetElB(el === selectedEl ? null : el);
    } else {
      setHoverEl(el);
    }
  };

  const handleShieldClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    const el = getElementUnderPoint(e.clientX, e.clientY);
    if (!el) return;
    if (measureMode && selectedEl && el !== selectedEl) {
      setTargetElB(el);
      setMeasureMode(false);
      void copyPayload(selectedEl, { targetB: el });
      return;
    }
    setArmed(false);
    selectAndCopy(el, { shouldCopy: true });
  };

  const stopBubble = (e) => {
    e.stopPropagation();
  };

  const activeSpec = useMemo(
    () => (selectedEl && selectedEl.isConnected ? inspectElement(selectedEl) : null),
    [selectedEl]
  );

  const measurement = useMemo(
    () => (selectedEl && targetElB && selectedEl.isConnected && targetElB.isConnected
      ? measureBetween(selectedEl, targetElB)
      : null),
    [selectedEl, targetElB]
  );

  const handleCycleFormat = () => {
    const next = FORMATS[(FORMATS.indexOf(format) + 1) % FORMATS.length];
    setFormat(next);
    if (selectedEl) void copyPayload(selectedEl, { format: next });
  };

  const handlePillPointerDown = (e) => {
    e.stopPropagation();
    dragStartRef.current = { x: e.clientX };
    didDragRef.current = false;
  };

  const handlePillPointerUp = (e) => {
    e.stopPropagation();
    if (dragStartRef.current && Math.abs(e.clientX - dragStartRef.current.x) > 40) {
      didDragRef.current = true;
      setPillSide(e.clientX < window.innerWidth / 2 ? 'left' : 'right');
    }
    dragStartRef.current = null;
  };

  const handlePillClick = (e) => {
    e.stopPropagation();
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    setArmed((prev) => {
      const next = !prev;
      if (next) setMeasureMode(false);
      return next;
    });
  };

  if (typeof document === 'undefined') return null;

  const shownEl = measureMode ? selectedEl : (hoverEl || selectedEl);

  return createPortal(
    <div className="di-root" data-dev-inspector="true">
      {/* Transparent capture shield blocks all pointer/touch/click leakage when inspecting */}
      {shieldActive && (
        <div
          className="di-shield"
          data-dev-inspector="true"
          onPointerMove={handleShieldMove}
          onPointerDown={stopBubble}
          onMouseDown={stopBubble}
          onTouchStart={stopBubble}
          onClick={handleShieldClick}
        />
      )}

      {/* 4-layer box-model highlight & parent gap guides */}
      {shownEl && <OverlayBox el={shownEl} flash={borderFlash} />}

      {/* Two-element spacing lines */}
      {measurement && <MeasureOverlay measurement={measurement} />}

      {/* Floating Inspect Pill */}
      {!selectedEl && (
        <div
          className={`di-pill-wrap is-${pillSide}`}
          data-dev-inspector="true"
          onPointerDown={stopBubble}
          onMouseDown={stopBubble}
          onTouchStart={stopBubble}
        >
          <button
            type="button"
            className={`di-pill${shieldActive ? ' is-armed' : ''}`}
            data-dev-inspector="true"
            aria-pressed={armed}
            aria-label={armed ? 'Exit inspect mode' : 'Enter inspect mode'}
            onPointerDown={handlePillPointerDown}
            onPointerUp={handlePillPointerUp}
            onClick={handlePillClick}
          >
            <span className={`di-dot${shieldActive ? ' is-live' : ''}`} aria-hidden="true" />
            <Crosshair size={14} aria-hidden="true" />
            <span>{longPressArmed ? 'Release to copy' : armed ? 'Tap element…' : shiftHeld ? 'Click to copy' : 'Inspect'}</span>
          </button>
          <button
            type="button"
            className="di-pill-off"
            data-dev-inspector="true"
            aria-label="Turn off Dev Mode"
            title="Turn off Dev Mode"
            onClick={(e) => {
              e.stopPropagation();
              clearSelection();
              setDevMode(false);
            }}
          >
            <X size={13} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Selected Element Bottom Inspector Bar */}
      {selectedEl && activeSpec && (
        <div
          className="di-bar"
          data-dev-inspector="true"
          role="region"
          aria-label="Dev element inspector"
          onPointerDown={stopBubble}
          onMouseDown={stopBubble}
          onTouchStart={stopBubble}
          onClick={stopBubble}
        >
          <div className="di-bar-top">
            <div className="di-bar-meta">
              <span className="di-bar-tag">{activeSpec.shortLabel}</span>
              <span className="di-bar-size">
                {measurement
                  ? `ΔX ${measurement.hGap}px · ΔY ${measurement.vGap}px`
                  : `${activeSpec.size.w}×${activeSpec.size.h}px`}
              </span>
              {activeSpec.source && (
                <span className="di-bar-src">{activeSpec.source.file}</span>
              )}
            </div>

            <div className="di-bar-actions">
              <button
                type="button"
                className="di-btn"
                title="Select parent element (↑)"
                aria-label="Select parent element"
                onClick={() => {
                  if (selectedEl.parentElement && selectedEl.parentElement !== document.body) {
                    selectAndCopy(selectedEl.parentElement);
                  }
                }}
              >
                <ArrowUp size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="di-btn"
                title="Select first child element (↓)"
                aria-label="Select first child element"
                disabled={!selectedEl.firstElementChild}
                onClick={() => {
                  if (selectedEl.firstElementChild) selectAndCopy(selectedEl.firstElementChild);
                }}
              >
                <ArrowDown size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={`di-btn${measureMode ? ' is-active' : ''}`}
                title="Measure gap to another element"
                aria-label="Measure gap to another element"
                aria-pressed={measureMode}
                onClick={() => {
                  setMeasureMode((m) => !m);
                  setTargetElB(null);
                }}
              >
                <Ruler size={14} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="di-btn di-btn-mode"
                title="Switch output format"
                onClick={handleCycleFormat}
              >
                {format}
              </button>
              <button
                type="button"
                className={`di-btn di-btn-copy${copiedFlash ? ' is-ok' : ''}`}
                aria-label="Copy spec for AI"
                onClick={() => void copyPayload(selectedEl)}
              >
                {copiedFlash ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                <span>{copiedFlash ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                className="di-btn"
                aria-label="Close inspector bar"
                onClick={clearSelection}
              >
                <X size={14} aria-hidden="true" />
              </button>
            </div>
          </div>

          <form
            className="di-bar-form"
            onSubmit={(e) => {
              e.preventDefault();
              void copyPayload(selectedEl);
            }}
          >
            <input
              type="text"
              className="di-change-input"
              placeholder={measureMode ? 'Tap or click a second element to measure gap…' : 'What should change? (Enter copies both)'}
              value={changeText}
              onChange={(e) => setChangeText(e.target.value)}
              aria-label="What should change"
              data-dev-inspector="true"
            />
          </form>
        </div>
      )}

      {/* Fallback manual copy sheet if clipboard API & execCommand are both blocked */}
      {manualText && (
        <div
          className="di-fallback"
          data-dev-inspector="true"
          onPointerDown={stopBubble}
          onMouseDown={stopBubble}
          onTouchStart={stopBubble}
          onClick={stopBubble}
        >
          <div className="di-fallback-card" role="dialog" aria-label="Manual copy inspector spec">
            <div className="di-fallback-head">
              <strong>Select &amp; Copy Spec</strong>
              <button type="button" className="di-btn" aria-label="Close copy box" onClick={() => setManualText('')}>
                <X size={14} aria-hidden="true" />
              </button>
            </div>
            <textarea
              readOnly
              value={manualText}
              autoFocus
              onFocus={(e) => e.target.select()}
              className="di-fallback-ta"
              data-dev-inspector="true"
            />
          </div>
        </div>
      )}
    </div>,
    document.body
  );
}
