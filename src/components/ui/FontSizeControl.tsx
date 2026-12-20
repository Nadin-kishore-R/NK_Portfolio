import React from 'react';
import { motion } from 'framer-motion';
import { MdTextDecrease, MdTextIncrease, MdRefresh } from 'react-icons/md';
import { useContentStore } from '../../store';

interface FontSizeControlProps {
  elementId: string;
  defaultSize?: number;
  min?: number;
  max?: number;
  step?: number;
  className?: string;
}

export function FontSizeControl({
  elementId,
  defaultSize = 16,
  min = 10,
  max = 72,
  step = 2,
  className = '',
}: FontSizeControlProps) {
  const fontSizes = useContentStore((s) => s.fontSizes);
  const setFontSize = useContentStore((s) => s.setFontSize);

  const currentSize = fontSizes[elementId] ?? defaultSize;
  const isAtDefault = currentSize === defaultSize;

  return (
    <div
      className={[
        'inline-flex items-center gap-1.5 glass border border-white/40 rounded-xl px-2.5 py-1.5 shadow-lg',
        className,
      ].join(' ')}
      style={{ backdropFilter: 'blur(12px)' }}
    >
      {/* Decrease — always visible and clearly tappable */}
      <motion.button
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.85 }}
        onClick={() => setFontSize(elementId, Math.max(min, currentSize - step))}
        disabled={currentSize <= min}
        className="w-6 h-6 flex items-center justify-center rounded-lg text-ocean-700 hover:text-white hover:bg-sky-500 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
        aria-label="Decrease font size"
        title="Decrease font size"
      >
        <MdTextDecrease size={15} />
      </motion.button>

      {/* Current size display */}
      <span className="text-xs font-bold font-mono text-ocean-800 min-w-[2.2rem] text-center select-none">
        {currentSize}px
      </span>

      {/* Increase — always visible and clearly tappable */}
      <motion.button
        whileHover={{ scale: 1.15 }}
        whileTap={{ scale: 0.85 }}
        onClick={() => setFontSize(elementId, Math.min(max, currentSize + step))}
        disabled={currentSize >= max}
        className="w-6 h-6 flex items-center justify-center rounded-lg text-ocean-700 hover:text-white hover:bg-sky-500 disabled:opacity-25 disabled:cursor-not-allowed transition-all"
        aria-label="Increase font size"
        title="Increase font size"
      >
        <MdTextIncrease size={15} />
      </motion.button>

      {/* Reset to default */}
      {!isAtDefault && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.8 }}
          whileHover={{ scale: 1.15 }}
          whileTap={{ scale: 0.85 }}
          onClick={() => setFontSize(elementId, defaultSize)}
          className="w-6 h-6 flex items-center justify-center rounded-lg text-ocean-500 hover:text-white hover:bg-teal-500 transition-all"
          aria-label="Reset font size to default"
          title="Reset to default"
        >
          <MdRefresh size={13} />
        </motion.button>
      )}
    </div>
  );
}
