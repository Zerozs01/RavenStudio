import { 
  createCanvasNodeId, 
  sanitizeCanvasNodes, 
  CURRENT_SCHEMA_VERSION 
} from "./canvasSerialization";

export const buildCanvasSavePayload = ({
  canvasId,
  canvasName,
  projectId,
  nodes = [],
  edges = [],
  meta = {},
  reactFlowInstance,
  pages = null,
  activePageId = null,
  version = CURRENT_SCHEMA_VERSION,
}) => {
  if (!reactFlowInstance) {
    return null;
  }

  const currentViewport = reactFlowInstance.getViewport();
  const sanitizedCurrentNodes = sanitizeCanvasNodes(nodes);

  // Sync active page state inside pages[] if multi-page state is provided
  let resolvedPages = pages;
  if (Array.isArray(pages) && pages.length > 0) {
    resolvedPages = pages.map((page) => {
      if (page.id === activePageId) {
        return {
          ...page,
          viewport: currentViewport,
          nodes: sanitizedCurrentNodes,
          edges,
          strokes: meta?.strokes || page.strokes || [],
        };
      }
      return page;
    });
  }

  return {
    version,
    id: canvasId || createCanvasNodeId("canvas"),
    name: canvasName,
    projectId,
    activePageId: activePageId || resolvedPages?.[0]?.id || null,
    pages: resolvedPages,
    nodes: sanitizedCurrentNodes,
    edges,
    viewport: currentViewport,
    meta,
    updatedAt: new Date().toISOString(),
  };
};

export const createCanvasSaveFingerprint = (canvasData) => {
  if (!canvasData) {
    return "";
  }

  return JSON.stringify({
    version: canvasData.version,
    id: canvasData.id,
    name: canvasData.name,
    projectId: canvasData.projectId,
    activePageId: canvasData.activePageId,
    pages: canvasData.pages,
    nodes: canvasData.nodes,
    edges: canvasData.edges,
    viewport: canvasData.viewport,
    meta: canvasData.meta,
  });
};

export default {
  buildCanvasSavePayload,
  createCanvasSaveFingerprint,
};

