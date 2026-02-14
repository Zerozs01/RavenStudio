/**
 * Character Store - จัดการ Character State ทั้งหมด
 *
 * ใช้สำหรับ:
 * - Global characters (dbCharacters)
 * - Project characters (currentDoc.characters)
 * - Character CRUD operations
 * - Import/Export between Global and Project
 *
 * @format
 */

import { create } from "zustand";
import { useDocumentStore } from "./useDocumentStore";

const { ipcRenderer } = window.require("electron");

const getDocumentBindings = () => {
  const { currentDoc, setCurrentDoc } = useDocumentStore.getState();
  return { currentDoc, setCurrentDoc };
};

const isCharacterActive = (char) => {
  if (!char) return false;
  if (char.isTrashed === true || char.isTrashed === "true") return false;
  if (char.isDeleted === true || char.isDeleted === "true") return false;
  if (char.trashedAt || char.deletedAt) return false;
  return true;
};

export const useCharacterStore = create((set, get) => ({
  // === GLOBAL CHARACTERS ===
  dbCharacters: [],
  isLoading: false,

  // === UI STATE ===
  editingProjectChar: null, // Character being edited in modal
  deleteCharConfirm: null, // { char, inputValue } for delete confirmation
  deleteGlobalCharConfirm: null, // { char, inputValue } for global delete
  showImportCharModal: false,

  // === ACTIONS: Load ===
  
  loadCharacters: async ({ force = false } = {}) => {
    set({ isLoading: true });
    try {
      const chars = await ipcRenderer.invoke("vault:list", {
        category: "characters",
        force,
      });
      set({ dbCharacters: chars || [], isLoading: false });
    } catch (err) {
      console.error("Failed to load characters:", err);
      set({ isLoading: false });
    }
  },

  setDbCharacters: (value) =>
    set((state) => ({
      dbCharacters:
        typeof value === "function" ? value(state.dbCharacters) : value,
    })),

  // === ACTIONS: UI State ===
  
  setEditingProjectChar: (char) => set({ editingProjectChar: char }),
  clearEditingProjectChar: () => set({ editingProjectChar: null }),
  
  setDeleteCharConfirm: (value) =>
    set((state) => ({
      deleteCharConfirm:
        typeof value === "function" ? value(state.deleteCharConfirm) : value,
    })),
  clearDeleteCharConfirm: () => set({ deleteCharConfirm: null }),
  
  setDeleteGlobalCharConfirm: (value) =>
    set((state) => ({
      deleteGlobalCharConfirm:
        typeof value === "function"
          ? value(state.deleteGlobalCharConfirm)
          : value,
    })),
  clearDeleteGlobalCharConfirm: () => set({ deleteGlobalCharConfirm: null }),
  
  setShowImportCharModal: (show) => set({ showImportCharModal: show }),

  // === ACTIONS: Project Characters ===

  /**
   * Add new character to current project
   * @param {Object} currentDoc - Current document from useDocumentStore
   * @param {Object} charData - Character data to add
   * @param {Function} setCurrentDoc - Setter for currentDoc
   */
  addProjectCharacter: async (charData) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return null;
    
    const newId = "proj_char_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9);
    const newChar = {
      id: newId,
      ...charData,
      createdAt: new Date().toISOString(),
      isLocal: true,
    };
    
    const updatedDoc = {
      ...currentDoc,
      characters: [...(currentDoc.characters || []), newChar],
      updatedAt: new Date().toISOString(),
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke("vault:save", {
      category: "documents",
      id: currentDoc.id,
      data: updatedDoc,
    });
    
    return newChar;
  },

  /**
   * Edit existing project character
   */
  editProjectCharacter: async (charId, charData) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;
    
    const updatedChars = (currentDoc.characters || []).map((c) =>
      c.id === charId
        ? { ...c, ...charData, updatedAt: new Date().toISOString() }
        : c
    );
    
    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString(),
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke("vault:save", {
      category: "documents",
      id: currentDoc.id,
      data: updatedDoc,
    });
  },

  /**
   * Delete project character (requires confirmation for local chars)
   */
  deleteProjectCharacter: async (charId) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc || !charId) {
      console.error("deleteProjectCharacter: missing currentDoc or charId");
      return;
    }
    
    const updatedChars = (currentDoc.characters || []).filter((c) => c.id !== charId);
    
    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString(),
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke("vault:save", {
      category: "documents",
      id: currentDoc.id,
      data: updatedDoc,
    });
  },

  /**
   * Remove imported character from project (no confirmation needed)
   */
  removeFromProject: async (charId) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;
    
    const updatedChars = (currentDoc.characters || []).filter((c) => c.id !== charId);
    
    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString(),
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke("vault:save", {
      category: "documents",
      id: currentDoc.id,
      data: updatedDoc,
    });
    
    setTimeout(() => window.focus(), 100);
  },

  // === ACTIONS: Import/Export ===

  /**
   * Import global character to project
   */
  importGlobalCharacter: async (globalChar) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;
    
    const importedChar = {
      ...globalChar,
      id: "proj_char_" + Date.now(),
      sourceGlobalId: globalChar.id,
      isLocal: true,
      importedAt: new Date().toISOString(),
    };
    
    const updatedDoc = {
      ...currentDoc,
      characters: [...(currentDoc.characters || []), importedChar],
      updatedAt: new Date().toISOString(),
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke("vault:save", {
      category: "documents",
      id: currentDoc.id,
      data: updatedDoc,
    });
  },

  /**
   * Export project character to Global database
   */
  exportToGlobalCharacter: async (projChar) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc || !projChar?.id) {
      console.error("exportToGlobalCharacter: missing data", projChar);
      return null;
    }
    
    // Create clean copy for global storage
    const globalChar = {
      ...projChar,
      id: "char_" + Date.now(),
      sourceProjectId: currentDoc?.id,
      sourceProjectTitle: currentDoc?.title,
      isLocal: false,
      exportedAt: new Date().toISOString(),
    };
    
    // Remove project-specific markers
    delete globalChar.sourceGlobalId;
    delete globalChar.wasExported;
    delete globalChar.exportedGlobalId;
    delete globalChar.isNew;
    
    // Save to Global database
    const saveResult = await ipcRenderer.invoke("vault:save", {
      category: "characters",
      id: globalChar.id,
      data: globalChar,
    });
    if (!saveResult?.success) {
      console.error("Export to Global failed:", saveResult?.error);
      return null;
    }
    
    // Update dbCharacters immediately
    set((state) => ({
      dbCharacters: [...state.dbCharacters, globalChar],
    }));
    // Ensure store is synced with vault (handles cache/timing issues)
    await get().loadCharacters({ force: true });
    
    // Mark project character as exported
    const updatedChars = (currentDoc.characters || []).map((c) => {
      if (c.id === projChar.id) {
        return {
          ...c,
          wasExported: true,
          exportedGlobalId: globalChar.id,
          exportedAt: new Date().toISOString(),
        };
      }
      return c;
    });
    
    const updatedDoc = {
      ...currentDoc,
      characters: updatedChars,
      updatedAt: new Date().toISOString(),
    };
    
    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke("vault:save", {
      category: "documents",
      id: currentDoc.id,
      data: updatedDoc,
    });
    
    return globalChar;
  },

  // === ACTIONS: Global Characters ===

  /**
   * Delete global character (soft delete - move to trash)
   */
  deleteGlobalCharacter: async (charId) => {
    const { dbCharacters } = get();
    const char = dbCharacters.find((c) => c.id === charId);
    if (!char) return;
    
    try {
      const trashedChar = {
        ...char,
        isTrashed: true,
        trashedAt: new Date().toISOString(),
      };
      
      await ipcRenderer.invoke("vault:save", {
        category: "characters",
        id: charId,
        data: trashedChar,
      });

      const refreshed = await ipcRenderer.invoke("vault:list", {
        category: "characters",
        force: true,
      });
      set({ dbCharacters: refreshed || [] });
    } catch (err) {
      console.error("Failed to trash character:", err);
    }
  },

  // === HELPERS ===

  /**
   * Check if project character has backup in Global database
   */
  hasGlobalBackup: (char) => {
    const { dbCharacters } = get();
    
    // Check exportedGlobalId first (most recent)
    if (char.exportedGlobalId) {
      return dbCharacters.some(
        (g) => g.id === char.exportedGlobalId && isCharacterActive(g)
      );
    }
    // Then check sourceGlobalId (imported)
    if (char.sourceGlobalId) {
      return dbCharacters.some(
        (g) => g.id === char.sourceGlobalId && isCharacterActive(g)
      );
    }
    return false;
  },

  /**
   * Get non-trashed global characters
   */
  getActiveCharacters: () => {
    const { dbCharacters } = get();
    return dbCharacters.filter((c) => isCharacterActive(c));
  },

  /**
   * Get trashed global characters
   */
  getTrashedCharacters: () => {
    const { dbCharacters } = get();
    return dbCharacters.filter((c) => !isCharacterActive(c));
  },
}));

export default useCharacterStore;
