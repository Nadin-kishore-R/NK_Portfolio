import React, { useEffect, useRef, useState } from 'react';
import {
  MdClose,
  MdCloudUpload,
  MdDelete,
  MdDescription,
  MdArrowUpward,
  MdArrowDownward,
  MdRemoveRedEye,
} from 'react-icons/md';
import type {
  Certification,
  CertificationCategory,
  MediaAsset,
} from '../../types/content';
import {
  CERTIFICATION_CATEGORIES,
  getCertificationImages,
  inferCertificationCategory,
  mediaService,
  formatFileSize,
} from '../../services/mediaStore';
import { fileToDataUrl } from '../../utils/fileToDataUrl';
import { MediaImage } from '../ui/MediaAssetView';
import { Lightbox } from '../ui/Lightbox';

interface CertificationFormModalProps {
  isOpen: boolean;
  initialCert: Certification;
  isNew: boolean;
  onSave: (cert: Certification) => void;
  onClose: () => void;
}

export function CertificationFormModal({
  isOpen,
  initialCert,
  isNew,
  onSave,
  onClose,
}: CertificationFormModalProps) {
  const [title, setTitle] = useState(initialCert.title);
  const [description, setDescription] = useState(initialCert.description);
  const [category, setCategory] = useState<CertificationCategory>(
    inferCertificationCategory(initialCert)
  );
  const [organization, setOrganization] = useState(initialCert.organization ?? '');
  const [date, setDate] = useState(initialCert.date ?? '');
  const [images, setImages] = useState<MediaAsset[]>(() =>
    getCertificationImages(initialCert)
  );
  const [legacyImageUrl, setLegacyImageUrl] = useState<string | null>(
    initialCert.imageUrl
  );
  const [documentUrl, setDocumentUrl] = useState<string | null>(
    initialCert.documentUrl
  );
  const [documentName, setDocumentName] = useState<string | null>(
    initialCert.documentName ?? null
  );

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const docInputRef = useRef<HTMLInputElement>(null);
  const newlyUploadedRef = useRef<MediaAsset[]>([]);
  const removedAssetsRef = useRef<MediaAsset[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialCert.title);
    setDescription(initialCert.description);
    setCategory(inferCertificationCategory(initialCert));
    setOrganization(initialCert.organization ?? '');
    setDate(initialCert.date ?? '');
    setImages(getCertificationImages(initialCert));
    setLegacyImageUrl(initialCert.imageUrl);
    setDocumentUrl(initialCert.documentUrl);
    setDocumentName(initialCert.documentName ?? null);
    setUploading(false);
    setUploadProgress(0);
    setUploadStatus('');
    setError(null);
    newlyUploadedRef.current = [];
    removedAssetsRef.current = [];
  }, [isOpen, initialCert]);

  if (!isOpen) return null;

  const handleCancel = async () => {
    if (newlyUploadedRef.current.length > 0) {
      await mediaService.deleteMediaList(newlyUploadedRef.current);
      newlyUploadedRef.current = [];
    }
    onClose();
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    setError(null);
    const uploaded: MediaAsset[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadStatus(`Uploading image ${i + 1} of ${files.length}: ${file.name}`);
        const asset = await mediaService.uploadImage(file, (pct) => {
          const overall = Math.round(((i + pct / 100) / files.length) * 100);
          setUploadProgress(overall);
        });
        uploaded.push(asset);
        newlyUploadedRef.current.push(asset);
      }
      setImages((prev) => [...prev, ...uploaded]);
      setUploadStatus(`Uploaded ${uploaded.length} image${uploaded.length > 1 ? 's' : ''}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image.');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  };

  const handleRemoveImage = (asset: MediaAsset) => {
    setImages((prev) => prev.filter((img) => img.id !== asset.id));
    if (asset.url && asset.url === legacyImageUrl) {
      setLegacyImageUrl(null);
    }
    if (asset.storage === 'rtdb') {
      removedAssetsRef.current.push(asset);
    }
  };

  const moveImage = (idx: number, direction: 'up' | 'down') => {
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const temp = next[idx];
      next[idx] = next[target];
      next[target] = temp;
      return next;
    });
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 8 * 1024 * 1024) {
      setError('Document must be under 8 MB.');
      return;
    }
    setError(null);
    try {
      const url = await fileToDataUrl(file);
      setDocumentUrl(url);
      setDocumentName(file.name);
    } catch {
      setError('Failed to read selected document.');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a title for this entry.');
      return;
    }
    if (uploading) return;

    // Store images in exact user-specified order; keep legacy `imageUrl` only when there is a single inline image
    const shouldKeepLegacyInline =
      images.length === 1 &&
      Boolean(legacyImageUrl) &&
      images[0].url === legacyImageUrl &&
      images[0].id.startsWith('legacy-');

    const cleanLegacyUrl = shouldKeepLegacyInline ? legacyImageUrl : null;
    const savedImages = shouldKeepLegacyInline
      ? []
      : images.map((img) =>
          img.id.startsWith('legacy-cert-img-')
            ? { ...img, id: `inline-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` }
            : img
        );

    const updated: Certification = {
      ...initialCert,
      title: title.trim(),
      description: description.trim(),
      category,
      organization: organization.trim() || undefined,
      date: date.trim() || undefined,
      imageUrl: cleanLegacyUrl,
      images: savedImages,
      documentUrl,
      documentName,
    };

    // Clean up any RTDB assets the user explicitly removed before saving
    if (removedAssetsRef.current.length > 0) {
      // Do not delete an asset if it somehow remains in savedImages
      const keptIds = new Set(savedImages.map((a) => a.id));
      const toDelete = removedAssetsRef.current.filter((a) => !keptIds.has(a.id));
      await mediaService.deleteMediaList(toDelete);
      removedAssetsRef.current = [];
    }
    newlyUploadedRef.current = [];
    onSave(updated);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-md"
      onClick={handleCancel}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800">
          <div>
            <h4 className="font-display font-bold text-base sm:text-lg text-white">
              {isNew ? 'Add Certification / Achievement' : 'Edit Certification / Achievement'}
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Unified management across Course Completion, Achievements, and Participations.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <MdClose size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} className="flex-1 overflow-y-auto p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Category Selector */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1.5">
              Category *
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {CERTIFICATION_CATEGORIES.map((cat) => {
                const selected = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategory(cat.id)}
                    className={`px-3 py-2.5 rounded-xl text-xs font-semibold border text-left transition-all cursor-pointer ${
                      selected
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300 shadow-sm'
                        : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
              Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. AWS Certified Cloud Practitioner / I Prize – Hackathon"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>

          {/* Organization & Date */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                Issuing Organization / Event Name
              </label>
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g. Coursera, IEEE, AVANZARE V19.0"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
                Completion / Participation Date
              </label>
              <input
                type="date"
                value={/^\d{4}-\d{2}-\d{2}$/.test(date) ? date : ''}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white focus:outline-none focus:border-emerald-400"
                style={{ colorScheme: 'dark' }}
              />
              {date && !/^\d{4}-\d{2}-\d{2}$/.test(date) && (
                <p className="text-[11px] text-slate-400 mt-1">Current date text: {date}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
              Detailed Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what you learned, achieved, or contributed..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 resize-none"
            />
          </div>

          {/* Multiple Certificate Images Upload */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Certificate &amp; Supporting Images ({images.length})
                </label>
                <p className="text-[11px] text-slate-400">
                  Upload one or multiple images (JPG, PNG, WebP, GIF · max 12 MB each). First image is the cover preview.
                </p>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => imageInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
              >
                <MdCloudUpload size={16} /> Upload Images
              </button>
              <input
                ref={imageInputRef}
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={handleImageUpload}
              />
            </div>

            {uploading && (
              <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 space-y-1.5">
                <div className="flex justify-between text-xs text-slate-300">
                  <span className="truncate">{uploadStatus}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-400 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {images.map((asset, idx) => (
                  <div
                    key={asset.id}
                    className="rounded-xl overflow-hidden bg-slate-800 border border-slate-700 flex flex-col"
                  >
                    <div className="relative aspect-video bg-slate-950 overflow-hidden">
                      <MediaImage
                        asset={asset}
                        alt={asset.name}
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={(url) => setPreviewUrl(url)}
                      />
                      {idx === 0 && (
                        <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 text-[10px] font-bold">
                          Cover
                        </span>
                      )}
                    </div>
                    <div className="p-2 flex items-center justify-between gap-1 text-[10px] text-slate-400">
                      <span className="truncate flex-1" title={asset.name}>
                        {asset.size ? formatFileSize(asset.size) : asset.name}
                      </span>
                      <div className="flex items-center gap-0.5 flex-shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveImage(idx, 'up')}
                          className="p-1 rounded hover:bg-slate-700 hover:text-white disabled:opacity-25 cursor-pointer"
                          title="Move earlier"
                        >
                          <MdArrowUpward size={12} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === images.length - 1}
                          onClick={() => moveImage(idx, 'down')}
                          className="p-1 rounded hover:bg-slate-700 hover:text-white disabled:opacity-25 cursor-pointer"
                          title="Move later"
                        >
                          <MdArrowDownward size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            const url = await mediaService.resolveMediaUrl(asset);
                            if (url) setPreviewUrl(url);
                          }}
                          className="p-1 rounded hover:bg-slate-700 hover:text-sky-400 cursor-pointer"
                          title="Preview"
                        >
                          <MdRemoveRedEye size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(asset)}
                          className="p-1 rounded hover:bg-red-500/20 hover:text-red-400 cursor-pointer"
                          title="Remove image"
                        >
                          <MdDelete size={12} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Optional Document Upload (PDF / DOC) */}
          <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                Supporting Document (PDF / DOC, optional)
              </label>
              {documentName ? (
                <span className="text-xs text-sky-400 truncate block mt-0.5">
                  {documentName}
                </span>
              ) : (
                <span className="text-[11px] text-slate-400">No document attached</span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => docInputRef.current?.click()}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 cursor-pointer"
              >
                <MdDescription size={15} /> {documentUrl ? 'Replace' : 'Upload Doc'}
              </button>
              {documentUrl && (
                <button
                  type="button"
                  onClick={() => {
                    setDocumentUrl(null);
                    setDocumentName(null);
                  }}
                  className="text-xs text-red-400 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              )}
              <input
                ref={docInputRef}
                type="file"
                accept=".pdf,.doc,.docx"
                className="hidden"
                onChange={handleDocUpload}
              />
            </div>
          </div>

          {/* Actions Footer */}
          <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={handleCancel}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={uploading}
              className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs shadow-md shadow-emerald-500/20 disabled:opacity-50 cursor-pointer"
            >
              {uploading ? 'Uploading…' : 'Save Entry'}
            </button>
          </div>
        </form>
      </div>

      {previewUrl && (
        <Lightbox
          isOpen={Boolean(previewUrl)}
          imageUrl={previewUrl}
          onClose={() => setPreviewUrl(null)}
        />
      )}
    </div>
  );
}
