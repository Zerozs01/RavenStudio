import { createCanvasNodeId, sanitizeCanvasNodes } from "./canvasSerialization";

export const buildCanvasSavePayload = ({
  canvasId,
  canvasName,
  projectId,
  nodes = [],
  edges = [],
  reactFlowInstance,
}) => {
  if (!reactFlowInstance) {
    return null;
  }

  return {
    id: canvasId || createCanvasNodeId(),
    name: canvasName,
    projectId,
    nodes: sanitizeCanvasNodes(nodes),
    edges,
    viewport: reactFlowInstance.getViewport(),
    updatedAt: new Date().toISOString(),
  };
};

export const createCanvasSaveFingerprint = (canvasData) => {
  if (!canvasData) {
    return "";
  }

  return JSON.stringify({
    id: canvasData.id,
    name: canvasData.name,
    projectId: canvasData.projectId,
    nodes: canvasData.nodes,
    edges: canvasData.edges,
    viewport: canvasData.viewport,
  });
};

export default {
  buildCanvasSavePayload,
  createCanvasSaveFingerprint,
};
