/**
 * Binder Store - จัดการ Manuscript Binder State
 *
 * ใช้สำหรับ:
 * - Scene/Chapter selection
 * - Manuscript CRUD operations
 * - Drag & drop reordering
 * - Binder UI state (renaming, expanded, etc.)
 * - Project trash management
 *
 * @format
 */

import { create } from "zustand";
import { useDocumentStore } from "./useDocumentStore";
import { saveItem } from "../utils/storageAdapter";

const getDocumentBindings = () => {
  const { currentDoc, setCurrentDoc } = useDocumentStore.getState();
  return { currentDoc, setCurrentDoc };
};

export const useBinderStore = create((set, get) => ({
  // === SELECTION STATE ===
  selectedScene: null, // { chapterIdx, sceneIdx }
  selectedChapter: null, // chapterIdx only

  // === UI STATE ===
  isRenamingBinder: null, // { type: 'chapter'|'scene', chapterIdx, sceneIdx }
  renameValue: "",
  expandedChapters: {}, // { [chapterIdx]: boolean } - Binder collapse state
  viewExpandedChapters: {}, // { [chapterIdx]: boolean } - Corkboard/Outliner view
  deleteConfirm: { show: false, type: null, chapterIdx: null, sceneIdx: null },

  // === SCENE ALCHEMY MODAL ===
  alchemyModal: {
    visible: false,
    scene: null,
    chapterIdx: null,
    sceneIdx: null,
  },

  // === ACTIONS: Selection ===

  selectScene: (chapterIdx, sceneIdx, manuscript, setContent) => {
    const scene = manuscript?.[chapterIdx]?.scenes?.[sceneIdx];
    if (scene) {
      set({
        selectedChapter: null,
        selectedScene: { chapterIdx, sceneIdx },
      });
      if (setContent) {
        setContent(scene.content || "");
      }
    }
  },

  selectChapter: (chapterIdx) => {
    set({
      selectedChapter: chapterIdx,
      selectedScene: null,
    });
  },

  clearSelection: () =>
    set({
      selectedScene: null,
      selectedChapter: null,
    }),

  setSelectedScene: (scene) => set({ selectedScene: scene }),
  setSelectedChapter: (chapter) => set({ selectedChapter: chapter }),

  // === ACTIONS: Renaming ===

  startRenaming: (type, chapterIdx, sceneIdx = null, currentValue = "") => {
    set({
      isRenamingBinder: { type, chapterIdx, sceneIdx },
      renameValue: currentValue,
    });
  },

  setIsRenamingBinder: (value) => set({ isRenamingBinder: value }),

  setRenameValue: (value) => set({ renameValue: value }),

  cancelRenaming: () =>
    set({
      isRenamingBinder: null,
      renameValue: "",
    }),

  // === ACTIONS: Manuscript CRUD ===

  /**
   * Add new chapter to manuscript
   */
  addChapter: async () => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const manuscript = currentDoc.manuscript || [];
    const newChapter = {
      id: "chapter_" + Date.now(),
      title: "New Chapter",
      scenes: [{ id: "scene_" + Date.now(), title: "Untitled", content: "" }],
    };

    const updatedManuscript = [...manuscript, newChapter];
    const updatedDoc = {
      ...currentDoc,
      manuscript: updatedManuscript,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  /**
   * Add new scene to chapter
   */
  addScene: async (chapterIdx) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const manuscript = [...(currentDoc.manuscript || [])];
    if (!manuscript[chapterIdx]) return;

    const newScene = {
      id: "scene_" + Date.now(),
      title: "Untitled",
      content: "",
    };

    manuscript[chapterIdx].scenes = [
      ...(manuscript[chapterIdx].scenes || []),
      newScene,
    ];

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);

    return {
      chapterIdx,
      sceneIdx: (manuscript[chapterIdx].scenes || []).length - 1,
      scene: newScene,
    };
  },

  /**
   * Rename chapter
   */
  renameChapter: async (chapterIdx, newTitle) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const manuscript = [...(currentDoc.manuscript || [])];
    if (!manuscript[chapterIdx]) return;

    // Fix state mutation bug by creating a new object reference
    manuscript[chapterIdx] = {
      ...manuscript[chapterIdx],
      title: newTitle,
    };

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);

    set({ isRenamingBinder: null, renameValue: "" });
  },

  /**
   * Rename scene
   */
  renameScene: async (chapterIdx, sceneIdx, newTitle) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const manuscript = [...(currentDoc.manuscript || [])];
    if (!manuscript[chapterIdx]?.scenes?.[sceneIdx]) return;

    // Fix state mutation bug by creating new object references
    const updatedScenes = [...manuscript[chapterIdx].scenes];
    updatedScenes[sceneIdx] = {
      ...updatedScenes[sceneIdx],
      title: newTitle,
    };

    manuscript[chapterIdx] = {
      ...manuscript[chapterIdx],
      scenes: updatedScenes,
    };

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);

    set({ isRenamingBinder: null, renameValue: "" });
  },

  // === ACTIONS: Delete (Move to Project Trash) ===

  /**
   * Request delete - moves to project trash
   */
  requestDelete: async (type, chapterIdx, sceneIdx = null) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const { selectedScene, selectedChapter } = get();
    const manuscript = [...(currentDoc.manuscript || [])];
    const projectTrash = currentDoc.trash ? [...currentDoc.trash] : [];

    // Deselect if deleting selected item
    if (
      type === "scene" &&
      selectedScene?.chapterIdx === chapterIdx &&
      selectedScene?.sceneIdx === sceneIdx
    ) {
      set({ selectedScene: null });
    }
    if (type === "chapter") {
      if (selectedChapter === chapterIdx) set({ selectedChapter: null });
      if (selectedScene?.chapterIdx === chapterIdx)
        set({ selectedScene: null });
    }

    if (type === "chapter" && manuscript[chapterIdx]) {
      const trashedItem = {
        id: crypto.randomUUID(),
        type: "chapter",
        data: manuscript[chapterIdx],
        trashedAt: new Date().toISOString(),
        originalIndex: chapterIdx,
      };
      projectTrash.unshift(trashedItem);
      manuscript.splice(chapterIdx, 1);
    } else if (type === "scene" && manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
      const scene = manuscript[chapterIdx].scenes[sceneIdx];
      const trashedItem = {
        id: crypto.randomUUID(),
        type: "scene",
        data: scene,
        trashedAt: new Date().toISOString(),
        originalChapterIdx: chapterIdx,
        originalChapterTitle: manuscript[chapterIdx].title,
      };
      projectTrash.unshift(trashedItem);
      manuscript[chapterIdx].scenes.splice(sceneIdx, 1);
    }

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      trash: projectTrash,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);

    setTimeout(() => window.focus(), 100);
  },

  // === ACTIONS: Project Trash ===

  /**
   * Restore item from project trash
   */
  restoreFromProjectTrash: async (trashItem) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const manuscript = [...(currentDoc.manuscript || [])];
    const projectTrash = currentDoc.trash ? [...currentDoc.trash] : [];
    const trashIdx = projectTrash.findIndex((t) => t.id === trashItem.id);

    if (trashIdx === -1) return;

    if (trashItem.type === "chapter") {
      const insertIdx =
        trashItem.originalIndex !== undefined &&
        trashItem.originalIndex <= manuscript.length
          ? trashItem.originalIndex
          : manuscript.length;
      manuscript.splice(insertIdx, 0, trashItem.data);
    } else if (trashItem.type === "scene") {
      let chapterIdx = manuscript.findIndex(
        (c) => c.title === trashItem.originalChapterTitle,
      );
      if (chapterIdx === -1 && manuscript.length > 0) chapterIdx = 0;

      if (chapterIdx !== -1) {
        if (!manuscript[chapterIdx].scenes) manuscript[chapterIdx].scenes = [];
        manuscript[chapterIdx].scenes.push(trashItem.data);
      } else {
        manuscript.push({
          id: crypto.randomUUID(),
          title: "Restored Items",
          scenes: [trashItem.data],
        });
      }
    }

    projectTrash.splice(trashIdx, 1);

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      trash: projectTrash,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  /**
   * Permanently delete from project trash
   */
  deleteFromProjectTrash: async (trashItem) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const projectTrash = currentDoc.trash ? [...currentDoc.trash] : [];
    const trashIdx = projectTrash.findIndex((t) => t.id === trashItem.id);

    if (trashIdx === -1) return;

    projectTrash.splice(trashIdx, 1);

    const updatedDoc = {
      ...currentDoc,
      trash: projectTrash,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  // === ACTIONS: Drag & Drop ===

  /**
   * Move chapter to new position
   */
  moveChapter: async (fromIdx, toIdx) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (fromIdx === toIdx || !currentDoc) return;

    const manuscript = [...(currentDoc.manuscript || [])];
    const [moved] = manuscript.splice(fromIdx, 1);
    manuscript.splice(toIdx, 0, moved);

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  /**
   * Move scene to new position
   */
  moveScene: async (fromChapterIdx, fromSceneIdx, toChapterIdx, toSceneIdx) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const manuscript = [...(currentDoc.manuscript || [])];
    const sourceChapter = manuscript[fromChapterIdx];
    const targetChapter = manuscript[toChapterIdx];
    if (!sourceChapter || !targetChapter) return;

    sourceChapter.scenes = Array.isArray(sourceChapter.scenes)
      ? sourceChapter.scenes
      : [];
    targetChapter.scenes = Array.isArray(targetChapter.scenes)
      ? targetChapter.scenes
      : [];
    if (!sourceChapter.scenes[fromSceneIdx]) return;

    const [movedScene] = sourceChapter.scenes.splice(fromSceneIdx, 1);

    // toSceneIdx is interpreted as insertion index in the original list.
    // When moving downward in the same chapter, compensate for the removed source item.
    let insertIdx = Number.isInteger(toSceneIdx)
      ? toSceneIdx
      : targetChapter.scenes.length;
    if (fromChapterIdx === toChapterIdx && fromSceneIdx < insertIdx) {
      insertIdx -= 1;
    }

    const boundedInsertIdx = Math.max(
      0,
      Math.min(insertIdx, targetChapter.scenes.length),
    );
    if (fromChapterIdx === toChapterIdx && fromSceneIdx === boundedInsertIdx) {
      return;
    }

    targetChapter.scenes.splice(boundedInsertIdx, 0, movedScene);

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  // === ACTIONS: Chapter Metadata ===

  /**
   * Update chapter metadata (characters, relationship summary, etc.)
   */
  updateChapterMetadata: async (chapterIdx, updates) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const manuscript = [...(currentDoc.manuscript || [])];
    if (!manuscript[chapterIdx]) return;

    manuscript[chapterIdx] = {
      ...manuscript[chapterIdx],
      ...updates,
    };

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  // === ACTIONS: Scene Metadata ===

  /**
   * Update scene metadata (label, status, synopsis, etc.)
   */
  updateSceneMetadata: async (chapterIdx, sceneIdx, updates) => {
    const { currentDoc, setCurrentDoc } = getDocumentBindings();
    if (!currentDoc) return;

    const manuscript = [...(currentDoc.manuscript || [])];
    if (!manuscript[chapterIdx]?.scenes?.[sceneIdx]) return;

    const updatedScenes = [...manuscript[chapterIdx].scenes];
    updatedScenes[sceneIdx] = {
      ...updatedScenes[sceneIdx],
      ...updates,
    };

    manuscript[chapterIdx] = {
      ...manuscript[chapterIdx],
      scenes: updatedScenes,
    };

    const updatedDoc = {
      ...currentDoc,
      manuscript: manuscript,
      updatedAt: new Date().toISOString(),
    };

    setCurrentDoc(updatedDoc);
    await saveItem("documents", currentDoc.id, updatedDoc);
  },

  // === ACTIONS: UI State ===

  setExpandedChapters: (value) =>
    set((state) => ({
      expandedChapters:
        typeof value === "function" ? value(state.expandedChapters) : value,
    })),

  toggleChapterExpanded: (chapterIdx) =>
    set((state) => ({
      expandedChapters: {
        ...state.expandedChapters,
        [chapterIdx]: state.expandedChapters[chapterIdx] === false,
      },
    })),

  setChapterExpanded: (chapterIdx, expanded) =>
    set((state) => ({
      expandedChapters: {
        ...state.expandedChapters,
        [chapterIdx]: expanded,
      },
    })),

  toggleViewChapterExpanded: (chapterIdx) =>
    set((state) => ({
      viewExpandedChapters: {
        ...state.viewExpandedChapters,
        [chapterIdx]: state.viewExpandedChapters[chapterIdx] === false,
      },
    })),

  setDeleteConfirm: (value) => set({ deleteConfirm: value }),

  setAlchemyModal: (data) => set({ alchemyModal: data }),
  closeAlchemyModal: () =>
    set({
      alchemyModal: {
        visible: false,
        scene: null,
        chapterIdx: null,
        sceneIdx: null,
      },
    }),

  // === HELPERS ===

  /**
   * Get manuscript from currentDoc
   */
  getManuscript: () => {
    const { currentDoc } = getDocumentBindings();
    if (!currentDoc) return [];
    return (
      currentDoc.manuscript || [
        {
          id: "chapter_1",
          title: "Chapter 1",
          scenes: [{ id: "scene_1", title: "Untitled", content: "" }],
        },
      ]
    );
  },

  /**
   * Get currently selected scene object
   */
  getSelectedSceneObj: () => {
    const { currentDoc } = getDocumentBindings();
    const { selectedScene } = get();
    if (!selectedScene || !currentDoc) return null;

    const manuscript = currentDoc.manuscript || [];
    return (
      manuscript[selectedScene.chapterIdx]?.scenes?.[selectedScene.sceneIdx] ||
      null
    );
  },

  /**
   * Check if chapter is expanded
   */
  isChapterExpanded: (chapterIdx) => {
    const { expandedChapters } = get();
    return expandedChapters[chapterIdx] !== false; // Default to true
  },

  /**
   * Check if chapter is expanded in view mode
   */
  isViewChapterExpanded: (chapterIdx) => {
    const { viewExpandedChapters } = get();
    return viewExpandedChapters[chapterIdx] !== false; // Default to true
  },
}));

export default useBinderStore;
