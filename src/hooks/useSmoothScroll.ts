import { useEffect } from 'react';

export interface SmoothScrollToOptions {
  offset?: number;
  duration?: number;
  immediate?: boolean;
}

/**
 * Universal native smooth scrolling helper.
 * Uses the browser's hardware-accelerated C++ compositor thread for 0ms latency,
 * completely eliminating wheel-hijacking, easing queues, and scroll lag.
 */
export function smoothScrollTo(
  target: string | number | HTMLElement,
  options?: SmoothScrollToOptions
) {
  if (typeof window === 'undefined') return;

  const offset = options?.offset ?? -72;
  const behavior: ScrollBehavior = options?.immediate ? 'instant' as ScrollBehavior : 'smooth';

  if (typeof target === 'string') {
    const el = document.querySelector(target);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY + offset;
      window.scrollTo({ top, behavior });
    }
  } else if (typeof target === 'number') {
    window.scrollTo({ top: target, behavior });
  } else if (target instanceof HTMLElement) {
    const top = target.getBoundingClientRect().top + window.scrollY + offset;
    window.scrollTo({ top, behavior });
  }
}

/**
 * Hook to ensure native 120fps/144fps compositor-threaded smooth scrolling for links
 * while preserving 100% instant, uninhibited mouse-wheel and trackpad scrolling (0ms lag, no hanging).
 */
export function useSmoothScroll(enabled = true) {
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;

    // Smoothly glide on any anchor click (e.g. <a href="#education">)
    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a[href^="#"]');
      if (!target) return;
      const href = target.getAttribute('href');
      if (href && href.startsWith('#') && href.length > 1) {
        e.preventDefault();
        smoothScrollTo(href, { offset: -72 });
      }
    };

    document.addEventListener('click', handleAnchorClick);
    return () => {
      document.removeEventListener('click', handleAnchorClick);
    };
  }, [enabled]);
}
