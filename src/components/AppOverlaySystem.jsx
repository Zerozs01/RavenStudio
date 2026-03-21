import React from "react";
import AppContextMenu from "./AppContextMenu";
import AppModalSystem from "./AppModalSystem";
import VocabularyManager from "./VocabularyManager";
import BinderContextMenu from "./writing/BinderContextMenu";
import CharacterEditorOverlay from "./app-overlay-system/CharacterEditorOverlay";
import DeleteConfirmModal from "./app-overlay-system/DeleteConfirmModal";
import EntityManagementOverlays from "./app-overlay-system/EntityManagementOverlays";
import ResearchAndSearchOverlays from "./app-overlay-system/ResearchAndSearchOverlays";

const AppOverlaySystem = ({
  binderContextMenu,
  hideBinderContextMenu,
  addChapter,
  addScene,
  getManuscript,
  setRenameValue,
  setIsRenamingBinder,
  deleteChapter,
  selectScene,
  deleteScene,
  deleteConfirm,
  setDeleteConfirm,
  confirmDelete,
  modals,
  closeModals,
  saveToVault,
  setDbTags,
  dbTags,
  currentDoc,
  updateDocumentById,
  dbLibrary,
  dbAtlas,
  loadVault,
  deleteVaultItem,
  saveVaultItem,
  setQuickViewPlace,
  openDocument,
  currentPath,
  applyFormat,
  handleExport,
  executeExport,
  contextMenu,
  hideContextMenu,
  setModals,
  insertText,
  updateContextMenuTarget,
  setCurrentPath,
  vocabManagerOpen,
  setVocabManagerOpen,
  isRawMode,
  editingProjectChar,
  setEditingProjectChar,
  exportToGlobalCharacter,
  addProjectCharacter,
  editProjectCharacter,
  showImportCharModal,
  activeGlobalCharacters,
  importGlobalCharacter,
  setShowImportCharModal,
  showImportPlaceModal,
  activeGlobalPlaces,
  importGlobalPlace,
  setShowImportPlaceModal,
  deleteCharConfirm,
  setDeleteCharConfirm,
  deleteProjectCharacter,
  deleteGlobalCharConfirm,
  setDeleteGlobalCharConfirm,
  deleteGlobalCharacterAction,
  deleteGlobalPlaceConfirm,
  setDeleteGlobalPlaceConfirm,
  deleteGlobalPlaceAction,
  deleteProjectPlaceConfirm,
  setDeleteProjectPlaceConfirm,
  removePlaceFromProject,
  deleteModalTarget,
  deleteModalUsageCount,
  deleteInputName,
  setDeleteInputName,
  handleConfirmDeleteGlobal,
  researchBrowserModal,
  setResearchBrowserModal,
  alchemyModal,
  setAlchemyModal,
  isSearchOpen,
  setIsSearchOpen,
  setActiveTab,
  ipcRenderer,
}) => {
  return (
    <>
      <BinderContextMenu
        binderContextMenu={binderContextMenu}
        hideBinderContextMenu={hideBinderContextMenu}
        addChapter={addChapter}
        addScene={addScene}
        getManuscript={getManuscript}
        setRenameValue={setRenameValue}
        setIsRenamingBinder={setIsRenamingBinder}
        deleteChapter={deleteChapter}
        selectScene={selectScene}
        deleteScene={deleteScene}
      />

      <DeleteConfirmModal
        deleteConfirm={deleteConfirm}
        setDeleteConfirm={setDeleteConfirm}
        confirmDelete={confirmDelete}
        getManuscript={getManuscript}
      />

      <AppModalSystem
        modals={modals}
        closeModals={closeModals}
        saveToVault={saveToVault}
        setDbTags={setDbTags}
        dbTags={dbTags}
        currentDoc={currentDoc}
        updateDocumentById={updateDocumentById}
        dbLibrary={dbLibrary}
        dbAtlas={dbAtlas}
        loadVault={loadVault}
        deleteVaultItem={deleteVaultItem}
        saveVaultItem={saveVaultItem}
        setQuickViewPlace={setQuickViewPlace}
        openDocument={openDocument}
        currentPath={currentPath}
        applyFormat={applyFormat}
        handleExport={handleExport}
        executeExport={executeExport}
        setModals={setModals}
        insertText={insertText}
      />

      <AppContextMenu
        contextMenu={contextMenu}
        hideContextMenu={hideContextMenu}
        setModals={setModals}
        updateDocumentById={updateDocumentById}
        dbTags={dbTags}
        saveToVault={saveToVault}
        updateContextMenuTarget={updateContextMenuTarget}
        currentPath={currentPath}
        setCurrentPath={setCurrentPath}
      />

      <VocabularyManager
        isOpen={vocabManagerOpen}
        onClose={() => setVocabManagerOpen(false)}
        onInsertWord={(word) => {
          insertText(word);
          setVocabManagerOpen(false);
        }}
        initialTone={isRawMode ? "iron" : "gold"}
      />

      <CharacterEditorOverlay
        editingProjectChar={editingProjectChar}
        setEditingProjectChar={setEditingProjectChar}
        exportToGlobalCharacter={exportToGlobalCharacter}
        addProjectCharacter={addProjectCharacter}
        editProjectCharacter={editProjectCharacter}
        projectId={currentDoc?.id}
      />

      <EntityManagementOverlays
        showImportCharModal={showImportCharModal}
        activeGlobalCharacters={activeGlobalCharacters}
        currentDoc={currentDoc}
        importGlobalCharacter={importGlobalCharacter}
        setShowImportCharModal={setShowImportCharModal}
        showImportPlaceModal={showImportPlaceModal}
        activeGlobalPlaces={activeGlobalPlaces}
        importGlobalPlace={importGlobalPlace}
        setShowImportPlaceModal={setShowImportPlaceModal}
        deleteCharConfirm={deleteCharConfirm}
        setDeleteCharConfirm={setDeleteCharConfirm}
        deleteProjectCharacter={deleteProjectCharacter}
        deleteGlobalCharConfirm={deleteGlobalCharConfirm}
        setDeleteGlobalCharConfirm={setDeleteGlobalCharConfirm}
        deleteGlobalCharacterAction={deleteGlobalCharacterAction}
        deleteGlobalPlaceConfirm={deleteGlobalPlaceConfirm}
        setDeleteGlobalPlaceConfirm={setDeleteGlobalPlaceConfirm}
        deleteGlobalPlaceAction={deleteGlobalPlaceAction}
        deleteProjectPlaceConfirm={deleteProjectPlaceConfirm}
        setDeleteProjectPlaceConfirm={setDeleteProjectPlaceConfirm}
        removePlaceFromProject={removePlaceFromProject}
        modals={modals}
        deleteModalTarget={deleteModalTarget}
        deleteModalUsageCount={deleteModalUsageCount}
        deleteInputName={deleteInputName}
        setDeleteInputName={setDeleteInputName}
        setModals={setModals}
        handleConfirmDeleteGlobal={handleConfirmDeleteGlobal}
      />

      <ResearchAndSearchOverlays
        researchBrowserModal={researchBrowserModal}
        setResearchBrowserModal={setResearchBrowserModal}
        alchemyModal={alchemyModal}
        setAlchemyModal={setAlchemyModal}
        currentDoc={currentDoc}
        updateDocumentById={updateDocumentById}
        isSearchOpen={isSearchOpen}
        setIsSearchOpen={setIsSearchOpen}
        openDocument={openDocument}
        setActiveTab={setActiveTab}
        setModals={setModals}
        ipcRenderer={ipcRenderer}
      />
    </>
  );
};

export default AppOverlaySystem;
