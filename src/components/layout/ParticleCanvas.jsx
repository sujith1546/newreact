import { useEffect, useRef, useState } from 'react';
import { useTheme } from '../../context/ThemeContext';
import useDeviceTier from '../../hooks/useDeviceTier';

export default function ParticleCanvas() {
  const canvasRef = useRef(null);
  const { theme } = useTheme();
  const tier = useDeviceTier();
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 900 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth <= 900);
    window.addEventListener('resize', onResize, { passive: true });
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (isMobile || tier === 'low') return undefined;
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    let particles = [];
    let animationId = null;
    let isScrolling = false;
    let isPageHidden = typeof document !== 'undefined' && document.hidden;
    let scrollTimeout;

    const count = 50;

    function resize() {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize, { passive: true });
    resize();

    const handleScroll = () => {
      isScrolling = true;
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        isScrolling = false;
      }, 150);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    const mainEl = document.querySelector('.main-content');
    if (mainEl) mainEl.addEventListener('scroll', handleScroll, { passive: true });

    class Particle {
      constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.vx = (Math.random() - 0.5) * 0.4;
        this.vy = (Math.random() - 0.5) * 0.4;
        this.size = Math.random() * 2 + 1;
      }
      update() {
        this.x += this.vx;
        this.y += this.vy;
        if (this.x < 0 || this.x > canvas.width) this.vx *= -1;
        if (this.y < 0 || this.y > canvas.height) this.vy *= -1;
      }
      draw(isDark) {
        ctx.fillStyle = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.05)';
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    for (let i = 0; i < count; i++) particles.push(new Particle());

    function animate() {
      if (isPageHidden) {
        animationId = null;
        return;
      }
      if (!isScrolling) {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)';
        ctx.lineWidth = 1;
        for (let i = 0; i < particles.length; i++) {
          particles[i].update();
          particles[i].draw(isDark);
          for (let j = i + 1; j < particles.length; j++) {
            const dx = particles[i].x - particles[j].x;
            const dy = particles[i].y - particles[j].y;
            const dist = Math.sqrt(dx * dx + dy * dy);
            if (dist < 140) {
              ctx.beginPath();
              ctx.moveTo(particles[i].x, particles[i].y);
              ctx.lineTo(particles[j].x, particles[j].y);
              ctx.stroke();
            }
          }
        }
      }
      animationId = requestAnimationFrame(animate);
    }

    const handleVisibility = () => {
      isPageHidden = document.hidden;
      if (!isPageHidden && !animationId) {
        animationId = requestAnimationFrame(animate);
      } else if (isPageHidden && animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    if (!isPageHidden) animate();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('visibilitychange', handleVisibility);
      if (mainEl) mainEl.removeEventListener('scroll', handleScroll);
      clearTimeout(scrollTimeout);
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [isMobile, tier]);

  if (isMobile || tier === 'low') return null;

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: 'fixed',
        top: 0, left: 0,
        width: '100%', height: '100%',
        zIndex: -1,
        pointerEvents: 'none',
        willChange: 'transform',
        transform: 'translateZ(0)',
      }}
    />
  );
}
