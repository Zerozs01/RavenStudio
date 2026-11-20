import { useCallback, useMemo, useRef, useState } from "react";
import {
  buildResearchTargetFolder,
  collectUniqueExtractedTags,
  createEmptyGhostPreview,
  createEmptyImportProgress,
  isLikelyImageUrlForQuickSave,
} from "./research-import/importWorkflowUtils";
import createResearchExternalDropHandlers from "./research-import/externalDropHandlers";
import { savePastedImageToVault } from "../utils/clipboardImageHelper";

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
  const resetGhostPreview = useCallback(() => setGhostPreview(createEmptyGhostPreview()), []);
  const resetImportProgress = useCallback(() => setImportProgress(createEmptyImportProgress()), []);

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

  const saveUrlToResearch = async (
    trimmedUrl,
    { targetFolder, clearInput = false, refreshOnSuccess = true } = {}
  ) => {
    const effectiveTargetFolder = targetFolder ?? buildResearchTargetFolder(currentPath);
    const isLikelyImage = isLikelyImageUrlForQuickSave(trimmedUrl);

    if (isLikelyImage) {
      const downloadResult = await ipcRenderer.invoke("vault:downloadImage", {
        url: trimmedUrl,
        targetFolder: effectiveTargetFolder,
      });

      if (downloadResult?.success) {
        if (clearInput) setQuickLinkInput("");
        if (refreshOnSuccess) {
          await refreshResearchData();
        }
        return true;
      }
    }

    const result = await ipcRenderer.invoke("vault:saveLink", {
      url: trimmedUrl,
      targetFolder: effectiveTargetFolder,
      options: { autoFetch: true },
    });

    if (result.success) {
      if (clearInput) setQuickLinkInput("");
      if (refreshOnSuccess) {
        await refreshResearchData();
      }
      return true;
    }

    console.error("Failed to save link:", result.error);
    return false;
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
      await saveUrlToResearch(trimmedUrl, {
        clearInput: true,
        refreshOnSuccess: true,
      });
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
      const filesWithoutPath = files.filter((f) => !f.path);

      if (sourcePaths.length === 0 && filesWithoutPath.length === 0) {
        resetImportProgress();
        return;
      }

      let importedItems = [];

      if (sourcePaths.length > 0) {
        const result = await importFromSourcePaths(sourcePaths, targetFolder);
        if (result.success || result.imported?.length > 0) {
          importedItems = result.imported || [];
        }
      }

      if (filesWithoutPath.length > 0) {
        for (const file of filesWithoutPath) {
          const res = await savePastedImageToVault(ipcRenderer, {
            file,
            targetFolder,
          });
          if (res && res.success) {
            importedItems.push({ id: res.id, name: res.filename });
          }
        }
      }

      if (importedItems.length > 0) {
        const tagMapping = await syncExtractedTags(importedItems);
        if (tagMapping.length > 0) {
          await saveImportedTagMetadata(importedItems, tagMapping);
          await refreshResearchData({ includeVault: true });
        } else {
          await refreshResearchData({ includeVault: true });
        }
      }
    } catch (err) {
      console.error("Import error:", err);
    } finally {
      resetImportProgress();
    }
  };

  const handlePasteImage = async (file, targetFolder) => {
    const effectiveFolder = targetFolder ?? buildResearchTargetFolder(currentPath);
    try {
      const res = await savePastedImageToVault(ipcRenderer, {
        file,
        targetFolder: effectiveFolder,
      });
      if (res && res.success) {
        await refreshResearchData({ includeVault: true });
        return res;
      }
    } catch (err) {
      console.error("Failed to paste image:", err);
    }
    return null;
  };

  const currentPathRef = useRef(currentPath);
  currentPathRef.current = currentPath;

  const ghostPreviewActiveRef = useRef(ghostPreview.active);
  ghostPreviewActiveRef.current = ghostPreview.active;

  const processExternalImportRef = useRef(processExternalImport);
  processExternalImportRef.current = processExternalImport;

  const saveUrlToResearchRef = useRef(saveUrlToResearch);
  saveUrlToResearchRef.current = saveUrlToResearch;

  const refreshResearchDataRef = useRef(refreshResearchData);
  refreshResearchDataRef.current = refreshResearchData;

  const {
    handleExternalDragEnter,
    handleExternalDragLeave,
    handleExternalDragOver,
    handleExternalDropOnFolder,
    handleExternalDropOnPage,
    handleFolderDragEnterForGhost,
    handleFolderDragLeaveForGhost,
  } = useMemo(
    () =>
      createResearchExternalDropHandlers({
        ipcRenderer,
        get currentPath() {
          return currentPathRef.current;
        },
        dragCounter,
        ghostPreview: {
          get active() {
            return ghostPreviewActiveRef.current;
          },
        },
        setGhostPreview,
        resetGhostPreview,
        isExternalFileDrag,
        isExternalUrlDrag,
        processExternalImport: (...args) => processExternalImportRef.current(...args),
        saveUrlWithoutRefresh: (url, targetFolder) =>
          saveUrlToResearchRef.current(url, {
            targetFolder,
            clearInput: false,
            refreshOnSuccess: false,
          }),
        refreshResearchData: (...args) => refreshResearchDataRef.current(...args),
      }),
    [ipcRenderer, resetGhostPreview]
  );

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
    handlePasteImage,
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
