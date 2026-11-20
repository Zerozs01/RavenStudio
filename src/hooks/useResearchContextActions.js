import { useCallback } from "react";
import { RESEARCH_FOLDER_COLORS } from "../utils/researchModalDefaults";
import useResearchContextModals from "./research-context/useResearchContextModals";
import {
  EMPTY_RESEARCH_CONTEXT_MENU,
} from "./research-context/contextActionUtils";
import useResearchContextMenuAutoClose from "./research-context/useResearchContextMenuAutoClose";
import useResearchContextFolderActions from "./research-context/useResearchContextFolderActions";
import useResearchContextFileActions from "./research-context/useResearchContextFileActions";
import useResearchContextExportActions from "./research-context/useResearchContextExportActions";

export const useResearchContextActions = ({
  ipcRenderer,
  saveToVault,
  loadVault,
  loadFiles,
  notifyVaultChange,
  contextMenu,
  setContextMenu,
  selectedIds,
  getSelectedItems,
  clearSelection,
  onRequestDeleteFolder,
}) => {
  const {
    renameModal,
    setRenameModal,
    resetRenameModal,
    fileRenameModal,
    setFileRenameModal,
    resetFileRenameModal,
    propertiesModal,
    setPropertiesModal,
    subFolderModal,
    setSubFolderModal,
    resetSubFolderModal,
    tagEditorModal,
    setTagEditorModal,
    resetTagEditorModal,
    colorPickerModal,
    setColorPickerModal,
    resetColorPickerModal,
    exportModal,
    setExportModal,
    resetExportModal,
  } = useResearchContextModals();

  const closeContextMenu = useCallback(
    () => setContextMenu(EMPTY_RESEARCH_CONTEXT_MENU),
    [setContextMenu]
  );

  const refreshResearchState = useCallback(() => {
    loadFiles();
    notifyVaultChange();
  }, [loadFiles, notifyVaultChange]);

  useResearchContextMenuAutoClose({
    visible: contextMenu.visible,
    closeContextMenu,
  });

  const {
    openRenameModal,
    handleRename,
    handleNewSubFolder,
    confirmNewSubFolder,
    openPropertiesModal,
    handleDeleteFolder,
    openColorPicker,
    saveFolderColor,
  } = useResearchContextFolderActions({
    ipcRenderer,
    contextMenu,
    renameModal,
    setRenameModal,
    resetRenameModal,
    subFolderModal,
    setSubFolderModal,
    resetSubFolderModal,
    setPropertiesModal,
    colorPickerModal,
    setColorPickerModal,
    resetColorPickerModal,
    closeContextMenu,
    refreshResearchState,
    onRequestDeleteFolder,
  });

  const {
    openFileRenameModal,
    handleFileRename,
    handleCreateTag,
    openTagEditor,
    saveFileTags,
    canBatchExportFromContext,
  } = useResearchContextFileActions({
    ipcRenderer,
    saveToVault,
    loadVault,
    contextMenu,
    selectedIds,
    setFileRenameModal,
    fileRenameModal,
    resetFileRenameModal,
    setTagEditorModal,
    tagEditorModal,
    resetTagEditorModal,
    closeContextMenu,
    refreshResearchState,
    onRequestDeleteFolder,
  });

  const {
    handleExportFolder,
    handleExportSelected,
    handleExportFile,
    performExport,
  } = useResearchContextExportActions({
    ipcRenderer,
    contextMenu,
    getSelectedItems,
    clearSelection,
    exportModal,
    setExportModal,
    resetExportModal,
    closeContextMenu,
    refreshResearchState,
    canBatchExportFromContext,
  });

  return {
    renameModal,
    setRenameModal,
    fileRenameModal,
    setFileRenameModal,
    propertiesModal,
    setPropertiesModal,
    subFolderModal,
    setSubFolderModal,
    tagEditorModal,
    setTagEditorModal,
    colorPickerModal,
    setColorPickerModal,
    exportModal,
    setExportModal,
    closeContextMenu,
    openRenameModal,
    handleRename,
    openFileRenameModal,
    handleFileRename,
    handleNewSubFolder,
    confirmNewSubFolder,
    openPropertiesModal,
    handleDeleteFolder,
    handleExportFolder,
    handleExportFile,
    handleExportSelected,
    performExport,
    handleCreateTag,
    openTagEditor,
    saveFileTags,
    openColorPicker,
    saveFolderColor,
    folderColors: RESEARCH_FOLDER_COLORS,
  };
};

export default useResearchContextActions;
