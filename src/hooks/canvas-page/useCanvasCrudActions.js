import { useCallback, useEffect, useState } from "react";
import { deleteItem, getItem, saveItem } from "../../utils/storageAdapter";
import { makeEntityId } from "./shared";
import {
  createCanvasBenchmarkFixture,
  DEFAULT_CANVAS_BENCHMARK_SCENARIO,
} from "../../components/canvas/workspace/canvasBenchmarkScenario";

export const useCanvasCrudActions = ({
  currentDoc,
  canvases,
  activeCanvas,
  setActiveCanvas,
  upsertCanvasLocal,
  removeCanvasLocal,
  notifyVaultChange,
}) => {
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
      await saveItem("canvases", canvasData.id, canvasData);
      upsertCanvasLocal?.(canvasData);
      if (notifyVaultChange) notifyVaultChange();
      setNewCanvasName("");
      setShowNewCanvasModal(false);
      setActiveCanvas(canvasData);
    } catch (err) {
      console.error("Failed to create canvas:", err);
    }
  }, [currentDoc?.id, newCanvasName, notifyVaultChange, setActiveCanvas, upsertCanvasLocal]);

  const handleCreateBenchmarkCanvas = useCallback(async () => {
    const benchmarkFixture = createCanvasBenchmarkFixture(
      DEFAULT_CANVAS_BENCHMARK_SCENARIO
    );
    const now = new Date().toISOString();

    const canvasData = {
      id: makeEntityId("canvas"),
      name: `Benchmark ${benchmarkFixture.meta.nodeCount}N-${benchmarkFixture.meta.edgeCount}E`,
      projectId: currentDoc?.id || null,
      nodes: benchmarkFixture.nodes,
      edges: benchmarkFixture.edges,
      tags: [],
      viewport: benchmarkFixture.viewport,
      benchmarkScenario: benchmarkFixture.meta,
      createdAt: now,
      updatedAt: now,
    };

    try {
      await saveItem("canvases", canvasData.id, canvasData);
      upsertCanvasLocal?.(canvasData);
      if (notifyVaultChange) notifyVaultChange();
      setActiveCanvas(canvasData);
    } catch (err) {
      console.error("Failed to create benchmark canvas:", err);
    }
  }, [currentDoc?.id, notifyVaultChange, setActiveCanvas, upsertCanvasLocal]);

  const handleSaveCanvas = useCallback(
    async (canvasData) => {
      try {
        await saveItem("canvases", canvasData.id, canvasData);
        upsertCanvasLocal?.(canvasData);
      } catch (err) {
        console.error("Failed to save canvas:", err);
      }
    },
    [upsertCanvasLocal]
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
      await deleteItem("canvases", canvas.id);
      removeCanvasLocal?.(canvas.id);
      if (notifyVaultChange) notifyVaultChange();

      if (activeCanvas?.id === canvas.id) {
        setActiveCanvas(null);
      }
    } catch (err) {
      console.error("Failed to move canvas to trash:", err);
    }

    setDeleteConfirmModal({ visible: false, canvas: null, confirmName: "" });
  }, [activeCanvas?.id, deleteConfirmModal, notifyVaultChange, removeCanvasLocal, setActiveCanvas]);

  const handleRenameCanvas = useCallback(async () => {
    if (!renameModal.canvas || !renameModal.newName.trim()) return;

    try {
      const updatedCanvas = {
        ...renameModal.canvas,
        name: renameModal.newName.trim(),
        updatedAt: new Date().toISOString(),
      };
      await saveItem("canvases", updatedCanvas.id, updatedCanvas);

      upsertCanvasLocal?.(updatedCanvas);
      if (notifyVaultChange) notifyVaultChange();
      setRenameModal({ visible: false, canvas: null, newName: "" });
    } catch (err) {
      console.error("Failed to rename canvas:", err);
    }
  }, [notifyVaultChange, renameModal, upsertCanvasLocal]);

  const handleUpdateTags = useCallback(async () => {
    if (!tagModal.canvas) return;

    try {
      const updatedCanvas = {
        ...tagModal.canvas,
        tags: tagModal.tags,
        updatedAt: new Date().toISOString(),
      };

      await saveItem("canvases", updatedCanvas.id, updatedCanvas);
      upsertCanvasLocal?.(updatedCanvas);
      if (notifyVaultChange) notifyVaultChange();
      setTagModal({ visible: false, canvas: null, tags: [] });
    } catch (err) {
      console.error("Failed to update tags:", err);
    }
  }, [notifyVaultChange, tagModal, upsertCanvasLocal]);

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
        await saveItem("tags", newTagData.id, newTagData);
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
      fullData = await getItem("canvases", canvas.id);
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

      await saveItem("canvases", updatedCanvas.id, updatedCanvas);
      upsertCanvasLocal?.(updatedCanvas);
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
  }, [settingsModal, upsertCanvasLocal]);

  const handleCoverUpload = useCallback((event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      setSettingsModal((prev) => ({ ...prev, tempCover: reader.result }));
    };
    reader.readAsDataURL(file);
  }, []);

  return {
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
    handleCreateCanvas,
    handleCreateBenchmarkCanvas,
    handleSaveCanvas,
    handleDeleteCanvas,
    confirmDeleteCanvas,
    handleRenameCanvas,
    handleUpdateTags,
    handleCreateTagFromInput,
    handleOpenSettings,
    handleSaveSettings,
    handleCoverUpload,
  };
};

export default useCanvasCrudActions;
