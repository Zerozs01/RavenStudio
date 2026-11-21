/**
 * Document Store - จัดการ Document และ Manuscript State
 *
 * ใช้สำหรับ:
 * - Current document
 * - Manuscript (chapters/scenes)
 * - Selected scene/chapter
 * - Content editing
 * - Auto-save state
 *
 * @format
 */

import { create } from "zustand";
import { getItem, saveItem } from "../utils/storageAdapter";
import { persistCurrentDocPatch } from "../utils/currentDocMutations";
import { createDefaultSceneMetadata } from "../utils/sceneMetadata";
import { createDefaultChapterMetadata } from "../utils/chapterMetadata";

export const useDocumentStore = create((set, get) => ({
  // === CURRENT DOCUMENT ===
  currentDoc: null,
  content: "",
  hasUnsavedChanges: false,
  docNotes: "",

  // === SELECTION ===
  selectedScene: null, // { chapterIdx, sceneIdx }
  selectedChapter: null, // chapterIdx only

  // === EDITING STATE ===
  isEditingTitle: false,
  editingTitleValue: "",
  isRenamingBinder: null, // { type: 'chapter'|'scene', chapterIdx, sceneIdx }
  renameValue: "",
  expandedChapters: {}, // { [chapterIdx]: boolean }

  // === FILE MANAGER STATE ===
  currentPath: [], // Array of folder objects
  tagPath: [], // Breadcrumb for tags navigation
  selection: [], // Array of IDs
  clipboard: { op: null, items: [] }, // { op: 'cut'|'copy', items: [] }

  // === REFS (stored as simple values) ===
  lastSavedContent: "",

  // === ACTIONS ===

  // Set current document (React setState-compatible)
  setCurrentDoc: (valueOrUpdater) =>
    set((state) => ({
      currentDoc:
        typeof valueOrUpdater === "function"
          ? valueOrUpdater(state.currentDoc)
          : valueOrUpdater,
    })),

  // Open document (async - loads from vault)
  openDocument: async (docMeta) => {
    if (!docMeta || !docMeta.id) {
      console.warn(
        "[openDocument] Skipped: docMeta missing or has no id",
        docMeta,
      );
      return null;
    }

    try {
      const fullDoc = await getItem("documents", docMeta.id);

      if (fullDoc) {
        set({
          currentDoc: fullDoc,
          content: "",
          selectedScene: null,
          selectedChapter: null,
          lastSavedContent: "",
          hasUnsavedChanges: false,
        });
        return fullDoc;
      } else {
        // Fallback
        set({
          currentDoc: docMeta,
          content: "",
          selectedScene: null,
          selectedChapter: null,
        });
        return docMeta;
      }
    } catch (err) {
      console.error("Failed to open document:", err);
      return null;
    }
  },

  // Close document
  closeDocument: () =>
    set({
      currentDoc: null,
      content: "",
      selectedScene: null,
      selectedChapter: null,
      hasUnsavedChanges: false,
      lastSavedContent: "",
    }),

  // Set content
  setContent: (content) => set({ content, hasUnsavedChanges: true }),
  setContentSilent: (content) => set({ content }),
  setHasUnsavedChanges: (value) =>
    set((state) =>
      state.hasUnsavedChanges === value ? state : { hasUnsavedChanges: value },
    ),
  setDocNotes: (docNotes) => set({ docNotes }),

  // Mark as saved
  markAsSaved: () =>
    set((state) => ({
      hasUnsavedChanges: false,
      lastSavedContent: state.content,
    })),

  // === MANUSCRIPT HELPERS ===

  getManuscript: () => {
    const { currentDoc } = get();
    if (!currentDoc) return [];
    const raw = currentDoc.manuscript;
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
      try {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
        if (parsed && Array.isArray(parsed.chapters)) return parsed.chapters;
      } catch {
        // Fallback to default manuscript below
      }
    } else if (raw && typeof raw === "object" && Array.isArray(raw.chapters)) {
      return raw.chapters;
    }
    return [
      {
        id: "chapter_1",
        title: "Chapter 1",
        ...createDefaultChapterMetadata(),
        scenes: [
          {
            id: "scene_1",
            title: "Untitled",
            content: "",
            ...createDefaultSceneMetadata(),
          },
        ],
      },
    ];
  },

  // Update manuscript and save
  updateManuscript: async (newManuscript) => {
    const { currentDoc } = get();
    if (!currentDoc) return;
    await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc: (updatedDoc) => set({ currentDoc: updatedDoc }),
      saveDocument: saveItem,
      patchOrUpdater: (doc) => ({
        ...doc,
        manuscript: newManuscript,
      }),
    });
  },

  // === SELECTION ===

  selectScene: (chapterIdx, sceneIdx) => {
    const manuscript = get().getManuscript();
    const scene = manuscript[chapterIdx]?.scenes?.[sceneIdx];

    if (scene) {
      set({
        selectedChapter: null,
        selectedScene: { chapterIdx, sceneIdx },
        content: scene.content || "",
        lastSavedContent: scene.content || "",
        hasUnsavedChanges: false,
      });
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

  // === CHAPTER/SCENE CRUD ===

  addChapter: async () => {
    const manuscript = [...get().getManuscript()];
    const newChapter = {
      id: "chapter_" + Date.now(),
      title: "New Chapter",
      ...createDefaultChapterMetadata(),
      scenes: [
        {
          id: "scene_" + Date.now(),
          title: "Untitled",
          content: "",
          ...createDefaultSceneMetadata(),
        },
      ],
    };
    manuscript.push(newChapter);
    await get().updateManuscript(manuscript);
  },

  addScene: async (chapterIdx) => {
    const manuscript = [...get().getManuscript()];
    if (manuscript[chapterIdx]) {
      const newScene = {
        id: "scene_" + Date.now(),
        title: "Untitled",
        content: "",
        ...createDefaultSceneMetadata(),
      };
      manuscript[chapterIdx].scenes = [
        ...(manuscript[chapterIdx].scenes || []),
        newScene,
      ];
      await get().updateManuscript(manuscript);
    }
  },

  renameChapter: async (chapterIdx, newTitle) => {
    const manuscript = [...get().getManuscript()];
    if (manuscript[chapterIdx]) {
      manuscript[chapterIdx] = {
        ...manuscript[chapterIdx],
        title: newTitle,
      };
      await get().updateManuscript(manuscript);
    }
  },

  renameScene: async (chapterIdx, sceneIdx, newTitle) => {
    const manuscript = [...get().getManuscript()];
    if (manuscript[chapterIdx]?.scenes?.[sceneIdx]) {
      const updatedScenes = [...manuscript[chapterIdx].scenes];
      updatedScenes[sceneIdx] = {
        ...updatedScenes[sceneIdx],
        title: newTitle,
      };
      manuscript[chapterIdx] = {
        ...manuscript[chapterIdx],
        scenes: updatedScenes,
      };
      await get().updateManuscript(manuscript);
    }
  },

  // === EDITING UI STATE ===

  setEditingTitle: (editing, value = "") =>
    set({
      isEditingTitle: editing,
      editingTitleValue: value,
    }),

  setRenamingBinder: (renaming, value = "") =>
    set({
      isRenamingBinder: renaming,
      renameValue: value,
    }),

  setRenameValue: (value) => set({ renameValue: value }),
  setEditingTitleValue: (value) => set({ editingTitleValue: value }),

  toggleChapterExpanded: (chapterIdx) =>
    set((state) => ({
      expandedChapters: {
        ...state.expandedChapters,
        [chapterIdx]:
          state.expandedChapters[chapterIdx] === false ? true : false,
      },
    })),

  setChapterExpanded: (chapterIdx, expanded) =>
    set((state) => ({
      expandedChapters: { ...state.expandedChapters, [chapterIdx]: expanded },
    })),

  // === FILE MANAGER ACTIONS ===

  setCurrentPath: (value) =>
    set((state) => ({
      currentPath:
        typeof value === "function" ? value(state.currentPath) : value,
    })),

  setTagPath: (value) =>
    set((state) => ({
      tagPath: typeof value === "function" ? value(state.tagPath) : value,
    })),

  setSelection: (value) =>
    set((state) => ({
      selection: typeof value === "function" ? value(state.selection) : value,
    })),

  clearSelection: () => set({ selection: [] }),

  setClipboard: (value) =>
    set((state) => ({
      clipboard: typeof value === "function" ? value(state.clipboard) : value,
    })),

  clearClipboard: () => set({ clipboard: { op: null, items: [] } }),
}));

export default useDocumentStore;
