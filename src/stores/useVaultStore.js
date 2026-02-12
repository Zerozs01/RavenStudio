/**
 * Vault Store - จัดการข้อมูลจาก Vault (Database)
 *
 * ใช้สำหรับ:
 * - Documents list
 * - Characters, Places, Ideas, Tags
 * - Atlas, Library, Research
 * - File navigation (currentPath)
 * - Selection
 *
 * @format
 */

import { create } from "zustand";

const { ipcRenderer } = window.require("electron");

export const useVaultStore = create((set, get) => ({
  // === DATA ===
  dbDocuments: [],
  dbCharacters: [],
  dbLibrary: [],
  dbAtlas: { standing: [], sitting: [], laying_down: [] },
  dbIdeas: [],
  dbPlaces: [],
  dbResearch: [],
  dbCanvases: [],
  dbTags: [],

  // === NAVIGATION ===
  currentPath: [], // Array of folder objects for breadcrumb
  tagPath: [], // Array of tag objects for tag navigation

  // === SELECTION ===
  selection: [], // Array of IDs
  clipboard: { op: null, items: [] }, // { op: 'cut'|'copy', items: [] }

  // === LOADING STATE ===
  isLoading: false,

  // === ACTIONS ===

  // Load all vault data
  loadVault: async () => {
    set({ isLoading: true });

    try {
      const [chars, library, atlasItems, ideas, places, research, docs, canvases, tags] =
        await Promise.all([
          ipcRenderer.invoke("vault:list", { category: "characters" }),
          ipcRenderer.invoke("vault:list", { category: "archive" }),
          ipcRenderer.invoke("vault:list", { category: "atlas" }),
          ipcRenderer.invoke("vault:list", { category: "ideas" }),
          ipcRenderer.invoke("vault:list", { category: "places" }),
          ipcRenderer.invoke("vault:list", { category: "research" }),
          ipcRenderer.invoke("vault:list", { category: "documents" }),
          ipcRenderer.invoke("vault:list", { category: "canvases" }),
          ipcRenderer.invoke("vault:list", { category: "tags" }),
        ]);

      // Process Atlas into categories
      const processedAtlas = { standing: [], sitting: [], laying_down: [] };
      (atlasItems || []).forEach((item) => {
        if (processedAtlas[item.category]) {
          processedAtlas[item.category].push(item);
        }
      });

      set({
        dbCharacters: chars || [],
        dbLibrary: library || [],
        dbAtlas: processedAtlas,
        dbIdeas: ideas || [],
        dbPlaces: places || [],
        dbResearch: research || [],
        dbDocuments: docs || [],
        dbCanvases: canvases || [],
        dbTags: tags || [],
        isLoading: false,
      });
    } catch (err) {
      console.error("Failed to load vault:", err);
      set({ isLoading: false });
    }
  },

  // Save to vault
  saveToVault: async (category, data) => {
    const id = data.id || `raven_${Date.now()}`;
    await ipcRenderer.invoke("vault:save", {
      category,
      id,
      data: { ...data, id },
    });
    await get().loadVault();
  },

  // Delete from vault
  deleteFromVault: async (category, id) => {
    await ipcRenderer.invoke("vault:delete", { category, id });
    await get().loadVault();
  },

  // === DIRECT SETTERS (App migration helpers) ===

  setDbDocuments: (value) =>
    set((state) => ({
      dbDocuments:
        typeof value === "function" ? value(state.dbDocuments) : value,
    })),
  setDbLibrary: (value) =>
    set((state) => ({
      dbLibrary:
        typeof value === "function" ? value(state.dbLibrary) : value,
    })),
  setDbAtlas: (value) =>
    set((state) => ({
      dbAtlas: typeof value === "function" ? value(state.dbAtlas) : value,
    })),
  setDbIdeas: (value) =>
    set((state) => ({
      dbIdeas: typeof value === "function" ? value(state.dbIdeas) : value,
    })),
  setDbResearch: (value) =>
    set((state) => ({
      dbResearch:
        typeof value === "function" ? value(state.dbResearch) : value,
    })),
  setDbCanvases: (value) =>
    set((state) => ({
      dbCanvases:
        typeof value === "function" ? value(state.dbCanvases) : value,
    })),
  setDbTags: (value) =>
    set((state) => ({
      dbTags: typeof value === "function" ? value(state.dbTags) : value,
    })),

  // === NAVIGATION ===

  setCurrentPath: (path) => set({ currentPath: path, selection: [] }),
  navigateToFolder: (folder) =>
    set((state) => ({
      currentPath: [
        ...state.currentPath,
        { id: folder.id, title: folder.title },
      ],
      selection: [],
    })),
  navigateUp: () =>
    set((state) => ({
      currentPath: state.currentPath.slice(0, -1),
      selection: [],
    })),
  navigateToRoot: () => set({ currentPath: [], selection: [] }),

  setTagPath: (path) => set({ tagPath: path }),
  navigateToTag: (tag) =>
    set((state) => ({
      tagPath: [...state.tagPath, { id: tag.id, title: tag.title }],
    })),

  // === SELECTION ===

  setSelection: (ids) => set({ selection: ids }),
  toggleSelection: (id) =>
    set((state) => ({
      selection: state.selection.includes(id)
        ? state.selection.filter((i) => i !== id)
        : [...state.selection, id],
    })),
  selectAll: () => {
    const visibleDocs = get().getVisibleDocs();
    set({ selection: visibleDocs.map((d) => d.id) });
  },
  clearSelection: () => set({ selection: [] }),

  // === CLIPBOARD ===

  cut: (ids) => set({ clipboard: { op: "cut", items: ids } }),
  copy: (ids) => set({ clipboard: { op: "copy", items: ids } }),
  clearClipboard: () => set({ clipboard: { op: null, items: [] } }),

  // === HELPERS ===

  getVisibleDocs: () => {
    const { dbDocuments, currentPath } = get();
    const currentId =
      currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;

    return dbDocuments.filter((d) => {
      if (d.isTrashed || d.isTrashed === "true") return false;
      return d.parentId === currentId || (!d.parentId && currentId === null);
    });
  },

  getTagChildren: (parentId) => {
    const { dbTags } = get();
    return dbTags.filter((t) => t.parentId === parentId);
  },

  getRootTags: () => {
    const { dbTags } = get();
    return dbTags.filter((t) => !t.parentId);
  },
}));

export default useVaultStore;
