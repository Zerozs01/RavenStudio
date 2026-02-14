import {
  buildResearchTargetFolder,
  collectUniqueFileTypesFromDragItems,
  isLikelyImageUrlForDrop,
  parseUrlsFromUriList,
} from "./importWorkflowUtils";

export const createResearchExternalDropHandlers = ({
  ipcRenderer,
  currentPath,
  dragCounter,
  ghostPreview,
  setGhostPreview,
  resetGhostPreview,
  isExternalFileDrag,
  isExternalUrlDrag,
  processExternalImport,
  saveUrlWithoutRefresh,
  refreshResearchData,
}) => {
  const handleExternalDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const isFileDrag = isExternalFileDrag(e);
    const isUrlDrag = isExternalUrlDrag(e);
    if (!isFileDrag && !isUrlDrag) return;

    dragCounter.current += 1;
    if (dragCounter.current !== 1) return;

    if (isUrlDrag) {
      setGhostPreview({
        active: true,
        targetFolder: null,
        fileCount: 1,
        fileTypes: ["🔗 Link"],
      });
      return;
    }

    const files = e.dataTransfer.items;
    setGhostPreview({
      active: true,
      targetFolder: null,
      fileCount: files.length,
      fileTypes: collectUniqueFileTypesFromDragItems(files),
    });
  };

  const handleExternalDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();

    dragCounter.current -= 1;
    if (dragCounter.current === 0) {
      resetGhostPreview();
    }
  };

  const handleExternalDragOver = (e) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = "copy";
  };

  const handleExternalDropOnFolder = async (e, folder) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    resetGhostPreview();

    if (!isExternalFileDrag(e)) return;
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    await processExternalImport(files, folder?.id || "");
  };

  const handleExternalDropOnPage = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    resetGhostPreview();

    const targetPath = buildResearchTargetFolder(currentPath);

    if (isExternalFileDrag(e)) {
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0 && files.some((f) => f.path)) {
        await processExternalImport(files, targetPath);
        return;
      }
    }

    if (isExternalUrlDrag(e)) {
      const urls = parseUrlsFromUriList(e.dataTransfer.getData("text/uri-list"));
      if (urls.length > 0) {
        let hasSuccess = false;

        for (const rawUrl of urls) {
          const trimmedUrl = rawUrl.trim();
          const isLikelyImage = isLikelyImageUrlForDrop(trimmedUrl);

          if (isLikelyImage) {
            try {
              const result = await ipcRenderer.invoke("vault:downloadImage", {
                url: trimmedUrl,
                targetFolder: targetPath,
              });
              if (result?.success) {
                hasSuccess = true;
                continue;
              }
            } catch (err) {
              console.error("Download error:", err);
            }
          }

          const saved = await saveUrlWithoutRefresh(trimmedUrl, targetPath);
          if (saved) hasSuccess = true;
        }

        if (hasSuccess) {
          await refreshResearchData();
        }
        return;
      }
    }

    const plainText = e.dataTransfer.getData("text/plain");
    if (plainText && plainText.startsWith("http")) {
      const saved = await saveUrlWithoutRefresh(plainText.trim(), targetPath);
      if (saved) {
        await refreshResearchData();
      }
    }
  };

  const handleFolderDragEnterForGhost = (e, folder) => {
    if (!ghostPreview.active) return;
    e.preventDefault();
    e.stopPropagation();
    setGhostPreview((prev) => ({ ...prev, targetFolder: folder }));
  };

  const handleFolderDragLeaveForGhost = (e) => {
    if (!ghostPreview.active) return;
    e.preventDefault();
    e.stopPropagation();
  };

  return {
    handleExternalDragEnter,
    handleExternalDragLeave,
    handleExternalDragOver,
    handleExternalDropOnFolder,
    handleExternalDropOnPage,
    handleFolderDragEnterForGhost,
    handleFolderDragLeaveForGhost,
  };
};

export default createResearchExternalDropHandlers;
