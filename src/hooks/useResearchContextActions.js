import { useEffect, useState } from "react";

const EMPTY_CONTEXT_MENU = { visible: false, x: 0, y: 0, target: null, targetType: null };
const EMPTY_RENAME_MODAL = { visible: false, folder: null, newName: "" };
const EMPTY_FILE_RENAME_MODAL = { visible: false, file: null, newName: "" };
const EMPTY_PROPERTIES_MODAL = { visible: false, folder: null, stats: null };
const EMPTY_SUB_FOLDER_MODAL = { visible: false, parentFolder: null, name: "" };
const EMPTY_TAG_EDITOR_MODAL = { visible: false, file: null, tags: [] };
const EMPTY_COLOR_PICKER_MODAL = { visible: false, folder: null, color: null };
const EMPTY_EXPORT_MODAL = { visible: false, items: [], type: "file" };

export const RESEARCH_FOLDER_COLORS = [
  "#ef4444",
  "#f97316",
  "#f59e0b",
  "#eab308",
  "#84cc16",
  "#22c55e",
  "#10b981",
  "#14b8a6",
  "#06b6d4",
  "#0ea5e9",
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#a855f7",
  "#d946ef",
  "#ec4899",
  "#f43f5e",
  "#6b7280",
];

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
}) => {
  const [renameModal, setRenameModal] = useState(EMPTY_RENAME_MODAL);
  const [fileRenameModal, setFileRenameModal] = useState(EMPTY_FILE_RENAME_MODAL);
  const [propertiesModal, setPropertiesModal] = useState(EMPTY_PROPERTIES_MODAL);
  const [subFolderModal, setSubFolderModal] = useState(EMPTY_SUB_FOLDER_MODAL);
  const [tagEditorModal, setTagEditorModal] = useState(EMPTY_TAG_EDITOR_MODAL);
  const [colorPickerModal, setColorPickerModal] = useState(EMPTY_COLOR_PICKER_MODAL);
  const [exportModal, setExportModal] = useState(EMPTY_EXPORT_MODAL);

  const closeContextMenu = () => setContextMenu(EMPTY_CONTEXT_MENU);

  useEffect(() => {
    const handleClick = () => closeContextMenu();
    if (!contextMenu.visible) return undefined;

    window.addEventListener("click", handleClick);
    window.addEventListener("contextmenu", handleClick);
    return () => {
      window.removeEventListener("click", handleClick);
      window.removeEventListener("contextmenu", handleClick);
    };
  }, [contextMenu.visible]);

  const openRenameModal = () => {
    if (contextMenu.target) {
      setRenameModal({
        visible: true,
        folder: contextMenu.target,
        newName: contextMenu.target.name,
      });
    }
    closeContextMenu();
  };

  const handleRename = async () => {
    if (!renameModal.folder || !renameModal.newName.trim()) return;

    const oldPath = renameModal.folder.id;
    const pathParts = oldPath.split("/");
    pathParts[pathParts.length - 1] = renameModal.newName.trim();
    const newPath = pathParts.join("/");

    await ipcRenderer.invoke("vault:move", {
      category: "research",
      oldId: oldPath,
      newId: newPath,
    });
    setRenameModal(EMPTY_RENAME_MODAL);
    loadFiles();
    notifyVaultChange();
  };

  const openFileRenameModal = async () => {
    if (!contextMenu.target) return;

    const meta =
      (await ipcRenderer.invoke("vault:loadResearchMeta", {
        itemPath: contextMenu.target.id,
      })) || {};
    const currentName = meta.displayName || contextMenu.target.name;

    setFileRenameModal({
      visible: true,
      file: contextMenu.target,
      newName: currentName,
    });
    closeContextMenu();
  };

  const handleFileRename = async () => {
    if (!fileRenameModal.file || !fileRenameModal.newName.trim()) return;

    const file = fileRenameModal.file;
    const existingMeta =
      (await ipcRenderer.invoke("vault:loadResearchMeta", { itemPath: file.id })) || {};
    const newMeta = {
      ...existingMeta,
      displayName: fileRenameModal.newName.trim(),
    };

    await ipcRenderer.invoke("vault:saveResearchMeta", {
      itemPath: file.id,
      meta: newMeta,
    });

    setFileRenameModal(EMPTY_FILE_RENAME_MODAL);
    loadFiles();
    notifyVaultChange();
  };

  const handleNewSubFolder = () => {
    if (!contextMenu.target) return;
    setSubFolderModal({
      visible: true,
      parentFolder: contextMenu.target,
      name: "",
    });
    closeContextMenu();
  };

  const confirmNewSubFolder = async () => {
    if (!subFolderModal.parentFolder || !subFolderModal.name.trim()) return;

    const parentPath = subFolderModal.parentFolder.id;
    const newFolderPath = `${parentPath}/${subFolderModal.name.trim()}`;

    await ipcRenderer.invoke("vault:save", {
      category: "research",
      id: newFolderPath,
      data: { isFolder: true },
    });

    setSubFolderModal(EMPTY_SUB_FOLDER_MODAL);
    loadFiles();
    notifyVaultChange();
  };

  const openPropertiesModal = async () => {
    if (!contextMenu.target) return;

    const folder = contextMenu.target;
    const countItems = (items) => {
      let count = 0;
      for (const item of items) {
        count += 1;
        if (item.type === "folder" && item.children) {
          count += countItems(item.children);
        }
      }
      return count;
    };

    const stats = {
      name: folder.name,
      path: folder.id,
      itemCount: folder.children ? countItems(folder.children) : 0,
      type: "Folder",
    };

    setPropertiesModal({ visible: true, folder, stats });
    closeContextMenu();
  };

  const handleDeleteFolder = async () => {
    if (!contextMenu.target) return;

    const confirmed = await ipcRenderer.invoke("dialog:confirm", {
      message: `Move folder "${contextMenu.target.name}" to Trash?\n\n(All contents will be moved. You can restore it later.)`,
    });

    if (confirmed) {
      const result = await ipcRenderer.invoke("vault:moveToTrash", {
        itemPath: contextMenu.target.id,
      });
      if (result.success) {
        loadFiles();
        notifyVaultChange();
      } else {
        console.error("Failed to move folder to trash:", result.error);
      }
    }
    closeContextMenu();
  };

  const handleExportFolder = () => {
    if (!contextMenu.target) {
      closeContextMenu();
      return;
    }

    setExportModal({
      visible: true,
      items: [contextMenu.target],
      type: "folder",
    });
    closeContextMenu();
  };

  const handleExportSelected = () => {
    const items = getSelectedItems();
    if (items.length === 0) return;

    const hasFolder = items.some((item) => item.type === "folder");
    setExportModal({
      visible: true,
      items,
      type: hasFolder ? "mixed" : "file",
    });
    closeContextMenu();
  };

  const handleExportFile = () => {
    if (!contextMenu.target) {
      closeContextMenu();
      return;
    }

    if (selectedIds.has(contextMenu.target.id) && selectedIds.size > 1) {
      handleExportSelected();
      return;
    }

    setExportModal({
      visible: true,
      items: [contextMenu.target],
      type: "file",
    });
    closeContextMenu();
  };

  const performExport = async (withTags) => {
    if (exportModal.items.length === 0) {
      setExportModal(EMPTY_EXPORT_MODAL);
      return;
    }

    const destination = await ipcRenderer.invoke("dialog:openDirectory");
    if (!destination) {
      setExportModal(EMPTY_EXPORT_MODAL);
      return;
    }

    const itemsToExport = exportModal.items;
    const exportedIds = [];
    setExportModal(EMPTY_EXPORT_MODAL);

    try {
      for (const item of itemsToExport) {
        const isFolder = item.type === "folder";

        let result;
        if (isFolder) {
          result = await ipcRenderer.invoke("vault:exportFolder", {
            category: "research",
            folderPath: item.id,
            destination,
            withTags,
          });
        } else {
          result = await ipcRenderer.invoke("vault:exportFile", {
            category: "research",
            filePath: item.id,
            destination,
            withTags,
          });
        }

        if (result.success) {
          await ipcRenderer.invoke("vault:delete", { category: "research", id: item.id });
          exportedIds.push(item.id);
        }
      }

      if (exportedIds.length > 0) {
        loadFiles();
        notifyVaultChange();
        clearSelection();
      }
    } catch (err) {
      console.error("Bulk export error:", err);
    }
  };

  const handleCreateTag = async (tagData) => {
    const newTag = {
      ...tagData,
      id: `tag_${Date.now()}`,
    };
    await saveToVault("tags", newTag);
    await loadVault();
    return newTag;
  };

  const openTagEditor = () => {
    if (!contextMenu.target) {
      closeContextMenu();
      return;
    }

    const item = contextMenu.target;
    setTagEditorModal({
      visible: true,
      file: item,
      tags: item.tags || [],
    });
    closeContextMenu();
  };

  const saveFileTags = async () => {
    if (!tagEditorModal.file) return;

    const item = tagEditorModal.file;
    const existingMeta = await ipcRenderer.invoke("vault:loadResearchMeta", {
      itemPath: item.id,
    });
    const newMeta = {
      ...existingMeta,
      tags: tagEditorModal.tags,
    };

    await ipcRenderer.invoke("vault:saveResearchMeta", {
      itemPath: item.id,
      meta: newMeta,
    });

    setTagEditorModal(EMPTY_TAG_EDITOR_MODAL);
    loadFiles();
    notifyVaultChange();
  };

  const openColorPicker = () => {
    if (!contextMenu.target || contextMenu.targetType !== "folder") {
      closeContextMenu();
      return;
    }

    setColorPickerModal({
      visible: true,
      folder: contextMenu.target,
      color: contextMenu.target.color || null,
    });
    closeContextMenu();
  };

  const saveFolderColor = async (color) => {
    if (!colorPickerModal.folder) return;

    const folder = colorPickerModal.folder;
    const existingMeta =
      (await ipcRenderer.invoke("vault:loadResearchMeta", { itemPath: folder.id })) || {};
    const newMeta = {
      ...existingMeta,
      color,
    };

    await ipcRenderer.invoke("vault:saveResearchMeta", {
      itemPath: folder.id,
      meta: newMeta,
    });

    setColorPickerModal(EMPTY_COLOR_PICKER_MODAL);
    loadFiles();
    notifyVaultChange();
  };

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
