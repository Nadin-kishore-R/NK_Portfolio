import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MdAdd, MdDelete, MdEdit, MdSchool, MdLocationOn } from 'react-icons/md';
import { FaGraduationCap } from 'react-icons/fa';
import { useScrollReveal, revealUp, revealLeft, staggerContainer, cardReveal } from '../hooks/useScrollReveal';
import { useContentStore, useEditModeStore, useThemeStore } from '../store';
import { Modal } from './ui/Modal';
import { FormField } from './ui/FormField';
import { Button } from './ui/Button';
import type { EducationEntry } from '../types/content';

const emptyEducation = (): EducationEntry => ({
  id: `edu-${Date.now()}`,
  level: 'schooling',
  institutionName: '',
  location: '',
  fieldOrBoard: '',
  yearRange: '',
  description: '',
});

interface EduCardProps {
  entry: EducationEntry;
  isEditMode: boolean;
  onEdit: () => void;
  onDelete: () => void;
  isDark: boolean;
}

function EduCard({ entry, isEditMode, onEdit, onDelete, isDark }: EduCardProps) {
  const isGrad = entry.level === 'graduation';
  const Icon = isGrad ? FaGraduationCap : MdSchool;

  return (
    <motion.div variants={cardReveal} className="glass-card p-6 relative group h-full flex flex-col justify-between">
      <div className="flex gap-4">
        {/* Icon */}
        <div
          className="flex-shrink-0 w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg"
          style={{
            background: isGrad
              ? (isDark ? 'linear-gradient(135deg,#7c3aed,#4f46e5)' : 'linear-gradient(135deg,#0ea5e9,#0284c7)')
              : (isDark ? 'linear-gradient(135deg,#a855f7,#7c3aed)' : 'linear-gradient(135deg,#14b8a6,#0d9488)'),
          }}
        >
          <Icon size={24} className="text-white" />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <h4
              className="font-display font-bold text-lg leading-snug"
              style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}
            >
              {entry.institutionName || 'Institution Name'}
            </h4>
          </div>

          <p
            className="text-sm font-semibold mt-1"
            style={{ color: isDark ? '#a5b4fc' : '#0284c7' }}
          >
            {entry.fieldOrBoard || 'Degree / Major'}
          </p>

          <div className="flex flex-wrap gap-2 mt-3 items-center">
            {entry.yearRange && (
              <span
                className="text-xs px-2.5 py-0.5 rounded-full border font-medium"
                style={{
                  borderColor: isDark ? 'rgba(129,140,248,0.3)' : 'rgba(56,189,248,0.3)',
                  color: isDark ? '#cbd5e1' : '#334155',
                  background: isDark ? 'rgba(129,140,248,0.08)' : 'rgba(56,189,248,0.07)',
                }}
              >
                📅 {entry.yearRange}
              </span>
            )}

            {entry.location && (
              <span
                className="text-xs px-2.5 py-0.5 rounded-full border font-medium flex items-center gap-1"
                style={{
                  borderColor: isDark ? 'rgba(192,132,252,0.3)' : 'rgba(20,184,166,0.3)',
                  color: isDark ? '#c084fc' : '#0f766e',
                  background: isDark ? 'rgba(192,132,252,0.08)' : 'rgba(20,184,166,0.07)',
                }}
              >
                <MdLocationOn size={13} /> {entry.location}
              </span>
            )}
          </div>

          {entry.description && (
            <p
              className="text-sm mt-3 leading-relaxed"
              style={{ color: isDark ? '#94a3b8' : '#475569' }}
            >
              {entry.description}
            </p>
          )}
        </div>
      </div>

      {/* Edit controls */}
      {isEditMode && (
        <div className="flex gap-1.5 absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={onEdit}
            className="p-1.5 rounded-lg glass text-sky-400 hover:bg-white/20 transition-colors"
            aria-label="Edit education entry"
          >
            <MdEdit size={14} />
          </button>
          <button
            onClick={onDelete}
            className="p-1.5 rounded-lg glass text-red-400 hover:bg-red-500/20 transition-colors"
            aria-label="Delete education entry"
          >
            <MdDelete size={14} />
          </button>
        </div>
      )}
    </motion.div>
  );
}

export function Education() {
  const { ref, inView } = useScrollReveal({ amount: 0.10 });
  const entries = useContentStore((s) => s.content.education);
  const updateContent = useContentStore((s) => s.updateContent);
  const isEditMode = useEditModeStore((s) => s.isEditMode);
  const isDark = useThemeStore((s) => s.mode === 'dark');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<EducationEntry | null>(null);

  const save = (entry: EducationEntry) => {
    const exists = entries.find((e) => e.id === entry.id);
    const updated = exists
      ? entries.map((e) => (e.id === entry.id ? entry : e))
      : [...entries, entry];
    updateContent({ education: updated });
    setModalOpen(false);
    setEditing(null);
  };

  const deleteEntry = (id: string) => {
    updateContent({ education: entries.filter((e) => e.id !== id) });
  };

  const graduation = entries.filter((e) => e.level === 'graduation');
  const schooling = entries.filter((e) => e.level === 'schooling');

  return (
    <section id="education" className="py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto">
        <motion.div
          ref={ref}
          variants={staggerContainer(0.12, 0.05)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {/* Section Header */}
          <motion.div variants={revealUp} className="flex flex-col sm:flex-row sm:items-end justify-between mb-12 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <FaGraduationCap size={14} /> Academic Journey
                </span>
              </div>
              <h2 className="section-heading">Education & Background</h2>
              <p className="text-sm sm:text-base mt-2 max-w-xl" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
                Foundational degrees, coursework, and formal training shaping my engineering mindset.
              </p>
            </div>

            {isEditMode && (
              <Button
                variant="secondary"
                size="sm"
                icon={<MdAdd />}
                onClick={() => { setEditing(emptyEducation()); setModalOpen(true); }}
              >
                Add Education
              </Button>
            )}
          </motion.div>

          {/* 2-Column Side-by-Side: Graduation vs Schooling */}
          <div className="grid md:grid-cols-2 gap-8">
            {/* Graduation / Higher Ed Column */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <FaGraduationCap size={20} style={{ color: isDark ? '#c084fc' : '#0284c7' }} />
                <h3 className="font-display font-bold text-lg" style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}>
                  Higher Education & Degrees
                </h3>
              </div>
              <div className="space-y-4">
                {graduation.length > 0 ? (
                  graduation.map((entry) => (
                    <EduCard
                      key={entry.id}
                      entry={entry}
                      isEditMode={isEditMode}
                      onEdit={() => { setEditing(entry); setModalOpen(true); }}
                      onDelete={() => deleteEntry(entry.id)}
                      isDark={isDark}
                    />
                  ))
                ) : (
                  <div className="glass-card p-6 text-center text-sm" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                    No degree records yet.
                  </div>
                )}
              </div>
            </div>

            {/* Schooling Column */}
            <div>
              <div className="flex items-center gap-2 mb-5">
                <MdSchool size={22} style={{ color: isDark ? '#818cf8' : '#14b8a6' }} />
                <h3 className="font-display font-bold text-lg" style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}>
                  Secondary & High School
                </h3>
              </div>
              <div className="space-y-4">
                {schooling.length > 0 ? (
                  schooling.map((entry) => (
                    <EduCard
                      key={entry.id}
                      entry={entry}
                      isEditMode={isEditMode}
                      onEdit={() => { setEditing(entry); setModalOpen(true); }}
                      onDelete={() => deleteEntry(entry.id)}
                      isDark={isDark}
                    />
                  ))
                ) : (
                  <div className="glass-card p-6 text-center text-sm" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                    No schooling records yet.
                  </div>
                )}
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Edit Modal */}
      {editing && (
        <Modal
          isOpen={modalOpen}
          onClose={() => { setModalOpen(false); setEditing(null); }}
          title="Education Entry"
          size="md"
        >
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-sm font-medium block mb-1" style={{ color: isDark ? '#e2e8f0' : '#1e293b' }}>
                Education Level
              </label>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                  <input
                    type="radio"
                    name="edu-level"
                    value="graduation"
                    checked={editing.level === 'graduation'}
                    onChange={() => setEditing({ ...editing, level: 'graduation' })}
                  />
                  Higher Education / Degree
                </label>
                <label className="flex items-center gap-2 text-sm cursor-pointer" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                  <input
                    type="radio"
                    name="edu-level"
                    value="schooling"
                    checked={editing.level === 'schooling'}
                    onChange={() => setEditing({ ...editing, level: 'schooling' })}
                  />
                  Schooling
                </label>
              </div>
            </div>

            <FormField
              id="edu-inst"
              label="Institution Name"
              value={editing.institutionName}
              onChange={(v) => setEditing({ ...editing, institutionName: v })}
              placeholder="e.g. Stanford University or Christ College"
              required
            />
            <FormField
              id="edu-field"
              label="Degree / Major / Board"
              value={editing.fieldOrBoard}
              onChange={(v) => setEditing({ ...editing, fieldOrBoard: v })}
              placeholder="e.g. Bachelor of Computer Science"
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                id="edu-years"
                label="Year Range"
                value={editing.yearRange}
                onChange={(v) => setEditing({ ...editing, yearRange: v })}
                placeholder="e.g. 2021 – 2025"
                required
              />
              <FormField
                id="edu-loc"
                label="Location"
                value={editing.location}
                onChange={(v) => setEditing({ ...editing, location: v })}
                placeholder="e.g. Chennai, India"
              />
            </div>
            <FormField
              id="edu-desc"
              label="Description / Specialization"
              type="textarea"
              value={editing.description ?? ''}
              onChange={(v) => setEditing({ ...editing, description: v })}
              rows={3}
            />
          </div>
          <div className="flex justify-end gap-2 mt-4">
            <Button variant="ghost" onClick={() => { setModalOpen(false); setEditing(null); }}>
              Cancel
            </Button>
            <Button onClick={() => save(editing)}>Save</Button>
          </div>
        </Modal>
      )}
    </section>
  );
}
