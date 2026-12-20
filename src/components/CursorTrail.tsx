import React, { useEffect, useRef } from 'react';
import { useLoadStore } from '../store';

/**
 * CursorTrail — Smooth cursor follower with a twinkling star & sparkle trail.
 * - Spawns 4-pointed twinkling stars and stardust particles on mouse move.
 * - Particles twinkle (oscillating scale & luminosity) as they float and fade.
 * - Smooth lerped glowing cursor dot at the pointer tip.
 * - Fully stops when idle (0% CPU/battery usage when not moving).
 * - Zero pointer event interference (pointer-events: none).
 * - Automatically disabled on touch-only devices.
 */

interface TwinkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  baseSize: number;
  alpha: number;
  decay: number;
  rotation: number;
  rotationSpeed: number;
  twinklePhase: number;
  twinkleSpeed: number;
  color: string;
  isStar: boolean;
}

// Starlight palette: luminous celestial whites, cyan-blues, emerald, and warm starlight gold
const SPARKLE_COLORS = [
  'rgba(255, 255, 255, ',
  'rgba(125, 211, 252, ',  // sky-300
  'rgba(56, 189, 248, ',   // sky-400
  'rgba(52, 211, 153, ',   // emerald-400
  'rgba(94, 234, 212, ',   // teal-300
  'rgba(254, 240, 138, ',  // yellow-200 / starlight
];

const isTouchOnly = () =>
  typeof window !== 'undefined' &&
  window.matchMedia('(hover: none) and (pointer: coarse)').matches;

/** Draw a crisp 4-pointed twinkling star */
function drawStar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerRadius: number,
  innerRadius: number,
  rotation: number
) {
  let rot = (Math.PI / 2) * 3 + rotation;
  const step = Math.PI / spikes;

  ctx.beginPath();
  ctx.moveTo(cx, cy - outerRadius);

  for (let i = 0; i < spikes; i++) {
    let x = cx + Math.cos(rot) * outerRadius;
    let y = cy + Math.sin(rot) * outerRadius;
    ctx.lineTo(x, y);
    rot += step;

    x = cx + Math.cos(rot) * innerRadius;
    y = cy + Math.sin(rot) * innerRadius;
    ctx.lineTo(x, y);
    rot += step;
  }
  ctx.lineTo(cx, cy - outerRadius);
  ctx.closePath();
  ctx.fill();
}

export function CursorTrail() {
  const isLoaded = useLoadStore((s) => s.isLoaded);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const particles = useRef<TwinkleParticle[]>([]);
  const mousePos = useRef({ x: -100, y: -100 });
  const cursorFollower = useRef({ x: -100, y: -100 });
  const lastSpawnPos = useRef({ x: 0, y: 0 });
  const rafId = useRef<number>(0);
  const isRunning = useRef(false);
  const isHovered = useRef(false);
  const isScrolling = useRef(false);

  useEffect(() => {
    if (!isLoaded || isTouchOnly()) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize, { passive: true });

    const startLoop = () => {
      if (isRunning.current) return;
      isRunning.current = true;
      rafId.current = requestAnimationFrame(animate);
    };

    const animate = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // 1. Smooth cursor follower dot lerp
      cursorFollower.current.x += (mousePos.current.x - cursorFollower.current.x) * 0.35;
      cursorFollower.current.y += (mousePos.current.y - cursorFollower.current.y) * 0.35;

      const fx = cursorFollower.current.x;
      const fy = cursorFollower.current.y;

      // Draw cursor follower glow halo
      if (isHovered.current && fx > 0 && fy > 0) {
        // Outer soft glow
        const gradient = ctx.createRadialGradient(fx, fy, 0, fx, fy, 14);
        gradient.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
        gradient.addColorStop(0.5, 'rgba(52, 211, 153, 0.20)');
        gradient.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(fx, fy, 14, 0, Math.PI * 2);
        ctx.fill();

        // Core twinkling dot
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        ctx.arc(fx, fy, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // 2. Render & update twinkling particles
      particles.current = particles.current.filter((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.alpha -= p.decay;
        p.rotation += p.rotationSpeed;
        p.twinklePhase += p.twinkleSpeed;

        if (p.alpha <= 0.02) return false;

        // Twinkle effect: oscillation of size & opacity
        const twinkleFactor = 0.7 + 0.3 * Math.sin(p.twinklePhase);
        const currentSize = p.baseSize * twinkleFactor;
        const currentAlpha = Math.max(0, p.alpha * twinkleFactor);

        ctx.fillStyle = `${p.color}${currentAlpha})`;

        if (p.isStar) {
          // 4-pointed star
          drawStar(ctx, p.x, p.y, 4, currentSize, currentSize * 0.32, p.rotation);
        } else {
          // Sparkle circular stardust
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.8, currentSize * 0.5), 0, Math.PI * 2);
          ctx.fill();
        }

        return true;
      });

      // Continue loop if particles still alive or cursor still moving
      const distToTarget = Math.hypot(
        mousePos.current.x - cursorFollower.current.x,
        mousePos.current.y - cursorFollower.current.y
      );

      if (particles.current.length > 0 || distToTarget > 0.5) {
        rafId.current = requestAnimationFrame(animate);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        isRunning.current = false;
      }
    };

    const onMouseMove = (e: MouseEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      isHovered.current = true;

      // Do not spawn particles during active scroll to preserve 120fps compositor throughput
      if (isScrolling.current) return;

      const dx = e.clientX - lastSpawnPos.current.x;
      const dy = e.clientY - lastSpawnPos.current.y;
      const dist = Math.hypot(dx, dy);

      // Spawn twinkling sparkles when moving
      if (dist > 8) {
        lastSpawnPos.current = { x: e.clientX, y: e.clientY };

        const color = SPARKLE_COLORS[Math.floor(Math.random() * SPARKLE_COLORS.length)];
        const isStar = Math.random() > 0.35; // 65% are twinkling 4-point stars

        particles.current.push({
          x: e.clientX + (Math.random() - 0.5) * 6,
          y: e.clientY + (Math.random() - 0.5) * 6,
          vx: (Math.random() - 0.5) * 0.8,
          vy: (Math.random() - 0.5) * 0.8 - 0.3, // slight upward float
          size: isStar ? 4 + Math.random() * 4 : 2 + Math.random() * 2,
          baseSize: isStar ? 4 + Math.random() * 4 : 2 + Math.random() * 2,
          alpha: 0.85 + Math.random() * 0.15,
          decay: 0.018 + Math.random() * 0.015,
          rotation: Math.random() * Math.PI,
          rotationSpeed: (Math.random() - 0.5) * 0.08,
          twinklePhase: Math.random() * Math.PI * 2,
          twinkleSpeed: 0.15 + Math.random() * 0.2,
          color,
          isStar,
        });

        // Cap to 35 particles max for silky smooth 120fps performance
        if (particles.current.length > 35) {
          particles.current.shift();
        }

        startLoop();
      }
    };

    const onMouseLeave = () => {
      isHovered.current = false;
    };

    let scrollTimer: ReturnType<typeof setTimeout>;
    const onScroll = () => {
      isScrolling.current = true;
      // Immediately suspend RAF loop and clear canvas while scrolling
      // to dedicate 100% GPU/CPU budget to browser scroll compositor
      if (isRunning.current) {
        cancelAnimationFrame(rafId.current);
        isRunning.current = false;
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => {
        isScrolling.current = false;
      }, 100);
    };

    window.addEventListener('mousemove', onMouseMove, { passive: true });
    document.addEventListener('mouseleave', onMouseLeave, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      isRunning.current = false;
      cancelAnimationFrame(rafId.current);
      clearTimeout(scrollTimer);
      window.removeEventListener('mousemove', onMouseMove);
      document.removeEventListener('mouseleave', onMouseLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
    };
  }, [isLoaded]);

  if (isTouchOnly() || !isLoaded) return null;

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none z-[9999]"
      style={{ transform: 'translateZ(0)' }}
      aria-hidden="true"
    />
  );
}
