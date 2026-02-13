import { useEffect } from "react";

export const useHomeFileManagerHotkeys = ({
  activeTab,
  selection,
  clipboard,
  currentPath,
  getVisibleDocs,
  setSelection,
  setClipboard,
  updateDocumentById,
  deleteVaultItem,
  loadVault,
  ipcRenderer,
}) => {
  useEffect(() => {
    const handleKeyDown = async (e) => {
      if (activeTab !== "home") return;

      if (e.ctrlKey && e.key === "a") {
        e.preventDefault();
        const visibleDocs = getVisibleDocs();
        setSelection(visibleDocs.map((doc) => doc.id));
      }

      if (e.ctrlKey && e.key === "x") {
        if (selection.length === 0) return;
        setClipboard({ op: "cut", items: [...selection] });
      }

      if (e.ctrlKey && e.key === "v") {
        if (clipboard.items.length === 0 || !clipboard.op) return;
        const targetParentId =
          currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;

        for (const itemId of clipboard.items) {
          await updateDocumentById(itemId, (fullDoc) => ({
            ...fullDoc,
            parentId: targetParentId,
            updatedAt: new Date().toISOString(),
          }));
        }

        setClipboard({ op: null, items: [] });
        setSelection([]);
        await loadVault();
      }

      if (e.key === "Delete") {
        if (selection.length === 0) return;

        const isPermanentDelete = e.shiftKey;
        if (
          await ipcRenderer.invoke("dialog:confirm", {
            message: isPermanentDelete
              ? `Permanently delete ${selection.length} items?`
              : `Move ${selection.length} items to Trash?`,
          })
        ) {
          for (const itemId of selection) {
            if (isPermanentDelete) {
              await deleteVaultItem("documents", itemId);
            } else {
              await updateDocumentById(itemId, (fullDoc) => ({
                ...fullDoc,
                isTrashed: true,
                trashedAt: new Date().toISOString(),
                originalParentId:
                  fullDoc.originalParentId !== undefined
                    ? fullDoc.originalParentId
                    : fullDoc.parentId ?? null,
                parentId: "trash",
                updatedAt: new Date().toISOString(),
              }));
            }
          }

          setSelection([]);
          await loadVault();
        }

        ipcRenderer.invoke("window:focus");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    activeTab,
    clipboard,
    currentPath,
    deleteVaultItem,
    getVisibleDocs,
    ipcRenderer,
    loadVault,
    selection,
    setClipboard,
    setSelection,
    updateDocumentById,
  ]);
};

export default useHomeFileManagerHotkeys;
