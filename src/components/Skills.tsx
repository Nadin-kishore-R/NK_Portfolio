import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MdAdd, MdDelete, MdCode, MdBuild, MdCloudQueue, MdPsychology, MdAutoAwesome } from 'react-icons/md';
import { useScrollReveal, revealUp, staggerContainer, cardReveal, chipReveal } from '../hooks/useScrollReveal';
import { useContentStore, useEditModeStore, useThemeStore } from '../store';
import { Chip } from './ui/Chip';

interface SkillGroupProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  items: string[];
  color: 'ocean' | 'seafoam' | 'sand';
  accentGradient: string;
  isEditMode: boolean;
  isDark: boolean;
  onAdd: (value: string) => void;
  onRemove: (index: number) => void;
  startIndex?: number;
}

function SkillGroup({
  title,
  subtitle,
  icon,
  items,
  color,
  accentGradient,
  isEditMode,
  isDark,
  onAdd,
  onRemove,
  startIndex = 0,
}: SkillGroupProps) {
  const [newItem, setNewItem] = useState('');

  return (
    <div
      className="glass-card p-6 flex flex-col justify-between h-full relative group transition-all duration-200"
    >
      <div>
        {/* Card Header with Icon & Badge */}
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-md flex-shrink-0"
            style={{ background: accentGradient }}
          >
            {icon}
          </div>
          <div>
            <h3
              className="font-display font-bold text-lg leading-tight"
              style={{ color: isDark ? '#ffffff' : '#064e3b' }}
            >
              {title}
            </h3>
            <p className="text-xs font-medium" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
              {subtitle} · <span className="font-semibold text-emerald-400">{items.length} skills</span>
            </p>
          </div>
        </div>

        {/* Skill Chips */}
        <div className="flex flex-wrap gap-2 pt-1">
          {items.map((item, i) => (
            <Chip
              key={item + i}
              label={item}
              color={color}
              onRemove={isEditMode ? () => onRemove(i) : undefined}
            />
          ))}
        </div>
      </div>

      {/* Edit Mode Add Form */}
      {isEditMode && (
        <div className="mt-4 pt-3 border-t border-white/10 flex gap-2 items-center">
          <input
            value={newItem}
            onChange={(e) => setNewItem(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newItem.trim()) {
                onAdd(newItem.trim());
                setNewItem('');
              }
            }}
            placeholder={`Add to ${title}…`}
            className="flex-1 px-3 py-1.5 rounded-lg text-sm glass border border-dashed border-sky-400/50 focus:outline-none focus:border-sky-400 transition-all"
            style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
          />
          <button
            onClick={() => {
              if (newItem.trim()) {
                onAdd(newItem.trim());
                setNewItem('');
              }
            }}
            className="p-2 rounded-lg bg-sky-500/20 text-sky-400 hover:bg-sky-500/30 transition-colors"
            aria-label="Add skill"
          >
            <MdAdd size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

const PROFICIENCY_METERS = [
  { name: 'Frontend Engineering (React / TS)', level: 95, color: 'from-sky-400 to-blue-500' },
  { name: 'UI/UX Design & Micro-Interactions', level: 90, color: 'from-teal-400 to-emerald-500' },
  { name: 'Cloud & Deployment (Vercel, Git)', level: 88, color: 'from-violet-400 to-purple-600' },
  { name: 'Clean Architecture & Code Quality', level: 92, color: 'from-amber-400 to-orange-500' },
];

export function Skills() {
  const { ref, inView } = useScrollReveal({ amount: 0.10 });
  const content = useContentStore((s) => s.content);
  const updateContent = useContentStore((s) => s.updateContent);
  const isEditMode = useEditModeStore((s) => s.isEditMode);
  const isDark = useThemeStore((s) => s.mode === 'dark');

  const { skills } = content;

  const update = (key: keyof typeof skills, newList: string[]) =>
    updateContent({ skills: { ...skills, [key]: newList } });

  const add = (key: keyof typeof skills, val: string) =>
    update(key, [...skills[key], val]);

  const remove = (key: keyof typeof skills, idx: number) =>
    update(key, skills[key].filter((_, i) => i !== idx));

  const totalSkillsCount =
    skills.languages.length +
    skills.tools.length +
    skills.platforms.length +
    skills.softSkills.length;

  return (
    <section id="skills" className="py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto">
        <motion.div
          ref={ref}
          variants={staggerContainer(0.12, 0.05)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {/* Section Header */}
          <motion.div variants={revealUp} className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-4">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="p-1.5 rounded-lg bg-sky-500/10 text-sky-400 border border-sky-500/20 text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <MdAutoAwesome size={14} /> Expertise & Stack
                </span>
              </div>
              <h2 className="section-heading">Skills & Capabilities</h2>
              <p className="text-sm sm:text-base mt-2 max-w-xl" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
                A structured breakdown of my programming languages, frameworks, cloud tooling, and interpersonal strengths.
              </p>
            </div>

            {/* Total count badge */}
            <div
              className="glass px-4 py-2 rounded-2xl border flex items-center gap-3 self-start md:self-auto"
              style={{
                borderColor: isDark ? 'rgba(139,92,246,0.25)' : 'rgba(56,189,248,0.3)',
                background: isDark ? 'rgba(15,8,40,0.5)' : 'rgba(255,255,255,0.25)',
              }}
            >
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? '#cbd5e1' : '#0369a1' }}>
                {totalSkillsCount} Core Competencies
              </span>
            </div>
          </motion.div>

          {/* 4-Card Balanced Grid occupying all space */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            <SkillGroup
              title="Languages"
              subtitle="Programming & Syntax"
              icon={<MdCode size={22} />}
              items={skills.languages}
              color="ocean"
              accentGradient={isDark ? 'linear-gradient(135deg, #6366f1, #8b5cf6)' : 'linear-gradient(135deg, #0284c7, #0ea5e9)'}
              isEditMode={isEditMode}
              isDark={isDark}
              onAdd={(v) => add('languages', v)}
              onRemove={(i) => remove('languages', i)}
              startIndex={0}
            />

            <SkillGroup
              title="Frameworks & Tools"
              subtitle="Libraries & Dev Ecosystem"
              icon={<MdBuild size={20} />}
              items={skills.tools}
              color="seafoam"
              accentGradient={isDark ? 'linear-gradient(135deg, #8b5cf6, #d946ef)' : 'linear-gradient(135deg, #0d9488, #14b8a6)'}
              isEditMode={isEditMode}
              isDark={isDark}
              onAdd={(v) => add('tools', v)}
              onRemove={(i) => remove('tools', i)}
              startIndex={skills.languages.length}
            />

            <SkillGroup
              title="Platforms & Cloud"
              subtitle="Deployment & Environments"
              icon={<MdCloudQueue size={22} />}
              items={skills.platforms}
              color="sand"
              accentGradient={isDark ? 'linear-gradient(135deg, #3b82f6, #06b6d4)' : 'linear-gradient(135deg, #d97706, #f59e0b)'}
              isEditMode={isEditMode}
              isDark={isDark}
              onAdd={(v) => add('platforms', v)}
              onRemove={(i) => remove('platforms', i)}
              startIndex={skills.languages.length + skills.tools.length}
            />

            <SkillGroup
              title="Soft Skills"
              subtitle="Collaboration & Mindset"
              icon={<MdPsychology size={22} />}
              items={skills.softSkills}
              color="ocean"
              accentGradient={isDark ? 'linear-gradient(135deg, #ec4899, #f43f5e)' : 'linear-gradient(135deg, #0284c7, #38bdf8)'}
              isEditMode={isEditMode}
              isDark={isDark}
              onAdd={(v) => add('softSkills', v)}
              onRemove={(i) => remove('softSkills', i)}
              startIndex={skills.languages.length + skills.tools.length + skills.platforms.length}
            />
          </div>

          {/* Proficiency Breakdown Banner occupying bottom space */}
          <div
            className="glass-card p-6 sm:p-8"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
              <div>
                <h4
                  className="font-display font-bold text-lg sm:text-xl"
                  style={{ color: isDark ? '#ffffff' : '#064e3b' }}
                >
                  Technical Mastery & Engineering Standards
                </h4>
                <p className="text-xs sm:text-sm" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                  Self-assessed focus and implementation depth across core technical domains.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400">
                <span>Continuously Expanding</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6">
              {PROFICIENCY_METERS.map((meter, i) => (
                <div key={meter.name} className="space-y-2">
                  <div className="flex justify-between items-center text-xs sm:text-sm font-semibold">
                    <span style={{ color: isDark ? '#f8fafc' : '#0f172a' }}>{meter.name}</span>
                    <span style={{ color: isDark ? '#38bdf8' : '#0284c7' }}>{meter.level}%</span>
                  </div>
                  <div
                    className="h-2.5 w-full rounded-full overflow-hidden p-0.5"
                    style={{
                      background: isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)',
                    }}
                  >
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${meter.color} transition-all duration-700 ease-out`}
                      style={{
                        width: inView ? `${meter.level}%` : '0%',
                        transitionDelay: `${100 + i * 80}ms`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
