import React, { useState } from 'react';
import { motion, type Variants } from 'framer-motion';
import { MdAdd, MdDelete, MdEdit, MdExplore, MdFavorite } from 'react-icons/md';
import { useScrollReveal, revealUp, staggerContainer, cardReveal } from '../hooks/useScrollReveal';
import { useContentStore, useEditModeStore, useThemeStore } from '../store';
import { Modal } from './ui/Modal';
import { FormField } from './ui/FormField';
import { Button } from './ui/Button';
import type { Interest } from '../types/content';

const INTEREST_META: Record<string, { icon: string; tags: string[]; gradient: string }> = {
  'Web Development': {
    icon: '💻',
    tags: ['React', 'TypeScript', 'Tailwind CSS', 'Next.js'],
    gradient: 'linear-gradient(135deg, #0ea5e9, #38bdf8)',
  },
  'AI & Machine Learning': {
    icon: '🤖',
    tags: ['Deep Learning', 'Computer Vision', 'LLMs', 'Python'],
    gradient: 'linear-gradient(135deg, #8b5cf6, #c084fc)',
  },
  'UI/UX Design': {
    icon: '🎨',
    tags: ['Figma', 'Micro-interactions', 'Design Systems', 'Prototyping'],
    gradient: 'linear-gradient(135deg, #ec4899, #f43f5e)',
  },
  'Open Source & Community': {
    icon: '🌐',
    tags: ['GitHub', 'Collaboration', 'Documentation', 'Code Review'],
    gradient: 'linear-gradient(135deg, #10b981, #14b8a6)',
  },
  'Cloud & DevOps': {
    icon: '☁️',
    tags: ['Vercel', 'Docker', 'CI/CD Pipelines', 'APIs'],
    gradient: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
  },
  'Photography & Visual Arts': {
    icon: '📸',
    tags: ['Nature', 'Composition', 'Color Grading', 'Creative Eye'],
    gradient: 'linear-gradient(135deg, #06b6d4, #3b82f6)',
  },
};

const DEFAULT_GRADIENTS = [
  'linear-gradient(135deg, #0ea5e9, #38bdf8)',
  'linear-gradient(135deg, #8b5cf6, #c084fc)',
  'linear-gradient(135deg, #10b981, #14b8a6)',
  'linear-gradient(135deg, #f59e0b, #fbbf24)',
  'linear-gradient(135deg, #ec4899, #f43f5e)',
  'linear-gradient(135deg, #06b6d4, #3b82f6)',
];

const DEFAULT_ICONS = ['🚀', '💡', '🎧', '🔬', '📚', '🏄', '🌿', '🎯'];

const emptyInterest = (): Interest => ({
  id: `int-${Date.now()}`,
  title: '',
  description: '',
});

export function Interests() {
  const { ref, inView } = useScrollReveal({ amount: 0.10 });
  const interests = useContentStore((s) => s.content.interests);
  const updateContent = useContentStore((s) => s.updateContent);
  const isEditMode = useEditModeStore((s) => s.isEditMode);
  const isDark = useThemeStore((s) => s.mode === 'dark');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Interest | null>(null);

  const saveInterest = (item: Interest) => {
    const exists = interests.find((i) => i.id === item.id);
    const updated = exists
      ? interests.map((i) => (i.id === item.id ? item : i))
      : [...interests, item];
    updateContent({ interests: updated });
    setModalOpen(false);
    setEditing(null);
  };

  const deleteInterest = (id: string) =>
    updateContent({ interests: interests.filter((i) => i.id !== id) });

  return (
    <section id="interests" className="py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto">
        <motion.div
          ref={ref}
          variants={staggerContainer(0.10, 0.05)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {/* Header */}
          <motion.div variants={revealUp} className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <MdExplore size={14} /> Passion & Domains
                </span>
              </div>
              <h2 className="section-heading">Areas of Interest</h2>
              <p className="text-sm sm:text-base mt-2 max-w-xl" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
                The fields, creative outlets, and technical spheres that excite me, drive my curiosity, and inspire my projects.
              </p>
            </div>

            {isEditMode && (
              <Button
                variant="secondary"
                size="sm"
                icon={<MdAdd />}
                onClick={() => { setEditing(emptyInterest()); setModalOpen(true); }}
              >
                Add Interest
              </Button>
            )}
          </motion.div>

          {interests.length === 0 ? (
            <div className="glass-card p-12 text-center">
              <p style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                {isEditMode ? 'No interests added yet. Click "Add Interest" to begin.' : 'Interests coming soon.'}
              </p>
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {interests.map((item, i) => {
                const meta = INTEREST_META[item.title] ?? {
                  icon: DEFAULT_ICONS[i % DEFAULT_ICONS.length],
                  tags: ['Curiosity', 'Exploration', 'Deep Dive'],
                  gradient: DEFAULT_GRADIENTS[i % DEFAULT_GRADIENTS.length],
                };

                return (
                  <motion.div
                    key={item.id}
                    variants={cardReveal}
                    className="glass-card p-6 flex flex-col justify-between relative group"
                  >
                    <div>
                      {/* Top icon and title */}
                      <div className="flex items-center gap-3 mb-3">
                        <div
                          className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shadow-lg flex-shrink-0"
                          style={{
                            background: meta.gradient,
                            boxShadow: isDark
                              ? '0 8px 24px rgba(139,92,246,0.25)'
                              : '0 8px 20px rgba(14,165,233,0.2)',
                          }}
                        >
                          {meta.icon}
                        </div>
                        <div>
                          <h4
                            className="font-display font-bold text-base leading-tight"
                            style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}
                          >
                            {item.title}
                          </h4>
                          <span
                            className="text-xs font-medium"
                            style={{ color: isDark ? '#818cf8' : '#0284c7' }}
                          >
                            Area #{i + 1}
                          </span>
                        </div>
                      </div>

                      {/* Description */}
                      <p
                        className="text-sm leading-relaxed mb-4"
                        style={{ color: isDark ? '#94a3b8' : '#475569' }}
                      >
                        {item.description || 'Deep curiosity and hands-on dedication to mastering this domain.'}
                      </p>

                      {/* Tag pills filling the card content */}
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {meta.tags.map((tag) => (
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

                    {/* Edit controls */}
                    {isEditMode && (
                      <div className="flex gap-1.5 absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => { setEditing(item); setModalOpen(true); }}
                          className="p-1.5 rounded-lg glass text-sky-400 hover:bg-white/20 transition-colors"
                          aria-label="Edit interest"
                        >
                          <MdEdit size={14} />
                        </button>
                        <button
                          onClick={() => deleteInterest(item.id)}
                          className="p-1.5 rounded-lg glass text-red-400 hover:bg-red-500/20 transition-colors"
                          aria-label="Delete interest"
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
      </div>

      {/* Edit modal */}
      {editing && (
        <Modal
          isOpen={modalOpen}
          onClose={() => { setModalOpen(false); setEditing(null); }}
          title="Edit Area of Interest"
          size="sm"
        >
          <div className="flex flex-col gap-3">
            <FormField
              id="int-title"
              label="Title / Domain Name"
              value={editing.title}
              onChange={(v) => setEditing({ ...editing, title: v })}
              placeholder="e.g. Distributed Systems"
              required
            />
            <FormField
              id="int-desc"
              label="Description"
              type="textarea"
              value={editing.description ?? ''}
              onChange={(v) => setEditing({ ...editing, description: v })}
              placeholder="Why this area inspires you..."
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => { setModalOpen(false); setEditing(null); }}>
              Cancel
            </Button>
            <Button onClick={() => saveInterest(editing)}>Save</Button>
          </div>
        </Modal>
      )}
    </section>
  );
}
