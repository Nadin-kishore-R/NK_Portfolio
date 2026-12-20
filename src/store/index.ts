import { create } from 'zustand';

// ── Theme mode constants ──
// Mountains/evergreen hills — lush green morning mist panorama
export const LIGHT_BG = '/mountains_bg.jpg';
// Normal space: clean, tranquil, deep dark starfield space view
export const DARK_BG  = '/space_bg.jpg';
import { contentService, layoutService, authService } from '../services/contentStore';
import type { PortfolioContent, FontSizeMap, PositionMap, TextSpacing } from '../types/content';

// ============================================================
// Edit Mode Store
// ============================================================
export type AdminTab =
  | 'dashboard'
  | 'profile'
  | 'education'
  | 'skills'
  | 'interests'
  | 'certificates'
  | 'projects'
  | 'resume'
  | 'contact'
  | 'settings';

interface EditModeState {
  isEditMode: boolean;
  setEditMode: (val: boolean) => void;
  showAdminPortal: boolean;
  setShowAdminPortal: (val: boolean) => void;
  activeAdminTab: AdminTab;
  setActiveAdminTab: (tab: AdminTab) => void;
}

export const useEditModeStore = create<EditModeState>((set) => ({
  isEditMode: false,
  setEditMode: (val) => set({ isEditMode: val }),
  showAdminPortal: false,
  setShowAdminPortal: (val) => set({ showAdminPortal: val }),
  activeAdminTab: 'certificates',
  setActiveAdminTab: (tab) => set({ activeAdminTab: tab }),
}));

// ============================================================
// Auth Store
// ============================================================
interface AuthState {
  isAuthenticated: boolean;
  userEmail: string;
  signIn: (email: string, password: string) => boolean;
  signOut: () => void;
}

export const useAuthStore = create<AuthState>(() => ({
  isAuthenticated: authService.isAuthenticated(),
  userEmail: 'nadinkishore24@gmail.com',

  signIn: (email, password) => {
    const ok = authService.signIn(email, password);
    if (ok) {
      useAuthStore.setState({ isAuthenticated: true, userEmail: email });
      useEditModeStore.setState({ isEditMode: true, showAdminPortal: true });
    }
    return ok;
  },

  signOut: () => {
    authService.signOut();
    useAuthStore.setState({ isAuthenticated: false });
    useEditModeStore.setState({ isEditMode: false, showAdminPortal: false });
  },
}));

// ============================================================
// Content Store
// ============================================================
interface ContentState {
  content: PortfolioContent;
  fontSizes: FontSizeMap;
  positions: PositionMap;
  setContent: (content: PortfolioContent) => void;
  updateContent: (partial: Partial<PortfolioContent>) => void;
  setTextSpacing: (spacing: Partial<TextSpacing>) => void;
  setFontSize: (id: string, size: number) => void;
  setPosition: (id: string, pos: { x: number; y: number }) => void;
  saveAll: () => void;
  resetContent: () => void;
}

export function applyTextSpacing(spacing?: TextSpacing) {
  if (typeof document === 'undefined' || !spacing) return;
  if (spacing.letterSpacing) {
    document.documentElement.style.setProperty('--user-letter-spacing', spacing.letterSpacing);
  }
  if (spacing.lineHeight) {
    document.documentElement.style.setProperty('--user-line-height', spacing.lineHeight);
  }
}

const initialContent = contentService.load();
applyTextSpacing(initialContent.textSpacing);

export const useContentStore = create<ContentState>((set, get) => ({
  content: initialContent,
  fontSizes: layoutService.loadFontSizes(),
  positions: layoutService.loadPositions(),

  setContent: (content) => {
    contentService.save(content);
    applyTextSpacing(content.textSpacing);
    set({ content });
  },

  updateContent: (partial) =>
    set((state) => {
      const updated = { ...state.content, ...partial };
      contentService.save(updated);
      if (partial.textSpacing) {
        applyTextSpacing(updated.textSpacing);
      }
      return { content: updated };
    }),

  setTextSpacing: (spacing) =>
    set((state) => {
      const current = state.content.textSpacing ?? { letterSpacing: '0em', lineHeight: '1.6' };
      const updatedSpacing = { ...current, ...spacing };
      const updated = { ...state.content, textSpacing: updatedSpacing };
      contentService.save(updated);
      applyTextSpacing(updatedSpacing);
      return { content: updated };
    }),

  setFontSize: (id, size) =>
    set((state) => {
      const fontSizes = { ...state.fontSizes, [id]: size };
      layoutService.saveFontSizes(fontSizes);
      return { fontSizes };
    }),

  setPosition: (id, pos) =>
    set((state) => {
      const positions = { ...state.positions, [id]: pos };
      layoutService.savePositions(positions);
      return { positions };
    }),

  saveAll: () => {
    const { content, fontSizes, positions } = get();
    contentService.saveImmediately(content);
    layoutService.saveFontSizes(fontSizes);
    layoutService.savePositions(positions);
  },

  resetContent: () => {
    contentService.reset();
    const loaded = contentService.load();
    applyTextSpacing(loaded.textSpacing);
    set({ content: loaded });
  },
}));

// Hydration: Instant local cache first, then authoritative Firebase Cloud Database (universal live sync)
if (typeof window !== 'undefined') {
  // 1. Instant local IndexedDB hydration
  contentService.loadAsync().then((asyncContent) => {
    if (asyncContent) {
      useContentStore.setState({ content: asyncContent });
      applyTextSpacing(asyncContent.textSpacing);
    }
  });

  layoutService.loadPositionsAsync().then((positions) => {
    if (positions && Object.keys(positions).length > 0) {
      useContentStore.setState((s) => ({ positions: { ...s.positions, ...positions } }));
    }
  });

  layoutService.loadFontSizesAsync().then((fonts) => {
    if (fonts && Object.keys(fonts).length > 0) {
      useContentStore.setState((s) => ({ fontSizes: { ...s.fontSizes, ...fonts } }));
    }
  });

  // 2. Fetch authoritative live data from Firebase Cloud Realtime Database
  contentService.fetchFromCloud().then((cloudContent) => {
    if (cloudContent) {
      useContentStore.setState({ content: cloudContent });
      applyTextSpacing(cloudContent.textSpacing);
    }
  });

  layoutService.fetchPositionsFromCloud().then((positions) => {
    if (positions && Object.keys(positions).length > 0) {
      useContentStore.setState((s) => ({ positions: { ...s.positions, ...positions } }));
    }
  });

  layoutService.fetchFontSizesFromCloud().then((fonts) => {
    if (fonts && Object.keys(fonts).length > 0) {
      useContentStore.setState((s) => ({ fontSizes: { ...s.fontSizes, ...fonts } }));
    }
  });

  // Flush any pending layout/content changes before closing tab or navigating away
  window.addEventListener('beforeunload', () => {
    const { content, fontSizes, positions } = useContentStore.getState();
    contentService.saveImmediately(content);
    layoutService.saveFontSizes(fontSizes);
    layoutService.savePositions(positions);
  });
}

// ============================================================
// Load Store
// ============================================================
interface LoadState {
  isLoaded: boolean;
  setLoaded: () => void;
}

export const useLoadStore = create<LoadState>((set) => ({
  isLoaded: false,
  setLoaded: () => set({ isLoaded: true }),
}));

// ============================================================
// Theme Store — light (seashore) | dark (galaxy)
// ============================================================
export type ThemeMode = 'light' | 'dark';

interface ThemeState {
  mode: ThemeMode;
  toggle: () => void;
  setMode: (m: ThemeMode) => void;
}

const storedTheme = (localStorage.getItem('nk_theme') as ThemeMode) ?? 'light';

export const useThemeStore = create<ThemeState>((set) => ({
  mode: storedTheme,
  toggle: () =>
    set((s) => {
      const next = s.mode === 'light' ? 'dark' : 'light';
      localStorage.setItem('nk_theme', next);
      document.documentElement.setAttribute('data-theme', next);
      return { mode: next };
    }),
  setMode: (m) => {
    localStorage.setItem('nk_theme', m);
    document.documentElement.setAttribute('data-theme', m);
    set({ mode: m });
  },
}));

// Apply saved theme on module init
document.documentElement.setAttribute('data-theme', storedTheme);
