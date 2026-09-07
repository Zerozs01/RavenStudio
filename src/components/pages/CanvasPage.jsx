import React from "react";
import { useCharacterStore, usePlaceStore, useVaultStore } from "../../stores";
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
  dbTags: propDbTags,
}) => {
  const storeDbTags = useVaultStore((state) => state.dbTags);
  const dbTags = propDbTags ?? storeDbTags ?? [];
  const { dbCharacters } = useCharacterStore();
  const { dbPlaces } = usePlaceStore();

  const {
    listView,
    workspaceView,
    listOverlays,
    workspaceOverlays,
    listActions,
    workspaceActions,
  } = useCanvasPageController({
    currentDoc,
    loadVault,
    navigateToSceneFromCanvas,
    notifyVaultChange,
    dbCharacters,
    dbPlaces,
  });

  if (workspaceView.activeCanvas) {
    return (
      <CanvasWorkspaceMode
        activeCanvas={workspaceView.activeCanvas}
        workspaceCharacters={workspaceView.workspaceCharacters}
        workspacePlaces={workspaceView.workspacePlaces}
        workspaceScenes={workspaceView.workspaceScenes}
        onSaveCanvas={listActions.handleSaveCanvas}
        onCloseCanvas={() => workspaceView.setActiveCanvas(null)}
        onShowCreateCharacter={() => workspaceOverlays.setShowCreateCharModal(true)}
        onShowCreatePlace={() => workspaceOverlays.setShowCreatePlaceModal(true)}
        onOpenProfile={workspaceActions.handleOpenProfile}
        onNavigateToScene={workspaceActions.handleNavigateToScene}
        showCreateCharModal={workspaceOverlays.showCreateCharModal}
        setShowCreateCharModal={workspaceOverlays.setShowCreateCharModal}
        newCharName={workspaceOverlays.newCharName}
        setNewCharName={workspaceOverlays.setNewCharName}
        newCharRole={workspaceOverlays.newCharRole}
        setNewCharRole={workspaceOverlays.setNewCharRole}
        onCreateCharacter={workspaceActions.handleCreateCharacter}
        showCreatePlaceModal={workspaceOverlays.showCreatePlaceModal}
        setShowCreatePlaceModal={workspaceOverlays.setShowCreatePlaceModal}
        newPlaceName={workspaceOverlays.newPlaceName}
        setNewPlaceName={workspaceOverlays.setNewPlaceName}
        newPlaceType={workspaceOverlays.newPlaceType}
        setNewPlaceType={workspaceOverlays.setNewPlaceType}
        onCreatePlace={workspaceActions.handleCreatePlace}
        editCharacterModal={workspaceOverlays.editCharacterModal}
        setEditCharacterModal={workspaceOverlays.setEditCharacterModal}
        onSaveCharacter={workspaceActions.handleSaveCharacter}
        editPlaceModal={workspaceOverlays.editPlaceModal}
        setEditPlaceModal={workspaceOverlays.setEditPlaceModal}
        onSavePlace={workspaceActions.handleSavePlace}
      />
    );
  }

  return (
    <>
      <CanvasListMode
        isLoading={listView.isLoading}
        filteredCanvases={listView.filteredCanvases}
        searchTerm={listView.searchTerm}
        setSearchTerm={listView.setSearchTerm}
        onOpenNewCanvas={() => listOverlays.setShowNewCanvasModal(true)}
        onCreateBenchmarkCanvas={listActions.handleCreateBenchmarkCanvas}
        onOpenCanvas={listActions.handleOpenCanvas}
        onOpenSettings={listActions.handleOpenSettings}
        onDeleteCanvas={listActions.handleDeleteCanvas}
        onOpenContextMenu={(event, canvas) => {
          event.preventDefault();
          event.stopPropagation();
          listOverlays.setContextMenu({
            visible: true,
            x: event.clientX,
            y: event.clientY,
            canvas,
          });
        }}
        dbTags={dbTags}
      />

      <CanvasListOverlays
        showNewCanvasModal={listOverlays.showNewCanvasModal}
        setShowNewCanvasModal={listOverlays.setShowNewCanvasModal}
        newCanvasName={listOverlays.newCanvasName}
        setNewCanvasName={listOverlays.setNewCanvasName}
        onCreateCanvas={listActions.handleCreateCanvas}
        contextMenu={listOverlays.contextMenu}
        setContextMenu={listOverlays.setContextMenu}
        renameModal={listOverlays.renameModal}
        setRenameModal={listOverlays.setRenameModal}
        onRenameCanvas={listActions.handleRenameCanvas}
        tagModal={listOverlays.tagModal}
        setTagModal={listOverlays.setTagModal}
        tagInput={listOverlays.tagInput}
        setTagInput={listOverlays.setTagInput}
        dbTags={dbTags}
        onUpdateTags={listActions.handleUpdateTags}
        onCreateTagFromInput={listActions.handleCreateTagFromInput}
        onDeleteCanvas={listActions.handleDeleteCanvas}
        settingsModal={listOverlays.settingsModal}
        setSettingsModal={listOverlays.setSettingsModal}
        onSaveSettings={listActions.handleSaveSettings}
        onCoverUpload={listActions.handleCoverUpload}
        deleteConfirmModal={listOverlays.deleteConfirmModal}
        setDeleteConfirmModal={listOverlays.setDeleteConfirmModal}
        onConfirmDeleteCanvas={listActions.confirmDeleteCanvas}
      />
    </>
  );
};

export default CanvasPage;
