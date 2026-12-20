import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { LogoAnimated } from './LogoAnimated';
import { useLogoClickTrigger } from '../hooks/useLogoClickTrigger';
import { useThemeStore } from '../store';
import { smoothScrollTo } from '../hooks/useSmoothScroll';

const NAV_LINKS = [
  { label: 'About',        href: '#about' },
  { label: 'Education',    href: '#education' },
  { label: 'Skills',       href: '#skills' },
  { label: 'Interests',    href: '#interests' },
  { label: 'Achievements', href: '#certifications' },
  { label: 'Projects',     href: '#projects' },
  { label: 'Contact',      href: '#contact' },
  { label: 'Resume',       href: '#resume' },
];

/** Sun / Moon SVG icons — inline for zero dep */
function SunIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="5" />
      <line x1="12" y1="1"  x2="12" y2="3" />
      <line x1="12" y1="21" x2="12" y2="23" />
      <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
      <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
      <line x1="1" y1="12" x2="3" y2="12" />
      <line x1="21" y1="12" x2="23" y2="12" />
      <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
      <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
    </svg>
  );
}

function MoonStarsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
      <line x1="18" y1="4" x2="18" y2="6" />
      <line x1="22" y1="8" x2="20" y2="8" />
      <line x1="19.41" y1="5.59" x2="19.41" y2="5.59" />
    </svg>
  );
}

/** Theme toggle — icon-only bright / dark symbol */
function ThemeToggle() {
  const { mode, toggle } = useThemeStore();
  const isDark = mode === 'dark';

  return (
    <motion.button
      onClick={toggle}
      whileHover={{ scale: 1.1 }}
      whileTap={{ scale: 0.92 }}
      title={isDark ? 'Switch to Bright Mode' : 'Switch to Dark Mode'}
      aria-label={isDark ? 'Switch to Bright Mode' : 'Switch to Dark Mode'}
      className="relative flex items-center justify-center w-9 h-9 rounded-full border transition-all duration-300 cursor-pointer"
      style={{
        background: isDark
          ? 'linear-gradient(135deg, rgba(15,23,42,0.85), rgba(30,41,59,0.75))'
          : 'linear-gradient(135deg, rgba(255,255,255,0.95), rgba(240,253,244,0.90))',
        borderColor: isDark ? 'rgba(56,189,248,0.45)' : 'rgba(16,185,129,0.40)',
        color: isDark ? '#38bdf8' : '#059669',
        boxShadow: isDark
          ? '0 0 14px rgba(56,189,248,0.25)'
          : '0 0 12px rgba(16,185,129,0.20)',
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={mode}
          initial={{ opacity: 0, rotate: -30, scale: 0.6 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 30, scale: 0.6 }}
          transition={{ duration: 0.22 }}
          className="flex items-center justify-center"
        >
          {isDark ? <MoonStarsIcon /> : <SunIcon />}
        </motion.span>
      </AnimatePresence>
    </motion.button>
  );
}

interface NavbarProps {
  onAdminTrigger: () => void;
}

export function Navbar({ onAdminTrigger }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const isDark = useThemeStore((s) => s.mode === 'dark');
  const { handleClick: handleLogoClick } = useLogoClickTrigger(onAdminTrigger);

  const scrollTo = (href: string) => {
    setMenuOpen(false);
    smoothScrollTo(href, { offset: -70, duration: 1.15 });
  };

  const navLinkStyle = isDark
    ? 'text-slate-300 hover:text-white hover:bg-white/10'
    : 'text-ocean-800 hover:text-ocean-950 hover:bg-white/25';

  return (
    <motion.nav
      initial={{ y: -60, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.6, ease: [0.25, 0.1, 0.25, 1] }}
      className="fixed top-0 left-0 right-0 z-40"
    >
      <div
        className="border-b shadow-lg"
        style={{
          background: isDark
            ? 'rgba(5,5,20,0.80)'
            : 'rgba(255,255,255,0.55)',
          backdropFilter: 'blur(8px)',
          WebkitBackdropFilter: 'blur(8px)',
          borderColor: isDark ? 'rgba(139,92,246,0.20)' : 'rgba(255,255,255,0.22)',
          boxShadow: isDark
            ? '0 4px 24px rgba(5,5,20,0.4)'
            : '0 4px 24px rgba(12,74,110,0.08)',
        }}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center h-16 gap-3">
            {/* Desktop nav links */}
            <div className="hidden md:flex items-center gap-0.5 flex-1">
              {NAV_LINKS.map((link) => (
                <button
                  key={link.href}
                  onClick={() => scrollTo(link.href)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 hover:scale-[1.04] active:scale-[0.96] ${navLinkStyle}`}
                >
                  {link.label}
                </button>
              ))}
            </div>

            {/* Right side: theme toggle + NK logo (5 clicks to enter admin mode) */}
            <div className="flex items-center gap-3 ml-auto">
              <ThemeToggle />
              <LogoAnimated onLogoClick={handleLogoClick} />
            </div>

            {/* Mobile hamburger */}
            <button
              className="md:hidden p-2 rounded-lg transition-colors ml-2"
              style={{ color: isDark ? '#94a3b8' : '#0369a1' }}
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Toggle menu"
            >
              <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                {menuOpen
                  ? <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                  : <path fillRule="evenodd" d="M3 5a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM3 15a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" />
                }
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile dropdown */}
        <AnimatePresence>
          {menuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.2 }}
              className="md:hidden border-t px-4 pb-4 pt-2 flex flex-col gap-1"
              style={{ borderColor: isDark ? 'rgba(139,92,246,0.20)' : 'rgba(255,255,255,0.22)' }}
            >
              {NAV_LINKS.map((link, i) => (
                <motion.button
                  key={link.href}
                  initial={{ opacity: 0, x: -12 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => scrollTo(link.href)}
                  className={`text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors ${navLinkStyle}`}
                >
                  {link.label}
                </motion.button>
              ))}
              <div className="pt-2 border-t flex items-center justify-between" style={{ borderColor: isDark ? 'rgba(139,92,246,0.15)' : 'rgba(255,255,255,0.20)' }}>
                <span className="text-xs font-semibold" style={{ color: isDark ? '#94a3b8' : '#0369a1' }}>Theme</span>
                <ThemeToggle />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.nav>
  );
}
