import React, { useState } from 'react';
import { motion, type Variants } from 'framer-motion';
import { FaGithub, FaLinkedin, FaWhatsapp } from 'react-icons/fa';
import { MdPhone, MdEmail, MdEdit, MdCheck, MdClose, MdSend, MdLocationOn, MdAccessTime, MdContentCopy, MdOpenInNew } from 'react-icons/md';
import { useScrollReveal, revealUp, revealLeft, revealRight, staggerContainer, staggerItem } from '../hooks/useScrollReveal';
import { useContentStore, useEditModeStore, useThemeStore } from '../store';

const cleanDisplayUrl = (url: string, fallback: string) => {
  if (!url) return fallback;
  return url.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '');
};

const ensureAbsoluteUrl = (url: string) => {
  if (!url) return '#';
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
};

const contactLinks = (contact: { phone: string; whatsapp: string; linkedin: string; github: string; email: string; }) => [
  {
    key: 'email',
    icon: <MdEmail size={22} />,
    label: 'Email (Gmail)',
    value: contact.email,
    // Directly opens Gmail web compose with the recipient filled in
    href: `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(contact.email)}`,
    color: 'from-sky-400 to-blue-600',
  },
  {
    key: 'phone',
    icon: <MdPhone size={22} />,
    label: 'Phone Call',
    value: contact.phone,
    href: `tel:${contact.phone.replace(/[^0-9+]/g, '')}`,
    color: 'from-teal-400 to-emerald-600',
  },
  {
    key: 'whatsapp',
    icon: <FaWhatsapp size={20} />,
    label: 'WhatsApp Chat',
    value: contact.whatsapp.startsWith('+') ? contact.whatsapp : `+${contact.whatsapp}`,
    href: `https://wa.me/${contact.whatsapp.replace(/[^0-9]/g, '')}`,
    color: 'from-green-400 to-emerald-600',
  },
  {
    key: 'linkedin',
    icon: <FaLinkedin size={20} />,
    label: 'LinkedIn Profile',
    value: cleanDisplayUrl(contact.linkedin, 'linkedin.com/in/nadin-k'),
    href: ensureAbsoluteUrl(contact.linkedin),
    color: 'from-blue-500 to-indigo-600',
  },
  {
    key: 'github',
    icon: <FaGithub size={20} />,
    label: 'GitHub Portfolio',
    value: cleanDisplayUrl(contact.github, 'github.com/nadin-k'),
    href: ensureAbsoluteUrl(contact.github),
    color: 'from-purple-500 to-violet-700',
  },
];

export function Contact() {
  const { ref, inView } = useScrollReveal({ amount: 0.10 });
  const contact = useContentStore((s) => s.content.contact);
  const updateContent = useContentStore((s) => s.updateContent);
  const isEditMode = useEditModeStore((s) => s.isEditMode);
  const isDark = useThemeStore((s) => s.mode === 'dark');

  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Quick message form state
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitted, setSubmitted] = useState(false);

  const startEdit = (key: string, currentValue: string) => {
    setEditingKey(key);
    setEditValue(currentValue);
  };

  const saveEdit = () => {
    if (editingKey) {
      updateContent({ contact: { ...contact, [editingKey]: editValue } });
    }
    setEditingKey(null);
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;
    const mailto = `mailto:${contact.email}?subject=${encodeURIComponent(formData.subject || 'Portfolio Inquiry from ' + formData.name)}&body=${encodeURIComponent(`Hi Nadin,\n\n${formData.message}\n\nFrom: ${formData.name} (${formData.email})`)}`;
    window.location.href = mailto;
    setSubmitted(true);
    setTimeout(() => setSubmitted(false), 5000);
  };

  const links = contactLinks(contact);

  return (
    <section id="contact" className="py-24 px-4 sm:px-6 lg:px-8 relative">
      <div className="max-w-7xl mx-auto">
        <motion.div
          ref={ref}
          variants={staggerContainer(0.12, 0.05)}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {/* Header */}
          <motion.div variants={revealUp} className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="section-heading mb-4">Get In Touch</h2>
            <p className="text-sm sm:text-base leading-relaxed" style={{ color: isDark ? '#94a3b8' : '#475569' }}>
              Whether you have a project idea, want to collaborate, or simply wish to say hello, my inbox is always open!
            </p>
          </motion.div>

          {/* 2-Column Balanced Grid occupying the wide screen */}
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Direct Channels & Status (7 cols) */}
            <motion.div variants={revealLeft} className="lg:col-span-7 flex flex-col gap-6">
              {/* Status & Availability card */}
              <div className="glass-card p-6 border border-white/10">
                <div className="flex flex-wrap gap-4 items-center justify-between">
                  <div className="flex items-center gap-3">
                    <span className="relative flex h-3 w-3">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                    </span>
                    <div>
                      <h4 className="text-sm font-bold" style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}>
                        Open to New Opportunities
                      </h4>
                      <p className="text-xs" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                        Full-time positions, internships & selected freelance work
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-medium" style={{ color: isDark ? '#cbd5e1' : '#475569' }}>
                    <div className="flex items-center gap-1">
                      <MdLocationOn className="text-sky-400" size={16} />
                      <span>Tamil Nadu, India</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <MdAccessTime className="text-emerald-400" size={16} />
                      <span>Response: &lt; 24h</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Direct channels list */}
              <div className="glass-card p-6 sm:p-8 space-y-4">
                <h3 className="font-display font-bold text-lg mb-4" style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}>
                  Direct Contact Methods
                </h3>

                <div className="space-y-3">
                  {links.map((link) => (
                    <div key={link.key} className="relative">
                      {isEditMode && editingKey === link.key ? (
                        /* Edit mode: inline edit field */
                        <div
                          className="flex items-center gap-3 p-3 rounded-xl border"
                          style={{
                            background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.2)',
                            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                          }}
                        >
                          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${link.color} flex items-center justify-center text-white shadow-md flex-shrink-0`}>
                            {link.icon}
                          </div>
                          <div className="flex items-center gap-2 flex-1 min-w-0">
                            <input
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEdit();
                                if (e.key === 'Escape') setEditingKey(null);
                              }}
                              className="flex-1 text-sm glass border border-sky-400 rounded-lg px-2 py-1"
                              style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                              autoFocus
                            />
                            <button onClick={saveEdit} title="Save" className="p-1 rounded-lg text-emerald-400 hover:bg-white/20 flex-shrink-0">
                              <MdCheck size={18} />
                            </button>
                            <button onClick={() => setEditingKey(null)} title="Cancel" className="p-1 rounded-lg text-red-400 hover:bg-white/20 flex-shrink-0">
                              <MdClose size={18} />
                            </button>
                          </div>
                        </div>
                      ) : (
                        /* Normal mode: entire row is a clickable link */
                        <a
                          href={link.href}
                          target={['email', 'linkedin', 'github', 'whatsapp'].includes(link.key) ? '_blank' : undefined}
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-3 rounded-xl border transition-all duration-200 cursor-pointer group/contact"
                          style={{
                            background: isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.2)',
                            borderColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)',
                            textDecoration: 'none',
                          }}
                          onMouseEnter={e => {
                            (e.currentTarget as HTMLElement).style.borderColor = isDark ? 'rgba(129,140,248,0.35)' : 'rgba(34,197,94,0.4)';
                            (e.currentTarget as HTMLElement).style.background = isDark ? 'rgba(129,140,248,0.08)' : 'rgba(34,197,94,0.08)';
                          }}
                          onMouseLeave={e => {
                            (e.currentTarget as HTMLElement).style.borderColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
                            (e.currentTarget as HTMLElement).style.background = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.2)';
                          }}
                        >
                          <div className="flex items-center gap-3.5 min-w-0 flex-1">
                            <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${link.color} flex items-center justify-center text-white shadow-md flex-shrink-0 transition-transform duration-150 group-hover/contact:scale-110`}>
                              {link.icon}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: isDark ? '#94a3b8' : '#4b7a4b' }}>
                                {link.label}
                              </p>
                              <span className="text-sm font-semibold truncate block" style={{ color: isDark ? '#e2e8f0' : '#14532d' }}>
                                {link.value}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 ml-2 flex-shrink-0">
                            {/* External link icon for social and web links */}
                            {['email', 'linkedin', 'github', 'whatsapp'].includes(link.key) && (
                              <MdOpenInNew size={14} style={{ color: isDark ? '#94a3b8' : '#4b7a4b', opacity: 0.7 }} />
                            )}
                            {/* Copy button */}
                            <button
                              onClick={(e) => { e.preventDefault(); copyToClipboard(link.value, link.key); }}
                              className="p-2 rounded-lg hover:bg-white/20 transition-colors"
                              style={{ color: isDark ? '#818cf8' : '#22c55e' }}
                              title="Copy to clipboard"
                            >
                              {copiedKey === link.key ? <MdCheck size={16} className="text-emerald-400" /> : <MdContentCopy size={16} />}
                            </button>
                            {/* Edit button */}
                            {isEditMode && (
                              <button
                                onClick={(e) => { e.preventDefault(); startEdit(link.key, (contact as unknown as Record<string, string>)[link.key]); }}
                                className="p-2 rounded-lg hover:bg-white/20 transition-colors"
                                style={{ color: isDark ? '#818cf8' : '#22c55e' }}
                              >
                                <MdEdit size={16} />
                              </button>
                            )}
                          </div>
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Right Column: Quick Message Form (5 cols) */}
            <motion.div variants={revealRight} className="lg:col-span-5">
              <div className="glass-card p-6 sm:p-8">
                <h3 className="font-display font-bold text-lg sm:text-xl mb-1" style={{ color: isDark ? '#f1f5f9' : '#0c4a6e' }}>
                  Send a Quick Message
                </h3>
                <p className="text-xs sm:text-sm mb-6" style={{ color: isDark ? '#94a3b8' : '#64748b' }}>
                  Have a question or proposal? Drop your details and message below.
                </p>

                {submitted ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="p-6 rounded-2xl text-center border"
                    style={{
                      background: isDark ? 'rgba(16,185,129,0.15)' : 'rgba(16,185,129,0.1)',
                      borderColor: 'rgba(16,185,129,0.3)',
                    }}
                  >
                    <div className="w-12 h-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto mb-3">
                      <MdCheck size={28} />
                    </div>
                    <h4 className="font-bold text-emerald-400 mb-1">Message Prepared!</h4>
                    <p className="text-xs" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                      Your email client has been launched with the details. Thank you for connecting!
                    </p>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="John Doe"
                        className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/20 focus:outline-none focus:border-sky-400 text-sm transition-all"
                        style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                        Email Address *
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="john@example.com"
                        className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/20 focus:outline-none focus:border-sky-400 text-sm transition-all"
                        style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                        Subject
                      </label>
                      <input
                        type="text"
                        value={formData.subject}
                        onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                        placeholder="Project Collaboration / Opportunity"
                        className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/20 focus:outline-none focus:border-sky-400 text-sm transition-all"
                        style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-bold uppercase tracking-wider mb-1" style={{ color: isDark ? '#cbd5e1' : '#334155' }}>
                        Message *
                      </label>
                      <textarea
                        required
                        rows={4}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Tell me about your project or inquiry..."
                        className="w-full px-3.5 py-2.5 rounded-xl glass border border-white/20 focus:outline-none focus:border-sky-400 text-sm transition-all resize-none"
                        style={{ color: isDark ? '#f1f5f9' : '#0f172a' }}
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-3 px-6 rounded-xl font-semibold text-white flex items-center justify-center gap-2 shadow-lg hover:shadow-xl hover:scale-[1.01] active:scale-[0.99] transition-all"
                      style={{
                        background: isDark
                          ? 'linear-gradient(135deg, #7c3aed, #4f46e5)'
                          : 'linear-gradient(135deg, #0284c7, #0ea5e9)',
                      }}
                    >
                      <MdSend size={18} />
                      <span>Send Message</span>
                    </button>
                  </form>
                )}
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
