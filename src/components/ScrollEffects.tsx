import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { smoothScrollTo } from '../hooks/useSmoothScroll';
import { useThemeStore } from '../store';
import { MdArrowUpward } from 'react-icons/md';

export function ScrollEffects() {
  const isDark = useThemeStore((s) => s.mode === 'dark');
  const [showBackToTop, setShowBackToTop] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);
  const backToTopVisibleRef = useRef(false);

  useEffect(() => {
    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        requestAnimationFrame(() => {
          const totalHeight =
            document.documentElement.scrollHeight - window.innerHeight;
          const progress =
            totalHeight > 0
              ? Math.min(1, Math.max(0, window.scrollY / totalHeight))
              : 0;

          // Directly update GPU transform without triggering React re-renders
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${progress})`;
          }

          // Only trigger React state change when crossing the visibility threshold
          const shouldShow = window.scrollY > 350;
          if (backToTopVisibleRef.current !== shouldShow) {
            backToTopVisibleRef.current = shouldShow;
            setShowBackToTop(shouldShow);
          }

          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();

    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  return (
    <>
      {/* ── Top Scroll Progress Bar (Direct GPU scaleX, 0ms React overhead) ── */}
      <div
        className="fixed top-0 left-0 right-0 h-[3px] z-50 pointer-events-none"
        aria-hidden="true"
      >
        <div
          ref={progressBarRef}
          className="h-full w-full origin-left"
          style={{
            transform: 'scaleX(0)',
            willChange: 'transform',
            background: isDark
              ? 'linear-gradient(90deg, #38bdf8 0%, #818cf8 60%, #c084fc 100%)'
              : 'linear-gradient(90deg, #10b981 0%, #06b6d4 50%, #3b82f6 100%)',
            boxShadow: isDark
              ? '0 0 12px rgba(56,189,248,0.7), 0 0 24px rgba(129,140,248,0.5)'
              : '0 0 10px rgba(16,185,129,0.7), 0 0 20px rgba(6,182,212,0.4)',
          }}
        />
      </div>

      {/* ── Floating Back to Top Button ── */}
      <AnimatePresence>
        {showBackToTop && (
          <motion.button
            initial={{ opacity: 0, scale: 0.7, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.7, y: 16 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            whileHover={{ scale: 1.1, translateY: -3 }}
            whileTap={{ scale: 0.95 }}
            onClick={() => smoothScrollTo(0)}
            title="Scroll smoothly back to top"
            aria-label="Scroll smoothly back to top"
            className="fixed bottom-6 right-6 z-40 p-3 rounded-full shadow-2xl flex items-center justify-center cursor-pointer transition-colors duration-300 border"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(15,23,42,0.92), rgba(30,41,59,0.92))'
                : 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(240,253,244,0.95))',
              borderColor: isDark ? 'rgba(56,189,248,0.35)' : 'rgba(16,185,129,0.35)',
              color: isDark ? '#38bdf8' : '#059669',
              boxShadow: isDark
                ? '0 8px 32px rgba(3,7,18,0.6), 0 0 20px rgba(56,189,248,0.2)'
                : '0 8px 32px rgba(6,78,59,0.18), 0 0 16px rgba(16,185,129,0.18)',
              transform: 'translateZ(0)',
            }}
          >
            <MdArrowUpward size={20} />
          </motion.button>
        )}
      </AnimatePresence>
    </>
  );
}
