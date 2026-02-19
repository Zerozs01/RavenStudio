import { useMemo } from "react";

const createListView = ({ isLoading, filteredCanvases, searchTerm, setSearchTerm }) => ({
  isLoading,
  filteredCanvases,
  searchTerm,
  setSearchTerm,
});

const createWorkspaceView = ({
  activeCanvas,
  setActiveCanvas,
  workspaceCharacters,
  workspacePlaces,
  workspaceScenes,
}) => ({
  activeCanvas,
  setActiveCanvas,
  workspaceCharacters,
  workspacePlaces,
  workspaceScenes,
});

const createListOverlays = ({
  showNewCanvasModal,
  setShowNewCanvasModal,
  newCanvasName,
  setNewCanvasName,
  contextMenu,
  setContextMenu,
  renameModal,
  setRenameModal,
  tagModal,
  setTagModal,
  tagInput,
  setTagInput,
  settingsModal,
  setSettingsModal,
  deleteConfirmModal,
  setDeleteConfirmModal,
}) => ({
  showNewCanvasModal,
  setShowNewCanvasModal,
  newCanvasName,
  setNewCanvasName,
  contextMenu,
  setContextMenu,
  renameModal,
  setRenameModal,
  tagModal,
  setTagModal,
  tagInput,
  setTagInput,
  settingsModal,
  setSettingsModal,
  deleteConfirmModal,
  setDeleteConfirmModal,
});

const createWorkspaceOverlays = ({
  showCreateCharModal,
  setShowCreateCharModal,
  showCreatePlaceModal,
  setShowCreatePlaceModal,
  newCharName,
  setNewCharName,
  newCharRole,
  setNewCharRole,
  newPlaceName,
  setNewPlaceName,
  newPlaceType,
  setNewPlaceType,
  editCharacterModal,
  setEditCharacterModal,
  editPlaceModal,
  setEditPlaceModal,
}) => ({
  showCreateCharModal,
  setShowCreateCharModal,
  showCreatePlaceModal,
  setShowCreatePlaceModal,
  newCharName,
  setNewCharName,
  newCharRole,
  setNewCharRole,
  newPlaceName,
  setNewPlaceName,
  newPlaceType,
  setNewPlaceType,
  editCharacterModal,
  setEditCharacterModal,
  editPlaceModal,
  setEditPlaceModal,
});

const createListActions = ({
  handleCreateCanvas,
  handleCreateBenchmarkCanvas,
  handleSaveCanvas,
  handleDeleteCanvas,
  confirmDeleteCanvas,
  handleRenameCanvas,
  handleUpdateTags,
  handleCreateTagFromInput,
  handleOpenSettings,
  handleSaveSettings,
  handleCoverUpload,
  handleOpenCanvas,
}) => ({
  handleCreateCanvas,
  handleCreateBenchmarkCanvas,
  handleSaveCanvas,
  handleDeleteCanvas,
  confirmDeleteCanvas,
  handleRenameCanvas,
  handleUpdateTags,
  handleCreateTagFromInput,
  handleOpenSettings,
  handleSaveSettings,
  handleCoverUpload,
  handleOpenCanvas,
});

const createWorkspaceActions = ({
  handleCreateCharacter,
  handleCreatePlace,
  handleOpenProfile,
  handleSaveCharacter,
  handleSavePlace,
  handleNavigateToScene,
}) => ({
  handleCreateCharacter,
  handleCreatePlace,
  handleOpenProfile,
  handleSaveCharacter,
  handleSavePlace,
  handleNavigateToScene,
});

export const buildCanvasPageSections = ({ data, crud, entity }) => ({
  listView: createListView(data),
  workspaceView: createWorkspaceView({
    ...data,
    ...entity,
  }),
  listOverlays: createListOverlays(crud),
  workspaceOverlays: createWorkspaceOverlays(entity),
  listActions: createListActions({
    ...crud,
    handleOpenCanvas: data.handleOpenCanvas,
  }),
  workspaceActions: createWorkspaceActions(entity),
});

export const useCanvasPageSections = ({ data, crud, entity }) => {
  const listView = useMemo(
    () => createListView(data),
    [data.filteredCanvases, data.isLoading, data.searchTerm, data.setSearchTerm]
  );

  const workspaceView = useMemo(
    () =>
      createWorkspaceView({
        ...data,
        ...entity,
      }),
    [
      data.activeCanvas,
      data.setActiveCanvas,
      entity.workspaceCharacters,
      entity.workspacePlaces,
      entity.workspaceScenes,
    ]
  );

  const listOverlays = useMemo(
    () => createListOverlays(crud),
    [
      crud.contextMenu,
      crud.deleteConfirmModal,
      crud.newCanvasName,
      crud.renameModal,
      crud.setContextMenu,
      crud.setDeleteConfirmModal,
      crud.setNewCanvasName,
      crud.setRenameModal,
      crud.setSettingsModal,
      crud.setShowNewCanvasModal,
      crud.setTagInput,
      crud.setTagModal,
      crud.settingsModal,
      crud.showNewCanvasModal,
      crud.tagInput,
      crud.tagModal,
    ]
  );

  const workspaceOverlays = useMemo(
    () => createWorkspaceOverlays(entity),
    [
      entity.editCharacterModal,
      entity.editPlaceModal,
      entity.newCharName,
      entity.newCharRole,
      entity.newPlaceName,
      entity.newPlaceType,
      entity.setEditCharacterModal,
      entity.setEditPlaceModal,
      entity.setNewCharName,
      entity.setNewCharRole,
      entity.setNewPlaceName,
      entity.setNewPlaceType,
      entity.setShowCreateCharModal,
      entity.setShowCreatePlaceModal,
      entity.showCreateCharModal,
      entity.showCreatePlaceModal,
    ]
  );

  const listActions = useMemo(
    () =>
      createListActions({
        ...crud,
        handleOpenCanvas: data.handleOpenCanvas,
      }),
    [
      crud.confirmDeleteCanvas,
      crud.handleCoverUpload,
      crud.handleCreateBenchmarkCanvas,
      crud.handleCreateCanvas,
      crud.handleCreateTagFromInput,
      crud.handleDeleteCanvas,
      data.handleOpenCanvas,
      crud.handleOpenSettings,
      crud.handleRenameCanvas,
      crud.handleSaveCanvas,
      crud.handleSaveSettings,
      crud.handleUpdateTags,
    ]
  );

  const workspaceActions = useMemo(
    () => createWorkspaceActions(entity),
    [
      entity.handleCreateCharacter,
      entity.handleCreatePlace,
      entity.handleNavigateToScene,
      entity.handleOpenProfile,
      entity.handleSaveCharacter,
      entity.handleSavePlace,
    ]
  );

  return {
    listView,
    workspaceView,
    listOverlays,
    workspaceOverlays,
    listActions,
    workspaceActions,
  };
};

export default useCanvasPageSections;
