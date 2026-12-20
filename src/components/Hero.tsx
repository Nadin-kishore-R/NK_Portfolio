import React, { useRef, useState, useCallback } from 'react';
import { motion } from 'framer-motion';
import { useScrollReveal, revealLeft, revealRight, staggerContainer, staggerItem } from '../hooks/useScrollReveal';
import { smoothScrollTo } from '../hooks/useSmoothScroll';
import { useContentStore, useEditModeStore, useThemeStore } from '../store';
import { DraggableWrapper } from './ui/DraggableWrapper';
import { FontSizeControl } from './ui/FontSizeControl';
import { Button } from './ui/Button';

import { optimizeImage } from '../utils/imageOptimizer';

async function removeBackground(file: File): Promise<string> {
  const { removeBackground } = await import('@imgly/background-removal');
  const blob = await removeBackground(file);
  return optimizeImage(blob, 800, 800, 0.90);
}

// Stats shown in the hero bar
const STATS = [
  { value: '3+', label: 'Projects' },
  { value: '10+', label: 'Skills' },
  { value: '3',  label: 'Certifications' },
  { value: '100%', label: 'Passion' },
];

export function Hero() {
  const { ref, inView } = useScrollReveal({ amount: 0.12 });
  const content       = useContentStore((s) => s.content);
  const updateContent = useContentStore((s) => s.updateContent);
  const fontSizes     = useContentStore((s) => s.fontSizes);
  const isEditMode    = useEditModeStore((s) => s.isEditMode);
  const isDark        = useThemeStore((s) => s.mode === 'dark');

  const { profile } = content;

  const [bgRemoving, setBgRemoving]   = useState(false);
  const [bgError,    setBgError]      = useState(false);
  const [profileSize, setProfileSize] = useState<number>(profile.profileSize ?? 300); // px
  const [imgOffsetX, setImgOffsetX]   = useState<number>(profile.imgOffsetX ?? 50);    // object-position %
  const [imgOffsetY, setImgOffsetY]   = useState<number>(profile.imgOffsetY ?? 20);    // object-position %
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Keep local state in sync if profile is hydrated from storage
  React.useEffect(() => {
    if (profile.profileSize !== undefined) setProfileSize(profile.profileSize);
    if (profile.imgOffsetX !== undefined) setImgOffsetX(profile.imgOffsetX);
    if (profile.imgOffsetY !== undefined) setImgOffsetY(profile.imgOffsetY);
  }, [profile.profileSize, profile.imgOffsetX, profile.imgOffsetY]);

  const handleImageUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      // ✅ Optimize to ~80-150KB WebP immediately to avoid localStorage QuotaExceededError
      const optimizedDataUrl = await optimizeImage(file, 800, 800, 0.88);
      updateContent({
        profile: {
          ...profile,
          profileImageUrl: optimizedDataUrl,
          profileCutoutUrl: null,
        },
      });

      setBgRemoving(true);
      setBgError(false);
      try {
        const cutoutDataUrl = await removeBackground(file);
        updateContent({
          profile: {
            ...profile,
            profileImageUrl: optimizedDataUrl,
            profileCutoutUrl: cutoutDataUrl,
          },
        });
      } catch {
        setBgError(true);
      } finally {
        setBgRemoving(false);
      }
    } catch (err) {
      console.error('[Hero] Image upload error:', err);
    }
  }, [profile, updateContent]);

  const displayImageUrl =
    (profile.profileCutoutUrl && profile.profileCutoutUrl.trim() !== '')
      ? profile.profileCutoutUrl
      : (profile.profileImageUrl && profile.profileImageUrl.trim() !== ''
          ? profile.profileImageUrl
          : '/profile_pose.jpg');
  const nameSize   = fontSizes['hero-name']   ?? 52;
  const degreeSize = fontSizes['hero-degree'] ?? 20;
  const introSize  = fontSizes['hero-intro']  ?? 16;

  const headingColor = isDark ? '#ffffff' : '#064e3b';
  const degreeColor  = isDark ? '#38bdf8' : '#047857';
  const bodyColor    = isDark ? '#f1f5f9' : '#0f172a';

  return (
    <section id="about" className="min-h-screen flex flex-col justify-center pt-20 pb-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto w-full">
        <motion.div
          ref={ref}
          variants={staggerContainer(0.10, 0.05)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          className="flex flex-col md:flex-row items-center md:items-start gap-10 lg:gap-14"
        >
          {/* ── Profile image (left) ── */}
          <DraggableWrapper id="hero-photo" isEditMode={isEditMode} className="flex-shrink-0">
            <motion.div variants={revealLeft} className="relative flex flex-col items-center gap-4">
              {/* Static elegant glow ring — zero GPU animation cost */}
              <div className="relative">
                <div
                  className="absolute -inset-2.5 rounded-full"
                  style={{
                    background: isDark
                      ? 'linear-gradient(135deg, #38bdf8, #818cf8)'
                      : 'linear-gradient(135deg, #10b981, #06b6d4)',
                    opacity: 0.7,
                    filter: 'blur(3px)',
                  }}
                />

                {/* Glow aura */}
                <div
                  className="absolute inset-0 rounded-full pointer-events-none"
                  style={{
                    background: isDark
                      ? 'radial-gradient(circle, rgba(56,189,248,0.25) 0%, transparent 70%)'
                      : 'radial-gradient(circle, rgba(16,185,129,0.25) 0%, transparent 70%)',
                    transform: 'scale(1.15)',
                  }}
                />

                {displayImageUrl ? (
                  <div
                    className="relative z-10 overflow-hidden shadow-2xl rounded-full"
                    style={{
                      width: profileSize,
                      height: profileSize,
                      borderRadius: '50%',
                      flexShrink: 0,
                    }}
                  >
                    <img
                      src={displayImageUrl}
                      alt={profile.name}
                      loading="eager"
                      decoding="async"
                      className="w-full h-full rounded-full"
                      style={{
                        objectFit: 'cover',
                        objectPosition: `${imgOffsetX}% ${imgOffsetY}%`,
                        borderRadius: '50%',
                      }}
                    />
                  </div>
                ) : (
                  <div
                    className="relative z-10 w-56 h-56 sm:w-64 sm:h-64 lg:w-[300px] lg:h-[300px] rounded-full flex items-center justify-center shadow-2xl"
                    style={{
                      background: isDark
                        ? 'linear-gradient(135deg, #1e1b4b, #312e81)'
                        : 'linear-gradient(135deg, #bae6fd, #99f6e4)',
                    }}
                  >
                    <span
                      className="font-display font-bold text-6xl select-none text-glow"
                      style={{ color: isDark ? '#a5b4fc' : '#0c4a6e' }}
                    >NK</span>
                  </div>
                )}

                {bgRemoving && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center rounded-full"
                    style={{ background: 'rgba(0,0,0,0.45)' }}>
                    <svg className="animate-spin h-8 w-8 text-white" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
                    </svg>
                    <span className="text-white text-xs mt-2 font-medium">Removing bg…</span>
                  </div>
                )}
              </div>

              {bgError && (
                <p className="text-xs text-amber-400 text-center">BG removal unavailable — showing original</p>
              )}

              {isEditMode && (
                <div className="flex flex-col items-center gap-3 mt-1 w-full">
                  {/* Change Photo button */}
                  <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()} loading={bgRemoving}>
                    {bgRemoving ? 'Processing…' : 'Change Photo'}
                  </Button>
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />

                  {/* Profile view size slider */}
                  <div className="glass rounded-xl px-4 py-3 w-64 flex flex-col gap-2 border border-white/20">
                    <label className="text-xs font-semibold text-ocean-700 flex justify-between">
                      <span>Profile Size</span>
                      <span className="text-ocean-500">{profileSize}px</span>
                    </label>
                    <input
                      type="range"
                      min={140}
                      max={480}
                      step={10}
                      value={profileSize}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        setProfileSize(val);
                        updateContent({ profile: { ...profile, profileSize: val } });
                      }}
                      className="w-full accent-sky-500 cursor-pointer"
                    />
                  </div>

                  {/* Image crop / position adjustment */}
                  {displayImageUrl && (
                    <div className="glass rounded-xl px-4 py-3 w-64 flex flex-col gap-2 border border-white/20">
                      <p className="text-xs font-semibold text-ocean-700">Adjust Image Position</p>
                      <label className="text-xs text-ocean-600 flex justify-between">
                        <span>Horizontal</span><span className="text-ocean-500">{imgOffsetX}%</span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={imgOffsetX}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setImgOffsetX(val);
                          updateContent({ profile: { ...profile, imgOffsetX: val } });
                        }}
                        className="w-full accent-teal-500 cursor-pointer"
                      />
                      <label className="text-xs text-ocean-600 flex justify-between">
                        <span>Vertical</span><span className="text-ocean-500">{imgOffsetY}%</span>
                      </label>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        step={1}
                        value={imgOffsetY}
                        onChange={(e) => {
                          const val = Number(e.target.value);
                          setImgOffsetY(val);
                          updateContent({ profile: { ...profile, imgOffsetY: val } });
                        }}
                        className="w-full accent-teal-500 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </DraggableWrapper>

          {/* ── Text content (right) ── */}
          <div
            className="flex-1 flex flex-col gap-5 text-center md:text-left min-w-0 glass-card p-6 sm:p-8 md:p-10 shadow-2xl rounded-3xl"
            style={{
              background: isDark ? 'rgba(11,19,43,0.88)' : 'rgba(255,255,255,0.92)',
              borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.90)',
            }}
          >
            {/* Greeting tag */}
            <motion.div variants={staggerItem} className="flex items-center gap-2 justify-center md:justify-start">
              <span
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-widest border"
                style={{
                  background: isDark ? 'rgba(56,189,248,0.15)' : 'rgba(16,185,129,0.15)',
                  borderColor: isDark ? 'rgba(56,189,248,0.40)' : 'rgba(16,185,129,0.40)',
                  color: isDark ? '#38bdf8' : '#047857',
                }}
              >
                <span className="w-1.5 h-1.5 rounded-full"
                  style={{ background: isDark ? '#38bdf8' : '#10b981' }} />
                Available for opportunities
              </span>
            </motion.div>

            {/* Name */}
            <DraggableWrapper id="hero-name" isEditMode={isEditMode}>
              <motion.div variants={staggerItem} className="relative group">
                {isEditMode && (
                  <FontSizeControl elementId="hero-name" defaultSize={52} min={28} max={84}
                    className="absolute -top-9 left-0" />
                )}
                <h1
                  contentEditable={isEditMode}
                  suppressContentEditableWarning
                  onBlur={(e) => isEditMode && updateContent({ profile: { ...profile, name: e.currentTarget.textContent ?? profile.name } })}
                  className={`font-display font-black leading-none tracking-tight text-glow ${isEditMode ? 'editable-outline' : ''}`}
                  style={{ fontSize: nameSize, color: headingColor }}
                >
                  {profile.name}
                </h1>
              </motion.div>
            </DraggableWrapper>

            {/* Degree */}
            <DraggableWrapper id="hero-degree" isEditMode={isEditMode}>
              <motion.div variants={staggerItem} className="relative group">
                {isEditMode && (
                  <FontSizeControl elementId="hero-degree" defaultSize={20} min={14} max={36}
                    className="absolute -top-9 left-0" />
                )}
                <p
                  contentEditable={isEditMode}
                  suppressContentEditableWarning
                  onBlur={(e) => isEditMode && updateContent({ profile: { ...profile, degree: e.currentTarget.textContent ?? profile.degree } })}
                  className={`font-semibold ${isEditMode ? 'editable-outline' : ''}`}
                  style={{ fontSize: degreeSize, color: degreeColor }}
                >
                  {profile.degree}
                </p>
              </motion.div>
            </DraggableWrapper>

            {/* Accent divider */}
            <motion.div variants={staggerItem}
              className="w-20 h-1 mx-auto md:mx-0 rounded-full"
              style={{ background: isDark ? 'linear-gradient(90deg,#38bdf8,#818cf8)' : 'linear-gradient(90deg,#059669,#10b981)' }}
            />

            {/* Intro */}
            <DraggableWrapper id="hero-intro" isEditMode={isEditMode}>
              <motion.div variants={staggerItem} className="relative group">
                {isEditMode && (
                  <FontSizeControl elementId="hero-intro" defaultSize={16} min={12} max={24}
                    className="absolute -top-9 left-0" />
                )}
                <p
                  contentEditable={isEditMode}
                  suppressContentEditableWarning
                  onBlur={(e) => isEditMode && updateContent({ profile: { ...profile, introText: e.currentTarget.textContent ?? profile.introText } })}
                  className={`leading-relaxed max-w-xl font-normal ${isEditMode ? 'editable-outline' : ''}`}
                  style={{ fontSize: introSize, color: bodyColor }}
                >
                  {profile.introText}
                </p>
              </motion.div>
            </DraggableWrapper>

            {/* CTA */}
            <motion.div variants={staggerItem} className="flex flex-wrap gap-3 justify-center md:justify-start pt-2">
              <Button variant="primary" size="lg"
                onClick={() => smoothScrollTo('#contact', { offset: -70 })}>
                Get in Touch
              </Button>
              <Button variant="secondary" size="lg"
                onClick={() => smoothScrollTo('#projects', { offset: -70 })}>
                View Projects
              </Button>
            </motion.div>
          </div>
        </motion.div>

        {/* ── Stats bar ── */}
        <motion.div
          variants={staggerContainer(0.08, 0.15)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
          className="flex flex-wrap gap-4 justify-center mt-14"
        >
          {STATS.map((s, i) => (
            <motion.div
              key={s.label}
              variants={staggerItem}
              className="stat-card"
              style={{ '--i': i } as React.CSSProperties}
            >
              <span className="stat-number">{s.value}</span>
              <span className="stat-label">{s.label}</span>
            </motion.div>
          ))}
        </motion.div>

        {/* ── Bouncing Scroll Down Indicator ── */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6, duration: 0.6 }}
          className="flex flex-col items-center justify-center mt-12 mb-2"
        >
          <button
            onClick={() => smoothScrollTo('#education', { offset: -70 })}
            className="group flex flex-col items-center gap-2 cursor-pointer transition-opacity"
            title="Scroll down to explore"
          >
            <span
              className="text-[11px] font-semibold uppercase tracking-widest transition-colors duration-200"
              style={{ color: isDark ? '#94a3b8' : '#475569' }}
            >
              Explore Portfolio
            </span>
            <div
              className="w-5 h-9 rounded-full border-2 flex items-start justify-center p-1 transition-all duration-300 group-hover:border-emerald-400"
              style={{
                borderColor: isDark ? 'rgba(56,189,248,0.45)' : 'rgba(16,185,129,0.45)',
                background: isDark ? 'rgba(15,23,42,0.4)' : 'rgba(255,255,255,0.4)',
              }}
            >
              <motion.div
                animate={{ y: [0, 14, 0] }}
                transition={{ repeat: Infinity, duration: 1.6, ease: 'easeInOut' }}
                className="w-1.5 h-2 rounded-full"
                style={{
                  background: isDark ? '#38bdf8' : '#10b981',
                  boxShadow: isDark
                    ? '0 0 8px rgba(56,189,248,0.8)'
                    : '0 0 8px rgba(16,185,129,0.8)',
                }}
              />
            </div>
          </button>
        </motion.div>
      </div>
    </section>
  );
}
