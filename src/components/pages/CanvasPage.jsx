import React from "react";
import { useCharacterStore, usePlaceStore } from "../../stores";
import { useCanvasPageController } from "../../hooks";
import CanvasListMode from "./canvas/CanvasListMode";
import CanvasListOverlays from "./canvas/CanvasListOverlays";
import CanvasWorkspaceMode from "./canvas/CanvasWorkspaceMode";

/**
 * CanvasPage - Main page for managing and viewing canvases.
 *
 * State and side-effects are delegated to useCanvasPageController.
 * UI is split into list/workspace views and overlay modals.
 */
const CanvasPage = ({
  currentDoc = null,
  loadVault,
  navigateToSceneFromCanvas,
  notifyVaultChange,
  dbTags = [],
}) => {
  const { dbCharacters } = useCharacterStore();
  const { dbPlaces } = usePlaceStore();

  const {
    activeCanvas,
    setActiveCanvas,
    isLoading,
    searchTerm,
    setSearchTerm,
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
    filteredCanvases,
    workspaceCharacters,
    workspacePlaces,
    workspaceScenes,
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
    handleCreateCharacter,
    handleCreatePlace,
    handleOpenProfile,
    handleSaveCharacter,
    handleSavePlace,
    handleNavigateToScene,
  } = useCanvasPageController({
    currentDoc,
    loadVault,
    navigateToSceneFromCanvas,
    notifyVaultChange,
    dbCharacters,
    dbPlaces,
  });

  if (activeCanvas) {
    return (
      <CanvasWorkspaceMode
        activeCanvas={activeCanvas}
        workspaceCharacters={workspaceCharacters}
        workspacePlaces={workspacePlaces}
        workspaceScenes={workspaceScenes}
        onSaveCanvas={handleSaveCanvas}
        onCloseCanvas={() => setActiveCanvas(null)}
        onShowCreateCharacter={() => setShowCreateCharModal(true)}
        onShowCreatePlace={() => setShowCreatePlaceModal(true)}
        onOpenProfile={handleOpenProfile}
        onNavigateToScene={handleNavigateToScene}
        showCreateCharModal={showCreateCharModal}
        setShowCreateCharModal={setShowCreateCharModal}
        newCharName={newCharName}
        setNewCharName={setNewCharName}
        newCharRole={newCharRole}
        setNewCharRole={setNewCharRole}
        onCreateCharacter={handleCreateCharacter}
        showCreatePlaceModal={showCreatePlaceModal}
        setShowCreatePlaceModal={setShowCreatePlaceModal}
        newPlaceName={newPlaceName}
        setNewPlaceName={setNewPlaceName}
        newPlaceType={newPlaceType}
        setNewPlaceType={setNewPlaceType}
        onCreatePlace={handleCreatePlace}
        editCharacterModal={editCharacterModal}
        setEditCharacterModal={setEditCharacterModal}
        onSaveCharacter={handleSaveCharacter}
        editPlaceModal={editPlaceModal}
        setEditPlaceModal={setEditPlaceModal}
        onSavePlace={handleSavePlace}
      />
    );
  }

  return (
    <>
      <CanvasListMode
        isLoading={isLoading}
        filteredCanvases={filteredCanvases}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        onOpenNewCanvas={() => setShowNewCanvasModal(true)}
        onCreateBenchmarkCanvas={handleCreateBenchmarkCanvas}
        onOpenCanvas={handleOpenCanvas}
        onOpenSettings={handleOpenSettings}
        onDeleteCanvas={handleDeleteCanvas}
        onOpenContextMenu={(event, canvas) => {
          event.preventDefault();
          event.stopPropagation();
          setContextMenu({
            visible: true,
            x: event.clientX,
            y: event.clientY,
            canvas,
          });
        }}
        dbTags={dbTags}
      />

      <CanvasListOverlays
        showNewCanvasModal={showNewCanvasModal}
        setShowNewCanvasModal={setShowNewCanvasModal}
        newCanvasName={newCanvasName}
        setNewCanvasName={setNewCanvasName}
        onCreateCanvas={handleCreateCanvas}
        contextMenu={contextMenu}
        setContextMenu={setContextMenu}
        renameModal={renameModal}
        setRenameModal={setRenameModal}
        onRenameCanvas={handleRenameCanvas}
        tagModal={tagModal}
        setTagModal={setTagModal}
        tagInput={tagInput}
        setTagInput={setTagInput}
        dbTags={dbTags}
        onUpdateTags={handleUpdateTags}
        onCreateTagFromInput={handleCreateTagFromInput}
        onDeleteCanvas={handleDeleteCanvas}
        settingsModal={settingsModal}
        setSettingsModal={setSettingsModal}
        onSaveSettings={handleSaveSettings}
        onCoverUpload={handleCoverUpload}
        deleteConfirmModal={deleteConfirmModal}
        setDeleteConfirmModal={setDeleteConfirmModal}
        onConfirmDeleteCanvas={confirmDeleteCanvas}
      />
    </>
  );
};

export default CanvasPage;
