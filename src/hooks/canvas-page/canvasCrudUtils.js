export const createEmptyContextMenu = () => ({
  visible: false,
  x: 0,
  y: 0,
  canvas: null,
});

export const createEmptyDeleteConfirmModal = () => ({
  visible: false,
  canvas: null,
  confirmName: "",
});

export const createDeleteConfirmModal = (canvas) => ({
  visible: true,
  canvas,
  confirmName: "",
});

export const resolveCanvasForDelete = ({ canvases = [], canvasId }) =>
  canvases.find((item) => item?.id === canvasId) || null;

export const canConfirmCanvasDelete = ({ canvas, confirmName }) =>
  Boolean(canvas && confirmName === canvas.name);

export const formatCanvasSize = (bytes) => {
  if (bytes > 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(2)} KB`;
};

export const normalizeCanvasForSettings = ({ loadedCanvas, fallbackCanvas, nowIso }) => {
  const base = loadedCanvas || fallbackCanvas;
  if (!base) return null;

  if (base.createdAt) return base;

  return {
    ...base,
    createdAt: fallbackCanvas?.createdAt || fallbackCanvas?.updatedAt || nowIso,
  };
};

export const buildSettingsModalState = (canvas) => {
  const jsonString = JSON.stringify(canvas || {});
  const bytes = new TextEncoder().encode(jsonString).length;

  return {
    visible: true,
    canvas,
    size: formatCanvasSize(bytes),
    tempCover: canvas?.cover || "",
    coverFile: null,
  };
};

export const buildRenamedCanvas = ({ canvas, newName, nowIso }) => ({
  ...canvas,
  name: newName.trim(),
  updatedAt: nowIso,
});

export const buildTaggedCanvas = ({ canvas, tags, nowIso }) => ({
  ...canvas,
  tags,
  updatedAt: nowIso,
});

export const buildSettingsUpdatedCanvas = ({ canvas, tempCover, nowIso }) => ({
  ...canvas,
  cover: tempCover,
  updatedAt: nowIso,
});

export default {
  buildRenamedCanvas,
  buildSettingsModalState,
  buildSettingsUpdatedCanvas,
  buildTaggedCanvas,
  canConfirmCanvasDelete,
  createDeleteConfirmModal,
  createEmptyContextMenu,
  createEmptyDeleteConfirmModal,
  formatCanvasSize,
  normalizeCanvasForSettings,
  resolveCanvasForDelete,
};
