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
import { deleteItem, listItems, saveItem } from "../utils/storageAdapter";
import { buildAtlasCategoryMap } from "../utils/atlas";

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

  // === LOADING STATE ===
  isLoading: false,

  // === ACTIONS ===

  // Load vault data (Optimized 2-Phase Staggered Load for instant startup)
  loadVault: async () => {
    set({ isLoading: true });

    try {
      // Phase 1: Critical primary categories required for initial UI render
      const [chars, library, docs, places, tags] = await Promise.all([
        listItems("characters"),
        listItems("archive"),
        listItems("documents"),
        listItems("places"),
        listItems("tags"),
      ]);

      set({
        dbCharacters: chars || [],
        dbLibrary: library || [],
        dbDocuments: docs || [],
        dbPlaces: places || [],
        dbTags: tags || [],
        isLoading: false,
      });

      // Phase 2: Deferred secondary categories loaded asynchronously in background
      setTimeout(async () => {
        try {
          const [atlasItems, ideas, research, canvases] = await Promise.all([
            listItems("atlas"),
            listItems("ideas"),
            listItems("research"),
            listItems("canvases"),
          ]);

          set({
            dbAtlas: buildAtlasCategoryMap(atlasItems || []),
            dbIdeas: ideas || [],
            dbResearch: research || [],
            dbCanvases: canvases || [],
          });
        } catch (deferredErr) {
          console.warn("Deferred vault loading warning:", deferredErr);
        }
      }, 100);
    } catch (err) {
      console.error("Failed to load vault:", err);
      set({ isLoading: false });
    }
  },

  // Reload single category (targeted update without refetching all 9 categories)
  reloadCategory: async (category) => {
    try {
      const items = await listItems(category, { force: true });
      if (category === "characters") set({ dbCharacters: items || [] });
      else if (category === "archive" || category === "library") set({ dbLibrary: items || [] });
      else if (category === "documents") set({ dbDocuments: items || [] });
      else if (category === "places") set({ dbPlaces: items || [] });
      else if (category === "tags") set({ dbTags: items || [] });
      else if (category === "atlas") set({ dbAtlas: buildAtlasCategoryMap(items || []) });
      else if (category === "ideas") set({ dbIdeas: items || [] });
      else if (category === "research") set({ dbResearch: items || [] });
      else if (category === "canvases") set({ dbCanvases: items || [] });
    } catch (err) {
      console.warn(`Failed to reload category "${category}":`, err);
    }
  },

  // Save to vault
  saveToVault: async (category, data) => {
    try {
      const id = data.id || `raven_${Date.now()}`;
      await saveItem(category, id, { ...data, id });
      await get().reloadCategory(category);
    } catch (err) {
      console.error(`Failed to save ${category} to vault store:`, err);
    }
  },

  // Delete from vault
  deleteFromVault: async (category, id) => {
    await deleteItem(category, id);
    await get().reloadCategory(category);
  },

  // === DIRECT SETTERS (App migration helpers) ===

  setDbDocuments: (value) =>
    set((state) => ({
      dbDocuments:
        typeof value === "function" ? value(state.dbDocuments) : value,
    })),
  setDbLibrary: (value) =>
    set((state) => ({
      dbLibrary: typeof value === "function" ? value(state.dbLibrary) : value,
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
      dbResearch: typeof value === "function" ? value(state.dbResearch) : value,
    })),
  setDbCanvases: (value) =>
    set((state) => ({
      dbCanvases: typeof value === "function" ? value(state.dbCanvases) : value,
    })),
  setDbTags: (value) =>
    set((state) => ({
      dbTags: typeof value === "function" ? value(state.dbTags) : value,
    })),

  // === HELPERS ===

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
