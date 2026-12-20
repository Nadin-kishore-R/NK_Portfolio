import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MdVisibility, MdDownload, MdUploadFile, MdDelete, MdDescription, MdCheckCircle, MdSchool, MdWorkOutline, MdEmail } from 'react-icons/md';
import { useScrollReveal, revealUp, revealLeft, revealRight, staggerContainer } from '../hooks/useScrollReveal';
import { smoothScrollTo } from '../hooks/useSmoothScroll';
import { useContentStore, useEditModeStore, useThemeStore } from '../store';
import { Modal } from './ui/Modal';
import { PDFViewer } from './ui/PDFViewer';
import { Button } from './ui/Button';
import { fileToDataUrl } from '../utils/fileToDataUrl';

export function Resume() {
  const { ref, inView } = useScrollReveal({ amount: 0.10 });
  const resume = useContentStore((s) => s.content.resume);
  const profile = useContentStore((s) => s.content.profile);
  const updateContent = useContentStore((s) => s.updateContent);
  const isEditMode = useEditModeStore((s) => s.isEditMode);
  const isDark = useThemeStore((s) => s.mode === 'dark');

  const [viewerOpen, setViewerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      alert('Please upload a PDF file only.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('PDF is large (>5MB). It will be saved as base64 in localStorage. Consider using a smaller file or a URL.');
    }
    const url = await fileToDataUrl(file); // base64 — persists across sessions
    updateContent({
      resume: {
        fileUrl: url,
        fileName: file.name,
        uploadedAt: new Date().toISOString(),
      },
    });
  };

  const handleRemove = () => {
    updateContent({ resume: { fileUrl: null, fileName: null, uploadedAt: null } });
  };

  return (
    <section id="resume" className="py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-6xl mx-auto">
        <motion.div
          ref={ref}
          variants={staggerContainer(0.12, 0.05)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {/* Section Header */}
          <motion.div variants={revealUp} className="text-center max-w-2xl mx-auto mb-14">
            <h2 className="section-heading mb-4">Curriculum Vitae</h2>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
              A comprehensive summary of my education, technical background, accomplishments, and professional readiness.
            </p>
          </motion.div>

          {/* 2-Column Responsive Layout filling horizontal space */}
          <div className="grid md:grid-cols-12 gap-8 items-stretch">
            {/* Left Card: PDF Download & Actions (6 cols) */}
            <motion.div variants={revealLeft} className="md:col-span-6 flex flex-col">
              <div className="glass-card p-8 flex-1 flex flex-col justify-between items-center text-center relative group">
                <div className="flex flex-col items-center">
                  {/* Decorative Icon */}
                  <div
                    className="w-20 h-20 rounded-2xl flex items-center justify-center shadow-xl mb-6 transform group-hover:scale-105 transition-transform"
                    style={{
                      background: isDark
                        ? 'linear-gradient(135deg, #7c3aed, #4f46e5)'
                        : 'linear-gradient(135deg, #0284c7, #14b8a6)',
                    }}
                  >
                    <MdDescription size={40} className="text-white" />
                  </div>

                  <h3
                    className="font-display font-bold text-xl sm:text-2xl mb-1"
                    style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}
                  >
                    {resume.fileName ?? `${profile.name.replace(/\s+/g, '_')}_Resume.pdf`}
                  </h3>

                  <p className="text-xs mb-6" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                    {resume.uploadedAt
                      ? `Last updated: ${new Date(resume.uploadedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}`
                      : 'Standard Portfolio Edition · PDF Format'}
                  </p>

                  {/* Highlights list */}
                  <div className="flex flex-col gap-2.5 text-xs text-left w-full max-w-xs mb-8">
                    <div className="flex items-center gap-2" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                      <MdCheckCircle className="text-emerald-400 flex-shrink-0" size={16} />
                      <span>ATS-optimized layout and standard typography</span>
                    </div>
                    <div className="flex items-center gap-2" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                      <MdCheckCircle className="text-emerald-400 flex-shrink-0" size={16} />
                      <span>Verified academic milestones and technical skill sets</span>
                    </div>
                    <div className="flex items-center gap-2" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                      <MdCheckCircle className="text-emerald-400 flex-shrink-0" size={16} />
                      <span>Curated project highlights and repository links</span>
                    </div>
                  </div>
                </div>

                {/* Buttons — always show both, disabled if no PDF yet */}
                <div className="w-full flex flex-col sm:flex-row gap-3 justify-center">
                  <Button
                    variant="primary"
                    size="md"
                    icon={<MdVisibility />}
                    onClick={() => resume.fileUrl && setViewerOpen(true)}
                    className={`flex-1 ${!resume.fileUrl ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    {resume.fileUrl ? 'View Resume' : 'View Resume'}
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    icon={<MdDownload />}
                    onClick={() => {
                      if (!resume.fileUrl) return;
                      const a = document.createElement('a');
                      a.href = resume.fileUrl!;
                      a.download = resume.fileName ?? 'NK_Resume.pdf';
                      a.click();
                    }}
                    className={`flex-1 ${!resume.fileUrl ? 'opacity-40 cursor-not-allowed' : ''}`}
                  >
                    Download
                  </Button>
                </div>
                {!resume.fileUrl && (
                  <p className="text-xs mt-2 text-center" style={{ color: isDark ? '#64748b' : '#94a3b8' }}>
                    Resume coming soon
                  </p>
                )}

                {/* Edit mode controls */}
                {isEditMode && (
                  <div className="mt-6 pt-4 border-t border-white/10 w-full flex justify-center gap-3">
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={<MdUploadFile />}
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {resume.fileUrl ? 'Replace PDF' : 'Upload PDF'}
                    </Button>
                    {resume.fileUrl && (
                      <Button
                        variant="ghost"
                        size="sm"
                        icon={<MdDelete />}
                        onClick={handleRemove}
                        className="text-red-400"
                      >
                        Remove
                      </Button>
                    )}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf"
                      className="hidden"
                      onChange={handleUpload}
                    />
                  </div>
                )}
              </div>
            </motion.div>

            {/* Right Card: Executive Qualifications & Overview (6 cols) */}
            <motion.div variants={revealRight} className="md:col-span-6 flex flex-col">
              <div className="glass-card p-8 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-4">
                    <span
                      className="text-xs font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                      style={{
                        background: isDark ? 'rgba(129,140,248,0.12)' : 'rgba(14,165,233,0.12)',
                        color: isDark ? '#a5b4fc' : '#0284c7',
                      }}
                    >
                      Executive Summary
                    </span>
                  </div>

                  <h3
                    className="font-display font-bold text-xl sm:text-2xl mb-4"
                    style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}
                  >
                    Engineering & Academic Profile
                  </h3>

                  <p className="text-sm leading-relaxed mb-6" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
                    Passionate student of technology with strong foundations in computer science and full-stack software development. Driven to build responsive, modern, user-centric web applications and scalable software solutions.
                  </p>

                  {/* Summary bullets */}
                  <div className="space-y-4 mb-6">
                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-sky-500/10 text-sky-400 mt-0.5">
                        <MdSchool size={18} />
                      </div>
                      <div>
                        <h5 className="text-sm font-bold" style={{ color: isDark ? '#e2e8f0' : '#1e293b' }}>
                          Degree & Major
                        </h5>
                        <p className="text-xs" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                          {profile.degree || 'Bachelor of Engineering in Computer Science'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <div className="p-2 rounded-lg bg-teal-500/10 text-teal-400 mt-0.5">
                        <MdWorkOutline size={18} />
                      </div>
                      <div>
                        <h5 className="text-sm font-bold" style={{ color: isDark ? '#e2e8f0' : '#1e293b' }}>
                          Core Focus Areas
                        </h5>
                        <p className="text-xs" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                          Modern Web Apps, Front-end UI/UX, TypeScript, Python Algorithms
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Call to action connecting to contact */}
                <div
                  className="p-4 rounded-xl border flex items-center justify-between"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.2)',
                    borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                  }}
                >
                  <div className="text-xs">
                    <span className="font-bold block" style={{ color: isDark ? '#e2e8f0' : '#0f172a' }}>
                      Need a customized version?
                    </span>
                    <span style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                      Tailored for specific roles or technical domains.
                    </span>
                  </div>
                  <button
                    onClick={() => smoothScrollTo('#contact', { offset: -70 })}
                    className="text-xs font-semibold px-3 py-1.5 rounded-lg flex items-center gap-1 transition-all cursor-pointer hover:scale-105"
                    style={{
                      background: isDark ? 'rgba(192,132,252,0.15)' : 'rgba(14,165,233,0.15)',
                      color: isDark ? '#c084fc' : '#0284c7',
                    }}
                  >
                    <MdEmail size={14} /> Request
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* PDF Viewer modal */}
      {viewerOpen && resume.fileUrl && (
        <Modal
          isOpen={viewerOpen}
          onClose={() => setViewerOpen(false)}
          title={resume.fileName ?? 'Resume Preview'}
          size="lg"
        >
          <PDFViewer fileUrl={resume.fileUrl} fileName={resume.fileName ?? 'NK_Resume.pdf'} />
        </Modal>
      )}
    </section>
  );
}
