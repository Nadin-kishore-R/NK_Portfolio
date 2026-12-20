import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MdAdd,
  MdDelete,
  MdEdit,
  MdDownload,
  MdWorkspacePremium,
  MdVerified,
  MdRemoveRedEye,
  MdSchool,
  MdEmojiEvents,
  MdGroups,
  MdCalendarToday,
  MdBusiness,
  MdCollections,
} from 'react-icons/md';
import { useScrollReveal, revealUp, staggerContainer, cardReveal } from '../hooks/useScrollReveal';
import { useContentStore, useEditModeStore, useThemeStore } from '../store';
import { Lightbox, type LightboxImageItem } from './ui/Lightbox';
import { MediaImage } from './ui/MediaAssetView';
import { Button } from './ui/Button';
import { CertificationFormModal } from './shared/CertificationFormModal';
import {
  CERTIFICATION_CATEGORIES,
  getCertificationImages,
  inferCertificationCategory,
  mediaService,
} from '../services/mediaStore';
import type { Certification, CertificationCategory, MediaAsset } from '../types/content';

const emptyCert = (category: CertificationCategory): Certification => ({
  id: `cert-${Date.now()}`,
  title: '',
  description: '',
  category,
  organization: '',
  date: '',
  imageUrl: null,
  images: [],
  documentUrl: null,
  documentName: null,
});

function formatDisplayDate(date?: string): string | null {
  if (!date || !date.trim()) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(date.trim())) {
    const parsed = new Date(`${date.trim()}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return date.trim();
}

function getCategoryIcon(category: CertificationCategory) {
  switch (category) {
    case 'course-completion':
      return <MdSchool size={16} />;
    case 'achievements':
      return <MdEmojiEvents size={16} />;
    case 'participations':
      return <MdGroups size={16} />;
  }
}

export function Certifications() {
  const { ref, inView } = useScrollReveal({ amount: 0.08 });
  const certs = useContentStore((s) => s.content.certifications);
  const updateContent = useContentStore((s) => s.updateContent);
  const isEditMode = useEditModeStore((s) => s.isEditMode);
  const isDark = useThemeStore((s) => s.mode === 'dark');

  const [activeCategory, setActiveCategory] = useState<CertificationCategory>('achievements');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Certification | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImageItem[];
    initialIndex: number;
  } | null>(null);

  const categorized = useMemo(() => {
    const groups: Record<CertificationCategory, Certification[]> = {
      'course-completion': [],
      achievements: [],
      participations: [],
    };
    certs.forEach((c) => {
      groups[inferCertificationCategory(c)].push(c);
    });
    return groups;
  }, [certs]);

  const activeItems = categorized[activeCategory];
  const activeMeta = CERTIFICATION_CATEGORIES.find((c) => c.id === activeCategory)!;

  const saveCert = (cert: Certification) => {
    const exists = certs.some((c) => c.id === cert.id);
    const updated = exists
      ? certs.map((c) => (c.id === cert.id ? cert : c))
      : [cert, ...certs];
    updateContent({ certifications: updated });
    setActiveCategory(inferCertificationCategory(cert));
    setModalOpen(false);
    setEditing(null);
  };

  const deleteCert = async (cert: Certification) => {
    if (!confirm(`Delete "${cert.title || 'this entry'}"?`)) return;
    await mediaService.deleteCertificationMedia(cert);
    updateContent({ certifications: certs.filter((c) => c.id !== cert.id) });
  };

  const openGallery = async (certImages: MediaAsset[], startIndex: number, fallbackAlt: string) => {
    if (certImages.length === 0) return;
    const resolved = await Promise.all(
      certImages.map(async (img) => ({
        url: (await mediaService.resolveMediaUrl(img)) ?? '',
        alt: img.name || fallbackAlt,
      }))
    );
    const valid = resolved.filter((item) => item.url);
    if (valid.length === 0) return;
    setLightboxState({
      images: valid,
      initialIndex: Math.min(startIndex, valid.length - 1),
    });
  };

  return (
    <section id="certifications" className="py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto">
        <motion.div
          ref={ref}
          variants={staggerContainer(0.1, 0.05)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {/* Section Header */}
          <motion.div
            variants={revealUp}
            className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <MdWorkspacePremium size={15} /> Credentials &amp; Honors
                </span>
              </div>
              <h2 className="section-heading">CERTIFICATIONS &amp; ACHIEVEMENTS</h2>
              <p
                className="text-sm sm:text-base mt-2 max-w-2xl"
                style={{ color: isDark ? '#cbd5e1' : '#f1f5f9', textShadow: isDark ? 'none' : '0 1px 6px rgba(0,0,0,0.45)' }}
              >
                {activeMeta.description}
              </p>
            </div>

            {isEditMode && (
              <Button
                variant="secondary"
                size="sm"
                icon={<MdAdd />}
                onClick={() => {
                  setEditing(emptyCert(activeCategory));
                  setModalOpen(true);
                }}
              >
                Add Entry
              </Button>
            )}
          </motion.div>

          {/* 3 Category Filter Tabs */}
          <motion.div variants={revealUp} className="mb-10">
            <div
              role="tablist"
              aria-label="Certifications and Achievements categories"
              className="inline-flex flex-wrap gap-2 p-1.5 rounded-2xl glass border"
              style={{
                borderColor: isDark ? 'rgba(139,92,246,0.28)' : 'rgba(255,255,255,0.75)',
                background: isDark ? 'rgba(15,23,42,0.85)' : 'rgba(255,255,255,0.85)',
              }}
            >
              {CERTIFICATION_CATEGORIES.map((cat) => {
                const isActive = activeCategory === cat.id;
                const count = categorized[cat.id].length;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveCategory(cat.id)}
                    className="relative flex items-center gap-2 px-4 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer"
                    style={{
                      color: isActive
                        ? '#ffffff'
                        : isDark
                          ? '#cbd5e1'
                          : '#1e293b',
                      background: isActive
                        ? isDark
                          ? 'linear-gradient(135deg, #38bdf8, #818cf8)'
                          : 'linear-gradient(135deg, #15803d, #22c55e)'
                        : 'transparent',
                      boxShadow: isActive
                        ? isDark
                          ? '0 4px 16px rgba(56,189,248,0.3)'
                          : '0 4px 14px rgba(21,128,61,0.3)'
                        : 'none',
                    }}
                  >
                    {getCategoryIcon(cat.id)}
                    <span>{cat.label}</span>
                    <span
                      className="text-[11px] font-bold px-2 py-0.5 rounded-full"
                      style={{
                        background: isActive
                          ? 'rgba(255,255,255,0.22)'
                          : isDark
                            ? 'rgba(255,255,255,0.08)'
                            : 'rgba(15,23,42,0.08)',
                        color: isActive
                          ? '#ffffff'
                          : isDark
                            ? '#94a3b8'
                            : '#475569',
                      }}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </motion.div>

          {/* Category Cards Grid */}
          <AnimatePresence mode="wait">
            <motion.div
              key={activeCategory}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
            >
              {activeItems.length === 0 ? (
                <div className="glass-card p-12 text-center">
                  <div className="flex justify-center mb-3" style={{ color: isDark ? '#38bdf8' : '#15803d' }}>
                    <MdWorkspacePremium size={40} />
                  </div>
                  <p className="font-semibold text-base" style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}>
                    No entries in {activeMeta.label} yet
                  </p>
                  <p className="text-sm mt-1" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
                    {isEditMode
                      ? 'Click "Add Entry" above to upload certificates and details.'
                      : 'Entries will be published here soon.'}
                  </p>
                </div>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {activeItems.map((cert, index) => {
                    const certImages = getCertificationImages(cert);
                    const coverImage = certImages[0] ?? null;
                    const displayDate = formatDisplayDate(cert.date);

                    return (
                      <motion.div
                        key={cert.id}
                        variants={cardReveal}
                        initial="visible"
                        animate="visible"
                        className="glass-card p-6 flex flex-col justify-between relative group"
                      >
                        <div>
                          {/* Cover Image Preview */}
                          {coverImage ? (
                            <div className="mb-4 space-y-2">
                              <div
                                className="relative aspect-video rounded-xl overflow-hidden cursor-pointer group/img border"
                                style={{
                                  borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)',
                                }}
                                onClick={() => openGallery(certImages, 0, cert.title)}
                              >
                                <MediaImage
                                  asset={coverImage}
                                  alt={cert.title}
                                  className="w-full h-full object-cover group-hover/img:scale-105 transition-transform duration-300"
                                />
                                {certImages.length > 1 && (
                                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/70 text-white text-[11px] font-semibold flex items-center gap-1">
                                    <MdCollections size={13} /> {certImages.length}
                                  </span>
                                )}
                                <div className="absolute inset-0 bg-black/45 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-2 text-white text-xs font-semibold">
                                  <MdRemoveRedEye size={18} /> View Fullscreen
                                </div>
                              </div>

                              {/* Multi-image Thumbnail Strip */}
                              {certImages.length > 1 && (
                                <div className="flex gap-1.5 overflow-x-auto pb-0.5">
                                  {certImages.map((img, i) => (
                                    <button
                                      key={img.id}
                                      type="button"
                                      onClick={() => openGallery(certImages, i, cert.title)}
                                      className="w-12 h-8 rounded-md overflow-hidden border flex-shrink-0 hover:scale-105 transition-transform cursor-pointer"
                                      style={{
                                        borderColor:
                                          i === 0
                                            ? isDark
                                              ? '#38bdf8'
                                              : '#15803d'
                                            : isDark
                                              ? 'rgba(255,255,255,0.15)'
                                              : 'rgba(15,23,42,0.15)',
                                      }}
                                      aria-label={`View certificate image ${i + 1}`}
                                    >
                                      <MediaImage
                                        asset={img}
                                        alt={img.name}
                                        className="w-full h-full object-cover"
                                      />
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          ) : (
                            <div
                              className="aspect-video rounded-xl mb-4 flex flex-col items-center justify-center p-4 text-center border border-dashed"
                              style={{
                                background: isDark ? 'rgba(139,92,246,0.06)' : 'rgba(21,128,61,0.06)',
                                borderColor: isDark ? 'rgba(139,92,246,0.22)' : 'rgba(21,128,61,0.22)',
                              }}
                            >
                              <MdWorkspacePremium
                                size={36}
                                style={{ color: isDark ? '#38bdf8' : '#15803d' }}
                                className="mb-1"
                              />
                              <span
                                className="text-xs font-semibold"
                                style={{ color: isDark ? '#cbd5e1' : '#065f46' }}
                              >
                                {activeMeta.label} #{index + 1}
                              </span>
                            </div>
                          )}

                          {/* Verified Icon + Title */}
                          <div className="flex items-start gap-2 mb-2">
                            <MdVerified
                              size={18}
                              className="flex-shrink-0 mt-0.5 text-emerald-500"
                            />
                            <h4
                              className="font-display font-bold text-base sm:text-lg leading-snug"
                              style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}
                            >
                              {cert.title || 'Untitled Entry'}
                            </h4>
                          </div>

                          {/* Issuing Organization & Date Metadata */}
                          {(cert.organization || displayDate) && (
                            <div className="flex flex-wrap gap-2 mb-3">
                              {cert.organization && (
                                <span
                                  className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border"
                                  style={{
                                    background: isDark ? 'rgba(56,189,248,0.1)' : 'rgba(21,128,61,0.08)',
                                    borderColor: isDark ? 'rgba(56,189,248,0.25)' : 'rgba(21,128,61,0.2)',
                                    color: isDark ? '#7dd3fc' : '#166534',
                                  }}
                                >
                                  <MdBusiness size={12} /> {cert.organization}
                                </span>
                              )}
                              {displayDate && (
                                <span
                                  className="inline-flex items-center gap-1 text-xs font-medium px-2.5 py-0.5 rounded-full border"
                                  style={{
                                    background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)',
                                    borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)',
                                    color: isDark ? '#cbd5e1' : '#334155',
                                  }}
                                >
                                  <MdCalendarToday size={11} /> {displayDate}
                                </span>
                              )}
                            </div>
                          )}

                          {/* Description */}
                          <p
                            className="text-sm leading-relaxed mb-4"
                            style={{ color: isDark ? '#94a3b8' : '#475569' }}
                          >
                            {cert.description || 'Verified credential and accomplishment.'}
                          </p>
                        </div>

                        {/* Footer: View Images / Document Download */}
                        {(cert.documentUrl || certImages.length > 0) && (
                          <div
                            className="pt-3 border-t flex items-center justify-between gap-2 flex-wrap"
                            style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)' }}
                          >
                            {certImages.length > 0 ? (
                              <button
                                type="button"
                                onClick={() => openGallery(certImages, 0, cert.title)}
                                className="text-xs font-semibold flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                                style={{
                                  color: isDark ? '#38bdf8' : '#15803d',
                                  background: isDark ? 'rgba(56,189,248,0.12)' : 'rgba(21,128,61,0.1)',
                                }}
                              >
                                <MdRemoveRedEye size={14} />
                                {certImages.length > 1
                                  ? `View ${certImages.length} Images`
                                  : 'Preview Certificate'}
                              </button>
                            ) : (
                              <span />
                            )}

                            {cert.documentUrl && (
                              <a
                                href={cert.documentUrl}
                                download={cert.documentName ?? 'certificate.pdf'}
                                className="text-xs font-semibold flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-colors"
                                style={{
                                  color: isDark ? '#c084fc' : '#0284c7',
                                  background: isDark ? 'rgba(192,132,252,0.12)' : 'rgba(2,132,199,0.08)',
                                }}
                              >
                                <MdDownload size={14} /> {cert.documentName ? 'Download' : 'Document'}
                              </a>
                            )}
                          </div>
                        )}

                        {/* Edit mode controls */}
                        {isEditMode && (
                          <div className="flex gap-1 absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(cert);
                                setModalOpen(true);
                              }}
                              className="p-1.5 rounded-lg bg-slate-900/80 text-sky-400 hover:bg-slate-800 transition-colors cursor-pointer"
                              aria-label="Edit entry"
                            >
                              <MdEdit size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteCert(cert)}
                              className="p-1.5 rounded-lg bg-slate-900/80 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                              aria-label="Delete entry"
                            >
                              <MdDelete size={14} />
                            </button>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </div>

      {/* Multi-image Lightbox */}
      {lightboxState && (
        <Lightbox
          isOpen={Boolean(lightboxState)}
          images={lightboxState.images}
          initialIndex={lightboxState.initialIndex}
          onClose={() => setLightboxState(null)}
        />
      )}

      {/* Unified shared modal */}
      {editing && (
        <CertificationFormModal
          isOpen={modalOpen}
          initialCert={editing}
          isNew={!certs.some((c) => c.id === editing.id)}
          onSave={saveCert}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
