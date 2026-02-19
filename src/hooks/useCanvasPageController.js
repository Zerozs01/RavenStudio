import { useMemo } from "react";
import { useCanvasData } from "./canvas-page/useCanvasData";
import { useCanvasCrudActions } from "./canvas-page/useCanvasCrudActions";
import { useCanvasEntityActions } from "./canvas-page/useCanvasEntityActions";

export const useCanvasPageController = ({
  currentDoc,
  loadVault,
  navigateToSceneFromCanvas,
  notifyVaultChange,
  dbCharacters,
  dbPlaces,
}) => {
  const {
    canvases,
    activeCanvas,
    setActiveCanvas,
    isLoading,
    searchTerm,
    setSearchTerm,
    allProjects,
    upsertCanvasLocal,
    removeCanvasLocal,
    handleOpenCanvas,
    filteredCanvases,
  } = useCanvasData();

  const {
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
  } = useCanvasCrudActions({
    currentDoc,
    canvases,
    activeCanvas,
    setActiveCanvas,
    upsertCanvasLocal,
    removeCanvasLocal,
    notifyVaultChange,
  });

  const {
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
    workspaceCharacters,
    workspacePlaces,
    workspaceScenes,
    handleCreateCharacter,
    handleCreatePlace,
    handleOpenProfile,
    handleSaveCharacter,
    handleSavePlace,
    handleNavigateToScene,
  } = useCanvasEntityActions({
    currentDoc,
    loadVault,
    navigateToSceneFromCanvas,
    dbCharacters,
    dbPlaces,
    allProjects,
  });

  const listView = useMemo(
    () => ({
      isLoading,
      filteredCanvases,
      searchTerm,
      setSearchTerm,
    }),
    [filteredCanvases, isLoading, searchTerm, setSearchTerm]
  );

  const workspaceView = useMemo(
    () => ({
      activeCanvas,
      setActiveCanvas,
      workspaceCharacters,
      workspacePlaces,
      workspaceScenes,
    }),
    [
      activeCanvas,
      setActiveCanvas,
      workspaceCharacters,
      workspacePlaces,
      workspaceScenes,
    ]
  );

  const listOverlays = useMemo(
    () => ({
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
    }),
    [
      contextMenu,
      deleteConfirmModal,
      newCanvasName,
      renameModal,
      setContextMenu,
      setDeleteConfirmModal,
      setNewCanvasName,
      setRenameModal,
      setSettingsModal,
      setShowNewCanvasModal,
      setTagInput,
      setTagModal,
      settingsModal,
      showNewCanvasModal,
      tagInput,
      tagModal,
    ]
  );

  const workspaceOverlays = useMemo(
    () => ({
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
    }),
    [
      editCharacterModal,
      editPlaceModal,
      newCharName,
      newCharRole,
      newPlaceName,
      newPlaceType,
      setEditCharacterModal,
      setEditPlaceModal,
      setNewCharName,
      setNewCharRole,
      setNewPlaceName,
      setNewPlaceType,
      setShowCreateCharModal,
      setShowCreatePlaceModal,
      showCreateCharModal,
      showCreatePlaceModal,
    ]
  );

  const listActions = useMemo(
    () => ({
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
    }),
    [
      confirmDeleteCanvas,
      handleCoverUpload,
      handleCreateBenchmarkCanvas,
      handleCreateCanvas,
      handleCreateTagFromInput,
      handleDeleteCanvas,
      handleOpenCanvas,
      handleOpenSettings,
      handleRenameCanvas,
      handleSaveCanvas,
      handleSaveSettings,
      handleUpdateTags,
    ]
  );

  const workspaceActions = useMemo(
    () => ({
      handleCreateCharacter,
      handleCreatePlace,
      handleOpenProfile,
      handleSaveCharacter,
      handleSavePlace,
      handleNavigateToScene,
    }),
    [
      handleCreateCharacter,
      handleCreatePlace,
      handleNavigateToScene,
      handleOpenProfile,
      handleSaveCharacter,
      handleSavePlace,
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

export default useCanvasPageController;
