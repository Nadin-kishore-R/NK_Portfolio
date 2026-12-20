import React from 'react';

interface ChipProps {
  label: string;
  color?: 'ocean' | 'seafoam' | 'sand' | 'default';
  onRemove?: () => void;
  index?: number;
}

const colorStyles: Record<string, string> = {
  ocean:
    'bg-emerald-50/90 text-emerald-950 border-emerald-300 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700/60',
  seafoam:
    'bg-teal-50/90 text-teal-950 border-teal-300 hover:bg-teal-100 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-700/60',
  sand:
    'bg-sky-50/90 text-sky-950 border-sky-300 hover:bg-sky-100 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-700/60',
  default:
    'bg-slate-50/90 text-slate-900 border-slate-300 hover:bg-slate-100 dark:bg-slate-800/80 dark:text-slate-100 dark:border-slate-600',
};

export function Chip({ label, color = 'default', onRemove }: ChipProps) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-sm font-semibold border shadow-xs transition-transform duration-150 hover:-translate-y-0.5 select-none',
        colorStyles[color] ?? colorStyles.default,
      ].join(' ')}
    >
      {label}
      {onRemove && (
        <button
          onClick={onRemove}
          className="ml-1 text-current opacity-60 hover:opacity-100 transition-opacity leading-none text-base font-bold"
          aria-label={`Remove ${label}`}
        >
          ×
        </button>
      )}
    </span>
  );
}
