import React from "react";
import MediaPreviewModal from "../MediaPreviewModal";
import ResearchFilePropertiesModal from "./modals/ResearchFilePropertiesModal";
import ResearchFileRenameModal from "./modals/ResearchFileRenameModal";
import ResearchExportOptionsModal from "./modals/ResearchExportOptionsModal";
import ResearchFolderRenameModal from "./modals/ResearchFolderRenameModal";
import ResearchFolderPropertiesModal from "./modals/ResearchFolderPropertiesModal";
import ResearchSubFolderModal from "./modals/ResearchSubFolderModal";
import ResearchTagEditorModal from "./modals/ResearchTagEditorModal";
import ResearchFolderColorModal from "./modals/ResearchFolderColorModal";
import ResearchNewFolderModal from "./modals/ResearchNewFolderModal";
import ResearchDeleteFolderModal from "./modals/ResearchDeleteFolderModal";
import {
  createEmptyColorPickerModal,
  createEmptyExportModal,
  createEmptyFileRenameModal,
  createEmptyPropertiesModal,
  createEmptyPropertiesPopup,
  createEmptyRenameModal,
  createEmptySubFolderModal,
  createEmptyTagEditorModal,
} from "../../utils/researchModalDefaults";

const ResearchModals = ({
  previewItem,
  setPreviewItem,
  propertiesPopup,
  setPropertiesPopup,
  saveProperties,
  fileRenameModal,
  setFileRenameModal,
  handleFileRename,
  exportModal,
  setExportModal,
  performExport,
  renameModal,
  setRenameModal,
  handleRename,
  propertiesModal,
  setPropertiesModal,
  subFolderModal,
  setSubFolderModal,
  confirmNewSubFolder,
  tagEditorModal,
  setTagEditorModal,
  dbTags,
  handleCreateTag,
  saveFileTags,
  colorPickerModal,
  setColorPickerModal,
  folderColors,
  saveFolderColor,
  showFolderModal,
  setShowFolderModal,
  newFolderName,
  setNewFolderName,
  confirmNewFolder,
  deleteFolderTarget,
  isDeletingFolder,
  confirmDeleteFolder,
  cancelDeleteFolder,
}) => {
  return (
    <>
      {previewItem && (
        <MediaPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}

      <ResearchFilePropertiesModal
        propertiesPopup={propertiesPopup}
        setPropertiesPopup={setPropertiesPopup}
        onClose={() => setPropertiesPopup(createEmptyPropertiesPopup())}
        onSave={saveProperties}
      />

      <ResearchFileRenameModal
        fileRenameModal={fileRenameModal}
        setFileRenameModal={setFileRenameModal}
        onClose={() => setFileRenameModal(createEmptyFileRenameModal())}
        onRename={handleFileRename}
      />

      <ResearchExportOptionsModal
        exportModal={exportModal}
        onClose={() => setExportModal(createEmptyExportModal())}
        onExport={performExport}
      />

      <ResearchFolderRenameModal
        renameModal={renameModal}
        setRenameModal={setRenameModal}
        onClose={() => setRenameModal(createEmptyRenameModal())}
        onRename={handleRename}
      />

      <ResearchFolderPropertiesModal
        propertiesModal={propertiesModal}
        onClose={() => setPropertiesModal(createEmptyPropertiesModal())}
      />

      <ResearchSubFolderModal
        subFolderModal={subFolderModal}
        setSubFolderModal={setSubFolderModal}
        onClose={() => setSubFolderModal(createEmptySubFolderModal())}
        onCreate={confirmNewSubFolder}
      />

      <ResearchTagEditorModal
        tagEditorModal={tagEditorModal}
        setTagEditorModal={setTagEditorModal}
        dbTags={dbTags}
        onCreateTag={handleCreateTag}
        onClose={() => setTagEditorModal(createEmptyTagEditorModal())}
        onSave={saveFileTags}
      />

      <ResearchFolderColorModal
        colorPickerModal={colorPickerModal}
        folderColors={folderColors}
        onClose={() => setColorPickerModal(createEmptyColorPickerModal())}
        onSaveColor={saveFolderColor}
        onReset={() => saveFolderColor(null)}
      />

      <ResearchNewFolderModal
        showFolderModal={showFolderModal}
        setShowFolderModal={setShowFolderModal}
        newFolderName={newFolderName}
        setNewFolderName={setNewFolderName}
        onCreate={confirmNewFolder}
      />

      <ResearchDeleteFolderModal
        folder={deleteFolderTarget}
        isDeleting={isDeletingFolder}
        onConfirm={confirmDeleteFolder}
        onCancel={cancelDeleteFolder}
      />
    </>
  );
};

export default ResearchModals;
