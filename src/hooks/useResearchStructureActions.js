import { useCallback, useRef, useState } from "react";

export const useResearchStructureActions = ({
  ipcRenderer,
  currentPath,
  setCurrentPath,
  loadFiles,
  notifyVaultChange,
  setContextMenu,
}) => {
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [deleteFolderTarget, setDeleteFolderTarget] = useState(null);
  const [isDeletingFolder, setIsDeletingFolder] = useState(false);

  const currentPathRef = useRef(currentPath);
  currentPathRef.current = currentPath;

  const handleNewFolderClick = useCallback(() => {
    setNewFolderName("");
    setShowFolderModal(true);
  }, []);

  const confirmNewFolder = useCallback(async () => {
    if (!newFolderName.trim()) return;

    const pathString = currentPathRef.current.map((folder) => folder.name).join("/");
    const finalPath = pathString ? `${pathString}/${newFolderName.trim()}` : newFolderName.trim();

    await ipcRenderer.invoke("vault:save", {
      category: "research",
      id: finalPath,
      data: { isFolder: true },
    });

    setShowFolderModal(false);
    loadFiles();
  }, [ipcRenderer, loadFiles, newFolderName]);

  const moveItemToTrash = useCallback(
    async (item) => {
      if (!item?.id) return false;
      const result = await ipcRenderer.invoke("vault:moveToTrash", { itemPath: item.id });
      if (result?.success) {
        loadFiles();
        notifyVaultChange();
        return true;
      }
      console.error("Failed to move to trash:", result?.error);
      return false;
    },
    [ipcRenderer, loadFiles, notifyVaultChange]
  );

  const handleDelete = useCallback(
    async (e, item) => {
      if (e) e.stopPropagation();
      if (!item) return;

      if (item.type === "folder") {
        setDeleteFolderTarget(item);
        return;
      }

      const confirmed = await ipcRenderer.invoke("dialog:confirm", {
        message: `Move '${item.name}' to Trash?\n\n(You can restore it later from Trash)`,
      });

      if (!confirmed) return;

      await moveItemToTrash(item);
    },
    [ipcRenderer, moveItemToTrash]
  );

  const confirmDeleteFolder = useCallback(async () => {
    if (!deleteFolderTarget || isDeletingFolder) return;
    setIsDeletingFolder(true);
    try {
      await moveItemToTrash(deleteFolderTarget);
      setDeleteFolderTarget(null);
    } finally {
      setIsDeletingFolder(false);
    }
  }, [deleteFolderTarget, isDeletingFolder, moveItemToTrash]);

  const cancelDeleteFolder = useCallback(() => {
    if (isDeletingFolder) return;
    setDeleteFolderTarget(null);
  }, [isDeletingFolder]);

  const enterFolder = useCallback(
    (folder) => {
      setCurrentPath([...currentPathRef.current, { name: folder.name, id: folder.id }]);
    },
    [setCurrentPath]
  );

  const navigateUp = useCallback(
    (index) => {
      if (index === -1) {
        setCurrentPath([]);
        return;
      }
      setCurrentPath(currentPathRef.current.slice(0, index + 1));
    },
    [setCurrentPath]
  );

  const handleContextMenu = useCallback(
    (e, item) => {
      e.preventDefault();
      e.stopPropagation();
      setContextMenu({
        visible: true,
        x: e.clientX,
        y: e.clientY,
        target: item,
        targetType: item.type,
      });
    },
    [setContextMenu]
  );

  return {
    showFolderModal,
    setShowFolderModal,
    newFolderName,
    setNewFolderName,
    deleteFolderTarget,
    setDeleteFolderTarget,
    isDeletingFolder,
    handleNewFolderClick,
    confirmNewFolder,
    handleDelete,
    confirmDeleteFolder,
    cancelDeleteFolder,
    enterFolder,
    navigateUp,
    handleContextMenu,
  };
};

export default useResearchStructureActions;
