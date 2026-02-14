import { useCallback, useEffect, useState } from "react";

export const useResearchSelectionDnD = ({
  ipcRenderer,
  filteredContent,
  currentContent,
  currentPath,
  loadFiles,
  notifyVaultChange,
}) => {
  const [selectedId, setSelectedId] = useState(null);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [lastClickedIndex, setLastClickedIndex] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null);
  const [clipboard, setClipboard] = useState({ action: null, items: [] });
  const [previewItem, setPreviewItem] = useState(null);

  const getSelectedItems = useCallback(() => {
    const flattenItems = (items) => {
      let result = [];
      for (const item of items) {
        result.push(item);
        if (item.children) result = result.concat(flattenItems(item.children));
      }
      return result;
    };
    const allItems = flattenItems(filteredContent);
    return allItems.filter((item) => selectedIds.has(item.id));
  }, [filteredContent, selectedIds]);

  const clearSelection = useCallback(() => {
    setSelectedIds(new Set());
    setLastClickedIndex(null);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === "Escape" && selectedIds.size > 0) {
        clearSelection();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [clearSelection, selectedIds.size]);

  const handleItemClick = useCallback(
    (e, item, index) => {
      e.stopPropagation();

      const itemId = item.id;
      const visibleItems = filteredContent;

      if (e.shiftKey && lastClickedIndex !== null) {
        const start = Math.min(lastClickedIndex, index);
        const end = Math.max(lastClickedIndex, index);

        const newSelection = new Set(selectedIds);
        for (let i = start; i <= end; i += 1) {
          if (visibleItems[i]) {
            newSelection.add(visibleItems[i].id);
          }
        }
        setSelectedIds(newSelection);
      } else if (e.ctrlKey || e.metaKey) {
        const newSelection = new Set(selectedIds);
        if (newSelection.has(itemId)) {
          newSelection.delete(itemId);
        } else {
          newSelection.add(itemId);
        }
        setSelectedIds(newSelection);
        setLastClickedIndex(index);
      } else {
        setSelectedIds(new Set([itemId]));
        setLastClickedIndex(index);
      }

      setSelectedId(item.type === "folder" ? null : itemId);
    },
    [filteredContent, lastClickedIndex, selectedIds]
  );

  useEffect(() => {
    if (selectedIds.size === 0) return;

    const flattenIds = (items) => {
      const ids = new Set();
      for (const item of items) {
        ids.add(item.id);
        if (item.children) {
          const childIds = flattenIds(item.children);
          childIds.forEach((id) => ids.add(id));
        }
      }
      return ids;
    };

    const visibleIds = flattenIds(filteredContent);
    const newSelection = new Set();

    selectedIds.forEach((id) => {
      if (visibleIds.has(id)) {
        newSelection.add(id);
      }
    });

    if (newSelection.size !== selectedIds.size) {
      setSelectedIds(newSelection);
    }
  }, [filteredContent, selectedIds]);

  const moveItem = useCallback(
    async (sourceId, targetFolderId) => {
      const fileName = sourceId.split("/").pop();
      const newId = targetFolderId ? `${targetFolderId}/${fileName}` : fileName;

      if (sourceId === newId) return;

      await ipcRenderer.invoke("vault:move", {
        category: "research",
        oldId: sourceId,
        newId,
      });
    },
    [ipcRenderer]
  );

  const openPreview = useCallback((item) => {
    setPreviewItem(item);
  }, []);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === "Escape") setPreviewItem(null);
    };
    window.addEventListener("keydown", handleEsc);
    return () => window.removeEventListener("keydown", handleEsc);
  }, []);

  useEffect(() => {
    const handleKeyDown = async (e) => {
      if (e.code === "Space" && !e.target.matches("input, textarea")) {
        e.preventDefault();
        if (previewItem) {
          setPreviewItem(null);
        } else if (selectedId) {
          const item = currentContent.find((i) => i.id === selectedId);
          if (item) setPreviewItem(item);
        }
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key === "x") {
        if (selectedId) {
          setClipboard({ action: "cut", items: [selectedId] });
        }
      }

      if ((e.ctrlKey || e.metaKey) && e.key === "v") {
        if (clipboard.items.length > 0 && clipboard.action === "cut") {
          const targetPath = currentPath.map((f) => f.name).join("/");
          for (const itemPath of clipboard.items) {
            await moveItem(itemPath, targetPath);
          }
          setClipboard({ action: null, items: [] });
          loadFiles();
          notifyVaultChange();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    clipboard,
    currentContent,
    currentPath,
    loadFiles,
    moveItem,
    notifyVaultChange,
    previewItem,
    selectedId,
  ]);

  const handleCut = useCallback((e, item) => {
    e.stopPropagation();
    setClipboard({ action: "cut", items: [item.id] });
  }, []);

  const handleDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const handleDragStart = useCallback(
    (e, item) => {
      const itemsToMove =
        selectedIds.has(item.id) && selectedIds.size > 1 ? getSelectedItems() : [item];

      const payload = {
        items: itemsToMove.map((i) => ({ id: i.id, name: i.name, type: i.type, path: i.path })),
        id: itemsToMove[0].id,
        name: itemsToMove[0].name,
        type: itemsToMove[0].type,
      };

      e.dataTransfer.setData("application/raven-research", JSON.stringify(payload));
      e.dataTransfer.effectAllowed = "move";

      const firstItem = itemsToMove[0];
      const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"];
      const isLinkWithImageUrl =
        firstItem.type === "link" &&
        firstItem.url &&
        imageExtensions.some((ext) => firstItem.url.toLowerCase().includes(ext));

      if (isLinkWithImageUrl) {
        e.dataTransfer.setData("text/uri-list", firstItem.url);
        e.dataTransfer.setData("application/raven-image-url", firstItem.url);
      } else if (firstItem.path) {
        e.dataTransfer.setData("text/uri-list", firstItem.path);
        e.dataTransfer.setData("application/raven-image-url", firstItem.path);
      }
      e.dataTransfer.setData("text/plain", itemsToMove.map((i) => i.name).join(", "));
    },
    [getSelectedItems, selectedIds]
  );

  const handleDropOnFolder = useCallback(
    async (e, targetFolder) => {
      e.preventDefault();
      e.stopPropagation();

      try {
        const data = e.dataTransfer.getData("application/raven-research");
        if (!data) return;

        const payload = JSON.parse(data);
        const itemsToMove = payload.items || [{ id: payload.id, name: payload.name }];

        for (const item of itemsToMove) {
          await moveItem(item.id, targetFolder.id);
        }

        loadFiles();
        notifyVaultChange();
        clearSelection();
      } catch (err) {
        console.error("Drop Error:", err);
      }
    },
    [clearSelection, loadFiles, moveItem, notifyVaultChange]
  );

  const handleDropOnBreadcrumb = useCallback(
    async (e, targetIndex) => {
      e.preventDefault();
      try {
        const data = e.dataTransfer.getData("application/raven-research");
        if (!data) return;

        const payload = JSON.parse(data);
        const targetPathObj = currentPath.slice(0, targetIndex + 1);
        const targetPath = targetPathObj.map((f) => f.name).join("/");
        const finalTarget = targetIndex === -1 ? "" : targetPath;
        const itemsToMove = payload.items || [{ id: payload.id, name: payload.name }];

        for (const item of itemsToMove) {
          await moveItem(item.id, finalTarget);
        }

        loadFiles();
        notifyVaultChange();
        clearSelection();
      } catch (err) {
        console.error("Drop Breadcrumb Error:", err);
      }
    },
    [clearSelection, currentPath, loadFiles, moveItem, notifyVaultChange]
  );

  const handleDragEnterBreadcrumb = useCallback((e, target) => {
    e.preventDefault();
    setDragOverTarget(target);
  }, []);

  const handleDropBreadcrumbFinal = useCallback(
    async (e, idx) => {
      setDragOverTarget(null);
      await handleDropOnBreadcrumb(e, idx);
    },
    [handleDropOnBreadcrumb]
  );

  return {
    selectedId,
    setSelectedId,
    selectedIds,
    dragOverTarget,
    clipboard,
    previewItem,
    setPreviewItem,
    clearSelection,
    getSelectedItems,
    handleItemClick,
    handleCut,
    handleDragOver,
    handleDragStart,
    handleDropOnFolder,
    handleDragEnterBreadcrumb,
    handleDropBreadcrumbFinal,
    openPreview,
  };
};

export default useResearchSelectionDnD;
