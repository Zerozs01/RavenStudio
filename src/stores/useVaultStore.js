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

  // Load all vault data
  loadVault: async () => {
    set({ isLoading: true });

    try {
      const [
        chars,
        library,
        atlasItems,
        ideas,
        places,
        research,
        docs,
        canvases,
        tags,
      ] = await Promise.all([
        listItems("characters"),
        listItems("archive"),
        listItems("atlas"),
        listItems("ideas"),
        listItems("places"),
        listItems("research"),
        listItems("documents"),
        listItems("canvases"),
        listItems("tags"),
      ]);

      set({
        dbCharacters: chars || [],
        dbLibrary: library || [],
        dbAtlas: buildAtlasCategoryMap(atlasItems || []),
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
    try {
      const id = data.id || `raven_${Date.now()}`;
      await saveItem(category, id, { ...data, id });
      await get().loadVault();
    } catch (err) {
      console.error(`Failed to save ${category} to vault store:`, err);
    }
  },

  // Delete from vault
  deleteFromVault: async (category, id) => {
    await deleteItem(category, id);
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
