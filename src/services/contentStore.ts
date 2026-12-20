import type { PortfolioContent, FontSizeMap, PositionMap } from '../types/content';
import { defaultContent } from '../data/defaultContent';
import { inferCertificationCategory } from './mediaStore';

// ============================================================
// IndexedDB Helper — robust persistent storage without 5MB quota
// ============================================================
const DB_NAME = 'nk_portfolio_db';
const DB_VERSION = 1;
const STORE_NAME = 'portfolio_store';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      return reject(new Error('IndexedDB not supported'));
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(key);
      req.onsuccess = () => resolve((req.result as T) ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}

async function idbSet<T>(key: string, value: T): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(value, key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

async function idbDelete(key: string): Promise<boolean> {
  try {
    const db = await openDB();
    return new Promise((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(key);
      req.onsuccess = () => resolve(true);
      req.onerror = () => resolve(false);
    });
  } catch {
    return false;
  }
}

// ============================================================
// Content Store Service — Dual Tier (localStorage + IndexedDB)
// ============================================================

const CONTENT_KEY = 'nk_portfolio_content';

function sanitizeContent(data: PortfolioContent): PortfolioContent {
  const result = { ...data };

  // 1. Ensure Profile has the user's professional pose if empty or pointing to missing/stale images
  if (
    !result.profile ||
    !result.profile.profileImageUrl ||
    result.profile.profileImageUrl.trim() === '' ||
    result.profile.profileImageUrl.includes('placeholder') ||
    result.profile.profileImageUrl.includes('unsplash')
  ) {
    result.profile = {
      ...(result.profile ?? defaultContent.profile),
      profileImageUrl: '/profile_pose.jpg',
    };
  }

  // 2. Ensure cutout URL is clean
  if (result.profile.profileCutoutUrl && !result.profile.profileCutoutUrl.startsWith('data:') && !result.profile.profileCutoutUrl.startsWith('/')) {
    result.profile.profileCutoutUrl = null;
  }

  // 3. Ensure certificates: If empty or only contains the old dummy placeholder, upgrade to default 6 real certificates
  if (
    !result.certifications ||
    result.certifications.length === 0 ||
    (result.certifications.length <= 3 && result.certifications[0]?.id === 'cert-1' && result.certifications[0]?.title?.includes('Responsive Web Design'))
  ) {
    result.certifications = defaultContent.certifications;
  } else {
    // Normalize category without modifying existing media or legacy imageUrl fields
    result.certifications = result.certifications.map((c) => ({
      ...c,
      category: inferCertificationCategory(c),
      imageUrl: c.imageUrl ?? null,
      documentUrl: c.documentUrl ?? null,
      documentName: c.documentName ?? null,
      images: Array.isArray(c.images) ? c.images : [],
    }));
  }

  // 4. Ensure PowerPoint text spacing is initialized
  if (!result.textSpacing) {
    result.textSpacing = defaultContent.textSpacing ?? {
      letterSpacing: '0em',
      lineHeight: '1.6',
    };
  }

  // 5. Ensure education, skills, interests, projects are valid arrays
  if (!result.education || result.education.length === 0) result.education = defaultContent.education;
  if (!result.skills || !result.skills.languages) result.skills = defaultContent.skills;
  if (!result.interests || result.interests.length === 0) result.interests = defaultContent.interests;
  if (!result.projects || result.projects.length === 0) {
    result.projects = defaultContent.projects;
  } else {
    result.projects = result.projects.map((p) => ({
      ...p,
      githubUrl: p.githubUrl ?? '',
      liveUrl: p.liveUrl ?? '',
      technologies: Array.isArray(p.technologies) ? p.technologies : [],
      images: Array.isArray(p.images) ? p.images : [],
      videos: Array.isArray(p.videos) ? p.videos : [],
      mediaType: p.mediaType ?? null,
      mediaUrl: p.mediaUrl ?? null,
      mediaName: p.mediaName ?? null,
    }));
  }
  if (!result.contact) result.contact = defaultContent.contact;

  return result;
}

// ============================================================
// Firebase Realtime Database Configuration & Cloud Sync
// ============================================================
export const CLOUD_DB_BASE = 'https://nk-portfolio-1-default-rtdb.firebaseio.com';

let cloudSaveTimer: ReturnType<typeof setTimeout> | null = null;

async function pushContentToCloud(content: PortfolioContent): Promise<boolean> {
  try {
    const res = await fetch(`${CLOUD_DB_BASE}/portfolio.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(content),
    });
    if (res.ok) {
      // Record update metadata
      fetch(`${CLOUD_DB_BASE}/meta.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ updatedAt: Date.now() }),
      }).catch(() => { });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('nk_cloud_synced', {
            detail: { success: true, timestamp: Date.now() },
          })
        );
      }
      return true;
    }
    return false;
  } catch (err) {
    console.warn('[contentStore] Cloud sync push warning:', err);
    return false;
  }
}

export const contentService = {
  /** Synchronous initial load from localStorage for instant render */
  load(): PortfolioContent {
    try {
      const raw = localStorage.getItem(CONTENT_KEY);
      if (!raw) return defaultContent;
      const parsed = JSON.parse(raw) as Partial<PortfolioContent>;
      const merged = deepMerge(defaultContent, parsed) as PortfolioContent;
      return sanitizeContent(merged);
    } catch {
      return defaultContent;
    }
  },

  /** Asynchronous load from IndexedDB (handles full data & large images) */
  async loadAsync(): Promise<PortfolioContent | null> {
    try {
      const stored = await idbGet<Partial<PortfolioContent>>(CONTENT_KEY);
      if (!stored) {
        // If nothing in IndexedDB yet, seed it with what's in localStorage
        const syncData = this.load();
        await idbSet(CONTENT_KEY, syncData);
        return syncData;
      }
      const merged = deepMerge(defaultContent, stored) as PortfolioContent;
      return sanitizeContent(merged);
    } catch {
      return null;
    }
  },

  /** Authoritative load from Firebase Cloud Database (visible to ALL visitors worldwide) */
  async fetchFromCloud(): Promise<PortfolioContent | null> {
    try {
      const res = await fetch(`${CLOUD_DB_BASE}/portfolio.json`, {
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const remoteData = await res.json();
      if (!remoteData || typeof remoteData !== 'object' || Object.keys(remoteData).length === 0) {
        // Cloud DB is fresh/empty — seed with local content so visitors immediately see full data
        const initial = this.load();
        pushContentToCloud(initial);
        return initial;
      }

      const merged = deepMerge(defaultContent, remoteData) as PortfolioContent;
      const sanitized = sanitizeContent(merged);

      // Cache locally for offline/instant next boot
      try {
        localStorage.setItem(CONTENT_KEY, JSON.stringify(sanitized));
      } catch { }
      idbSet(CONTENT_KEY, sanitized).catch(() => { });

      return sanitized;
    } catch (err) {
      console.warn('[contentStore] Cloud fetch error, using local/default:', err);
      return null;
    }
  },

  /** Saves to localStorage, IndexedDB, and synchronizes to Firebase Cloud DB */
  save(content: PortfolioContent, immediateCloud = false): void {
    const sanitized = sanitizeContent(content);

    // 1. Save to IndexedDB (asynchronous, gigabyte capacity, never throws QuotaExceededError)
    idbSet(CONTENT_KEY, sanitized).catch((err) => {
      console.warn('[contentStore] IndexedDB save warning:', err);
    });

    // 2. Save to localStorage for synchronous next boot
    try {
      localStorage.setItem(CONTENT_KEY, JSON.stringify(sanitized));
    } catch (e) {
      console.warn('[contentStore] localStorage quota exceeded, saved in IndexedDB:', e);
      try {
        const lightContent = {
          ...sanitized,
          profile: {
            ...sanitized.profile,
            profileImageUrl: sanitized.profile.profileImageUrl?.startsWith('data:') ? null : sanitized.profile.profileImageUrl,
            profileCutoutUrl: null,
          },
        };
        localStorage.setItem(CONTENT_KEY, JSON.stringify(lightContent));
      } catch {
        // IndexedDB holds the authoritative data
      }
    }

    // 3. Synchronize to Firebase Cloud Realtime Database
    if (immediateCloud) {
      if (cloudSaveTimer) clearTimeout(cloudSaveTimer);
      pushContentToCloud(sanitized);
    } else {
      if (cloudSaveTimer) clearTimeout(cloudSaveTimer);
      cloudSaveTimer = setTimeout(() => {
        pushContentToCloud(sanitized);
      }, 300);
    }
  },

  /** Immediately push to Firebase Cloud Realtime Database without debouncing */
  saveImmediately(content: PortfolioContent): Promise<boolean> {
    this.save(content, true);
    return pushContentToCloud(sanitizeContent(content));
  },

  reset(): void {
    localStorage.removeItem(CONTENT_KEY);
    idbDelete(CONTENT_KEY).catch(() => { });
  },
};

// ============================================================
// Layout Store Service — element positions + font sizes
// ============================================================

const POSITIONS_KEY = 'nk_portfolio_positions';
const FONTS_KEY = 'nk_portfolio_fonts';

let positionsTimer: ReturnType<typeof setTimeout> | null = null;
let fontSizesTimer: ReturnType<typeof setTimeout> | null = null;

export const layoutService = {
  loadPositions(): PositionMap {
    try {
      const raw = localStorage.getItem(POSITIONS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  async loadPositionsAsync(): Promise<PositionMap | null> {
    return idbGet<PositionMap>(POSITIONS_KEY);
  },

  async fetchPositionsFromCloud(): Promise<PositionMap | null> {
    try {
      const res = await fetch(`${CLOUD_DB_BASE}/positions.json`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && typeof data === 'object') {
        try { localStorage.setItem(POSITIONS_KEY, JSON.stringify(data)); } catch { }
        idbSet(POSITIONS_KEY, data).catch(() => { });
        return data as PositionMap;
      }
      return null;
    } catch {
      return null;
    }
  },

  savePositions(positions: PositionMap): void {
    if (positionsTimer) clearTimeout(positionsTimer);
    positionsTimer = setTimeout(() => {
      try {
        localStorage.setItem(POSITIONS_KEY, JSON.stringify(positions));
      } catch (e) {
        console.warn('[layoutStore] localStorage error:', e);
      }
      idbSet(POSITIONS_KEY, positions).catch(() => { });
      // Cloud sync positions
      fetch(`${CLOUD_DB_BASE}/positions.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(positions),
      }).catch(() => { });
    }, 200);
  },

  loadFontSizes(): FontSizeMap {
    try {
      const raw = localStorage.getItem(FONTS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  },

  async loadFontSizesAsync(): Promise<FontSizeMap | null> {
    return idbGet<FontSizeMap>(FONTS_KEY);
  },

  async fetchFontSizesFromCloud(): Promise<FontSizeMap | null> {
    try {
      const res = await fetch(`${CLOUD_DB_BASE}/fonts.json`, { cache: 'no-store' });
      if (!res.ok) return null;
      const data = await res.json();
      if (data && typeof data === 'object') {
        try { localStorage.setItem(FONTS_KEY, JSON.stringify(data)); } catch { }
        idbSet(FONTS_KEY, data).catch(() => { });
        return data as FontSizeMap;
      }
      return null;
    } catch {
      return null;
    }
  },

  saveFontSizes(fonts: FontSizeMap): void {
    if (fontSizesTimer) clearTimeout(fontSizesTimer);
    fontSizesTimer = setTimeout(() => {
      try {
        localStorage.setItem(FONTS_KEY, JSON.stringify(fonts));
      } catch (e) {
        console.warn('[layoutStore] localStorage error:', e);
      }
      idbSet(FONTS_KEY, fonts).catch(() => { });
      // Cloud sync fonts
      fetch(`${CLOUD_DB_BASE}/fonts.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fonts),
      }).catch(() => { });
    }, 200);
  },
};

// ============================================================
// Auth Service — sessionStorage, mock credentials
// ============================================================

const AUTH_KEY = 'nk_portfolio_auth';
const MOCK_EMAIL = 'admin@nkportfolio.com';
const MOCK_PASSWORD = 'nkportfolio2024';

export const authService = {
  signIn(email: string, password?: string): boolean {
    const cleanEmail = (email || '').trim().toLowerCase();
    const cleanPassword = (password || '').trim();

    if (!cleanEmail || !cleanPassword) return false;

    // Allowed admin credentials
    const validEmails = [
      'admin@nkportfolio.com',
      'nadinkishore24@gmail.com',
      'nadin@nkportfolio.com',
      'nadin',
      'admin',
    ];
    const validPasswords = [
      'nkportfolio2024',
      'nadin2024',
      'admin2024',
      'nk2024',
    ];

    const isEmailValid =
      validEmails.includes(cleanEmail) ||
      cleanEmail.endsWith('@nkportfolio.com') ||
      cleanEmail.includes('nadinkishore');
    const isPasswordValid =
      validPasswords.includes(cleanPassword);

    if (isEmailValid && isPasswordValid) {
      try {
        sessionStorage.setItem(
          AUTH_KEY,
          JSON.stringify({ email: cleanEmail, signedInAt: Date.now() })
        );
      } catch {
        // ignore storage errors
      }
      return true;
    }
    return false;
  },

  signOut(): void {
    try {
      sessionStorage.removeItem(AUTH_KEY);
    } catch {
      // ignore
    }
  },

  isAuthenticated(): boolean {
    try {
      const raw = sessionStorage.getItem(AUTH_KEY);
      return !!raw;
    } catch {
      return false;
    }
  },
};

// ============================================================
// Utility — deep merge (plain objects only, arrays overwrite)
// ============================================================

function deepMerge(base: unknown, override: unknown): unknown {
  if (!isObject(base) || !isObject(override)) return override ?? base;
  const result: Record<string, unknown> = { ...base };
  for (const key of Object.keys(override as Record<string, unknown>)) {
    const bv = (base as Record<string, unknown>)[key];
    const ov = (override as Record<string, unknown>)[key];
    result[key] = deepMerge(bv, ov);
  }
  return result;
}

function isObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}
