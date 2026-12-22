import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';

function parseColorToRgb(input, fallback = 'rgb(59, 130, 246)') {
  if (typeof window === 'undefined' || !input) return fallback;
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return fallback;
  ctx.fillStyle = input;
  ctx.fillRect(0, 0, 1, 1);
  const data = ctx.getImageData(0, 0, 1, 1).data;
  return `rgb(${data[0]}, ${data[1]}, ${data[2]})`;
}

function pickCellOpacity(col, row, phase, maxOpacity) {
  const wave = 0.5 + 0.5 * Math.sin(col * 0.24 + row * 0.2 - phase);
  const highlightProb = 0.08 + wave * 0.16;
  if (Math.random() < highlightProb) {
    return maxOpacity * (0.72 + wave * 0.28);
  }
  return Math.random() * maxOpacity * (0.28 + wave * 0.25);
}

const FlickeringGrid = forwardRef(function FlickeringGrid(
  {
    squareSize = 4,
    gridGap = 7,
    flickerChance = 0.45,
    color = '#3b82f6',
    secondaryColor = null,
    secondaryRatio = 0.12,
    fps = 30,
    width,
    height,
    className = '',
    maxOpacity = 0.22,
    maskImage,
    WebkitMaskImage,
    paused = false,
    reducedMotion = false,
    scrollRootSelector = '.main-content',
    style,
    ...props
  },
  ref
) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const gridParamsRef = useRef(null);
  const ripplesRef = useRef([]);
  const isInViewRef = useRef(false);
  const isPausedRef = useRef(Boolean(paused));
  const isReducedRef = useRef(Boolean(reducedMotion));
  const syncLoopRef = useRef(null);
  const [canvasSize, setCanvasSize] = useState({ width: 0, height: 0 });
  const [osReduced, setOsReduced] = useState(() =>
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches)
  );

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (event) => setOsReduced(Boolean(event.matches));
    setOsReduced(Boolean(mq.matches));
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  isPausedRef.current = Boolean(paused);
  isReducedRef.current = Boolean(reducedMotion || osReduced);

  useImperativeHandle(
    ref,
    () => ({
      triggerRipple(clientX, clientY) {
        if (isReducedRef.current || isPausedRef.current) return;
        const container = containerRef.current;
        if (!container) return;
        const rect = container.getBoundingClientRect();
        if (rect.width <= 0 || rect.height <= 0) return;
        const nextRipple = {
          x: clientX - rect.left,
          y: clientY - rect.top,
          born: performance.now(),
        };
        const current = ripplesRef.current;
        if (current.length >= 4) current.shift();
        current.push(nextRipple);
        syncLoopRef.current?.();
      },
    }),
    []
  );

  const primaryRgb = useMemo(() => parseColorToRgb(color, 'rgb(59, 130, 246)'), [color]);
  const secondaryRgb = useMemo(
    () => (secondaryColor ? parseColorToRgb(secondaryColor, primaryRgb) : null),
    [secondaryColor, primaryRgb]
  );

  const setupCanvas = useCallback(
    (canvas, w, h, prevGrid) => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(w * dpr));
      canvas.height = Math.max(1, Math.floor(h * dpr));
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;

      const step = squareSize + gridGap;
      const cols = Math.ceil(w / step);
      const rows = Math.ceil(h / step);
      const total = cols * rows;
      const squares = new Float32Array(total);
      const targets = new Float32Array(total);
      const tones = new Uint8Array(total);
      const scale =
        prevGrid && prevGrid.maxOpacity > 0 ? maxOpacity / prevGrid.maxOpacity : 1;

      for (let i = 0; i < cols; i++) {
        const colOffset = i * rows;
        const hasPrevCol = prevGrid && i < prevGrid.cols;
        const prevColOffset = hasPrevCol ? i * prevGrid.rows : 0;

        for (let j = 0; j < rows; j++) {
          const idx = colOffset + j;
          if (hasPrevCol && j < prevGrid.rows) {
            const prevIdx = prevColOffset + j;
            squares[idx] = Math.min(maxOpacity, prevGrid.squares[prevIdx] * scale);
            targets[idx] = Math.min(maxOpacity, prevGrid.targets[prevIdx] * scale);
            tones[idx] = secondaryRgb ? prevGrid.tones[prevIdx] : 0;
          } else {
            const val = pickCellOpacity(i, j, 0, maxOpacity);
            squares[idx] = val;
            targets[idx] = val;
            tones[idx] = secondaryRgb && Math.random() < secondaryRatio ? 1 : 0;
          }
        }
      }

      if (prevGrid && !prevGrid.hasSecondary && secondaryRgb) {
        for (let idx = 0; idx < total; idx++) {
          tones[idx] = Math.random() < secondaryRatio ? 1 : 0;
        }
      }

      return {
        cols,
        rows,
        squares,
        targets,
        tones,
        dpr,
        maxOpacity,
        hasSecondary: Boolean(secondaryRgb),
      };
    },
    [squareSize, gridGap, maxOpacity, secondaryRgb, secondaryRatio]
  );

  const updateSquares = useCallback(
    (grid, deltaTime, phase, nowMs) => {
      const { cols, rows, squares, targets } = grid;
      const chance = Math.max(0, flickerChance * deltaTime);
      const step = squareSize + gridGap;
      const half = squareSize * 0.5;
      const ripples = ripplesRef.current;

      // Prune expired touch ripples (> 780ms)
      for (let r = ripples.length - 1; r >= 0; r--) {
        if (nowMs - ripples[r].born > 780) {
          ripples.splice(r, 1);
        }
      }

      const hasRipples = ripples.length > 0;
      const rippleCap = Math.min(0.45, maxOpacity * 1.55);

      for (let i = 0; i < cols; i++) {
        const cx = i * step + half;
        const colOffset = i * rows;

        for (let j = 0; j < rows; j++) {
          const idx = colOffset + j;
          if (chance > 0 && Math.random() < chance) {
            targets[idx] = pickCellOpacity(i, j, phase, maxOpacity);
          }

          let lerpSpeed = 8.5;
          if (hasRipples) {
            const cy = j * step + half;
            for (let r = 0; r < ripples.length; r++) {
              const age = Math.max(0, (nowMs - ripples[r].born) / 1000);
              const radius = age * 240;
              const dist = Math.hypot(cx - ripples[r].x, cy - ripples[r].y);
              const band = Math.abs(dist - radius);
              if (band <= 34) {
                const fade = (1 - age / 0.78) * (1 - band / 34);
                const boost = maxOpacity * 0.65 + (rippleCap - maxOpacity * 0.65) * fade;
                if (boost > targets[idx]) {
                  targets[idx] = boost;
                  lerpSpeed = 16;
                }
              }
            }
          }

          squares[idx] += (targets[idx] - squares[idx]) * Math.min(1, deltaTime * lerpSpeed);
        }
      }
    },
    [flickerChance, maxOpacity, squareSize, gridGap]
  );

  const drawGrid = useCallback(
    (ctx, w, h, grid) => {
      const { cols, rows, squares, tones, dpr } = grid;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      const step = squareSize + gridGap;

      ctx.fillStyle = primaryRgb;
      for (let i = 0; i < cols; i++) {
        const x = i * step;
        const colOffset = i * rows;
        for (let j = 0; j < rows; j++) {
          const idx = colOffset + j;
          if (tones[idx] !== 0) continue;
          const opacity = squares[idx];
          if (opacity <= 0.002) continue;
          ctx.globalAlpha = opacity;
          ctx.fillRect(x, j * step, squareSize, squareSize);
        }
      }

      if (secondaryRgb) {
        ctx.fillStyle = secondaryRgb;
        for (let i = 0; i < cols; i++) {
          const x = i * step;
          const colOffset = i * rows;
          for (let j = 0; j < rows; j++) {
            const idx = colOffset + j;
            if (tones[idx] !== 1) continue;
            const opacity = squares[idx];
            if (opacity <= 0.002) continue;
            ctx.globalAlpha = opacity;
            ctx.fillRect(x, j * step, squareSize, squareSize);
          }
        }
      }

      ctx.globalAlpha = 1;
    },
    [primaryRgb, secondaryRgb, squareSize, gridGap]
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !container || !ctx) return undefined;

    let animationFrameId = null;
    let lastTickTime = 0;
    let phase = 0;
    let renderWidth = 0;
    let renderHeight = 0;
    const minFrameMs = (1000 / Math.max(1, fps)) * 0.92;

    const shouldAnimate = () =>
      Boolean(
        gridParamsRef.current &&
          isInViewRef.current &&
          !isPausedRef.current &&
          !isReducedRef.current &&
          (typeof document === 'undefined' || !document.hidden)
      );

    const renderOnce = () => {
      if (!gridParamsRef.current) return;
      drawGrid(
        ctx,
        renderWidth || container.clientWidth,
        renderHeight || container.clientHeight,
        gridParamsRef.current
      );
    };

    const animate = (time) => {
      animationFrameId = null;
      if (!shouldAnimate()) return;

      if (lastTickTime && time - lastTickTime < minFrameMs) {
        animationFrameId = requestAnimationFrame(animate);
        return;
      }

      const deltaTime = lastTickTime
        ? Math.min((time - lastTickTime) / 1000, 0.1)
        : 1 / Math.max(1, fps);
      lastTickTime = time;
      phase = (phase + deltaTime * 0.85) % (Math.PI * 2);

      updateSquares(gridParamsRef.current, deltaTime, phase, performance.now());
      renderOnce();
      animationFrameId = requestAnimationFrame(animate);
    };

    const startLoop = () => {
      if (!shouldAnimate() || animationFrameId !== null) return;
      lastTickTime = 0;
      animationFrameId = requestAnimationFrame(animate);
    };

    const stopLoop = () => {
      if (animationFrameId !== null) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
      }
    };

    const syncLoop = () => {
      if (shouldAnimate()) startLoop();
      else stopLoop();
    };
    syncLoopRef.current = syncLoop;

    const updateCanvasSize = () => {
      const newWidth = width || container.clientWidth;
      const newHeight = height || container.clientHeight;
      if (newWidth <= 0 || newHeight <= 0) return;
      if (newWidth === renderWidth && newHeight === renderHeight && gridParamsRef.current) {
        renderOnce();
        return;
      }
      renderWidth = newWidth;
      renderHeight = newHeight;
      setCanvasSize((prev) =>
        prev.width === newWidth && prev.height === newHeight
          ? prev
          : { width: newWidth, height: newHeight }
      );
      gridParamsRef.current = setupCanvas(canvas, newWidth, newHeight, gridParamsRef.current);
      renderOnce();
      syncLoop();
    };

    updateCanvasSize();

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateCanvasSize) : null;
    resizeObserver?.observe(container);

    const isMobileDocScroll =
      typeof document !== 'undefined' && document.documentElement?.dataset?.view === 'mobile';
    const scrollRoot =
      !isMobileDocScroll && scrollRootSelector && typeof document !== 'undefined'
        ? document.querySelector(scrollRootSelector)
        : null;

    let intersectionObserver = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        ([entry]) => {
          isInViewRef.current = Boolean(entry?.isIntersecting);
          syncLoop();
        },
        { root: scrollRoot || null, threshold: 0 }
      );
      intersectionObserver.observe(container);
    } else {
      isInViewRef.current = true;
      syncLoop();
    }

    const onVisibilityChange = () => syncLoop();
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', onVisibilityChange);
    }

    return () => {
      syncLoopRef.current = null;
      stopLoop();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', onVisibilityChange);
      }
    };
  }, [setupCanvas, updateSquares, drawGrid, width, height, fps, scrollRootSelector]);

  useEffect(() => {
    syncLoopRef.current?.();
  }, [paused, reducedMotion, osReduced]);

  const resolvedMask = WebkitMaskImage || maskImage;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={className || undefined}
      style={{
        pointerEvents: 'none',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        maskImage: maskImage || resolvedMask,
        WebkitMaskImage: resolvedMask,
        ...style,
      }}
      {...props}
    >
      <canvas
        ref={canvasRef}
        style={{
          display: 'block',
          pointerEvents: 'none',
          width: canvasSize.width ? `${canvasSize.width}px` : '100%',
          height: canvasSize.height ? `${canvasSize.height}px` : '100%',
        }}
      />
    </div>
  );
});

export default FlickeringGrid;
