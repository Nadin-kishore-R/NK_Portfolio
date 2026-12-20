import React, { useEffect, useRef, useState } from 'react';
import {
  MdClose,
  MdCloudUpload,
  MdDelete,
  MdAdd,
  MdLink,
  MdVideocam,
  MdArrowUpward,
  MdArrowDownward,
  MdRemoveRedEye,
} from 'react-icons/md';
import { FaGithub } from 'react-icons/fa';
import type { MediaAsset, Project } from '../../types/content';
import {
  getProjectImages,
  getProjectVideos,
  isValidHttpUrl,
  mediaService,
  sanitizeExternalUrl,
  formatFileSize,
} from '../../services/mediaStore';
import { MediaImage } from '../ui/MediaAssetView';
import { Lightbox } from '../ui/Lightbox';

interface ProjectFormModalProps {
  isOpen: boolean;
  initialProject: Project;
  isNew: boolean;
  onSave: (project: Project) => void;
  onClose: () => void;
}

export function ProjectFormModal({
  isOpen,
  initialProject,
  isNew,
  onSave,
  onClose,
}: ProjectFormModalProps) {
  const [title, setTitle] = useState(initialProject.title);
  const [description, setDescription] = useState(initialProject.description);
  const [githubUrl, setGithubUrl] = useState(initialProject.githubUrl ?? '');
  const [liveUrl, setLiveUrl] = useState(initialProject.liveUrl ?? '');
  const [techInput, setTechInput] = useState('');
  const [technologies, setTechnologies] = useState<string[]>(
    initialProject.technologies ?? []
  );
  const [images, setImages] = useState<MediaAsset[]>(() =>
    getProjectImages(initialProject)
  );
  const [videos, setVideos] = useState<MediaAsset[]>(() =>
    getProjectVideos(initialProject)
  );
  const [videoUrlInput, setVideoUrlInput] = useState('');

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStatus, setUploadStatus] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const newlyUploadedRef = useRef<MediaAsset[]>([]);
  const removedAssetsRef = useRef<MediaAsset[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setTitle(initialProject.title);
    setDescription(initialProject.description);
    setGithubUrl(initialProject.githubUrl ?? '');
    setLiveUrl(initialProject.liveUrl ?? '');
    setTechnologies(initialProject.technologies ?? []);
    setTechInput('');
    setImages(getProjectImages(initialProject));
    setVideos(getProjectVideos(initialProject));
    setVideoUrlInput('');
    setUploading(false);
    setUploadProgress(0);
    setUploadStatus('');
    setError(null);
    newlyUploadedRef.current = [];
    removedAssetsRef.current = [];
  }, [isOpen, initialProject]);

  if (!isOpen) return null;

  const handleCancel = async () => {
    if (newlyUploadedRef.current.length > 0) {
      await mediaService.deleteMediaList(newlyUploadedRef.current);
      newlyUploadedRef.current = [];
    }
    onClose();
  };

  const addTech = () => {
    const parts = techInput
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    setTechnologies((prev) => {
      const existing = new Set(prev.map((p) => p.toLowerCase()));
      const additions = parts.filter((p) => !existing.has(p.toLowerCase()));
      return [...prev, ...additions];
    });
    setTechInput('');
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
          setUploadProgress(Math.round(((i + pct / 100) / files.length) * 100));
        });
        uploaded.push(asset);
        newlyUploadedRef.current.push(asset);
      }
      setImages((prev) => [...prev, ...uploaded]);
      setUploadStatus(`Uploaded ${uploaded.length} image${uploaded.length > 1 ? 's' : ''}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload project image.');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  };

  const handleVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    setError(null);
    const uploaded: MediaAsset[] = [];

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadStatus(`Uploading video ${i + 1} of ${files.length}: ${file.name}`);
        const asset = await mediaService.uploadVideo(file, (pct, stage) => {
          setUploadProgress(Math.round(((i + pct / 100) / files.length) * 100));
          if (stage) setUploadStatus(stage);
        });
        uploaded.push(asset);
        newlyUploadedRef.current.push(asset);
      }
      setVideos((prev) => [...prev, ...uploaded]);
      setUploadStatus(`Uploaded ${uploaded.length} video${uploaded.length > 1 ? 's' : ''}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload project video.');
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  };

  const handleAddExternalVideoUrl = () => {
    const trimmed = videoUrlInput.trim();
    if (!trimmed) return;
    if (!isValidHttpUrl(trimmed)) {
      setError('Please enter a valid video URL starting with https:// or http://');
      return;
    }
    const safe = sanitizeExternalUrl(trimmed);
    if (!safe) {
      setError('Unsupported video URL.');
      return;
    }
    const name = safe.split('/').pop()?.split('?')[0] || 'Demo Video';
    const mimeType = safe.toLowerCase().includes('.webm') ? 'video/webm' : 'video/mp4';
    setVideos((prev) => [
      ...prev,
      {
        id: `ext-vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        url: safe,
        storage: 'external',
        name,
        mimeType,
        kind: 'video',
        createdAt: new Date().toISOString(),
      },
    ]);
    setVideoUrlInput('');
    setError(null);
  };

  const handleRemoveImage = (asset: MediaAsset) => {
    setImages((prev) => prev.filter((img) => img.id !== asset.id));
    if (asset.storage === 'rtdb') removedAssetsRef.current.push(asset);
  };

  const handleRemoveVideo = (asset: MediaAsset) => {
    setVideos((prev) => prev.filter((v) => v.id !== asset.id));
    if (asset.storage === 'rtdb') removedAssetsRef.current.push(asset);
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

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a project title.');
      return;
    }
    if (!isValidHttpUrl(githubUrl)) {
      setError('Please enter a valid GitHub Repository URL.');
      return;
    }
    if (!isValidHttpUrl(liveUrl)) {
      setError('Please enter a valid Live Project URL.');
      return;
    }
    if (uploading) return;

    // Preserve legacy doc/ppt attachment if present; otherwise sync cleanly with new arrays
    const keepLegacyDoc =
      initialProject.mediaType === 'ppt' || initialProject.mediaType === 'doc';

    const updated: Project = {
      ...initialProject,
      title: title.trim(),
      description: description.trim(),
      githubUrl: githubUrl.trim() ? sanitizeExternalUrl(githubUrl) ?? '' : '',
      liveUrl: liveUrl.trim() ? sanitizeExternalUrl(liveUrl) ?? '' : '',
      technologies,
      images,
      videos,
      mediaType: keepLegacyDoc ? initialProject.mediaType : null,
      mediaUrl: keepLegacyDoc ? initialProject.mediaUrl : null,
      mediaName: keepLegacyDoc ? initialProject.mediaName : null,
    };

    if (removedAssetsRef.current.length > 0) {
      const keptIds = new Set([
        ...(updated.images ?? []).map((a) => a.id),
        ...(updated.videos ?? []).map((a) => a.id),
      ]);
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
              {isNew ? 'Add New Project' : 'Edit Project'}
            </h4>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure independent GitHub &amp; Live Prototype URLs, multiple screenshots, and demo videos.
            </p>
          </div>
          <button
            type="button"
            onClick={handleCancel}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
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

          {/* Title */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
              Project Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. TideTrack — Beach Condition Dashboard"
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
            />
          </div>

          {/* Description */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
              Detailed Project Description
            </label>
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what the project solves, its architecture, key features, and your role..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400 resize-none"
            />
          </div>

          {/* Independent URLs */}
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1 flex items-center gap-1.5">
                <FaGithub size={13} /> GitHub Repository URL
              </label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/username/repo"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
              <p className="text-[11px] text-slate-400 mt-1">Optional · Independent from Live URL</p>
            </div>
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1 flex items-center gap-1.5">
                <MdLink size={15} /> Live Prototype URL
              </label>
              <input
                type="url"
                value={liveUrl}
                onChange={(e) => setLiveUrl(e.target.value)}
                placeholder="https://your-project.web.app"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
              />
              <p className="text-[11px] text-slate-400 mt-1">Optional · Displays &quot;Live Prototype&quot; button</p>
            </div>
          </div>

          {/* Technologies & Tools */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-1">
              Technologies &amp; Tools Used
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={techInput}
                onChange={(e) => setTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addTech();
                  }
                }}
                placeholder="e.g. React, TypeScript, Firebase (press Enter or Add)"
                className="flex-1 px-3.5 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-emerald-400"
              />
              <button
                type="button"
                onClick={addTech}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white flex items-center gap-1 cursor-pointer"
              >
                <MdAdd size={16} /> Add
              </button>
            </div>
            {technologies.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2">
                {technologies.map((tech) => (
                  <span
                    key={tech}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 border border-slate-700 text-sky-300"
                  >
                    {tech}
                    <button
                      type="button"
                      onClick={() =>
                        setTechnologies((prev) => prev.filter((t) => t !== tech))
                      }
                      className="text-slate-400 hover:text-red-400 cursor-pointer ml-0.5"
                      aria-label={`Remove ${tech}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Upload Progress Bar */}
          {uploading && (
            <div className="p-3 rounded-xl bg-slate-800 border border-slate-700 space-y-1.5">
              <div className="flex justify-between text-xs text-slate-300">
                <span className="truncate">{uploadStatus}</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="w-full h-1.5 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-sky-400 transition-all duration-200"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          {/* Multiple Project Images */}
          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300">
                  Project Screenshots &amp; Images ({images.length})
                </label>
                <p className="text-[11px] text-slate-400">
                  Upload multiple screenshots. First image serves as the project card cover.
                </p>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => imageInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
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
                          title="Remove"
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

          {/* Supporting Project Videos (MP4 / WebM) */}
          <div className="pt-2 border-t border-slate-800 space-y-2.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                  <MdVideocam size={15} className="text-sky-400" />
                  Supporting Demo Videos ({videos.length})
                </label>
                <p className="text-[11px] text-slate-400">
                  Upload MP4 or WebM videos (max 20 MB each) or add a direct MP4/WebM URL below.
                </p>
              </div>
              <button
                type="button"
                disabled={uploading}
                onClick={() => videoInputRef.current?.click()}
                className="px-3.5 py-2 rounded-xl bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/30 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                <MdCloudUpload size={16} /> Upload Video
              </button>
              <input
                ref={videoInputRef}
                type="file"
                accept="video/mp4,video/webm,.mp4,.webm"
                multiple
                className="hidden"
                onChange={handleVideoUpload}
              />
            </div>

            {/* Optional direct external MP4/WebM URL */}
            <div className="flex gap-2">
              <input
                type="url"
                value={videoUrlInput}
                onChange={(e) => setVideoUrlInput(e.target.value)}
                placeholder="Or paste direct MP4/WebM video URL (https://...)"
                className="flex-1 px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="button"
                onClick={handleAddExternalVideoUrl}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-sky-300 cursor-pointer"
              >
                Add URL
              </button>
            </div>

            {videos.length > 0 && (
              <div className="space-y-2">
                {videos.map((vid) => (
                  <div
                    key={vid.id}
                    className="p-2.5 rounded-xl bg-slate-800 border border-slate-700 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <MdVideocam size={20} className="text-sky-400 flex-shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">{vid.name}</p>
                        <p className="text-[10px] text-slate-400">
                          {vid.mimeType}
                          {vid.size ? ` · ${formatFileSize(vid.size)}` : ''}
                          {vid.storage === 'external' ? ' · External URL' : ' · Cloud Stored'}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveVideo(vid)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-400 hover:bg-red-500/15 cursor-pointer"
                      title="Remove video"
                    >
                      <MdDelete size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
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
              {uploading ? 'Uploading…' : 'Save Project'}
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
