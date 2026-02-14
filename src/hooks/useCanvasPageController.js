import { useCallback, useEffect, useMemo, useState } from "react";

const { ipcRenderer } = window.require("electron");

const isEntityActive = (entity) => {
  if (!entity) return false;
  if (entity.isTrashed === true || entity.isTrashed === "true") return false;
  if (entity.isDeleted === true || entity.isDeleted === "true") return false;
  if (entity.trashedAt || entity.deletedAt) return false;
  return true;
};

const makeEntityId = (prefix) => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

export const useCanvasPageController = ({
  currentDoc,
  loadVault,
  navigateToSceneFromCanvas,
  notifyVaultChange,
  dbCharacters,
  dbPlaces,
}) => {
  const [canvases, setCanvases] = useState([]);
  const [activeCanvas, setActiveCanvas] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [showNewCanvasModal, setShowNewCanvasModal] = useState(false);
  const [newCanvasName, setNewCanvasName] = useState("");

  const [contextMenu, setContextMenu] = useState({
    visible: false,
    x: 0,
    y: 0,
    canvas: null,
  });
  const [renameModal, setRenameModal] = useState({
    visible: false,
    canvas: null,
    newName: "",
  });
  const [tagModal, setTagModal] = useState({ visible: false, canvas: null, tags: [] });
  const [tagInput, setTagInput] = useState("");

  const [settingsModal, setSettingsModal] = useState({
    visible: false,
    canvas: null,
    size: "0 KB",
    tempCover: "",
    coverFile: null,
  });
  const [deleteConfirmModal, setDeleteConfirmModal] = useState({
    visible: false,
    canvas: null,
    confirmName: "",
  });

  const [allProjects, setAllProjects] = useState([]);

  const [showCreateCharModal, setShowCreateCharModal] = useState(false);
  const [showCreatePlaceModal, setShowCreatePlaceModal] = useState(false);
  const [newCharName, setNewCharName] = useState("");
  const [newCharRole, setNewCharRole] = useState("");
  const [newPlaceName, setNewPlaceName] = useState("");
  const [newPlaceType, setNewPlaceType] = useState("Public");
  const [editCharacterModal, setEditCharacterModal] = useState(null);
  const [editPlaceModal, setEditPlaceModal] = useState(null);

  const loadCanvases = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await ipcRenderer.invoke("vault:list", { category: "canvases" });
      setCanvases((result || []).filter((canvas) => !canvas.isTrashed));
    } catch (err) {
      console.error("Failed to load canvases:", err);
      setCanvases([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadAllProjects = useCallback(async () => {
    try {
      const result = await ipcRenderer.invoke("vault:list", { category: "documents" });
      const projectsWithScenes = [];
      for (const doc of result || []) {
        try {
          const fullDoc = await ipcRenderer.invoke("vault:getFullItem", {
            category: "documents",
            id: doc.id,
          });
          if (fullDoc && fullDoc.manuscript && fullDoc.manuscript.length > 0) {
            projectsWithScenes.push(fullDoc);
          }
        } catch (err) {
          // Ignore malformed/invalid docs and continue.
        }
      }
      setAllProjects(projectsWithScenes);
    } catch (err) {
      console.error("Failed to load projects:", err);
      setAllProjects([]);
    }
  }, []);

  const handleOpenCanvas = useCallback(async (canvas) => {
    try {
      const fullData = await ipcRenderer.invoke("vault:load", {
        category: "canvases",
        id: canvas.id,
      });
      setActiveCanvas(fullData || canvas);
    } catch (err) {
      console.error("Failed to load canvas:", err);
      setActiveCanvas(canvas);
    }
  }, []);

  useEffect(() => {
    loadCanvases();
    loadAllProjects();
  }, [loadCanvases, loadAllProjects]);

  useEffect(() => {
    const handleOpenRequest = (event) => {
      const { canvasId } = event.detail || {};
      if (!canvasId || canvases.length === 0) return;
      const targetCanvas = canvases.find((item) => item.id === canvasId);
      if (targetCanvas) {
        handleOpenCanvas(targetCanvas);
      }
    };

    window.addEventListener("raven:open-canvas", handleOpenRequest);
    return () => window.removeEventListener("raven:open-canvas", handleOpenRequest);
  }, [canvases, handleOpenCanvas]);

  useEffect(() => {
    const handleClick = () =>
      setContextMenu({ visible: false, x: 0, y: 0, canvas: null });
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);

  const handleCreateCanvas = useCallback(async () => {
    if (!newCanvasName.trim()) return;

    const canvasData = {
      id: makeEntityId("canvas"),
      name: newCanvasName.trim(),
      projectId: currentDoc?.id || null,
      nodes: [],
      edges: [],
      tags: [],
      viewport: { x: 0, y: 0, zoom: 1 },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await ipcRenderer.invoke("vault:save", {
        category: "canvases",
        id: canvasData.id,
        data: canvasData,
      });
      await loadCanvases();
      if (notifyVaultChange) notifyVaultChange();
      setNewCanvasName("");
      setShowNewCanvasModal(false);
      setActiveCanvas(canvasData);
    } catch (err) {
      console.error("Failed to create canvas:", err);
    }
  }, [currentDoc?.id, loadCanvases, newCanvasName, notifyVaultChange]);

  const handleSaveCanvas = useCallback(
    async (canvasData) => {
      try {
        await ipcRenderer.invoke("vault:save", {
          category: "canvases",
          id: canvasData.id,
          data: canvasData,
        });
        await loadCanvases();
      } catch (err) {
        console.error("Failed to save canvas:", err);
      }
    },
    [loadCanvases]
  );

  const handleDeleteCanvas = useCallback(
    async (canvasId) => {
      setContextMenu({ visible: false, x: 0, y: 0, canvas: null });

      const canvasToDelete = canvases.find((item) => item.id === canvasId);
      if (!canvasToDelete) return;

      setDeleteConfirmModal({
        visible: true,
        canvas: canvasToDelete,
        confirmName: "",
      });
    },
    [canvases]
  );

  const confirmDeleteCanvas = useCallback(async () => {
    const { canvas, confirmName } = deleteConfirmModal;
    if (!canvas || confirmName !== canvas.name) return;

    try {
      const trashedCanvas = {
        ...canvas,
        isTrashed: true,
        trashedAt: new Date().toISOString(),
      };
      await ipcRenderer.invoke("vault:save", {
        category: "canvases",
        id: canvas.id,
        data: trashedCanvas,
      });
      await loadCanvases();
      if (notifyVaultChange) notifyVaultChange();

      if (activeCanvas?.id === canvas.id) {
        setActiveCanvas(null);
      }
    } catch (err) {
      console.error("Failed to move canvas to trash:", err);
    }

    setDeleteConfirmModal({ visible: false, canvas: null, confirmName: "" });
  }, [activeCanvas?.id, deleteConfirmModal, loadCanvases, notifyVaultChange]);

  const handleRenameCanvas = useCallback(async () => {
    if (!renameModal.canvas || !renameModal.newName.trim()) return;

    try {
      const updatedCanvas = {
        ...renameModal.canvas,
        name: renameModal.newName.trim(),
        updatedAt: new Date().toISOString(),
      };

      await ipcRenderer.invoke("vault:save", {
        category: "canvases",
        id: updatedCanvas.id,
        data: updatedCanvas,
      });

      await loadCanvases();
      if (notifyVaultChange) notifyVaultChange();
      setRenameModal({ visible: false, canvas: null, newName: "" });
    } catch (err) {
      console.error("Failed to rename canvas:", err);
    }
  }, [loadCanvases, notifyVaultChange, renameModal]);

  const handleUpdateTags = useCallback(async () => {
    if (!tagModal.canvas) return;

    try {
      const updatedCanvas = {
        ...tagModal.canvas,
        tags: tagModal.tags,
        updatedAt: new Date().toISOString(),
      };

      await ipcRenderer.invoke("vault:save", {
        category: "canvases",
        id: updatedCanvas.id,
        data: updatedCanvas,
      });

      await loadCanvases();
      if (notifyVaultChange) notifyVaultChange();
      setTagModal({ visible: false, canvas: null, tags: [] });
    } catch (err) {
      console.error("Failed to update tags:", err);
    }
  }, [loadCanvases, notifyVaultChange, tagModal]);

  const handleCreateTagFromInput = useCallback(
    async (rawInput) => {
      const name = rawInput.trim();
      if (!name) return;

      const newColor =
        "#" + Math.floor(Math.random() * 16777215).toString(16).padStart(6, "0");
      const newTagData = {
        id: "tag_" + Date.now(),
        title: name,
        color: newColor,
        parentId: null,
      };

      try {
        await ipcRenderer.invoke("vault:save", {
          category: "tags",
          id: newTagData.id,
          data: newTagData,
        });

        setTagModal((prev) => ({ ...prev, tags: [...prev.tags, newTagData.id] }));
        setTagInput("");
        if (notifyVaultChange) notifyVaultChange();
      } catch (err) {
        console.error("Failed to create tag", err);
      }
    },
    [notifyVaultChange]
  );

  const handleOpenSettings = useCallback(async (event, canvas) => {
    event.stopPropagation();

    let fullData = canvas;
    try {
      fullData = await ipcRenderer.invoke("vault:load", {
        category: "canvases",
        id: canvas.id,
      });
    } catch (err) {
      console.error("Error loading canvas for settings:", err);
    }

    const finalData = fullData || canvas;
    if (!finalData.createdAt) {
      finalData.createdAt = canvas.createdAt || canvas.updatedAt || new Date().toISOString();
    }

    const jsonString = JSON.stringify(finalData);
    const bytes = new TextEncoder().encode(jsonString).length;
    const sizeStr =
      bytes > 1024 * 1024
        ? (bytes / (1024 * 1024)).toFixed(2) + " MB"
        : (bytes / 1024).toFixed(2) + " KB";

    setSettingsModal({
      visible: true,
      canvas: finalData,
      size: sizeStr,
      tempCover: finalData.cover || "",
      coverFile: null,
    });
  }, []);

  const handleSaveSettings = useCallback(async () => {
    if (!settingsModal.canvas) return;

    try {
      const updatedCanvas = {
        ...settingsModal.canvas,
        cover: settingsModal.tempCover,
        updatedAt: new Date().toISOString(),
      };

      await ipcRenderer.invoke("vault:save", {
        category: "canvases",
        id: updatedCanvas.id,
        data: updatedCanvas,
      });

      await loadCanvases();
      setSettingsModal({
        visible: false,
        canvas: null,
        size: "0 KB",
        tempCover: "",
        coverFile: null,
      });
    } catch (err) {
      console.error("Failed to save settings:", err);
    }
  }, [loadCanvases, settingsModal]);

  const handleCoverUpload = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSettingsModal((prev) => ({ ...prev, tempCover: reader.result }));
    };
    reader.readAsDataURL(file);
  }, []);

  const handleCreateCharacter = useCallback(async () => {
    if (!newCharName.trim()) return;

    const charData = {
      id: makeEntityId("char"),
      name: newCharName.trim(),
      role: newCharRole.trim() || "Supporting",
      avatar: "",
      stamina: 50,
      kinks: [],
      relationship: "",
      desc: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await ipcRenderer.invoke("vault:save", {
        category: "characters",
        id: charData.id,
        data: charData,
      });

      if (loadVault) await loadVault();
      setNewCharName("");
      setNewCharRole("");
      setShowCreateCharModal(false);
    } catch (err) {
      console.error("Failed to create character:", err);
    }
  }, [loadVault, newCharName, newCharRole]);

  const handleCreatePlace = useCallback(async () => {
    if (!newPlaceName.trim()) return;

    const placeData = {
      id: makeEntityId("place"),
      name: newPlaceName.trim(),
      type: newPlaceType,
      cover: "",
      accessibility: "",
      layout: "",
      lighting: "",
      scent: "",
      sound: "",
      temperature: "Comfortable",
      privacy: 3,
      risk: "None",
      props: [],
      history: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await ipcRenderer.invoke("vault:save", {
        category: "places",
        id: placeData.id,
        data: placeData,
      });

      if (loadVault) await loadVault();
      setNewPlaceName("");
      setNewPlaceType("Public");
      setShowCreatePlaceModal(false);
    } catch (err) {
      console.error("Failed to create place:", err);
    }
  }, [loadVault, newPlaceName, newPlaceType]);

  const handleOpenProfile = useCallback(
    (refId, type) => {
      if (type === "character") {
        const char = dbCharacters.find((item) => item.id === refId);
        if (char) setEditCharacterModal(char);
      } else if (type === "place") {
        const place = dbPlaces.find((item) => item.id === refId);
        if (place) setEditPlaceModal(place);
      }
    },
    [dbCharacters, dbPlaces]
  );

  const handleSaveCharacter = useCallback(
    async (charData) => {
      try {
        await ipcRenderer.invoke("vault:save", {
          category: "characters",
          id: charData.id,
          data: charData,
        });
        if (loadVault) await loadVault();
        setEditCharacterModal(null);
      } catch (err) {
        console.error("Failed to save character:", err);
      }
    },
    [loadVault]
  );

  const handleSavePlace = useCallback(
    async (placeData) => {
      try {
        await ipcRenderer.invoke("vault:save", {
          category: "places",
          id: placeData.id,
          data: placeData,
        });
        if (loadVault) await loadVault();
        setEditPlaceModal(null);
      } catch (err) {
        console.error("Failed to save place:", err);
      }
    },
    [loadVault]
  );

  const handleNavigateToScene = useCallback(
    async (docId, chapterIdx, sceneIdx) => {
      if (navigateToSceneFromCanvas) {
        await navigateToSceneFromCanvas(docId, chapterIdx, sceneIdx);
      } else {
        console.error("navigateToSceneFromCanvas not provided");
      }
    },
    [navigateToSceneFromCanvas]
  );

  const filteredCanvases = useMemo(() => {
    return canvases.filter((canvas) =>
      canvas.name?.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [canvases, searchTerm]);

  const workspaceCharacters = useMemo(() => {
    const projectCharacters = Array.isArray(currentDoc?.characters)
      ? currentDoc.characters
      : [];
    const mergedCharacters = [
      ...projectCharacters,
      ...dbCharacters.filter((char) => isEntityActive(char)),
    ];
    return mergedCharacters.filter(
      (char, index, self) => index === self.findIndex((item) => item.id === char.id)
    );
  }, [currentDoc?.characters, dbCharacters]);

  const workspacePlaces = useMemo(() => {
    const projectPlaces = Array.isArray(currentDoc?.places) ? currentDoc.places : [];
    const mergedPlaces = [
      ...projectPlaces,
      ...dbPlaces.filter((place) => isEntityActive(place)),
    ];
    return mergedPlaces.filter(
      (place, index, self) => index === self.findIndex((item) => item.id === place.id)
    );
  }, [currentDoc?.places, dbPlaces]);

  const workspaceScenes = useMemo(() => {
    return allProjects.map((project) => ({
      projectTitle: project.title || project.name || "Untitled Project",
      projectId: project.id,
      chapters: (project.manuscript || []).map((chapter, chapterIdx) => ({
        title: chapter.title || `Chapter ${chapterIdx + 1}`,
        chapterIdx,
        scenes: (chapter.scenes || []).map((scene, sceneIdx) => ({
          id: scene.id || `scene_${project.id}_${chapterIdx}_${sceneIdx}`,
          title: scene.title || `Scene ${sceneIdx + 1}`,
          status: scene.status || "draft",
          sceneIdx,
        })),
      })),
    }));
  }, [allProjects]);

  return {
    activeCanvas,
    setActiveCanvas,
    isLoading,
    searchTerm,
    setSearchTerm,
    showNewCanvasModal,
    setShowNewCanvasModal,
    newCanvasName,
    setNewCanvasName,
    contextMenu,
    setContextMenu,
    renameModal,
    setRenameModal,
    tagModal,
    setTagModal,
    tagInput,
    setTagInput,
    settingsModal,
    setSettingsModal,
    deleteConfirmModal,
    setDeleteConfirmModal,
    showCreateCharModal,
    setShowCreateCharModal,
    showCreatePlaceModal,
    setShowCreatePlaceModal,
    newCharName,
    setNewCharName,
    newCharRole,
    setNewCharRole,
    newPlaceName,
    setNewPlaceName,
    newPlaceType,
    setNewPlaceType,
    editCharacterModal,
    setEditCharacterModal,
    editPlaceModal,
    setEditPlaceModal,
    filteredCanvases,
    workspaceCharacters,
    workspacePlaces,
    workspaceScenes,
    handleCreateCanvas,
    handleSaveCanvas,
    handleDeleteCanvas,
    confirmDeleteCanvas,
    handleRenameCanvas,
    handleUpdateTags,
    handleCreateTagFromInput,
    handleOpenSettings,
    handleSaveSettings,
    handleCoverUpload,
    handleOpenCanvas,
    handleCreateCharacter,
    handleCreatePlace,
    handleOpenProfile,
    handleSaveCharacter,
    handleSavePlace,
    handleNavigateToScene,
  };
};

export default useCanvasPageController;
