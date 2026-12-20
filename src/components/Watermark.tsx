import React from 'react';

/**
 * Watermark — large stylised "NK" fixed at the exact center of the viewport.
 * position: fixed, non-interactive, non-selectable, low-but-visible opacity.
 * Uses a decorative serif/display style with gradient fill for premium look.
 */
export function Watermark() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 flex items-center justify-center no-select"
      style={{ userSelect: 'none' }}
    >
      <span
        className="no-select"
        style={{
          fontSize: 'clamp(180px, 32vw, 360px)',
          opacity: 0.09,
          letterSpacing: '-0.04em',
          lineHeight: 1,
          fontFamily: '"Outfit", "Georgia", serif',
          fontWeight: 900,
          fontStyle: 'italic',
          pointerEvents: 'none',
          background: 'linear-gradient(135deg, #0ea5e9 0%, #14b8a6 50%, #38bdf8 100%)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
          filter: 'blur(0.5px)',
          textShadow: 'none',
          transform: 'rotate(-8deg)',
        }}
      >
        NK
      </span>
    </div>
  );
}
