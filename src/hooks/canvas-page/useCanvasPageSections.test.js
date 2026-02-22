import { describe, expect, it, vi } from "vitest";
import { buildCanvasPageSections } from "./useCanvasPageSections";

const createFn = () => vi.fn();

describe("buildCanvasPageSections", () => {
  it("maps data/crud/entity fields into section groups", () => {
    const data = {
      isLoading: false,
      filteredCanvases: [{ id: "canvas-1" }],
      searchTerm: "plot",
      setSearchTerm: createFn(),
      activeCanvas: { id: "canvas-1" },
      setActiveCanvas: createFn(),
      handleOpenCanvas: createFn(),
    };

    const crud = {
      showNewCanvasModal: true,
      setShowNewCanvasModal: createFn(),
      newCanvasName: "New Canvas",
      setNewCanvasName: createFn(),
      contextMenu: { visible: false },
      setContextMenu: createFn(),
      renameModal: { visible: false },
      setRenameModal: createFn(),
      tagModal: { visible: false, tags: [] },
      setTagModal: createFn(),
      tagInput: "",
      setTagInput: createFn(),
      settingsModal: { visible: false },
      setSettingsModal: createFn(),
      deleteConfirmModal: { visible: false },
      setDeleteConfirmModal: createFn(),
      handleCreateCanvas: createFn(),
      handleCreateBenchmarkCanvas: createFn(),
      handleSaveCanvas: createFn(),
      handleDeleteCanvas: createFn(),
      confirmDeleteCanvas: createFn(),
      handleRenameCanvas: createFn(),
      handleUpdateTags: createFn(),
      handleCreateTagFromInput: createFn(),
      handleOpenSettings: createFn(),
      handleSaveSettings: createFn(),
      handleCoverUpload: createFn(),
    };

    const entity = {
      showCreateCharModal: false,
      setShowCreateCharModal: createFn(),
      showCreatePlaceModal: false,
      setShowCreatePlaceModal: createFn(),
      newCharName: "",
      setNewCharName: createFn(),
      newCharRole: "",
      setNewCharRole: createFn(),
      newPlaceName: "",
      setNewPlaceName: createFn(),
      newPlaceType: "Public",
      setNewPlaceType: createFn(),
      editCharacterModal: null,
      setEditCharacterModal: createFn(),
      editPlaceModal: null,
      setEditPlaceModal: createFn(),
      workspaceCharacters: [{ id: "char-1" }],
      workspacePlaces: [{ id: "place-1" }],
      workspaceScenes: [{ projectId: "doc-1", chapters: [] }],
      handleCreateCharacter: createFn(),
      handleCreatePlace: createFn(),
      handleOpenProfile: createFn(),
      handleSaveCharacter: createFn(),
      handleSavePlace: createFn(),
      handleNavigateToScene: createFn(),
    };

    const sections = buildCanvasPageSections({ data, crud, entity });

    expect(sections.listView).toEqual({
      isLoading: false,
      filteredCanvases: [{ id: "canvas-1" }],
      searchTerm: "plot",
      setSearchTerm: data.setSearchTerm,
    });
    expect(sections.workspaceView).toEqual({
      activeCanvas: { id: "canvas-1" },
      setActiveCanvas: data.setActiveCanvas,
      workspaceCharacters: [{ id: "char-1" }],
      workspacePlaces: [{ id: "place-1" }],
      workspaceScenes: [{ projectId: "doc-1", chapters: [] }],
    });
    expect(sections.listActions.handleOpenCanvas).toBe(data.handleOpenCanvas);
    expect(sections.listActions.handleCreateCanvas).toBe(crud.handleCreateCanvas);
    expect(sections.workspaceActions.handleSaveCharacter).toBe(
      entity.handleSaveCharacter
    );
    expect(sections.listOverlays.tagModal).toEqual({ visible: false, tags: [] });
    expect(sections.workspaceOverlays.newPlaceType).toBe("Public");
  });
});
