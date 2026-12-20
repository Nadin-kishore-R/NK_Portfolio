import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { LoadingScreen } from './components/LoadingScreen';
import { AmbientBackground } from './components/AmbientBackground';
import { CursorTrail } from './components/CursorTrail';
import { Navbar } from './components/Navbar';
import { SignInModal } from './components/SignInModal';
import { Hero } from './components/Hero';
import { Education } from './components/Education';
import { Skills } from './components/Skills';
import { Interests } from './components/Interests';
import { Certifications } from './components/Certifications';
import { Projects } from './components/Projects';
import { Contact } from './components/Contact';
import { Resume } from './components/Resume';
import { AdminPortal } from './components/admin/AdminPortal';
import { ScrollEffects } from './components/ScrollEffects';
import { useSmoothScroll, smoothScrollTo } from './hooks/useSmoothScroll';
import { useLoadStore, useEditModeStore, useContentStore, useAuthStore, useThemeStore } from './store';

function Footer() {
  const isDark = useThemeStore((s) => s.mode === 'dark');

  const scrollToTop = () => {
    smoothScrollTo(0, { duration: 1.2 });
  };

  const navItems = [
    { label: 'About', href: '#about' },
    { label: 'Education', href: '#education' },
    { label: 'Skills', href: '#skills' },
    { label: 'Projects', href: '#projects' },
    { label: 'Contact', href: '#contact' },
  ];

  return (
    <footer
      className="py-12 px-4 sm:px-6 lg:px-8 mt-12 border-t transition-colors duration-500"
      style={{
        borderColor: isDark ? 'rgba(139,92,246,0.15)' : 'rgba(14,165,233,0.15)',
        background: isDark ? 'rgba(5,5,20,0.85)' : 'rgba(255,255,255,0.75)',
      }}
    >
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="text-center sm:text-left">
          <p
            className="font-display font-bold text-lg"
            style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}
          >
            Nadin Kishore R
          </p>
          <p className="text-xs mt-1" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
            © {new Date().getFullYear()} · All rights reserved · Built with React & Tailwind CSS
          </p>
        </div>

        {/* Quick nav anchors */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-xs font-medium" style={{ color: isDark ? '#cbd5e1' : '#475569' }}>
          {navItems.map((item) => (
            <button
              key={item.href}
              onClick={() => smoothScrollTo(item.href, { offset: -70 })}
              className="hover:underline cursor-pointer transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Back to top */}
        <button
          onClick={scrollToTop}
          className="px-3.5 py-1.5 rounded-xl text-xs font-semibold glass border transition-all hover:scale-105 cursor-pointer"
          style={{
            borderColor: isDark ? 'rgba(139,92,246,0.3)' : 'rgba(14,165,233,0.3)',
            color: isDark ? '#c084fc' : '#0284c7',
          }}
        >
          ↑ Back to top
        </button>
      </div>
    </footer>
  );
}

/**
 * Portfolio — the full portfolio content (gated behind loading screen).
 */
function Portfolio() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
    >
      <Hero />
      <Education />
      <Skills />
      <Interests />
      <Certifications />
      <Projects />
      <Contact />
      <Resume />

      <Footer />
    </motion.div>
  );
}

export default function App() {
  const isLoaded = useLoadStore((s) => s.isLoaded);
  const isEditMode = useEditModeStore((s) => s.isEditMode);
  const setEditMode = useEditModeStore((s) => s.setEditMode);
  const showAdminPortal = useEditModeStore((s) => s.showAdminPortal);
  const setShowAdminPortal = useEditModeStore((s) => s.setShowAdminPortal);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const [signInOpen, setSignInOpen] = useState(false);

  // Initialize buttery-smooth momentum scrolling (automatically disabled inside Admin Portal modal)
  useSmoothScroll(isLoaded && !showAdminPortal);

  const textSpacing = useContentStore((s) => s.content.textSpacing);

  React.useEffect(() => {
    if (textSpacing?.letterSpacing) {
      document.documentElement.style.setProperty('--user-letter-spacing', textSpacing.letterSpacing);
    }
    if (textSpacing?.lineHeight) {
      document.documentElement.style.setProperty('--user-line-height', textSpacing.lineHeight);
    }
  }, [textSpacing]);

  // If ?admin=true or #admin is visited and user is not authenticated, prompt sign-in modal
  React.useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const hash = window.location.hash;
      if (params.get('edit') === 'true' || params.get('admin') === 'true' || hash === '#admin') {
        if (useAuthStore.getState().isAuthenticated) {
          setEditMode(true);
          setShowAdminPortal(true);
          window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
        } else {
          setSignInOpen(true);
        }
      }
    } catch {
      // ignore
    }
  }, [setEditMode, setShowAdminPortal]);

  const handleAdminTrigger = () => {
    if (isAuthenticated) {
      setEditMode(true);
      setShowAdminPortal(true);
      try {
        window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
      } catch {
        // ignore
      }
    } else {
      setSignInOpen(true);
    }
  };

  return (
    <>
      {/* Loading screen — always rendered first, gates everything */}
      <LoadingScreen />

      {/* Fixed layers — always present, zero scroll cost */}
      <AmbientBackground />

      {/* Twinkling star cursor follower animation */}
      <CursorTrail />

      {/* Main Portfolio website */}
      {isLoaded && (
        <div key="portfolio">
          <ScrollEffects />
          <Navbar onAdminTrigger={handleAdminTrigger} />
          <main className="pt-16">
            <Portfolio />
          </main>
        </div>
      )}

      {/* Full-Screen Admin Portal (Rendered on top when active) */}
      {isLoaded && showAdminPortal && (
        <AdminPortal />
      )}

      {/* Auth modal */}
      <SignInModal isOpen={signInOpen} onClose={() => setSignInOpen(false)} />
    </>
  );
}
