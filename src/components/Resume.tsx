import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { MdVisibility, MdDownload, MdUploadFile, MdDelete, MdDescription, MdCheckCircle } from 'react-icons/md';
import { useScrollReveal, revealUp, staggerContainer } from '../hooks/useScrollReveal';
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

          {/* Centered Resume Card */}
          <div className="max-w-xl mx-auto">
            <motion.div variants={revealUp} className="flex flex-col">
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
