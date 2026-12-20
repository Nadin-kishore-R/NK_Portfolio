import type {
  Certification,
  CertificationCategory,
  MediaAsset,
  Project,
} from '../types/content';
import { optimizeImage } from '../utils/imageOptimizer';
import { fileToDataUrl } from '../utils/fileToDataUrl';

// ============================================================
// Media Store Service
// Uses the existing Firebase Realtime Database (/media/{id})
// paired with IndexedDB caching so uploaded images and videos
// persist across refreshes and are visible to all public visitors
// without inflating /portfolio.json or exceeding localStorage quotas.
// ============================================================

const CLOUD_DB_BASE = 'https://nk-portfolio-1-default-rtdb.firebaseio.com';

const MEDIA_DB_NAME = 'nk_portfolio_media_db';
const MEDIA_DB_VERSION = 1;
const MEDIA_STORE_NAME = 'media_blobs';

// Chunk size in binary bytes (~520 KB binary -> ~693 KB base64 JSON payload per chunk)
const VIDEO_CHUNK_BYTES = 520 * 1024;
export const MAX_IMAGE_SIZE_BYTES = 12 * 1024 * 1024; // 12 MB raw before compression
export const MAX_VIDEO_SIZE_BYTES = 20 * 1024 * 1024; // 20 MB for RTDB chunked storage

const ALLOWED_IMAGE_EXTS = ['jpg', 'jpeg', 'png', 'webp', 'gif'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm'];
const ALLOWED_VIDEO_EXTS = ['mp4', 'webm'];

export interface UploadProgressCallback {
  (percent: number, stage?: string): void;
}

// ── IndexedDB Cache Helpers ──
function openMediaDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB unavailable'));
    }
    const req = indexedDB.open(MEDIA_DB_NAME, MEDIA_DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(MEDIA_STORE_NAME)) {
        db.createObjectStore(MEDIA_STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGetMedia(id: string): Promise<string | Blob | null> {
  try {
    const db = await openMediaDB();
    return new Promise((resolve) => {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readonly');
      const req = tx.objectStore(MEDIA_STORE_NAME).get(id);
      req.onsuccess = () => resolve((req.result as string | Blob) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbSetMedia(id: string, value: string | Blob): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
      tx.objectStore(MEDIA_STORE_NAME).put(value, id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore cache errors
  }
}

async function idbDeleteMedia(id: string): Promise<void> {
  try {
    const db = await openMediaDB();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(MEDIA_STORE_NAME, 'readwrite');
      tx.objectStore(MEDIA_STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    });
  } catch {
    // ignore cache errors
  }
}

// ── In-memory caches (Object URLs + deduped fetch promises) ──
const objectUrlCache = new Map<string, string>();
const inflightFetches = new Map<string, Promise<string | null>>();

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function getExt(name: string): string {
  return name.split('.').pop()?.toLowerCase() ?? '';
}

function uint8ToBase64(bytes: Uint8Array): string {
  let binary = '';
  const step = 0x8000;
  for (let i = 0; i < bytes.length; i += step) {
    binary += String.fromCharCode(...bytes.subarray(i, i + step));
  }
  return btoa(binary);
}

function base64ToUint8(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// ── URL Validation Helper ──
export function sanitizeExternalUrl(url: string | undefined | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^javascript:/i.test(trimmed) || /^data:/i.test(trimmed)) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function isValidHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true; // optional field
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// ── Category Helpers (shared across public section & admin portal) ──
export const CERTIFICATION_CATEGORIES: {
  id: CertificationCategory;
  label: string;
  shortLabel: string;
  description: string;
}[] = [
  {
    id: 'course-completion',
    label: 'Course Completion',
    shortLabel: 'Courses',
    description: 'Completed courses, technical trainings, and accredited certifications.',
  },
  {
    id: 'achievements',
    label: 'Achievements',
    shortLabel: 'Achievements',
    description: 'Awards, prizes, patents, recognitions, and notable accomplishments.',
  },
  {
    id: 'participations',
    label: 'Participations',
    shortLabel: 'Participations',
    description: 'Hackathons, technical events, workshops, competitions, seminars, and camps.',
  },
];

export function inferCertificationCategory(cert: Certification): CertificationCategory {
  if (
    cert.category === 'course-completion' ||
    cert.category === 'achievements' ||
    cert.category === 'participations'
  ) {
    return cert.category;
  }
  const text = `${cert.title} ${cert.description}`.toLowerCase();
  if (
    text.includes('prize') ||
    text.includes('award') ||
    text.includes('patent') ||
    text.includes('winner') ||
    text.includes('rank') ||
    text.includes('class representative') ||
    text.includes('first') ||
    text.includes('honor') ||
    text.includes('recognition')
  ) {
    return 'achievements';
  }
  if (
    text.includes('course') ||
    text.includes('coursera') ||
    text.includes('udemy') ||
    text.includes('nptel') ||
    text.includes('specialization') ||
    text.includes('bootcamp') ||
    text.includes('responsive web design') ||
    text.includes('certification in')
  ) {
    return 'course-completion';
  }
  return 'participations';
}

export function getCategoryLabel(category: CertificationCategory): string {
  return CERTIFICATION_CATEGORIES.find((c) => c.id === category)?.label ?? 'Achievements';
}

// ── Backwards-compatible media list extractors ──
export function getCertificationImages(cert: Certification): MediaAsset[] {
  const list: MediaAsset[] = [];
  if (Array.isArray(cert.images) && cert.images.length > 0) {
    list.push(...cert.images);
  }
  // Include legacy single imageUrl if not already represented
  if (cert.imageUrl && cert.imageUrl.trim() !== '') {
    const alreadyPresent = list.some((img) => img.url === cert.imageUrl);
    if (!alreadyPresent) {
      list.unshift({
        id: `legacy-cert-img-${cert.id}`,
        url: cert.imageUrl,
        storage: cert.imageUrl.startsWith('data:') ? 'inline' : 'external',
        name: `${cert.title || 'Certificate'}.png`,
        mimeType: 'image/png',
        kind: 'image',
      });
    }
  }
  return list;
}

export function getProjectImages(project: Project): MediaAsset[] {
  const list: MediaAsset[] = [];
  if (Array.isArray(project.images) && project.images.length > 0) {
    list.push(...project.images);
  }
  if (project.mediaType === 'image' && project.mediaUrl) {
    const alreadyPresent = list.some((img) => img.url === project.mediaUrl);
    if (!alreadyPresent) {
      list.unshift({
        id: `legacy-proj-img-${project.id}`,
        url: project.mediaUrl,
        storage: project.mediaUrl.startsWith('data:') ? 'inline' : 'external',
        name: project.mediaName ?? `${project.title || 'Project'} screenshot`,
        mimeType: 'image/webp',
        kind: 'image',
      });
    }
  }
  return list;
}

export function getProjectVideos(project: Project): MediaAsset[] {
  const list: MediaAsset[] = [];
  if (Array.isArray(project.videos) && project.videos.length > 0) {
    list.push(...project.videos);
  }
  if (project.mediaType === 'video' && project.mediaUrl) {
    const alreadyPresent = list.some((v) => v.url === project.mediaUrl);
    if (!alreadyPresent) {
      list.unshift({
        id: `legacy-proj-vid-${project.id}`,
        url: project.mediaUrl,
        storage: project.mediaUrl.startsWith('data:') ? 'inline' : 'external',
        name: project.mediaName ?? `${project.title || 'Project'} demo.mp4`,
        mimeType: 'video/mp4',
        kind: 'video',
      });
    }
  }
  return list;
}

// ── Public Media Service API ──
export const mediaService = {
  /** Validate and upload an image to Firebase RTDB /media/{id} (compressed) */
  async uploadImage(
    file: File,
    onProgress?: UploadProgressCallback
  ): Promise<MediaAsset> {
    const ext = getExt(file.name);
    if (!file.type.startsWith('image/') && !ALLOWED_IMAGE_EXTS.includes(ext)) {
      throw new Error(`"${file.name}" is not a supported image format (use JPG, PNG, WebP, or GIF).`);
    }
    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      throw new Error(`"${file.name}" exceeds the 12 MB image upload limit.`);
    }

    onProgress?.(15, 'Optimizing image…');
    const dataUrl =
      ext === 'gif'
        ? await fileToDataUrl(file)
        : await optimizeImage(file, 1400, 1400, 0.84);

    const id = makeId('img');
    const mimeMatch = dataUrl.match(/^data:([^;]+);/);
    const mimeType = mimeMatch ? mimeMatch[1] : file.type || 'image/webp';
    const approxBytes = Math.round((dataUrl.length * 3) / 4);

    const payload = {
      id,
      name: file.name,
      mimeType,
      size: approxBytes,
      kind: 'image' as const,
      dataUrl,
      createdAt: new Date().toISOString(),
    };

    onProgress?.(55, 'Uploading to cloud…');
    const res = await fetch(`${CLOUD_DB_BASE}/media/${id}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      throw new Error(`Failed to upload "${file.name}" (HTTP ${res.status}).`);
    }

    await idbSetMedia(id, dataUrl);
    objectUrlCache.set(id, dataUrl);
    onProgress?.(100, 'Uploaded');

    return {
      id,
      storage: 'rtdb',
      name: file.name,
      mimeType,
      size: approxBytes,
      kind: 'image',
      createdAt: payload.createdAt,
    };
  },

  /** Validate and upload an MP4/WebM video to Firebase RTDB in chunks */
  async uploadVideo(
    file: File,
    onProgress?: UploadProgressCallback
  ): Promise<MediaAsset> {
    const ext = getExt(file.name);
    if (!ALLOWED_VIDEO_TYPES.includes(file.type) && !ALLOWED_VIDEO_EXTS.includes(ext)) {
      throw new Error(`"${file.name}" must be an MP4 or WebM video file.`);
    }
    if (file.size > MAX_VIDEO_SIZE_BYTES) {
      throw new Error(
        `"${file.name}" (${formatFileSize(file.size)}) exceeds the 20 MB upload limit. Please compress it or paste a direct video URL.`
      );
    }

    const id = makeId('vid');
    const mimeType = file.type || (ext === 'webm' ? 'video/webm' : 'video/mp4');
    const totalChunks = Math.max(1, Math.ceil(file.size / VIDEO_CHUNK_BYTES));
    const createdAt = new Date().toISOString();

    onProgress?.(5, 'Preparing video…');

    const meta = {
      id,
      name: file.name,
      mimeType,
      size: file.size,
      kind: 'video' as const,
      chunkCount: totalChunks,
      createdAt,
    };

    try {
      const metaRes = await fetch(`${CLOUD_DB_BASE}/media/${id}/meta.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(meta),
      });
      if (!metaRes.ok) {
        throw new Error(`Failed to initialize video upload (HTTP ${metaRes.status}).`);
      }

      for (let i = 0; i < totalChunks; i++) {
        const start = i * VIDEO_CHUNK_BYTES;
        const end = Math.min(file.size, start + VIDEO_CHUNK_BYTES);
        const slice = file.slice(start, end);
        const buf = await slice.arrayBuffer();
        const b64 = uint8ToBase64(new Uint8Array(buf));

        const chunkRes = await fetch(`${CLOUD_DB_BASE}/media/${id}/chunks/${i}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(b64),
        });
        if (!chunkRes.ok) {
          throw new Error(`Failed uploading chunk ${i + 1}/${totalChunks} (HTTP ${chunkRes.status}).`);
        }

        const pct = Math.round(10 + ((i + 1) / totalChunks) * 85);
        onProgress?.(pct, `Uploading part ${i + 1} of ${totalChunks}…`);
      }

      await idbSetMedia(id, file);
      const blobUrl = URL.createObjectURL(file);
      objectUrlCache.set(id, blobUrl);
      onProgress?.(100, 'Uploaded');

      return {
        id,
        storage: 'rtdb',
        name: file.name,
        mimeType,
        size: file.size,
        kind: 'video',
        chunkCount: totalChunks,
        createdAt,
      };
    } catch (err) {
      // Cleanup partial upload on failure so no orphaned chunks stay in RTDB
      await fetch(`${CLOUD_DB_BASE}/media/${id}.json`, { method: 'DELETE' }).catch(() => {});
      throw err;
    }
  },

  /** Resolve a MediaAsset to a displayable/playable URL (cached in memory + IndexedDB) */
  async resolveMediaUrl(
    asset: MediaAsset,
    onProgress?: UploadProgressCallback
  ): Promise<string | null> {
    if (asset.url) return asset.url;
    if (asset.storage !== 'rtdb') return null;

    const cachedMem = objectUrlCache.get(asset.id);
    if (cachedMem) {
      onProgress?.(100);
      return cachedMem;
    }

    const existingPromise = inflightFetches.get(asset.id);
    if (existingPromise) return existingPromise;

    const promise = (async () => {
      try {
        // 1. Check IndexedDB cache first
        const local = await idbGetMedia(asset.id);
        if (typeof local === 'string' && local.length > 0) {
          objectUrlCache.set(asset.id, local);
          onProgress?.(100);
          return local;
        }
        if (local instanceof Blob) {
          const url = URL.createObjectURL(local);
          objectUrlCache.set(asset.id, url);
          onProgress?.(100);
          return url;
        }

        // 2. Fetch from Firebase RTDB
        if (asset.kind === 'image') {
          onProgress?.(30, 'Loading image…');
          const res = await fetch(`${CLOUD_DB_BASE}/media/${asset.id}.json`);
          if (!res.ok) return null;
          const record = (await res.json()) as { dataUrl?: string } | null;
          if (!record?.dataUrl) return null;
          await idbSetMedia(asset.id, record.dataUrl);
          objectUrlCache.set(asset.id, record.dataUrl);
          onProgress?.(100);
          return record.dataUrl;
        }

        // Video: fetch chunks sequentially with progress feedback
        const chunkCount = asset.chunkCount ?? 0;
        if (chunkCount <= 0) return null;
        const parts: Uint8Array[] = [];
        for (let i = 0; i < chunkCount; i++) {
          const res = await fetch(`${CLOUD_DB_BASE}/media/${asset.id}/chunks/${i}.json`);
          if (!res.ok) return null;
          const b64 = (await res.json()) as string | null;
          if (!b64) return null;
          parts.push(base64ToUint8(b64));
          onProgress?.(Math.round(((i + 1) / chunkCount) * 100), `Loading video ${i + 1}/${chunkCount}…`);
        }

        const blob = new Blob(parts as BlobPart[], { type: asset.mimeType || 'video/mp4' });
        await idbSetMedia(asset.id, blob);
        const url = URL.createObjectURL(blob);
        objectUrlCache.set(asset.id, url);
        return url;
      } catch (err) {
        console.warn('[mediaStore] Failed to resolve media:', asset.id, err);
        return null;
      } finally {
        inflightFetches.delete(asset.id);
      }
    })();

    inflightFetches.set(asset.id, promise);
    return promise;
  },

  /** Delete a single media asset from Firebase RTDB and local cache */
  async deleteMedia(asset: MediaAsset): Promise<void> {
    if (asset.storage !== 'rtdb') return;
    const prevObj = objectUrlCache.get(asset.id);
    if (prevObj && prevObj.startsWith('blob:')) {
      try {
        URL.revokeObjectURL(prevObj);
      } catch {
        // ignore
      }
    }
    objectUrlCache.delete(asset.id);
    await idbDeleteMedia(asset.id);
    try {
      await fetch(`${CLOUD_DB_BASE}/media/${asset.id}.json`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.warn('[mediaStore] Failed to delete remote media:', asset.id, err);
    }
  },

  /** Delete multiple media assets (safe no-op for inline/external assets) */
  async deleteMediaList(assets: MediaAsset[]): Promise<void> {
    const rtdbAssets = assets.filter((a) => a.storage === 'rtdb');
    await Promise.allSettled(rtdbAssets.map((a) => this.deleteMedia(a)));
  },

  /** Delete all media associated with a certification entry */
  async deleteCertificationMedia(cert: Certification): Promise<void> {
    if (Array.isArray(cert.images) && cert.images.length > 0) {
      await this.deleteMediaList(cert.images);
    }
  },

  /** Delete all media associated with a project entry */
  async deleteProjectMedia(project: Project): Promise<void> {
    const assets: MediaAsset[] = [];
    if (Array.isArray(project.images)) assets.push(...project.images);
    if (Array.isArray(project.videos)) assets.push(...project.videos);
    if (assets.length > 0) {
      await this.deleteMediaList(assets);
    }
  },
};
