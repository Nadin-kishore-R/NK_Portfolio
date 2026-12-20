import React from 'react';
import { motion } from 'framer-motion';
import { useContentStore } from '../store';

interface LogoAnimatedProps {
  onLogoClick?: () => void;
  size?: 'sm' | 'md';
}

/**
 * LogoAnimated — "NK" badge with rotating gradient ring + pulsing glow.
 * The animation wrapper is decoupled from the image source so swapping
 * the logo image in Edit Mode never breaks the ring/glow animation.
 */
export function LogoAnimated({ onLogoClick, size = 'md' }: LogoAnimatedProps) {
  const logoConfig = useContentStore((s) => s.content.logo);
  const dim = size === 'md' ? 52 : 42;        // outer badge size
  const innerDim = size === 'md' ? 44 : 35;   // logo image container
  const textSize = size === 'md' ? 'text-base' : 'text-sm';

  return (
    <motion.div
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.90 }}
      transition={{ type: 'spring', stiffness: 500, damping: 20 }}
      className="flex items-center gap-2.5 cursor-pointer select-none active:opacity-85"
      onClick={onLogoClick}
      role="button"
      aria-label="NK Portfolio logo"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && onLogoClick?.()}
    >
      {/* Animated ring + logo mark */}
      <div className="relative flex-shrink-0 pointer-events-none" style={{ width: dim, height: dim }}>
        {/* Rotating conic gradient ring */}
        <div
          className="absolute inset-0 rounded-full"
          style={{
            background: 'conic-gradient(from 0deg, #38bdf8, #14b8a6, #7dd3fc, #5eead4, #38bdf8)',
            padding: 2,
            borderRadius: '50%',
            animation: 'spin 8s linear infinite',
            willChange: 'transform',
            transform: 'translateZ(0)',
          }}
        >
          <div
            style={{
              width: '100%',
              height: '100%',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #0c4a6e, #075985)',
            }}
          />
        </div>

        {/* Soft outer glow — kept BEHIND logo via z-index so it never blurs the image */}
        <motion.div
          animate={{ opacity: [0.3, 0.7, 0.3] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0 rounded-full"
          style={{
            background: 'radial-gradient(circle, rgba(56,189,248,0.35), transparent 70%)',
            filter: 'blur(6px)',
            zIndex: 0,  // behind the logo
          }}
        />

        {/* Inner logo — z-index: 1 so it sits above the blurred glow layer */}
        <div
          className="absolute rounded-full overflow-hidden flex items-center justify-center"
          style={{
            top: '50%',
            left: '50%',
            width: innerDim,
            height: innerDim,
            transform: 'translate(-50%, -50%)',
            background: logoConfig.imageUrl ? 'transparent' : 'linear-gradient(135deg, #075985, #0e7490)',
            zIndex: 1,
          }}
        >
          {logoConfig.imageUrl ? (
            <img
              src={logoConfig.imageUrl}
              alt="NK Logo"
              className="w-full h-full"
              style={{
                objectFit: 'cover',
                imageRendering: 'auto',
                borderRadius: '50%',
                filter: 'none',
              }}
            />
          ) : (
            <span
              className="font-display font-bold text-white select-none"
              style={{
                fontFamily: 'Outfit, sans-serif',
                fontSize: size === 'md' ? 16 : 12,
                textShadow: '0 0 12px rgba(56,189,248,0.7)',
              }}
            >
              NK
            </span>
          )}
        </div>
      </div>

      {/* No text — logo badge only */}
    </motion.div>
  );
}
