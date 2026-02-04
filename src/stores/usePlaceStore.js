/**
 * Place Store - จัดการ Place/Location State ทั้งหมด
 *
 * ใช้สำหรับ:
 * - Global places (dbPlaces)
 * - Project places (currentDoc.places)
 * - Place CRUD operations
 * - Import/Export between Global and Project
 * - Quick view popup state
 *
 * @format
 */

import { create } from "zustand";

const { ipcRenderer } = window.require("electron");

export const usePlaceStore = create((set, get) => ({
  // === GLOBAL PLACES ===
  dbPlaces: [],
  isLoading: false,

  // === UI STATE ===
  quickViewPlace: null, // Place being viewed in quick popup
  showImportPlaceModal: false,
  deleteGlobalPlaceConfirm: null, // { place, inputValue }
  deleteProjectPlaceConfirm: null, // { place, inputValue }

  // === ACTIONS: Load ===

  loadPlaces: async ({ force = false } = {}) => {
    set({ isLoading: true });
    try {
      const places = await ipcRenderer.invoke("vault:list", {
        category: "places",
        force,
      });
      set({ dbPlaces: places || [], isLoading: false });
    } catch (err) {
      console.error("Failed to load places:", err);
      set({ isLoading: false });
    }
  },

  setDbPlaces: (value) =>
    set((state) => ({
      dbPlaces: typeof value === "function" ? value(state.dbPlaces) : value,
    })),

  // === ACTIONS: UI State ===

  setQuickViewPlace: (place) => set({ quickViewPlace: place }),
  clearQuickViewPlace: () => set({ quickViewPlace: null }),

  setShowImportPlaceModal: (show) => set({ showImportPlaceModal: show }),

  setDeleteGlobalPlaceConfirm: (data) => set({ deleteGlobalPlaceConfirm: data }),
  clearDeleteGlobalPlaceConfirm: () => set({ deleteGlobalPlaceConfirm: null }),

  setDeleteProjectPlaceConfirm: (data) => set({ deleteProjectPlaceConfirm: data }),
  clearDeleteProjectPlaceConfirm: () => set({ deleteProjectPlaceConfirm: null }),

  // === ACTIONS: Project Places ===

  /**
   * Import global place to project
   */
  importGlobalPlace: async (currentDoc, globalPlace, setCurrentDoc) => {
    if (!currentDoc) return;

    const importedPlace = {
      ...globalPlace,
      id: "proj_place_" + Date.now(),
      sourceGlobalId: globalPlace.id,
      isLocal: true,
      importedAt: new Date().toISOString(),
    };

    const updatedDoc = {
      ...currentDoc,
      places: [...(currentDoc.places || []), importedPlace],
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
   * Remove place from project (keeps Global copy if exists)
   */
  removePlaceFromProject: async (currentDoc, placeId, setCurrentDoc) => {
    if (!currentDoc) return;

    const updatedDoc = {
      ...currentDoc,
      places: (currentDoc.places || []).filter((p) => p.id !== placeId),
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
   * Export project place to Global database
   */
  exportPlaceToGlobal: async (currentDoc, projPlace, setCurrentDoc) => {
    if (!currentDoc || (!projPlace?.id && !projPlace?.name)) {
      console.error("exportPlaceToGlobal: missing data", projPlace);
      return null;
    }

    // Create clean copy for global storage
    const globalPlace = {
      ...projPlace,
      id: "place_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
      sourceProjectId: currentDoc?.id,
      sourceProjectTitle: currentDoc?.title,
      isLocal: false,
      exportedAt: new Date().toISOString(),
    };

    // Remove project-specific markers
    delete globalPlace.sourceGlobalId;
    delete globalPlace.wasExported;
    delete globalPlace.exportedGlobalId;
    delete globalPlace.projectId;

    // Save to Global database
    await ipcRenderer.invoke("vault:save", {
      category: "places",
      id: globalPlace.id,
      data: globalPlace,
    });

    // Update dbPlaces immediately
    set((state) => ({
      dbPlaces: [...state.dbPlaces, globalPlace],
    }));

    // Mark project place as exported
    const updatedPlaces = (currentDoc.places || []).map((p) => {
      if (p.id === projPlace.id || (p.name === projPlace.name && !p.id)) {
        return {
          ...p,
          wasExported: true,
          exportedGlobalId: globalPlace.id,
          exportedAt: new Date().toISOString(),
        };
      }
      return p;
    });

    const updatedDoc = {
      ...currentDoc,
      places: updatedPlaces,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await ipcRenderer.invoke("vault:save", {
      category: "documents",
      id: currentDoc.id,
      data: updatedDoc,
    });

    return globalPlace;
  },

  // === ACTIONS: Global Places ===

  /**
   * Delete global place (soft delete - move to trash)
   */
  deleteGlobalPlace: async (placeId) => {
    const { dbPlaces } = get();
    const place = dbPlaces.find((p) => p.id === placeId);
    if (!place) return;

    try {
      const trashedPlace = {
        ...place,
        isTrashed: true,
        trashedAt: new Date().toISOString(),
      };

      await ipcRenderer.invoke("vault:save", {
        category: "places",
        id: placeId,
        data: trashedPlace,
      });

      set((state) => ({
        dbPlaces: state.dbPlaces.map((p) =>
          p.id === placeId ? trashedPlace : p
        ),
      }));
    } catch (err) {
      console.error("Failed to trash place:", err);
    }
  },

  // === HELPERS ===

  /**
   * Check if place has Global backup (imported or exported)
   */
  hasGlobalPlaceBackup: (place) => {
    const { dbPlaces } = get();

    if (place.sourceGlobalId) {
      return dbPlaces.some((g) => g.id === place.sourceGlobalId && !g.isTrashed);
    }
    if (place.exportedGlobalId) {
      return dbPlaces.some((g) => g.id === place.exportedGlobalId && !g.isTrashed);
    }
    return false;
  },

  /**
   * Check if exported place still exists in Global DB
   */
  isExportedPlaceStillExists: (place) => {
    const { dbPlaces } = get();
    if (!place.wasExported || !place.exportedGlobalId) return false;
    return dbPlaces.some((g) => g.id === place.exportedGlobalId && !g.isTrashed);
  },

  /**
   * Check if place can be exported
   */
  canExportPlace: (place) => {
    const { isExportedPlaceStillExists } = get();

    // If imported from Global, can't export
    if (place.sourceGlobalId) return false;
    // If never exported, can export
    if (!place.wasExported) return true;
    // If was exported but Global copy was deleted, can re-export
    if (place.wasExported && !isExportedPlaceStillExists(place)) return true;
    return false;
  },

  /**
   * Get non-trashed global places
   */
  getActivePlaces: () => {
    const { dbPlaces } = get();
    return dbPlaces.filter((p) => !p.isTrashed);
  },

  /**
   * Get trashed global places
   */
  getTrashedPlaces: () => {
    const { dbPlaces } = get();
    return dbPlaces.filter((p) => p.isTrashed);
  },
}));

export default usePlaceStore;
