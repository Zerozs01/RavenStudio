import { useRef, useState } from "react";

export const useResearchImportWorkflow = ({
  ipcRenderer,
  currentPath,
  loadFiles,
  loadVault,
  notifyVaultChange,
}) => {
  const [quickLinkInput, setQuickLinkInput] = useState("");
  const [linkSaving, setLinkSaving] = useState(false);

  const [ghostPreview, setGhostPreview] = useState({
    active: false,
    targetFolder: null,
    fileCount: 0,
    fileTypes: [],
  });

  const [importProgress, setImportProgress] = useState({
    active: false,
    current: 0,
    total: 0,
    currentFile: "",
  });

  const fileInputRef = useRef(null);
  const dragCounter = useRef(0);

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
      const targetFolder = currentPath.map((f) => f.name).join("/");
      const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"];
      const imageHosts = [
        "static.wikia.nocookie.net",
        "i.imgur.com",
        "pbs.twimg.com",
        "media.discordapp.net",
        "cdn.discordapp.com",
        "i.pinimg.com",
        "images.unsplash.com",
        "googleusercontent.com",
        "ggpht.com",
        "gstatic.com",
        "pixiv.net",
        "artstation.com",
        "deviantart.com",
        "pximg.net",
      ];

      const isLikelyImage =
        imageExtensions.some((ext) => trimmedUrl.toLowerCase().includes(ext)) ||
        imageHosts.some((host) => trimmedUrl.toLowerCase().includes(host));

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

      const targetFolder = currentPath.map((f) => f.name).join("/");

      const importResult = await ipcRenderer.invoke("vault:importFiles", {
        sourcePaths: result,
        targetFolder,
        options: {
          preserveOriginal: false,
          useUUID: true,
        },
      });

      if (importResult.success || importResult.imported?.length > 0) {
        const allExtractedTags = importResult.imported?.flatMap((f) => f.extractedTags || []) || [];
        if (allExtractedTags.length > 0) {
          const uniqueTags = [...new Set(allExtractedTags)];
          await ipcRenderer.invoke("vault:syncTags", { extractedTags: uniqueTags });
        }

        loadFiles();
        notifyVaultChange();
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
      const targetFolder = currentPath.map((f) => f.name).join("/");
      const importResult = await ipcRenderer.invoke("vault:importFiles", {
        sourcePaths: filePaths,
        targetFolder,
        options: { preserveOriginal: false, useUUID: true },
      });

      if (importResult.imported?.length > 0) {
        const allExtractedTags = importResult.imported.flatMap((f) => f.extractedTags || []);
        if (allExtractedTags.length > 0) {
          await ipcRenderer.invoke("vault:syncTags", {
            extractedTags: [...new Set(allExtractedTags)],
          });
        }
      }

      loadFiles();
      notifyVaultChange();
    } else {
      const pathString = currentPath.map((f) => f.name).join("/");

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
        setImportProgress({ active: false, current: 0, total: 0, currentFile: "" });
        return;
      }

      const result = await ipcRenderer.invoke("vault:importFiles", {
        sourcePaths,
        targetFolder,
        options: { preserveOriginal: false, useUUID: true },
      });

      if (result.success || result.imported?.length > 0) {
        const allExtractedTags = [];
        result.imported?.forEach((item) => {
          item.extractedTags?.forEach((tag) => {
            if (!allExtractedTags.includes(tag)) allExtractedTags.push(tag);
          });
        });

        if (allExtractedTags.length > 0) {
          const tagMapping = await ipcRenderer.invoke("vault:syncTags", {
            extractedTags: allExtractedTags,
          });

          for (const imported of result.imported || []) {
            if (imported.extractedTags?.length > 0) {
              const tagIds = imported.extractedTags
                .map((tagName) => tagMapping.find((t) => t.name === tagName)?.id)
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
          }

          await loadVault();
        }

        loadFiles();
        notifyVaultChange();
      }
    } catch (err) {
      console.error("Import error:", err);
    } finally {
      setImportProgress({ active: false, current: 0, total: 0, currentFile: "" });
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
        const fileTypes = [];

        for (let i = 0; i < files.length; i += 1) {
          if (files[i].kind === "file") {
            const ext = files[i].type?.split("/")[1] || "unknown";
            if (!fileTypes.includes(ext)) fileTypes.push(ext);
          }
        }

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
      setGhostPreview({ active: false, targetFolder: null, fileCount: 0, fileTypes: [] });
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
    setGhostPreview({ active: false, targetFolder: null, fileCount: 0, fileTypes: [] });

    if (!isExternalFileDrag(e)) return;
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;

    await processExternalImport(files, folder?.id || "");
  };

  const handleExternalDropOnPage = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setGhostPreview({ active: false, targetFolder: null, fileCount: 0, fileTypes: [] });

    const targetPath = currentPath.map((f) => f.name).join("/");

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
      const urls = uriList.split("\n").filter((u) => u.startsWith("http"));

      if (urls.length > 0) {
        for (const url of urls) {
          const trimmedUrl = url.trim();
          const imageHosts = [
            "static.wikia.nocookie.net",
            "i.imgur.com",
            "pbs.twimg.com",
            "media.discordapp.net",
            "cdn.discordapp.com",
            "i.pinimg.com",
            "images.unsplash.com",
            "googleusercontent.com",
            "ggpht.com",
            "gstatic.com",
            "pixiv.net/img",
            "artstation.com/p/assets",
          ];
          const imageExtensions = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp", ".svg"];
          const isLikelyImage =
            imageExtensions.some((ext) => trimmedUrl.toLowerCase().includes(ext)) ||
            trimmedUrl.toLowerCase().includes("image/") ||
            imageHosts.some((host) => trimmedUrl.toLowerCase().includes(host));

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
