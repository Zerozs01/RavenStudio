import { useRef, useState } from "react";
import {
  buildResearchTargetFolder,
  collectUniqueExtractedTags,
  collectUniqueFileTypesFromDragItems,
  createEmptyGhostPreview,
  createEmptyImportProgress,
  isLikelyImageUrlForDrop,
  isLikelyImageUrlForQuickSave,
  parseUrlsFromUriList,
} from "./research-import/importWorkflowUtils";

export const useResearchImportWorkflow = ({
  ipcRenderer,
  currentPath,
  loadFiles,
  loadVault,
  notifyVaultChange,
}) => {
  const [quickLinkInput, setQuickLinkInput] = useState("");
  const [linkSaving, setLinkSaving] = useState(false);

  const [ghostPreview, setGhostPreview] = useState(() => createEmptyGhostPreview());

  const [importProgress, setImportProgress] = useState(() => createEmptyImportProgress());

  const fileInputRef = useRef(null);
  const dragCounter = useRef(0);
  const resetGhostPreview = () => setGhostPreview(createEmptyGhostPreview());
  const resetImportProgress = () => setImportProgress(createEmptyImportProgress());

  const refreshResearchData = async ({ includeVault = false } = {}) => {
    if (includeVault) {
      await loadVault();
    }
    loadFiles();
    notifyVaultChange();
  };

  const importFromSourcePaths = async (sourcePaths, targetFolder) =>
    ipcRenderer.invoke("vault:importFiles", {
      sourcePaths,
      targetFolder,
      options: { preserveOriginal: false, useUUID: true },
    });

  const syncExtractedTags = async (importedItems = []) => {
    const uniqueTags = collectUniqueExtractedTags(importedItems);
    if (uniqueTags.length === 0) return [];

    const tagMapping = await ipcRenderer.invoke("vault:syncTags", {
      extractedTags: uniqueTags,
    });

    return Array.isArray(tagMapping) ? tagMapping : [];
  };

  const saveImportedTagMetadata = async (importedItems = [], tagMapping = []) => {
    if (importedItems.length === 0 || tagMapping.length === 0) return;

    const tagIdByName = new Map(tagMapping.map((tag) => [tag.name, tag.id]));

    for (const imported of importedItems) {
      if (!imported.extractedTags?.length) continue;

      const tagIds = imported.extractedTags
        .map((tagName) => tagIdByName.get(tagName))
        .filter(Boolean);

      const existingMeta =
        (await ipcRenderer.invoke("vault:loadResearchMeta", {
          itemPath: imported.id,
        })) || {};

      await ipcRenderer.invoke("vault:saveResearchMeta", {
        itemPath: imported.id,
        meta: { ...existingMeta, tags: tagIds },
      });
    }
  };

  const isExternalFileDrag = (e) => {
    if (e.dataTransfer.types.includes("application/raven-research")) return false;
    return e.dataTransfer.types.includes("Files");
  };

  const isExternalUrlDrag = (e) => {
    if (e.dataTransfer.types.includes("application/raven-research")) return false;
    return e.dataTransfer.types.includes("text/uri-list");
  };

  const handleQuickSaveLink = async (url) => {
    if (!url?.trim()) return;

    const trimmedUrl = url.trim();

    try {
      new URL(trimmedUrl);
    } catch {
      console.warn("Invalid URL:", url);
      return;
    }

    setLinkSaving(true);
    try {
      const targetFolder = buildResearchTargetFolder(currentPath);
      const isLikelyImage = isLikelyImageUrlForQuickSave(trimmedUrl);

      if (isLikelyImage) {
        const downloadResult = await ipcRenderer.invoke("vault:downloadImage", {
          url: trimmedUrl,
          targetFolder,
        });

        if (downloadResult?.success) {
          setQuickLinkInput("");
          loadFiles();
          notifyVaultChange();
          return;
        }
      }

      const result = await ipcRenderer.invoke("vault:saveLink", {
        url: trimmedUrl,
        targetFolder,
        options: { autoFetch: true },
      });

      if (result.success) {
        setQuickLinkInput("");
        loadFiles();
        notifyVaultChange();
      } else {
        console.error("Failed to save link:", result.error);
      }
    } catch (err) {
      console.error("Save link error:", err);
    } finally {
      setLinkSaving(false);
    }
  };

  const handleImportClick = async () => {
    try {
      const result = await ipcRenderer.invoke("dialog:openFiles");
      if (!result || result.length === 0) return;

      const targetFolder = buildResearchTargetFolder(currentPath);
      const importResult = await importFromSourcePaths(result, targetFolder);

      if (importResult.success || importResult.imported?.length > 0) {
        await syncExtractedTags(importResult.imported || []);
        await refreshResearchData();
      }

      if (importResult.failed?.length > 0) {
        console.warn(`Failed to import ${importResult.failed.length} files:`, importResult.failed);
      }
    } catch (err) {
      console.error("Import error:", err);
    }
  };

  const handleFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    const filePaths = selectedFiles.map((f) => f.path).filter(Boolean);

    if (filePaths.length > 0) {
      const targetFolder = buildResearchTargetFolder(currentPath);
      const importResult = await importFromSourcePaths(filePaths, targetFolder);

      if (importResult.imported?.length > 0) {
        await syncExtractedTags(importResult.imported);
      }

      await refreshResearchData();
    } else {
      const pathString = buildResearchTargetFolder(currentPath);

      for (const file of selectedFiles) {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const content = event.target.result;
          const finalPath = pathString ? `${pathString}/${file.name}` : file.name;

          await ipcRenderer.invoke("vault:save", {
            category: "research",
            id: finalPath,
            data: { content },
          });

          if (file === selectedFiles[selectedFiles.length - 1]) {
            loadFiles();
          }
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const processExternalImport = async (files, targetFolder) => {
    setImportProgress({
      active: true,
      current: 0,
      total: files.length,
      currentFile: "",
    });

    try {
      const sourcePaths = files.map((f) => f.path).filter((p) => p);

      if (sourcePaths.length === 0) {
        resetImportProgress();
        return;
      }

      const result = await importFromSourcePaths(sourcePaths, targetFolder);

      if (result.success || result.imported?.length > 0) {
        const tagMapping = await syncExtractedTags(result.imported || []);
        if (tagMapping.length > 0) {
          await saveImportedTagMetadata(result.imported || [], tagMapping);
          await refreshResearchData({ includeVault: true });
        } else {
          await refreshResearchData();
        }
      }
    } catch (err) {
      console.error("Import error:", err);
    } finally {
      resetImportProgress();
    }
  };

  const handleExternalDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();

    const isFileDrag = isExternalFileDrag(e);
    const isUrlDrag = isExternalUrlDrag(e);

    if (!isFileDrag && !isUrlDrag) return;

    dragCounter.current += 1;

    if (dragCounter.current === 1) {
      if (isUrlDrag) {
        setGhostPreview({
          active: true,
          targetFolder: null,
          fileCount: 1,
          fileTypes: ["🔗 Link"],
        });
      } else {
        const files = e.dataTransfer.items;
        const fileCount = files.length;
        const fileTypes = collectUniqueFileTypesFromDragItems(files);

        setGhostPreview({
          active: true,
          targetFolder: null,
          fileCount,
          fileTypes,
        });
      }
    }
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
      if (files.length > 0) {
        const hasValidPaths = files.some((f) => f.path);
        if (hasValidPaths) {
          await processExternalImport(files, targetPath);
          return;
        }
      }
    }

    if (isExternalUrlDrag(e)) {
      const uriList = e.dataTransfer.getData("text/uri-list");
      const urls = parseUrlsFromUriList(uriList);

      if (urls.length > 0) {
        for (const url of urls) {
          const trimmedUrl = url.trim();
          const isLikelyImage = isLikelyImageUrlForDrop(trimmedUrl);

          if (isLikelyImage) {
            try {
              const result = await ipcRenderer.invoke("vault:downloadImage", {
                url: trimmedUrl,
                targetFolder: targetPath,
              });
              if (!result?.success) {
                await handleQuickSaveLink(trimmedUrl);
              }
            } catch (err) {
              console.error("Download error:", err);
              await handleQuickSaveLink(trimmedUrl);
            }
          } else {
            await handleQuickSaveLink(trimmedUrl);
          }
        }

        loadFiles();
        notifyVaultChange();
        return;
      }
    }

    const plainText = e.dataTransfer.getData("text/plain");
    if (plainText && plainText.startsWith("http")) {
      await handleQuickSaveLink(plainText.trim());
      loadFiles();
      notifyVaultChange();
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
    quickLinkInput,
    setQuickLinkInput,
    linkSaving,
    ghostPreview,
    importProgress,
    fileInputRef,
    handleQuickSaveLink,
    handleImportClick,
    handleFileChange,
    handleExternalDragEnter,
    handleExternalDragLeave,
    handleExternalDragOver,
    handleExternalDropOnFolder,
    handleExternalDropOnPage,
    handleFolderDragEnterForGhost,
    handleFolderDragLeaveForGhost,
  };
};

export default useResearchImportWorkflow;
