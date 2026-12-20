import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useThemeStore, LIGHT_BG, DARK_BG } from '../store';

/**
 * AmbientBackground — fixed full-viewport background that switches between
 * the evergreen mountains scene (light mode) and a calm, tranquil normal space view (dark mode).
 * Uses CSS `position: fixed` so it never repaints on scroll.
 * Zero CPU/GPU loop overhead — no continuous DOM animations.
 */
export function AmbientBackground() {
  const mode = useThemeStore((s) => s.mode);
  const isDark = mode === 'dark';

  const bgUrl = isDark ? DARK_BG : LIGHT_BG;

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
      {/* Background image — smooth crossfade on theme change */}
      <AnimatePresence mode="wait">
        <motion.div
          key={bgUrl}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5, ease: 'easeInOut' }}
          className="absolute inset-0"
          style={{
            backgroundImage: `url(${bgUrl})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center',
            backgroundRepeat: 'no-repeat',
            transform: 'translateZ(0)',
          }}
        />
      </AnimatePresence>

      {/* Atmospheric overlay — gives depth while keeping text high-contrast */}
      <div
        className="absolute inset-0 transition-all duration-500"
        style={{
          background: isDark
            ? 'linear-gradient(180deg, rgba(3,7,18,0.72) 0%, rgba(6,11,25,0.60) 50%, rgba(3,7,18,0.78) 100%)'
            : 'linear-gradient(180deg, rgba(15,35,15,0.28) 0%, rgba(20,45,20,0.18) 50%, rgba(15,35,15,0.30) 100%)',
        }}
      />

      {/* Subtle depth vignette at top and bottom */}
      <div
        className="absolute inset-x-0 top-0 h-28 pointer-events-none"
        style={{
          background: isDark
            ? 'linear-gradient(to bottom, rgba(2,6,15,0.75), transparent)'
            : 'linear-gradient(to bottom, rgba(6,20,10,0.40), transparent)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-40 pointer-events-none"
        style={{
          background: isDark
            ? 'linear-gradient(to top, rgba(2,6,15,0.85), transparent)'
            : 'linear-gradient(to top, rgba(6,20,10,0.45), transparent)',
        }}
      />
    </div>
  );
}
