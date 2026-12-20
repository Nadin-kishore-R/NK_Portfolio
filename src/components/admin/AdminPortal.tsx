import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MdDashboard,
  MdPerson,
  MdSchool,
  MdBuild,
  MdWorkspacePremium,
  MdCode,
  MdDescription,
  MdEmail,
  MdSettings,
  MdRemoveRedEye,
  MdLogout,
  MdAdd,
  MdEdit,
  MdDelete,
  MdArrowUpward,
  MdArrowDownward,
  MdCheckCircle,
  MdClose,
  MdImage,
  MdOpenInNew,
  MdFormatLineSpacing,
  MdTextFields,
  MdTune,
  MdCloudUpload,
  MdFavorite,
} from 'react-icons/md';
import { useContentStore, useEditModeStore, useAuthStore, useThemeStore, LIGHT_BG, DARK_BG } from '../../store';
import type { AdminTab } from '../../store';
import { optimizeImage } from '../../utils/imageOptimizer';
import { fileToDataUrl } from '../../utils/fileToDataUrl';
import type { Certification, CertificationCategory, EducationEntry, Project, TextSpacing, Interest } from '../../types/content';
import {
  CERTIFICATION_CATEGORIES,
  getCategoryLabel,
  getCertificationImages,
  getProjectImages,
  getProjectVideos,
  inferCertificationCategory,
  mediaService,
} from '../../services/mediaStore';
import { CertificationFormModal } from '../shared/CertificationFormModal';
import { ProjectFormModal } from '../shared/ProjectFormModal';
import { MediaImage } from '../ui/MediaAssetView';

export function AdminPortal() {
  const content = useContentStore((s) => s.content);
  const updateContent = useContentStore((s) => s.updateContent);
  const setTextSpacing = useContentStore((s) => s.setTextSpacing);
  const saveAll = useContentStore((s) => s.saveAll);

  const activeTab = useEditModeStore((s) => s.activeAdminTab);
  const setActiveTab = useEditModeStore((s) => s.setActiveAdminTab);
  const setShowAdminPortal = useEditModeStore((s) => s.setShowAdminPortal);
  const signOut = useAuthStore((s) => s.signOut);
  const userEmail = useAuthStore((s) => s.userEmail);

  const { mode, toggle: toggleTheme } = useThemeStore();
  const isDark = mode === 'dark';

  const [savedBanner, setSavedBanner] = useState(false);

  // Modals state
  const [certModalOpen, setCertModalOpen] = useState(false);
  const [editingCert, setEditingCert] = useState<Certification | null>(null);
  const [certCategoryFilter, setCertCategoryFilter] = useState<'all' | CertificationCategory>('all');

  const [eduModalOpen, setEduModalOpen] = useState(false);
  const [editingEdu, setEditingEdu] = useState<EducationEntry | null>(null);

  const [projModalOpen, setProjModalOpen] = useState(false);
  const [editingProj, setEditingProj] = useState<Project | null>(null);

  const [interestModalOpen, setInterestModalOpen] = useState(false);
  const [editingInterest, setEditingInterest] = useState<Interest | null>(null);

  const [previewImage, setPreviewImage] = useState<string | null>(null);

  const triggerSaveNotification = () => {
    saveAll();
    setSavedBanner(true);
    setTimeout(() => setSavedBanner(false), 2500);
  };

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <MdDashboard size={18} /> },
    { id: 'profile', label: 'Profile', icon: <MdPerson size={18} /> },
    { id: 'education', label: 'Education', icon: <MdSchool size={18} /> },
    { id: 'skills', label: 'Skills', icon: <MdBuild size={18} /> },
    { id: 'interests', label: 'Interests', icon: <MdFavorite size={18} /> },
    { id: 'certificates', label: 'Certificates', icon: <MdWorkspacePremium size={18} /> },
    { id: 'projects', label: 'Projects', icon: <MdCode size={18} /> },
    { id: 'resume', label: 'Resume', icon: <MdDescription size={18} /> },
    { id: 'contact', label: 'Contact', icon: <MdEmail size={18} /> },
    { id: 'settings', label: 'Settings', icon: <MdSettings size={18} /> },
  ];

  // Reorder helpers
  const moveItem = <T,>(list: T[], index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= list.length) return list;
    const next = [...list];
    const temp = next[index];
    next[index] = next[targetIndex];
    next[targetIndex] = temp;
    return next;
  };

  const handleClosePortal = () => {
    setShowAdminPortal(false);
    useEditModeStore.getState().setEditMode(false);
    try {
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    } catch {
      // ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#070d1d] text-slate-100 flex flex-col md:flex-row antialiased font-sans overflow-hidden">
      {/* ── Left Sidebar / Mobile Header ── */}
      <aside className="w-full md:w-64 bg-[#0B132B] border-r md:border-r border-b md:border-b-0 border-slate-800/80 flex flex-col flex-shrink-0 z-30">
        {/* Brand header */}
        <div className="p-4 sm:p-5 border-b border-slate-800/80 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 flex items-center justify-center text-slate-950 font-bold shadow-md shadow-emerald-500/20 flex-shrink-0">
              ✦
            </div>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm text-white tracking-wide">
                Admin Portal
              </h1>
              <p className="text-xs text-slate-400 truncate">{userEmail}</p>
            </div>
          </div>

          {/* Quick exit on mobile */}
          <button
            onClick={handleClosePortal}
            className="md:hidden p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Exit to Website"
            aria-label="Exit to Website"
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Navigation list: horizontal scrolling ribbon on mobile, vertical stack on desktop */}
        <nav className="flex md:flex-col p-2 md:p-3 gap-1 md:space-y-1 overflow-x-auto md:overflow-y-auto flex-nowrap md:flex-wrap">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex-shrink-0 flex items-center gap-2 md:gap-3 px-3 md:px-3.5 py-2 md:py-2.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${isActive
                    ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/25 font-bold'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                  }`}
              >
                <span className={isActive ? 'text-slate-950' : 'text-slate-400'}>
                  {item.icon}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Sidebar footer (hidden on mobile, visible on desktop) */}
        <div className="hidden md:block p-4 border-t border-slate-800/80 space-y-2 mt-auto">
          <button
            onClick={handleClosePortal}
            className="w-full flex items-center justify-between px-3.5 py-2 rounded-xl text-xs font-semibold text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-500/20 transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <MdRemoveRedEye size={16} />
              <span>Live Website</span>
            </div>
            <MdOpenInNew size={14} />
          </button>

          <button
            onClick={signOut}
            className="w-full flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all cursor-pointer"
          >
            <MdLogout size={16} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ── Main Workspace ── */}
      <main className="flex-1 flex flex-col min-w-0 bg-[#070d1d] overflow-y-auto h-full">
        {/* Top Header */}
        <header className="h-16 px-4 sm:px-8 border-b border-slate-800/80 flex items-center justify-between bg-[#0B132B]/90 backdrop-blur-md sticky top-0 z-20 flex-shrink-0">
          <div className="flex items-center gap-3">
            <h2 className="font-display font-bold text-sm sm:text-base text-white capitalize">
              {activeTab === 'certificates' ? 'Certificates & Credentials' : activeTab}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Cloud Sync Active pill */}
            <span
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/15 border border-sky-500/30 text-sky-400"
              title="Connected to Firebase Realtime Database. All edits sync live to visitors worldwide."
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" /> Cloud Sync Active
            </span>

            {/* Authenticated pill */}
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 border border-emerald-500/30 text-emerald-400">
              <MdCheckCircle size={14} /> Authenticated
            </span>

            {/* Manual Save to Cloud button */}
            <button
              onClick={triggerSaveNotification}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 transition-all cursor-pointer shadow-sm"
              title="Force push all current changes to Firebase Cloud Database"
            >
              <MdCloudUpload size={15} /> Save to Cloud
            </button>

            {/* Theme switch button */}
            <button
              onClick={toggleTheme}
              className="p-2 rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title={`Toggle ${isDark ? 'Light' : 'Dark'} Mode`}
            >
              {isDark ? '🌙' : '☀️'}
            </button>

            {/* Exit to Site button */}
            <button
              onClick={handleClosePortal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 transition-all cursor-pointer shadow-sm"
              title="Return to website"
            >
              <MdOpenInNew size={14} /> Exit to Site
            </button>

            {/* Logout button */}
            <button
              onClick={signOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-all cursor-pointer"
            >
              <MdLogout size={14} /> Logout
            </button>
          </div>
        </header>

        {/* Saved Alert Banner */}
        <AnimatePresence>
          {savedBanner && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="bg-emerald-500 text-slate-950 px-6 py-2.5 text-xs font-bold flex items-center justify-between shadow-lg"
            >
              <span className="flex items-center gap-2">
                <MdCheckCircle size={16} /> All changes saved to Cloud Database — Live for all visitors worldwide!
              </span>
              <button onClick={() => setSavedBanner(false)} className="cursor-pointer hover:opacity-75">✕</button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tab Content Container */}
        <div className="p-6 sm:p-8 max-w-6xl w-full mx-auto space-y-6">
          {/* ══════════════════════════════════════════════════════════
              DASHBOARD TAB
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-2xl text-white">Portfolio Overview</h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Manage your public portfolio information, achievements, and typography controls.
                </p>
              </div>

              {/* Stats Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold uppercase">Certificates</span>
                  <p className="text-2xl sm:text-3xl font-bold text-emerald-400 mt-1">
                    {content.certifications.length}
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold uppercase">Projects</span>
                  <p className="text-2xl sm:text-3xl font-bold text-sky-400 mt-1">
                    {content.projects.length}
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold uppercase">Total Skills</span>
                  <p className="text-2xl sm:text-3xl font-bold text-violet-400 mt-1">
                    {content.skills.languages.length + content.skills.tools.length + content.skills.platforms.length + content.skills.softSkills.length}
                  </p>
                </div>
                <div className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800">
                  <span className="text-xs text-slate-400 font-semibold uppercase">Education</span>
                  <p className="text-2xl sm:text-3xl font-bold text-teal-400 mt-1">
                    {content.education.length}
                  </p>
                </div>
              </div>

              {/* Quick Actions Card */}
              <div className="p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                <h4 className="font-bold text-sm text-white">Quick Navigation</h4>
                <div className="flex flex-wrap gap-2.5">
                  <button
                    onClick={() => setActiveTab('profile')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 transition-colors"
                  >
                    Edit Profile Photo & Bio
                  </button>
                  <button
                    onClick={() => setActiveTab('certificates')}
                    className="px-4 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-xs font-semibold text-emerald-400 border border-emerald-500/30 transition-colors"
                  >
                    Manage Certificates ({content.certifications.length})
                  </button>
                  <button
                    onClick={() => setActiveTab('settings')}
                    className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white border border-slate-700 transition-colors"
                  >
                    PowerPoint Text Spacing Controls
                  </button>
                  <button
                    onClick={() => setShowAdminPortal(false)}
                    className="px-4 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-xs font-semibold text-sky-400 border border-sky-500/30 transition-colors"
                  >
                    View Live Website ↗
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              CERTIFICATIONS & ACHIEVEMENTS TAB (Unified 3 Categories)
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'certificates' && (() => {
            const visibleCerts =
              certCategoryFilter === 'all'
                ? content.certifications
                : content.certifications.filter(
                  (c) => inferCertificationCategory(c) === certCategoryFilter
                );

            return (
              <div className="space-y-6">
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h3 className="font-display font-bold text-2xl text-white">
                      CERTIFICATIONS &amp; ACHIEVEMENTS
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-400 mt-1">
                      Unified management for Course Completion, Achievements, and Participations.
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      setEditingCert({
                        id: `cert-${Date.now()}`,
                        title: '',
                        description: '',
                        category: certCategoryFilter === 'all' ? 'course-completion' : certCategoryFilter,
                        organization: '',
                        date: '',
                        imageUrl: null,
                        images: [],
                        documentUrl: null,
                        documentName: null,
                      });
                      setCertModalOpen(true);
                    }}
                    className="px-5 py-2.5 rounded-full text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-md shadow-emerald-500/20 flex items-center gap-1.5 transition-all self-start sm:self-auto cursor-pointer"
                  >
                    <MdAdd size={18} /> Add Entry
                  </button>
                </div>

                {/* Category Filter Tabs */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setCertCategoryFilter('all')}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${certCategoryFilter === 'all'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                        : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                      }`}
                  >
                    All ({content.certifications.length})
                  </button>
                  {CERTIFICATION_CATEGORIES.map((cat) => {
                    const count = content.certifications.filter(
                      (c) => inferCertificationCategory(c) === cat.id
                    ).length;
                    const active = certCategoryFilter === cat.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setCertCategoryFilter(cat.id)}
                        className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${active
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold'
                            : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:bg-slate-800'
                          }`}
                      >
                        {cat.label} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Certificates List */}
                <div className="space-y-3">
                  {visibleCerts.length === 0 ? (
                    <div className="p-8 rounded-2xl bg-[#0F172A] border border-slate-800 text-center text-xs text-slate-400">
                      No entries in this category yet. Click &quot;Add Entry&quot; to create one.
                    </div>
                  ) : (
                    visibleCerts.map((cert) => {
                      const index = content.certifications.findIndex((c) => c.id === cert.id);
                      const certImages = getCertificationImages(cert);
                      const firstImg = certImages[0] ?? null;
                      const category = inferCertificationCategory(cert);

                      return (
                        <div
                          key={cert.id}
                          className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800/80 hover:border-slate-700/80 flex items-center justify-between gap-4 transition-all"
                        >
                          {/* Left: Reorder arrows */}
                          <div className="flex flex-col gap-1 text-slate-500">
                            <button
                              disabled={index <= 0}
                              onClick={() => {
                                const reordered = moveItem(content.certifications, index, 'up');
                                updateContent({ certifications: reordered });
                              }}
                              className="p-1 rounded hover:text-white hover:bg-slate-800 disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer"
                              title="Move Up"
                            >
                              <MdArrowUpward size={14} />
                            </button>
                            <button
                              disabled={index === content.certifications.length - 1}
                              onClick={() => {
                                const reordered = moveItem(content.certifications, index, 'down');
                                updateContent({ certifications: reordered });
                              }}
                              className="p-1 rounded hover:text-white hover:bg-slate-800 disabled:opacity-20 disabled:hover:bg-transparent cursor-pointer"
                              title="Move Down"
                            >
                              <MdArrowDownward size={14} />
                            </button>
                          </div>

                          {/* Thumbnail preview */}
                          <div className="w-16 h-12 rounded-xl bg-slate-800 border border-slate-700/80 flex items-center justify-center overflow-hidden flex-shrink-0 relative">
                            {firstImg ? (
                              <MediaImage asset={firstImg} alt={cert.title} className="w-full h-full object-cover" />
                            ) : (
                              <span className="text-[10px] font-bold text-slate-400">Img</span>
                            )}
                            {certImages.length > 0 && (
                              <span className="absolute bottom-0.5 right-0.5 px-1 rounded-sm bg-emerald-500 text-[9px] font-bold text-slate-950">
                                {certImages.length}
                              </span>
                            )}
                          </div>

                          {/* Title, Category, Org, Date & Description */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/15 text-sky-300 border border-sky-500/30">
                                {getCategoryLabel(category)}
                              </span>
                              {cert.organization && (
                                <span className="text-[11px] text-emerald-300 truncate">{cert.organization}</span>
                              )}
                              {cert.date && (
                                <span className="text-[11px] text-slate-400">{cert.date}</span>
                              )}
                            </div>
                            <h4 className="font-semibold text-sm text-white truncate mt-1">{cert.title}</h4>
                            <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">
                              {cert.description || 'No description provided'}
                            </p>
                          </div>

                          {/* Right Actions */}
                          <div className="flex items-center gap-1.5 flex-shrink-0">
                            {firstImg && (
                              <button
                                onClick={async () => {
                                  const url = await mediaService.resolveMediaUrl(firstImg);
                                  if (url) setPreviewImage(url);
                                }}
                                className="p-2 rounded-xl text-slate-400 hover:text-emerald-400 hover:bg-slate-800 transition-colors cursor-pointer"
                                title="Preview Image"
                              >
                                <MdRemoveRedEye size={16} />
                              </button>
                            )}
                            <button
                              onClick={() => {
                                setEditingCert(cert);
                                setCertModalOpen(true);
                              }}
                              className="p-2 rounded-xl text-slate-400 hover:text-sky-400 hover:bg-slate-800 transition-colors cursor-pointer"
                              title="Edit Entry"
                            >
                              <MdEdit size={16} />
                            </button>
                            <button
                              onClick={async () => {
                                if (confirm(`Delete "${cert.title}" and its uploaded media?`)) {
                                  await mediaService.deleteCertificationMedia(cert);
                                  updateContent({
                                    certifications: content.certifications.filter((c) => c.id !== cert.id),
                                  });
                                  triggerSaveNotification();
                                }
                              }}
                              className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-slate-800 transition-colors cursor-pointer"
                              title="Delete Entry"
                            >
                              <MdDelete size={16} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })()}

          {/* ══════════════════════════════════════════════════════════
              PROFILE TAB (With professional pose preview & sliders)
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'profile' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-2xl text-white">Profile & Presentation</h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Manage your professional photo, display name, degree title, and bio text.
                </p>
              </div>

              <div className="grid md:grid-cols-12 gap-6 items-start">
                {/* Profile Picture Card (5 cols) */}
                <div className="md:col-span-5 p-6 rounded-2xl bg-[#0F172A] border border-slate-800 flex flex-col items-center gap-4">
                  <div className="w-48 h-48 rounded-full overflow-hidden border-2 border-emerald-500/30 bg-slate-800 shadow-xl flex items-center justify-center">
                    {content.profile.profileImageUrl ? (
                      <img
                        src={content.profile.profileImageUrl}
                        alt="Profile Preview"
                        className="w-full h-full object-cover"
                        style={{
                          objectPosition: `${content.profile.imgOffsetX ?? 50}% ${content.profile.imgOffsetY ?? 20}%`,
                        }}
                      />
                    ) : (
                      <span className="text-xs text-slate-400">No profile photo</span>
                    )}
                  </div>

                  <div className="w-full space-y-3">
                    <label className="w-full py-2.5 px-4 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-400 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-colors">
                      <MdCloudUpload size={16} /> Upload New Photo
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={async (e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const optimized = await optimizeImage(file, 800, 800, 0.88);
                          updateContent({
                            profile: { ...content.profile, profileImageUrl: optimized },
                          });
                          triggerSaveNotification();
                        }}
                      />
                    </label>

                    {/* Reset to my professional pose */}
                    <button
                      onClick={() => {
                        updateContent({
                          profile: {
                            ...content.profile,
                            profileImageUrl: '/profile_pose.jpg',
                            profileCutoutUrl: null,
                          },
                        });
                        triggerSaveNotification();
                      }}
                      className="w-full py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold border border-slate-700 transition-colors"
                    >
                      Use "My Professional Pose"
                    </button>
                  </div>

                  {/* Size & Position sliders */}
                  <div className="w-full pt-3 border-t border-slate-800 space-y-3">
                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Profile Size</span>
                        <span>{content.profile.profileSize ?? 300}px</span>
                      </div>
                      <input
                        type="range"
                        min={160}
                        max={480}
                        value={content.profile.profileSize ?? 300}
                        onChange={(e) =>
                          updateContent({
                            profile: { ...content.profile, profileSize: Number(e.target.value) },
                          })
                        }
                        className="w-full accent-emerald-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Horizontal Position</span>
                        <span>{content.profile.imgOffsetX ?? 50}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={content.profile.imgOffsetX ?? 50}
                        onChange={(e) =>
                          updateContent({
                            profile: { ...content.profile, imgOffsetX: Number(e.target.value) },
                          })
                        }
                        className="w-full accent-teal-500"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between text-xs text-slate-400 mb-1">
                        <span>Vertical Position</span>
                        <span>{content.profile.imgOffsetY ?? 20}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={content.profile.imgOffsetY ?? 20}
                        onChange={(e) =>
                          updateContent({
                            profile: { ...content.profile, imgOffsetY: Number(e.target.value) },
                          })
                        }
                        className="w-full accent-teal-500"
                      />
                    </div>
                  </div>
                </div>

                {/* Text fields (7 cols) */}
                <div className="md:col-span-7 p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Full Name
                    </label>
                    <input
                      value={content.profile.name}
                      onChange={(e) =>
                        updateContent({ profile: { ...content.profile, name: e.target.value } })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm font-medium focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Degree / Professional Title
                    </label>
                    <input
                      value={content.profile.degree}
                      onChange={(e) =>
                        updateContent({ profile: { ...content.profile, degree: e.target.value } })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm font-medium focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Biography / Introduction
                    </label>
                    <textarea
                      rows={5}
                      value={content.profile.introText}
                      onChange={(e) =>
                        updateContent({ profile: { ...content.profile, introText: e.target.value } })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm leading-relaxed focus:outline-none focus:border-emerald-400 resize-none"
                    />
                  </div>

                  <button
                    onClick={triggerSaveNotification}
                    className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                  >
                    Save Profile Changes
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              EDUCATION TAB
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'education' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-2xl text-white">Education & Academics</h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Manage your school and graduation qualifications.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingEdu({
                      id: `edu-${Date.now()}`,
                      level: 'graduation',
                      institutionName: '',
                      location: '',
                      fieldOrBoard: '',
                      yearRange: '',
                      description: '',
                    });
                    setEduModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-md shadow-emerald-500/20 flex items-center gap-1.5 transition-all self-start sm:self-auto cursor-pointer"
                >
                  <MdAdd size={18} /> Add Education
                </button>
              </div>

              <div className="space-y-3">
                {content.education.map((edu, index) => (
                  <div
                    key={edu.id}
                    className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 flex items-center justify-between gap-4"
                  >
                    <div className="flex flex-col gap-1 text-slate-500">
                      <button
                        disabled={index === 0}
                        onClick={() => {
                          const reordered = moveItem(content.education, index, 'up');
                          updateContent({ education: reordered });
                        }}
                        className="p-1 rounded hover:text-white disabled:opacity-20"
                      >
                        <MdArrowUpward size={14} />
                      </button>
                      <button
                        disabled={index === content.education.length - 1}
                        onClick={() => {
                          const reordered = moveItem(content.education, index, 'down');
                          updateContent({ education: reordered });
                        }}
                        className="p-1 rounded hover:text-white disabled:opacity-20"
                      >
                        <MdArrowDownward size={14} />
                      </button>
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-800 text-teal-400 border border-slate-700">
                          {edu.level}
                        </span>
                        <h4 className="font-semibold text-sm text-white truncate">{edu.institutionName}</h4>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">
                        {edu.fieldOrBoard} · {edu.yearRange} {edu.location ? `· ${edu.location}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 flex-shrink-0">
                      <button
                        onClick={() => {
                          setEditingEdu(edu);
                          setEduModalOpen(true);
                        }}
                        className="p-2 rounded-xl text-slate-400 hover:text-sky-400 hover:bg-slate-800"
                      >
                        <MdEdit size={16} />
                      </button>
                      <button
                        onClick={() => {
                          if (confirm(`Delete "${edu.institutionName}"?`)) {
                            updateContent({
                              education: content.education.filter((e) => e.id !== edu.id),
                            });
                          }
                        }}
                        className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-slate-800"
                      >
                        <MdDelete size={16} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              SKILLS TAB
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'skills' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-2xl text-white">Skills & Competencies</h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Add, remove, and organize skills across four key categories.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {(['languages', 'tools', 'platforms', 'softSkills'] as const).map((category) => {
                  const titles: Record<string, string> = {
                    languages: 'Languages',
                    tools: 'Frameworks & Tools',
                    platforms: 'Platforms & Cloud',
                    softSkills: 'Soft Skills',
                  };
                  return (
                    <div key={category} className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 flex flex-col justify-between space-y-4">
                      <div>
                        <h4 className="font-bold text-sm text-white flex justify-between">
                          <span>{titles[category]}</span>
                          <span className="text-xs text-slate-400 font-normal">
                            {content.skills[category].length} skills
                          </span>
                        </h4>

                        <div className="flex flex-wrap gap-2 mt-3">
                          {content.skills[category].map((skill, i) => (
                            <span
                              key={skill + i}
                              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-200"
                            >
                              {skill}
                              <button
                                onClick={() => {
                                  updateContent({
                                    skills: {
                                      ...content.skills,
                                      [category]: content.skills[category].filter((_, idx) => idx !== i),
                                    },
                                  });
                                }}
                                className="text-slate-400 hover:text-red-400 text-sm font-bold leading-none ml-1"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Add input */}
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const input = (e.currentTarget.elements.namedItem('skillName') as HTMLInputElement);
                          const val = input.value.trim();
                          if (val) {
                            updateContent({
                              skills: {
                                ...content.skills,
                                [category]: [...content.skills[category], val],
                              },
                            });
                            input.value = '';
                          }
                        }}
                        className="flex gap-2"
                      >
                        <input
                          name="skillName"
                          placeholder={`Add new ${titles[category]}…`}
                          className="flex-1 px-3 py-1.5 rounded-xl bg-slate-800/90 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                        />
                        <button
                          type="submit"
                          className="p-2 rounded-xl bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 text-xs"
                        >
                          <MdAdd size={16} />
                        </button>
                      </form>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              INTERESTS TAB
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'interests' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-2xl text-white">Interests & Passions</h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Manage your personal interests, creative pursuits, and hobbies.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingInterest({
                      id: `int-${Date.now()}`,
                      title: '',
                      description: '',
                    });
                    setInterestModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-md shadow-emerald-500/20 flex items-center gap-1.5 transition-all self-start sm:self-auto cursor-pointer"
                >
                  <MdAdd size={18} /> Add Interest
                </button>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                {content.interests.map((item, index) => (
                  <div
                    key={item.id}
                    className="p-5 rounded-2xl bg-[#0F172A] border border-slate-800 flex items-start justify-between gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400" />
                        <h4 className="font-bold text-sm text-white truncate">{item.title}</h4>
                      </div>
                      {item.description && (
                        <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                          {item.description}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        disabled={index === 0}
                        onClick={() => {
                          const reordered = moveItem(content.interests, index, 'up');
                          updateContent({ interests: reordered });
                          triggerSaveNotification();
                        }}
                        className="p-1.5 rounded-lg hover:text-white text-slate-500 disabled:opacity-20 hover:bg-slate-800"
                        title="Move Up"
                      >
                        <MdArrowUpward size={14} />
                      </button>
                      <button
                        disabled={index === content.interests.length - 1}
                        onClick={() => {
                          const reordered = moveItem(content.interests, index, 'down');
                          updateContent({ interests: reordered });
                          triggerSaveNotification();
                        }}
                        className="p-1.5 rounded-lg hover:text-white text-slate-500 disabled:opacity-20 hover:bg-slate-800"
                        title="Move Down"
                      >
                        <MdArrowDownward size={14} />
                      </button>
                      <button
                        onClick={() => {
                          setEditingInterest({ ...item });
                          setInterestModalOpen(true);
                        }}
                        className="p-1.5 rounded-lg hover:text-white text-slate-400 hover:bg-slate-800"
                        title="Edit"
                      >
                        <MdEdit size={15} />
                      </button>
                      <button
                        onClick={() => {
                          updateContent({
                            interests: content.interests.filter((i) => i.id !== item.id),
                          });
                          triggerSaveNotification();
                        }}
                        className="p-1.5 rounded-lg hover:text-red-400 text-slate-500 hover:bg-slate-800"
                        title="Delete"
                      >
                        <MdDelete size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              PROJECTS TAB
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'projects' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display font-bold text-2xl text-white">Projects Portfolio</h3>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Manage projects, GitHub &amp; Live Prototype URLs, multiple screenshots, and demo videos.
                  </p>
                </div>
                <button
                  onClick={() => {
                    setEditingProj({
                      id: `proj-${Date.now()}`,
                      title: '',
                      description: '',
                      githubUrl: '',
                      liveUrl: '',
                      technologies: [],
                      images: [],
                      videos: [],
                      mediaType: null,
                      mediaUrl: null,
                      mediaName: null,
                    });
                    setProjModalOpen(true);
                  }}
                  className="px-5 py-2.5 rounded-full text-xs font-bold text-slate-950 bg-emerald-400 hover:bg-emerald-300 shadow-md shadow-emerald-500/20 flex items-center gap-1.5 transition-all self-start sm:self-auto cursor-pointer"
                >
                  <MdAdd size={18} /> Add Project
                </button>
              </div>

              <div className="space-y-3">
                {content.projects.map((proj, index) => {
                  const pImages = getProjectImages(proj);
                  const pVideos = getProjectVideos(proj);

                  return (
                    <div
                      key={proj.id}
                      className="p-4 rounded-2xl bg-[#0F172A] border border-slate-800 flex items-center justify-between gap-4"
                    >
                      <div className="flex flex-col gap-1 text-slate-500">
                        <button
                          disabled={index === 0}
                          onClick={() => {
                            const reordered = moveItem(content.projects, index, 'up');
                            updateContent({ projects: reordered });
                          }}
                          className="p-1 rounded hover:text-white disabled:opacity-20 cursor-pointer"
                        >
                          <MdArrowUpward size={14} />
                        </button>
                        <button
                          disabled={index === content.projects.length - 1}
                          onClick={() => {
                            const reordered = moveItem(content.projects, index, 'down');
                            updateContent({ projects: reordered });
                          }}
                          className="p-1 rounded hover:text-white disabled:opacity-20 cursor-pointer"
                        >
                          <MdArrowDownward size={14} />
                        </button>
                      </div>

                      {/* Thumbnail */}
                      <div className="w-16 h-12 rounded-xl bg-slate-800 border border-slate-700/80 flex items-center justify-center overflow-hidden flex-shrink-0">
                        {pImages[0] ? (
                          <MediaImage asset={pImages[0]} alt={proj.title} className="w-full h-full object-cover" />
                        ) : (
                          <MdCode size={18} className="text-slate-500" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-sm text-white truncate">{proj.title}</h4>
                        <p className="text-xs text-slate-400 line-clamp-1 mt-0.5">{proj.description}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          {proj.githubUrl && (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-slate-200 border border-slate-700">
                              GitHub ✓
                            </span>
                          )}
                          {proj.liveUrl ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                              Live Prototype ✓
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800/60 text-slate-400 border border-dashed border-slate-600">
                              No Live URL
                            </span>
                          )}
                          {pImages.length > 0 && (
                            <span className="text-[10px] text-sky-400">
                              {pImages.length} image{pImages.length > 1 ? 's' : ''}
                            </span>
                          )}
                          {pVideos.length > 0 && (
                            <span className="text-[10px] text-violet-400">
                              {pVideos.length} video{pVideos.length > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={() => {
                            setEditingProj(proj);
                            setProjModalOpen(true);
                          }}
                          className="p-2 rounded-xl text-slate-400 hover:text-sky-400 hover:bg-slate-800 cursor-pointer"
                          title="Edit Project"
                        >
                          <MdEdit size={16} />
                        </button>
                        <button
                          onClick={async () => {
                            if (confirm(`Delete project "${proj.title}" and its uploaded media?`)) {
                              await mediaService.deleteProjectMedia(proj);
                              updateContent({
                                projects: content.projects.filter((p) => p.id !== proj.id),
                              });
                              triggerSaveNotification();
                            }
                          }}
                          className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-slate-800 cursor-pointer"
                          title="Delete Project"
                        >
                          <MdDelete size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              RESUME TAB
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'resume' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-2xl text-white">Curriculum Vitae / Resume</h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Upload and manage your PDF resume file.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-bold text-sm text-white">Active Document</h4>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {content.resume.fileName ?? 'No resume uploaded yet (PDF format recommended)'}
                    </p>
                  </div>
                  {content.resume.fileUrl && (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                      Active
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap gap-3 pt-2">
                  <label className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 cursor-pointer transition-colors shadow-md shadow-emerald-500/20">
                    <MdCloudUpload size={18} /> Upload PDF Resume
                    <input
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        const dataUrl = await fileToDataUrl(file);
                        updateContent({
                          resume: {
                            fileUrl: dataUrl,
                            fileName: file.name,
                            uploadedAt: new Date().toISOString(),
                          },
                        });
                        triggerSaveNotification();
                      }}
                    />
                  </label>

                  {content.resume.fileUrl && (
                    <>
                      <a
                        href={content.resume.fileUrl}
                        download={content.resume.fileName ?? 'Resume.pdf'}
                        className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-semibold text-xs border border-slate-700 transition-colors flex items-center gap-1.5"
                      >
                        Download PDF
                      </a>
                      <button
                        onClick={() => {
                          if (confirm('Remove current resume?')) {
                            updateContent({
                              resume: { fileUrl: null, fileName: null, uploadedAt: null },
                            });
                          }
                        }}
                        className="px-4 py-2.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 text-red-400 font-semibold text-xs border border-red-500/30 transition-colors"
                      >
                        Remove
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              CONTACT TAB
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'contact' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-2xl text-white">Contact & Direct Channels</h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Ensure all links direct users directly to your official platforms.
                </p>
              </div>

              <div className="p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Email Address (opens Gmail compose)
                    </label>
                    <input
                      value={content.contact.email}
                      onChange={(e) =>
                        updateContent({ contact: { ...content.contact, email: e.target.value } })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      Phone Number
                    </label>
                    <input
                      value={content.contact.phone}
                      onChange={(e) =>
                        updateContent({ contact: { ...content.contact, phone: e.target.value } })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      WhatsApp Number (digits only, e.g. 919876543210)
                    </label>
                    <input
                      value={content.contact.whatsapp}
                      onChange={(e) =>
                        updateContent({ contact: { ...content.contact, whatsapp: e.target.value } })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      LinkedIn URL
                    </label>
                    <input
                      value={content.contact.linkedin}
                      onChange={(e) =>
                        updateContent({ contact: { ...content.contact, linkedin: e.target.value } })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-400"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
                      GitHub URL
                    </label>
                    <input
                      value={content.contact.github}
                      onChange={(e) =>
                        updateContent({ contact: { ...content.contact, github: e.target.value } })
                      }
                      className="w-full px-4 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-white text-sm focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>

                <button
                  onClick={triggerSaveNotification}
                  className="px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 transition-all cursor-pointer"
                >
                  Save Contact Links
                </button>
              </div>
            </div>
          )}

          {/* ══════════════════════════════════════════════════════════
              SETTINGS & POWERPOINT TEXT SPACING TAB
             ══════════════════════════════════════════════════════════ */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-display font-bold text-2xl text-white">
                  Settings & PowerPoint-Style Text Spacing
                </h3>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Adjust global character spacing, line height, and scene options.
                </p>
              </div>

              {/* PowerPoint Character Spacing */}
              <div className="p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <MdTextFields size={20} />
                  <span>Character Spacing (Letter Spacing)</span>
                </div>
                <p className="text-xs text-slate-400">
                  Select PowerPoint presets or choose a custom letter spacing across the site.
                </p>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: 'Very Tight', value: '-0.04em' },
                    { label: 'Tight', value: '-0.02em' },
                    { label: 'Normal', value: '0em' },
                    { label: 'Loose', value: '0.04em' },
                    { label: 'Very Loose', value: '0.08em' },
                  ].map((preset) => {
                    const active = (content.textSpacing?.letterSpacing ?? '0em') === preset.value;
                    return (
                      <button
                        key={preset.label}
                        onClick={() => setTextSpacing({ letterSpacing: preset.value })}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${active
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-bold shadow-md shadow-emerald-500/20'
                            : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                          }`}
                      >
                        {preset.label} ({preset.value})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* PowerPoint Line Spacing */}
              <div className="p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
                  <MdFormatLineSpacing size={20} />
                  <span>Line Spacing (Line Height)</span>
                </div>
                <p className="text-xs text-slate-400">
                  Select standard PowerPoint line spacing presets or adjust the slider.
                </p>

                <div className="flex flex-wrap gap-2">
                  {[
                    { label: '1.0 (Single)', value: '1.2' },
                    { label: '1.15', value: '1.4' },
                    { label: '1.5 (1.5 Lines)', value: '1.6' },
                    { label: '2.0 (Double)', value: '2.0' },
                  ].map((preset) => {
                    const active = (content.textSpacing?.lineHeight ?? '1.6') === preset.value;
                    return (
                      <button
                        key={preset.label}
                        onClick={() => setTextSpacing({ lineHeight: preset.value })}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${active
                            ? 'bg-sky-500 text-slate-950 border-sky-400 font-bold shadow-md shadow-sky-500/20'
                            : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                          }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Theme & Background selector */}
              <div className="p-6 rounded-2xl bg-[#0F172A] border border-slate-800 space-y-4">
                <div className="flex items-center gap-2 text-violet-400 font-bold text-sm">
                  <MdTune size={20} />
                  <span>Active Scene Theme</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <div
                    onClick={() => {
                      if (mode !== 'light') toggleTheme();
                      triggerSaveNotification();
                    }}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${mode === 'light'
                        ? 'border-emerald-400 bg-emerald-500/10'
                        : 'border-slate-800 bg-slate-800/50'
                      }`}
                  >
                    <h5 className="font-bold text-xs text-white">🏔️ Mountains & Forest (Light Mode)</h5>
                    <p className="text-xs text-slate-400 mt-1">Lush green mist panorama with ultra-clean cards.</p>
                  </div>

                  <div
                    onClick={() => {
                      if (mode !== 'dark') toggleTheme();
                      triggerSaveNotification();
                    }}
                    className={`p-4 rounded-xl border cursor-pointer transition-all ${mode === 'dark'
                        ? 'border-sky-400 bg-sky-500/10'
                        : 'border-slate-800 bg-slate-800/50'
                      }`}
                  >
                    <h5 className="font-bold text-xs text-white">🌌 Tranquil Space View (Dark Mode)</h5>
                    <p className="text-xs text-slate-400 mt-1">Deep dark starfield cosmos with high-contrast text.</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* ── Unified Certification & Achievement Edit Modal ── */}
      {certModalOpen && editingCert && (
        <CertificationFormModal
          isOpen={certModalOpen}
          initialCert={editingCert}
          isNew={!content.certifications.some((c) => c.id === editingCert.id)}
          onSave={(saved) => {
            const exists = content.certifications.some((c) => c.id === saved.id);
            const updated = exists
              ? content.certifications.map((c) => (c.id === saved.id ? saved : c))
              : [saved, ...content.certifications];
            updateContent({ certifications: updated });
            setCertModalOpen(false);
            setEditingCert(null);
            triggerSaveNotification();
          }}
          onClose={() => {
            setCertModalOpen(false);
            setEditingCert(null);
          }}
        />
      )}

      {/* ── Education Edit Modal ── */}
      {eduModalOpen && editingEdu && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-white">
                {content.education.some((e) => e.id === editingEdu.id) ? 'Edit Education' : 'Add Education'}
              </h4>
              <button onClick={() => setEduModalOpen(false)} className="text-slate-400 hover:text-white">
                <MdClose size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Level</label>
                  <select
                    value={editingEdu.level}
                    onChange={(e) => setEditingEdu({ ...editingEdu, level: e.target.value as 'schooling' | 'graduation' })}
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white"
                  >
                    <option value="graduation">Graduation</option>
                    <option value="schooling">Schooling</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Year Range</label>
                  <input
                    value={editingEdu.yearRange}
                    onChange={(e) => setEditingEdu({ ...editingEdu, yearRange: e.target.value })}
                    placeholder="2021 – 2024"
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Institution Name</label>
                <input
                  value={editingEdu.institutionName}
                  onChange={(e) => setEditingEdu({ ...editingEdu, institutionName: e.target.value })}
                  placeholder="e.g. Christ College"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Degree / Board</label>
                <input
                  value={editingEdu.fieldOrBoard}
                  onChange={(e) => setEditingEdu({ ...editingEdu, fieldOrBoard: e.target.value })}
                  placeholder="e.g. Bachelor of Computer Applications (BCA)"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Location</label>
                <input
                  value={editingEdu.location}
                  onChange={(e) => setEditingEdu({ ...editingEdu, location: e.target.value })}
                  placeholder="e.g. Irinjalakuda, Kerala"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Description</label>
                <textarea
                  rows={2}
                  value={editingEdu.description ?? ''}
                  onChange={(e) => setEditingEdu({ ...editingEdu, description: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button onClick={() => setEduModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">
                Cancel
              </button>
              <button
                onClick={() => {
                  const exists = content.education.some((e) => e.id === editingEdu.id);
                  const updated = exists
                    ? content.education.map((e) => (e.id === editingEdu.id ? editingEdu : e))
                    : [...content.education, editingEdu];
                  updateContent({ education: updated });
                  setEduModalOpen(false);
                  triggerSaveNotification();
                }}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Unified Project Edit Modal ── */}
      {projModalOpen && editingProj && (
        <ProjectFormModal
          isOpen={projModalOpen}
          initialProject={editingProj}
          isNew={!content.projects.some((p) => p.id === editingProj.id)}
          onSave={(saved) => {
            const exists = content.projects.some((p) => p.id === saved.id);
            const updated = exists
              ? content.projects.map((p) => (p.id === saved.id ? saved : p))
              : [...content.projects, saved];
            updateContent({ projects: updated });
            setProjModalOpen(false);
            setEditingProj(null);
            triggerSaveNotification();
          }}
          onClose={() => {
            setProjModalOpen(false);
            setEditingProj(null);
          }}
        />
      )}

      {/* ── Interest Edit Modal ── */}
      {interestModalOpen && editingInterest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
          <div className="w-full max-w-md bg-slate-900 border border-slate-700 rounded-2xl p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-bold text-base text-white">
                {content.interests.some((i) => i.id === editingInterest.id) ? 'Edit Interest' : 'Add Interest'}
              </h4>
              <button onClick={() => setInterestModalOpen(false)} className="text-slate-400 hover:text-white">
                <MdClose size={20} />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Interest Title</label>
                <input
                  value={editingInterest.title}
                  onChange={(e) => setEditingInterest({ ...editingInterest, title: e.target.value })}
                  placeholder="e.g. Photography, UI/UX Design, Open Source"
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase text-slate-300 mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingInterest.description ?? ''}
                  onChange={(e) => setEditingInterest({ ...editingInterest, description: e.target.value })}
                  placeholder="Briefly describe what you enjoy about this interest..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button onClick={() => setInterestModalOpen(false)} className="px-4 py-2 rounded-xl bg-slate-800 text-xs text-slate-300">
                Cancel
              </button>
              <button
                onClick={() => {
                  const exists = content.interests.some((i) => i.id === editingInterest.id);
                  const updated = exists
                    ? content.interests.map((i) => (i.id === editingInterest.id ? editingInterest : i))
                    : [...content.interests, editingInterest];
                  updateContent({ interests: updated });
                  setInterestModalOpen(false);
                  triggerSaveNotification();
                }}
                className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Lightbox Image Preview ── */}
      {previewImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md cursor-pointer"
          onClick={() => setPreviewImage(null)}
        >
          <div className="max-w-3xl max-h-[85vh] rounded-2xl overflow-hidden shadow-2xl border border-white/20">
            <img src={previewImage} alt="Enlarged preview" className="w-full h-full object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
