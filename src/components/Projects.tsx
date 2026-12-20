import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FaGithub, FaExternalLinkAlt } from 'react-icons/fa';
import {
  MdAdd,
  MdDelete,
  MdEdit,
  MdCode,
  MdDescription,
  MdRocketLaunch,
  MdClose,
  MdCollections,
  MdVideocam,
  MdRemoveRedEye,
  MdOpenInNew,
} from 'react-icons/md';
import { useScrollReveal, revealUp, staggerContainer, cardReveal } from '../hooks/useScrollReveal';
import { useContentStore, useEditModeStore, useThemeStore } from '../store';
import { Button } from './ui/Button';
import { Lightbox, type LightboxImageItem } from './ui/Lightbox';
import { MediaImage, MediaVideoPlayer } from './ui/MediaAssetView';
import { ProjectFormModal } from './shared/ProjectFormModal';
import {
  getProjectImages,
  getProjectVideos,
  mediaService,
  sanitizeExternalUrl,
} from '../services/mediaStore';
import type { MediaAsset, Project } from '../types/content';

const emptyProject = (): Project => ({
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

// Infer fallback tech tags when explicit technologies list is empty
function getProjectTags(project: Project): string[] {
  if (Array.isArray(project.technologies) && project.technologies.length > 0) {
    return project.technologies;
  }
  const combined = (project.title + ' ' + project.description).toLowerCase();
  const tags: string[] = [];
  if (combined.includes('react')) tags.push('React');
  if (combined.includes('typescript') || combined.includes('ts')) tags.push('TypeScript');
  if (combined.includes('python')) tags.push('Python');
  if (combined.includes('tailwind')) tags.push('Tailwind CSS');
  if (combined.includes('node') || combined.includes('backend')) tags.push('Node.js');
  if (combined.includes('recharts')) tags.push('Recharts');
  if (combined.includes('firebase')) tags.push('Firebase');
  if (combined.includes('ai') || combined.includes('ml') || combined.includes('learning')) tags.push('AI/ML');
  if (combined.includes('vision') || combined.includes('opencv')) tags.push('OpenCV');
  if (combined.includes('portfolio') || combined.includes('web')) tags.push('Frontend');
  if (tags.length === 0) tags.push('Full-Stack', 'Interactive UI', 'Modern Web');
  return tags.slice(0, 4);
}

function CardMediaPreview({
  project,
  isDark,
  onOpenDetails,
}: {
  project: Project;
  isDark: boolean;
  onOpenDetails: () => void;
}) {
  const images = getProjectImages(project);
  const videos = getProjectVideos(project);
  const coverImage = images[0] ?? null;

  if (coverImage) {
    return (
      <div
        onClick={onOpenDetails}
        className="relative aspect-video rounded-xl overflow-hidden mb-4 border cursor-pointer group/media transition-all"
        style={{ borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.1)' }}
      >
        <MediaImage
          asset={coverImage}
          alt={project.title}
          className="w-full h-full object-cover group-hover/media:scale-105 transition-transform duration-300"
        />
        <div className="absolute top-2 left-2 flex gap-1.5">
          {images.length > 1 && (
            <span className="px-2 py-0.5 rounded-full bg-black/70 text-white text-[11px] font-semibold flex items-center gap-1">
              <MdCollections size={12} /> {images.length}
            </span>
          )}
          {videos.length > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-sky-600/90 text-white text-[11px] font-semibold flex items-center gap-1">
              <MdVideocam size={12} /> {videos.length}
            </span>
          )}
        </div>
        <div className="absolute inset-0 bg-black/45 opacity-0 group-hover/media:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
          <MdRemoveRedEye size={17} /> View Project Details
        </div>
      </div>
    );
  }

  if (videos.length > 0) {
    return (
      <div className="mb-4 space-y-2">
        <MediaVideoPlayer asset={videos[0]} isDark={isDark} />
        {videos.length > 1 && (
          <p className="text-[11px] font-medium" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
            +{videos.length - 1} more video{videos.length - 1 > 1 ? 's' : ''} in project details
          </p>
        )}
      </div>
    );
  }

  if (project.mediaUrl && (project.mediaType === 'ppt' || project.mediaType === 'doc')) {
    return (
      <div className="flex items-center gap-2 mb-4 p-3 rounded-xl bg-white/10 border border-white/15">
        <MdDescription size={22} className="text-sky-400" />
        <a
          href={project.mediaUrl}
          download={project.mediaName ?? true}
          className="text-sm underline truncate"
          style={{ color: isDark ? '#c084fc' : '#0369a1' }}
        >
          {project.mediaName ?? 'Attached Project Document'}
        </a>
      </div>
    );
  }

  // Fallback banner when no media uploaded
  return (
    <div
      onClick={onOpenDetails}
      className="aspect-video rounded-xl mb-4 p-4 flex flex-col justify-between relative overflow-hidden border cursor-pointer"
      style={{
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)',
        background: isDark
          ? 'linear-gradient(135deg, rgba(139,92,246,0.15) 0%, rgba(59,130,246,0.12) 100%)'
          : 'linear-gradient(135deg, rgba(14,165,233,0.12) 0%, rgba(20,184,166,0.10) 100%)',
      }}
    >
      <div className="flex items-center justify-between">
        <div className="flex gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-red-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/80" />
        </div>
        <MdCode size={20} style={{ color: isDark ? '#a78bfa' : '#0ea5e9' }} />
      </div>
      <div className="mt-auto">
        <span
          className="text-xs font-mono font-medium px-2 py-0.5 rounded-md"
          style={{
            background: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.55)',
            color: isDark ? '#e0e7ff' : '#0369a1',
          }}
        >
          git:/{project.title ? project.title.toLowerCase().replace(/\s+/g, '-') : 'repo'}
        </span>
      </div>
    </div>
  );
}

export function Projects() {
  const { ref, inView } = useScrollReveal({ amount: 0.08 });
  const projects = useContentStore((s) => s.content.projects);
  const updateContent = useContentStore((s) => s.updateContent);
  const isEditMode = useEditModeStore((s) => s.isEditMode);
  const isDark = useThemeStore((s) => s.mode === 'dark');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [viewingProject, setViewingProject] = useState<Project | null>(null);
  const [lightboxState, setLightboxState] = useState<{
    images: LightboxImageItem[];
    initialIndex: number;
  } | null>(null);

  const saveProject = (proj: Project) => {
    const exists = projects.some((p) => p.id === proj.id);
    const updated = exists
      ? projects.map((p) => (p.id === proj.id ? proj : p))
      : [...projects, proj];
    updateContent({ projects: updated });
    setModalOpen(false);
    setEditing(null);
  };

  const deleteProject = async (proj: Project) => {
    if (!confirm(`Delete project "${proj.title || 'Untitled Project'}"?`)) return;
    await mediaService.deleteProjectMedia(proj);
    updateContent({ projects: projects.filter((p) => p.id !== proj.id) });
  };

  const openLightbox = async (projImages: MediaAsset[], startIndex: number, fallbackAlt: string) => {
    const resolved = await Promise.all(
      projImages.map(async (img) => ({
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
    <section id="projects" className="py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto">
        <motion.div
          ref={ref}
          variants={staggerContainer(0.12, 0.05)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {/* Header */}
          <motion.div
            variants={revealUp}
            className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4"
          >
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <MdRocketLaunch size={14} /> Featured Deployments
                </span>
              </div>
              <h2 className="section-heading">Featured Projects</h2>
              <p
                className="text-sm sm:text-base mt-2 max-w-xl"
                style={{ color: isDark ? '#cbd5e1' : '#f1f5f9', textShadow: isDark ? 'none' : '0 1px 6px rgba(0,0,0,0.45)' }}
              >
                A showcase of hands-on software development, open-source initiatives, and practical engineering solutions.
              </p>
            </div>

            {isEditMode && (
              <Button
                variant="secondary"
                size="sm"
                icon={<MdAdd />}
                onClick={() => {
                  setEditing(emptyProject());
                  setModalOpen(true);
                }}
              >
                Add Project
              </Button>
            )}
          </motion.div>

          {projects.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <p style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                {isEditMode ? 'No projects yet. Click "Add Project" to begin.' : 'Projects coming soon.'}
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {projects.map((project) => {
                const tags = getProjectTags(project);
                const githubHref = sanitizeExternalUrl(project.githubUrl);
                const liveHref = sanitizeExternalUrl(project.liveUrl);
                const images = getProjectImages(project);
                const videos = getProjectVideos(project);
                const hasDetails =
                  images.length > 0 ||
                  videos.length > 0 ||
                  project.description.length > 140 ||
                  Boolean(project.mediaUrl);

                return (
                  <motion.div key={project.id} variants={cardReveal}>
                    <div className="glass-card p-6 flex flex-col justify-between h-full relative group">
                      <div>
                        {/* Media / Code Preview */}
                        <CardMediaPreview
                          project={project}
                          isDark={isDark}
                          onOpenDetails={() => setViewingProject(project)}
                        />

                        {/* Title */}
                        <h4
                          className="font-display font-bold text-lg sm:text-xl leading-snug mb-2 cursor-pointer hover:underline"
                          style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}
                          onClick={() => setViewingProject(project)}
                        >
                          {project.title || 'Untitled Project'}
                        </h4>

                        {/* Description */}
                        <p
                          className="text-sm leading-relaxed mb-4 line-clamp-3"
                          style={{ color: isDark ? '#94a3b8' : '#475569' }}
                        >
                          {project.description ||
                            'An innovative project built to solve practical workflow and engineering challenges.'}
                        </p>

                        {/* Tech tags */}
                        <div className="flex flex-wrap gap-1.5 mb-5">
                          {tags.map((tag) => (
                            <span
                              key={tag}
                              className="text-xs px-2.5 py-0.5 rounded-md font-medium border"
                              style={{
                                background: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)',
                                borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)',
                                color: isDark ? '#cbd5e1' : '#334155',
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>

                      {/* Bottom action bar — ALWAYS show both GitHub Repository & Live Prototype side-by-side */}
                      <div
                        className="pt-4 border-t flex flex-col gap-3"
                        style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)' }}
                      >
                        <div className="grid grid-cols-2 gap-2">
                          {githubHref ? (
                            <a
                              href={githubHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border transition-all hover:scale-[1.02] whitespace-nowrap"
                              style={{
                                background: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)',
                                borderColor: isDark ? 'rgba(255,255,255,0.16)' : 'rgba(15,23,42,0.14)',
                                color: isDark ? '#f1f5f9' : '#0f172a',
                              }}
                            >
                              <FaGithub size={14} className="flex-shrink-0" />
                              <span className="truncate">GitHub Repo</span>
                              <FaExternalLinkAlt size={9} className="opacity-70 flex-shrink-0" />
                            </a>
                          ) : isEditMode ? (
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(project);
                                setModalOpen(true);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border border-dashed transition-all cursor-pointer whitespace-nowrap"
                              style={{
                                borderColor: isDark ? 'rgba(148,163,184,0.4)' : 'rgba(71,85,105,0.35)',
                                color: isDark ? '#94a3b8' : '#64748b',
                              }}
                              title="Add GitHub Repository URL"
                            >
                              <FaGithub size={14} className="flex-shrink-0" />
                              <span className="truncate">+ GitHub URL</span>
                            </button>
                          ) : (
                            <span
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border opacity-45 cursor-not-allowed whitespace-nowrap"
                              style={{
                                borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)',
                                color: isDark ? '#94a3b8' : '#64748b',
                              }}
                              title="GitHub Repository URL not added yet"
                            >
                              <FaGithub size={14} className="flex-shrink-0" />
                              <span className="truncate">GitHub Repo</span>
                            </span>
                          )}

                          {liveHref ? (
                            <a
                              href={liveHref}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-white transition-all hover:scale-[1.02] shadow-sm whitespace-nowrap"
                              style={{
                                background: isDark
                                  ? 'linear-gradient(135deg, #0284c7, #6366f1)'
                                  : 'linear-gradient(135deg, #15803d, #16a34a)',
                              }}
                            >
                              <MdOpenInNew size={14} className="flex-shrink-0" />
                              <span className="truncate">Live Prototype</span>
                            </a>
                          ) : isEditMode ? (
                            <button
                              type="button"
                              onClick={() => {
                                setEditing(project);
                                setModalOpen(true);
                              }}
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border border-dashed transition-all cursor-pointer whitespace-nowrap"
                              style={{
                                borderColor: isDark ? 'rgba(56,189,248,0.55)' : 'rgba(21,128,61,0.5)',
                                color: isDark ? '#7dd3fc' : '#15803d',
                                background: isDark ? 'rgba(56,189,248,0.08)' : 'rgba(21,128,61,0.06)',
                              }}
                              title="Add Live Prototype URL"
                            >
                              <MdOpenInNew size={14} className="flex-shrink-0" />
                              <span className="truncate">+ Live Prototype</span>
                            </button>
                          ) : (
                            <span
                              className="inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-semibold border opacity-55 cursor-not-allowed whitespace-nowrap"
                              style={{
                                borderColor: isDark ? 'rgba(56,189,248,0.28)' : 'rgba(21,128,61,0.28)',
                                color: isDark ? '#7dd3fc' : '#15803d',
                                background: isDark ? 'rgba(56,189,248,0.05)' : 'rgba(21,128,61,0.04)',
                              }}
                              title="Live Prototype URL not added yet"
                            >
                              <MdOpenInNew size={14} className="flex-shrink-0" />
                              <span className="truncate">Live Prototype</span>
                            </span>
                          )}
                        </div>

                        <div className="flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => setViewingProject(project)}
                            className="font-semibold flex items-center gap-1 hover:underline cursor-pointer"
                            style={{ color: isDark ? '#38bdf8' : '#0284c7' }}
                          >
                            <MdRemoveRedEye size={14} />
                            {hasDetails ? 'View Details & Media' : 'View Details'}
                          </button>

                          {(images.length > 0 || videos.length > 0) && (
                            <span style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                              {[
                                images.length > 0 ? `${images.length} img` : '',
                                videos.length > 0 ? `${videos.length} vid` : '',
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Edit controls */}
                      {isEditMode && (
                        <div className="flex gap-1 absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => {
                              setEditing(project);
                              setModalOpen(true);
                            }}
                            className="p-1.5 rounded-lg bg-slate-900/80 text-sky-400 hover:bg-slate-800 transition-colors cursor-pointer"
                            aria-label="Edit project"
                          >
                            <MdEdit size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteProject(project)}
                            className="p-1.5 rounded-lg bg-slate-900/80 text-red-400 hover:bg-red-500/20 transition-colors cursor-pointer"
                            aria-label="Delete project"
                          >
                            <MdDelete size={14} />
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </motion.div>
      </div>

      {/* Project Detail Modal (Screenshots Gallery + Embedded Video Player + Full Description + Links) */}
      <AnimatePresence>
        {viewingProject && (() => {
          const images = getProjectImages(viewingProject);
          const videos = getProjectVideos(viewingProject);
          const tags = getProjectTags(viewingProject);
          const githubHref = sanitizeExternalUrl(viewingProject.githubUrl);
          const liveHref = sanitizeExternalUrl(viewingProject.liveUrl);

          return (
            <div
              className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
              onClick={() => setViewingProject(null)}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.94, y: 12 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.94, y: 12 }}
                transition={{ duration: 0.2 }}
                className="w-full max-w-4xl max-h-[90vh] flex flex-col rounded-2xl border shadow-2xl overflow-hidden"
                style={{
                  background: isDark ? '#0f172a' : '#f8fafc',
                  borderColor: isDark ? 'rgba(139,92,246,0.3)' : 'rgba(15,23,42,0.12)',
                  color: isDark ? '#f1f5f9' : '#0f172a',
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div
                  className="px-6 py-4 border-b flex items-center justify-between gap-4"
                  style={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(15,23,42,0.08)' }}
                >
                  <div className="min-w-0">
                    <h3 className="font-display font-bold text-lg sm:text-xl truncate">
                      {viewingProject.title || 'Untitled Project'}
                    </h3>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {tags.map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] px-2 py-0.5 rounded-md font-medium border"
                          style={{
                            background: isDark ? 'rgba(56,189,248,0.12)' : 'rgba(21,128,61,0.08)',
                            borderColor: isDark ? 'rgba(56,189,248,0.28)' : 'rgba(21,128,61,0.2)',
                            color: isDark ? '#7dd3fc' : '#166534',
                          }}
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setViewingProject(null)}
                    className="p-2 rounded-xl hover:bg-black/10 transition-colors cursor-pointer flex-shrink-0"
                    aria-label="Close project details"
                  >
                    <MdClose size={22} />
                  </button>
                </div>

                {/* Modal Body */}
                <div className="flex-1 overflow-y-auto p-6 space-y-6">
                  {/* Action Links */}
                  <div className="flex flex-wrap gap-2.5">
                    {githubHref ? (
                      <a
                        href={githubHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition-all hover:scale-[1.02]"
                        style={{
                          background: isDark ? 'rgba(255,255,255,0.06)' : '#ffffff',
                          borderColor: isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.18)',
                          color: isDark ? '#f1f5f9' : '#0f172a',
                        }}
                      >
                        <FaGithub size={16} /> GitHub Repository
                        <FaExternalLinkAlt size={10} className="opacity-70" />
                      </a>
                    ) : (
                      <span
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border opacity-45 cursor-not-allowed"
                        style={{
                          borderColor: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(15,23,42,0.15)',
                          color: isDark ? '#94a3b8' : '#64748b',
                        }}
                      >
                        <FaGithub size={16} /> GitHub Repository
                      </span>
                    )}
                    {liveHref ? (
                      <a
                        href={liveHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-white transition-all hover:scale-[1.02] shadow-md"
                        style={{
                          background: isDark
                            ? 'linear-gradient(135deg, #0284c7, #6366f1)'
                            : 'linear-gradient(135deg, #15803d, #16a34a)',
                        }}
                      >
                        <MdOpenInNew size={16} /> Live Prototype
                      </a>
                    ) : (
                      <span
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold border opacity-55 cursor-not-allowed"
                        style={{
                          borderColor: isDark ? 'rgba(56,189,248,0.3)' : 'rgba(21,128,61,0.3)',
                          color: isDark ? '#7dd3fc' : '#15803d',
                        }}
                      >
                        <MdOpenInNew size={16} /> Live Prototype (Coming Soon)
                      </span>
                    )}
                  </div>

                  {/* Full Description */}
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider mb-2 opacity-70">
                      Overview
                    </h4>
                    <p
                      className="text-sm sm:text-base leading-relaxed whitespace-pre-line"
                      style={{ color: isDark ? '#cbd5e1' : '#334155' }}
                    >
                      {viewingProject.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Supporting Videos */}
                  {videos.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 opacity-80">
                        <MdVideocam size={16} className="text-sky-400" /> Demonstration Videos ({videos.length})
                      </h4>
                      <div className="space-y-4">
                        {videos.map((vid) => (
                          <MediaVideoPlayer key={vid.id} asset={vid} isDark={isDark} />
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Screenshots & Images Gallery */}
                  {images.length > 0 && (
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 opacity-80">
                        <MdCollections size={16} className="text-emerald-400" /> Screenshots &amp; Images ({images.length})
                      </h4>
                      <div className="grid sm:grid-cols-2 gap-3">
                        {images.map((img, i) => (
                          <div
                            key={img.id}
                            onClick={() => openLightbox(images, i, viewingProject.title)}
                            className="relative aspect-video rounded-xl overflow-hidden border cursor-pointer group/gal"
                            style={{
                              borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.12)',
                            }}
                          >
                            <MediaImage
                              asset={img}
                              alt={`${viewingProject.title} screenshot ${i + 1}`}
                              className="w-full h-full object-cover group-hover/gal:scale-105 transition-transform duration-300"
                            />
                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/gal:opacity-100 transition-opacity flex items-center justify-center gap-1.5 text-white text-xs font-semibold">
                              <MdRemoveRedEye size={18} /> Enlarge
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Legacy Document Attachment */}
                  {viewingProject.mediaUrl &&
                    (viewingProject.mediaType === 'ppt' || viewingProject.mediaType === 'doc') && (
                      <div className="flex items-center gap-2 p-3 rounded-xl border border-white/15 bg-black/10">
                        <MdDescription size={20} className="text-sky-400" />
                        <a
                          href={viewingProject.mediaUrl}
                          download={viewingProject.mediaName ?? true}
                          className="text-sm underline truncate"
                        >
                          {viewingProject.mediaName ?? 'Attached Project Document'}
                        </a>
                      </div>
                    )}
                </div>
              </motion.div>
            </div>
          );
        })()}
      </AnimatePresence>

      {/* Enlarged Image Lightbox */}
      {lightboxState && (
        <Lightbox
          isOpen={Boolean(lightboxState)}
          images={lightboxState.images}
          initialIndex={lightboxState.initialIndex}
          onClose={() => setLightboxState(null)}
        />
      )}

      {/* Unified shared Project Form Modal */}
      {editing && (
        <ProjectFormModal
          isOpen={modalOpen}
          initialProject={editing}
          isNew={!projects.some((p) => p.id === editing.id)}
          onSave={saveProject}
          onClose={() => {
            setModalOpen(false);
            setEditing(null);
          }}
        />
      )}
    </section>
  );
}
