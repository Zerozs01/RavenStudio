import { useCallback, useEffect, useState } from "react";
import { deleteItem, getItem, saveItem } from "../../utils/storageAdapter";
import { makeEntityId } from "./shared";
import {
  buildBenchmarkCanvasData,
  buildNewCanvasData,
  buildNewTagData,
  buildRenamedCanvas,
  buildSettingsModalState,
  buildSettingsUpdatedCanvas,
  buildTaggedCanvas,
  canConfirmCanvasDelete,
  createDeleteConfirmModal,
  createEmptyContextMenu,
  createEmptyDeleteConfirmModal,
  createEmptySettingsModalState,
  createRandomHexColor,
  normalizeCanvasForSettings,
  resolveCanvasForDelete,
} from "./canvasCrudUtils";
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
  const [contextMenu, setContextMenu] = useState(createEmptyContextMenu);
  const [renameModal, setRenameModal] = useState({
    visible: false,
    canvas: null,
    newName: "",
  });
  const [tagModal, setTagModal] = useState({ visible: false, canvas: null, tags: [] });
  const [tagInput, setTagInput] = useState("");
  const [settingsModal, setSettingsModal] = useState(createEmptySettingsModalState);
  const [deleteConfirmModal, setDeleteConfirmModal] = useState(createEmptyDeleteConfirmModal);

  useEffect(() => {
    const handleClick = () => setContextMenu(createEmptyContextMenu());
    window.addEventListener("click", handleClick);
    return () => window.removeEventListener("click", handleClick);
  }, []);

  const handleCreateCanvas = useCallback(async () => {
    if (!newCanvasName.trim()) return;

    const nowIso = new Date().toISOString();
    const canvasData = buildNewCanvasData({
      canvasId: makeEntityId("canvas"),
      name: newCanvasName,
      projectId: currentDoc?.id || null,
      nowIso,
    });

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
    const nowIso = new Date().toISOString();

    const canvasData = buildBenchmarkCanvasData({
      canvasId: makeEntityId("canvas"),
      projectId: currentDoc?.id || null,
      benchmarkFixture,
      nowIso,
    });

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
      setContextMenu(createEmptyContextMenu());
      const canvasToDelete = resolveCanvasForDelete({ canvases, canvasId });
      if (!canvasToDelete) return;

      setDeleteConfirmModal(createDeleteConfirmModal(canvasToDelete));
    },
    [canvases]
  );

  const confirmDeleteCanvas = useCallback(async () => {
    const { canvas, confirmName } = deleteConfirmModal;
    if (!canConfirmCanvasDelete({ canvas, confirmName })) return;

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

    setDeleteConfirmModal(createEmptyDeleteConfirmModal());
  }, [activeCanvas?.id, deleteConfirmModal, notifyVaultChange, removeCanvasLocal, setActiveCanvas]);

  const handleRenameCanvas = useCallback(async () => {
    if (!renameModal.canvas || !renameModal.newName.trim()) return;

    try {
      const updatedCanvas = buildRenamedCanvas({
        canvas: renameModal.canvas,
        newName: renameModal.newName,
        nowIso: new Date().toISOString(),
      });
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
      const updatedCanvas = buildTaggedCanvas({
        canvas: tagModal.canvas,
        tags: tagModal.tags,
        nowIso: new Date().toISOString(),
      });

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

      const newTagData = buildNewTagData({
        name,
        nowTs: Date.now(),
        color: createRandomHexColor(),
      });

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

    let loadedCanvas = canvas;
    try {
      loadedCanvas = await getItem("canvases", canvas.id);
    } catch (err) {
      console.error("Error loading canvas for settings:", err);
    }

    const finalData = normalizeCanvasForSettings({
      loadedCanvas,
      fallbackCanvas: canvas,
      nowIso: new Date().toISOString(),
    });
    if (!finalData) return;

    setSettingsModal(buildSettingsModalState(finalData));
  }, []);

  const handleSaveSettings = useCallback(async () => {
    if (!settingsModal.canvas) return;

    try {
      const updatedCanvas = buildSettingsUpdatedCanvas({
        canvas: settingsModal.canvas,
        tempCover: settingsModal.tempCover,
        nowIso: new Date().toISOString(),
      });

      await saveItem("canvases", updatedCanvas.id, updatedCanvas);
      upsertCanvasLocal?.(updatedCanvas);
      setSettingsModal(createEmptySettingsModalState());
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
