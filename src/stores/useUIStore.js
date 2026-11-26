/**
 * UI Store - จัดการ UI State ทั้งหมด
 *
 * ใช้สำหรับ:
 * - Active Tab (home, writing, tags, etc.)
 * - Sidebar open/close
 * - View modes
 * - Modals
 * - Context menus
 *
 * @format
 */

import { create } from "zustand";
import { CANVAS_NOTE_COLOR_SWATCHES } from "../components/canvas/workspace/canvasConstants";

const CANVAS_BG_STORAGE_KEY = "raven:canvas-bg-colors";
const CANVAS_BG_PRESETS_KEY = "raven:canvas-bg-presets";
const CANVAS_NOTE_COLORS_KEY = "raven:canvas-note-colors";
const DEFAULT_CANVAS_BG_COLORS = {
  dark: "#27272a",
  light: "#cbd5e1",
};
const DEFAULT_CANVAS_BG_PRESETS = {
  dark: ["#27272a", "#1e1e1e", "#111827", "#ffffff"],
  light: ["#cbd5e1", "#f8fafc", "#e5e7eb", "#27272a"],
};
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

const loadCanvasBgPresets = () => {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return {
        dark: [...DEFAULT_CANVAS_BG_PRESETS.dark],
        light: [...DEFAULT_CANVAS_BG_PRESETS.light],
      };
    }
    const raw = window.localStorage.getItem(CANVAS_BG_PRESETS_KEY);
    if (!raw) {
      return {
        dark: [...DEFAULT_CANVAS_BG_PRESETS.dark],
        light: [...DEFAULT_CANVAS_BG_PRESETS.light],
      };
    }
    const parsed = JSON.parse(raw);
    const normalizeList = (list, fallback) => {
      const valid = Array.isArray(list)
        ? list.filter((c) => typeof c === "string" && HEX_COLOR_RE.test(c))
        : [];
      return valid.length > 0 ? valid : [...fallback];
    };
    return {
      dark: normalizeList(parsed?.dark, DEFAULT_CANVAS_BG_PRESETS.dark),
      light: normalizeList(parsed?.light, DEFAULT_CANVAS_BG_PRESETS.light),
    };
  } catch {
    return {
      dark: [...DEFAULT_CANVAS_BG_PRESETS.dark],
      light: [...DEFAULT_CANVAS_BG_PRESETS.light],
    };
  }
};

const saveCanvasBgPresets = (presets) => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(CANVAS_BG_PRESETS_KEY, JSON.stringify(presets));
    }
  } catch {
    // Ignore storage quota or sandbox errors
  }
};

const loadCanvasNoteColors = () => {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return [...CANVAS_NOTE_COLOR_SWATCHES];
    }
    const raw = window.localStorage.getItem(CANVAS_NOTE_COLORS_KEY);
    if (!raw) return [...CANVAS_NOTE_COLOR_SWATCHES];
    const parsed = JSON.parse(raw);
    const valid = Array.isArray(parsed)
      ? parsed.filter((c) => typeof c === "string" && HEX_COLOR_RE.test(c))
      : [];
    return valid.length > 0 ? valid : [...CANVAS_NOTE_COLOR_SWATCHES];
  } catch {
    return [...CANVAS_NOTE_COLOR_SWATCHES];
  }
};

const saveCanvasNoteColors = (colors) => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(CANVAS_NOTE_COLORS_KEY, JSON.stringify(colors));
    }
  } catch {
    // Ignore storage quota or sandbox errors
  }
};

const loadCanvasBgColors = () => {
  try {
    if (typeof window === "undefined" || !window.localStorage) {
      return { ...DEFAULT_CANVAS_BG_COLORS };
    }
    const raw = window.localStorage.getItem(CANVAS_BG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_CANVAS_BG_COLORS };
    const parsed = JSON.parse(raw);
    return {
      dark: HEX_COLOR_RE.test(parsed?.dark) ? parsed.dark : DEFAULT_CANVAS_BG_COLORS.dark,
      light: HEX_COLOR_RE.test(parsed?.light) ? parsed.light : DEFAULT_CANVAS_BG_COLORS.light,
    };
  } catch {
    return { ...DEFAULT_CANVAS_BG_COLORS };
  }
};

const saveCanvasBgColors = (colors) => {
  try {
    if (typeof window !== "undefined" && window.localStorage) {
      window.localStorage.setItem(CANVAS_BG_STORAGE_KEY, JSON.stringify(colors));
    }
  } catch {
    // Ignore storage quota or sandbox errors
  }
};

export const useUIStore = create((set, get) => ({
  // === NAVIGATION ===
  activeTab: "home",
  setActiveTab: (tab) => set({ activeTab: tab }),

  // === SIDEBARS ===
  isSidebarOpen: true,
  isRightSidebarOpen: true,
  isBinderOpen: true,
  isCanvasFocus: false,
  isZenMode: false,

  toggleSidebar: () =>
    set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  toggleRightSidebar: () =>
    set((state) => ({ isRightSidebarOpen: !state.isRightSidebarOpen })),
  toggleBinder: () => set((state) => ({ isBinderOpen: !state.isBinderOpen })),
  toggleZenMode: () =>
    set((state) => {
      const next = !state.isZenMode;
      return {
        isZenMode: next,
        isSidebarOpen: !next,
        isBinderOpen: !next,
        isRightSidebarOpen: !next,
      };
    }),
  setZenMode: (zen) =>
    set({
      isZenMode: zen,
      isSidebarOpen: !zen,
      isBinderOpen: !zen,
      isRightSidebarOpen: !zen,
    }),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
  setRightSidebarOpen: (open) => set({ isRightSidebarOpen: open }),
  setBinderOpen: (open) => set({ isBinderOpen: open }),
  setCanvasFocus: (focus) => set({ isCanvasFocus: focus }),

  // === CANVAS THEME & MODE ===
  canvasTheme: "dark", // 'dark' | 'light'
  canvasMode: "design", // 'design' | 'relations'
  canvasBgColors: loadCanvasBgColors(),
  canvasBgPresets: loadCanvasBgPresets(),
  canvasNoteColors: loadCanvasNoteColors(),
  addCanvasNoteColor: (color) => {
    if (!HEX_COLOR_RE.test(color || "")) return;
    const normalized = color.toLowerCase();
    set((state) => {
      const current = state.canvasNoteColors || [...CANVAS_NOTE_COLOR_SWATCHES];
      const filtered = current.filter((c) => c.toLowerCase() !== normalized);
      const next = [color, ...filtered];
      saveCanvasNoteColors(next);
      return { canvasNoteColors: next };
    });
  },
  removeCanvasNoteColor: (color) => {
    const normalized = String(color || "").toLowerCase();
    set((state) => {
      const current = state.canvasNoteColors || [];
      if (current.length <= 1) return state;
      const next = current.filter((c) => c.toLowerCase() !== normalized);
      saveCanvasNoteColors(next);
      return { canvasNoteColors: next };
    });
  },
  moveCanvasNoteColor: (fromIdx, toIdx) => {
    set((state) => {
      const current = [...(state.canvasNoteColors || [])];
      if (
        fromIdx < 0 ||
        toIdx < 0 ||
        fromIdx >= current.length ||
        toIdx >= current.length ||
        fromIdx === toIdx
      ) {
        return state;
      }
      const [moved] = current.splice(fromIdx, 1);
      current.splice(toIdx, 0, moved);
      saveCanvasNoteColors(current);
      return { canvasNoteColors: current };
    });
  },
  resetCanvasNoteColors: () => {
    const next = [...CANVAS_NOTE_COLOR_SWATCHES];
    saveCanvasNoteColors(next);
    set({ canvasNoteColors: next });
  },
  toggleCanvasTheme: () =>
    set((state) => ({ canvasTheme: state.canvasTheme === "dark" ? "light" : "dark" })),
  setCanvasTheme: (theme) => set({ canvasTheme: theme }),
  setCanvasMode: (mode) => set({ canvasMode: mode === "relations" ? "relations" : "design" }),
  toggleCanvasMode: () =>
    set((state) => ({ canvasMode: state.canvasMode === "design" ? "relations" : "design" })),
  setCanvasBgColor: (mode, color) => {
    if ((mode !== "dark" && mode !== "light") || !HEX_COLOR_RE.test(color)) return;
    set((state) => {
      const next = {
        ...state.canvasBgColors,
        [mode]: color,
      };
      saveCanvasBgColors(next);
      return { canvasBgColors: next };
    });
  },
  addCanvasBgPreset: (mode, color) => {
    if ((mode !== "dark" && mode !== "light") || !HEX_COLOR_RE.test(color)) return;
    const normalized = color.toLowerCase();
    set((state) => {
      const current = state.canvasBgPresets?.[mode] || DEFAULT_CANVAS_BG_PRESETS[mode];
      if (current.some((c) => c.toLowerCase() === normalized)) {
        return state;
      }
      const next = {
        ...state.canvasBgPresets,
        [mode]: [...current, normalized],
      };
      saveCanvasBgPresets(next);
      return { canvasBgPresets: next };
    });
  },
  removeCanvasBgPreset: (mode, color) => {
    if (mode !== "dark" && mode !== "light") return;
    const normalized = String(color || "").toLowerCase();
    set((state) => {
      const current = state.canvasBgPresets?.[mode] || [];
      if (current.length <= 1) return state;
      const next = {
        ...state.canvasBgPresets,
        [mode]: current.filter((c) => c.toLowerCase() !== normalized),
      };
      saveCanvasBgPresets(next);
      return { canvasBgPresets: next };
    });
  },
  resetCanvasBgColors: () => {
    const next = { ...DEFAULT_CANVAS_BG_COLORS };
    saveCanvasBgColors(next);
    set({ canvasBgColors: next });
  },

  // === VIEW MODES ===
  viewMode: "document", // 'document' | 'corkboard' | 'outliner' | 'timeline'
  homeViewMode: "grid", // 'grid' | 'corkboard' | 'list'
  gridScale: 4, // 2-6 columns

  setViewMode: (mode) => set({ viewMode: mode }),
  setHomeViewMode: (mode) => set({ homeViewMode: mode }),
  setGridScale: (valueOrUpdater) =>
    set((state) => {
      const nextScale =
        typeof valueOrUpdater === "function"
          ? valueOrUpdater(state.gridScale)
          : valueOrUpdater;
      const normalizedScale = Number.isFinite(nextScale)
        ? Math.min(6, Math.max(2, nextScale))
        : state.gridScale;
      return { gridScale: normalizedScale };
    }),

  // === SPECIAL MODES ===
  isIncognito: false,
  isRawMode: false,

  toggleIncognito: () => set((state) => ({ isIncognito: !state.isIncognito })),
  toggleRawMode: () => set((state) => ({ isRawMode: !state.isRawMode })),

  // === MODALS ===
  modals: { active: null, data: null },

  setModals: (value) =>
    set((state) => ({
      modals: typeof value === "function" ? value(state.modals) : value,
    })),
  openModal: (name, data = null) => set({ modals: { active: name, data } }),
  closeModal: () => set({ modals: { active: null, data: null } }),
  closeModals: () => set({ modals: { active: null, data: null } }),

  // === RESEARCH BROWSER MODAL ===
  researchBrowserModal: { isOpen: false, insertCallback: null, mode: "insert" },
  setResearchBrowserModal: (value) =>
    set((state) => ({
      researchBrowserModal:
        typeof value === "function"
          ? value(state.researchBrowserModal)
          : value,
    })),

  // === GLOBAL SEARCH MODAL ===
  isSearchOpen: false,
  setIsSearchOpen: (open) => set({ isSearchOpen: open }),

  // === CONTEXT MENUS ===
  contextMenu: { visible: false, x: 0, y: 0, target: null },
  binderContextMenu: {
    visible: false,
    x: 0,
    y: 0,
    type: null,
    chapterIdx: null,
    sceneIdx: null,
  },

  showContextMenu: (x, y, target) =>
    set({ contextMenu: { visible: true, x, y, target } }),
  hideContextMenu: () =>
    set({ contextMenu: { visible: false, x: 0, y: 0, target: null } }),
  updateContextMenuTarget: (updates) =>
    set((state) => ({
      contextMenu: {
        ...state.contextMenu,
        target: { ...state.contextMenu.target, ...updates },
      },
    })),
  showBinderContextMenu: (x, y, type, chapterIdx = null, sceneIdx = null) =>
    set({
      binderContextMenu: { visible: true, x, y, type, chapterIdx, sceneIdx },
    }),
  hideBinderContextMenu: () =>
    set({
      binderContextMenu: {
        visible: false,
        x: 0,
        y: 0,
        type: null,
        chapterIdx: null,
        sceneIdx: null,
      },
    }),

  // === TOOLKIT ===
  toolkitTab: "scene", // 'scene' | 'metrics' | 'vocab' | 'body'
  wordCat: "anatomy",
  atlasCat: "standing",
  vocabManagerOpen: false,

  setToolkitTab: (tab) => set({ toolkitTab: tab }),
  setWordCat: (cat) => set({ wordCat: cat }),
  setAtlasCat: (cat) => set({ atlasCat: cat }),
  setVocabManagerOpen: (open) => set({ vocabManagerOpen: open }),
}));

export default useUIStore;
