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

export const useUIStore = create((set, get) => ({
  // === NAVIGATION ===
  activeTab: "home",
  setActiveTab: (tab) => set({ activeTab: tab }),

  // === SIDEBARS ===
  isSidebarOpen: true,
  isRightSidebarOpen: true,
  isBinderOpen: true,

  toggleSidebar: () =>
    set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  toggleRightSidebar: () =>
    set((state) => ({ isRightSidebarOpen: !state.isRightSidebarOpen })),
  toggleBinder: () => set((state) => ({ isBinderOpen: !state.isBinderOpen })),
  setSidebarOpen: (open) => set({ isSidebarOpen: open }),
  setRightSidebarOpen: (open) => set({ isRightSidebarOpen: open }),
  setBinderOpen: (open) => set({ isBinderOpen: open }),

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
  toolkitTab: "scene", // 'scene' | 'vocab' | 'pose' | 'aftermath'
  wordCat: "anatomy",
  atlasCat: "standing",

  setToolkitTab: (tab) => set({ toolkitTab: tab }),
  setWordCat: (cat) => set({ wordCat: cat }),
  setAtlasCat: (cat) => set({ atlasCat: cat }),
}));

export default useUIStore;
