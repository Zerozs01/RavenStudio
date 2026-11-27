const NON_SERIALIZABLE_NODE_FIELDS = [
  'updateNodeData',
  'onTextChange',
  'onColorChange',
  'onImageChange',
  'onOpenProfile',
  'onNavigateToScene',
  'onOpenScenePicker',
];

export const CURRENT_SCHEMA_VERSION = "2.0.0";

export const createCanvasNodeId = (prefix = "node") =>
  `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const createDefaultPage = (id = "page_main", name = "Page 1: Overview") => ({
  id,
  name,
  viewport: { x: 0, y: 0, zoom: 1 },
  nodes: [],
  edges: [],
  strokes: [],
});

export const sanitizeCanvasNode = (node) => {
  if (!node) return null;
  const sanitizedData = { ...(node?.data || {}) };
  NON_SERIALIZABLE_NODE_FIELDS.forEach((field) => {
    delete sanitizedData[field];
  });
  return {
    ...node,
    zIndex: typeof node.zIndex === "number" ? node.zIndex : 1,
    locked: Boolean(node.locked),
    visible: node.visible !== false,
    parentId: node.parentId || null,
    data: sanitizedData,
  };
};

export const sanitizeCanvasNodes = (nodes = []) => {
  const sanitized = nodes.map(sanitizeCanvasNode).filter(Boolean);
  const existingIds = new Set(sanitized.map((n) => n.id));
  const cleaned = sanitized.map((n) => {
    if (n.parentId && !existingIds.has(n.parentId)) {
      const { parentId, extent, ...rest } = n;
      return rest;
    }
    return n;
  });
  return syncNodesVisibility(cleaned);
};

/**
 * Computes ReactFlow `hidden` from each node's `visible` flag and any ancestor's `visible` flag,
 * so hiding a Frame/Group hides its descendants while preserving each child's own `visible` setting.
 */
export const syncNodesVisibility = (nodes = []) => {
  if (!Array.isArray(nodes) || nodes.length === 0) return nodes;
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const hiddenCache = new Map();

  const isEffectivelyHidden = (node) => {
    if (!node) return false;
    if (hiddenCache.has(node.id)) return hiddenCache.get(node.id);

    let hidden = node.visible === false;
    if (!hidden && node.parentId) {
      const visited = new Set([node.id]);
      let curr = nodeMap.get(node.parentId);
      while (curr && !visited.has(curr.id)) {
        if (
          curr.visible === false ||
          ((curr.type === "frameNode" || curr.type === "timelineNode") && curr.data?.collapsed)
        ) {
          hidden = true;
          break;
        }
        visited.add(curr.id);
        curr = curr.parentId ? nodeMap.get(curr.parentId) : null;
      }
    }
    hiddenCache.set(node.id, hidden);
    return hidden;
  };

  let changed = false;
  const nextNodes = nodes.map((n) => {
    const nextHidden = isEffectivelyHidden(n);
    if (Boolean(n.hidden) !== nextHidden) {
      changed = true;
      return { ...n, hidden: nextHidden };
    }
    return n;
  });

  return changed ? nextNodes : nodes;
};

const deepClone = (value) => {
  if (typeof structuredClone === "function") {
    try {
      return structuredClone(value);
    } catch (_err) {
      // Fallback for edge cases containing non-cloneable fields
    }
  }
  return JSON.parse(JSON.stringify(value));
};

export const cloneCanvasNodes = (nodes = []) =>
  deepClone(sanitizeCanvasNodes(nodes));

export const cloneCanvasEdges = (edges = []) =>
  deepClone(edges || []);

/**
 * Migration Logic: Transforms legacy v1 (flat nodes/edges) into Schema v2 (pages[])
 * while ensuring 100% backward compatibility for existing canvases.
 */
export const migrateCanvasToV2 = (rawCanvasData) => {
  if (!rawCanvasData) return null;

  if (rawCanvasData.version === CURRENT_SCHEMA_VERSION && Array.isArray(rawCanvasData.pages)) {
    return {
      ...rawCanvasData,
      pages: rawCanvasData.pages.map((page, idx) => ({
        id: page.id || `page_${idx + 1}`,
        name: page.name || `Page ${idx + 1}`,
        viewport: page.viewport || { x: 0, y: 0, zoom: 1 },
        nodes: sanitizeCanvasNodes(page.nodes || []),
        edges: cloneCanvasEdges(page.edges || []),
        strokes: page.strokes || [],
      })),
      activePageId: rawCanvasData.activePageId || rawCanvasData.pages[0]?.id || "page_main",
    };
  }

  const initialPage = {
    id: "page_main",
    name: "Page 1: Overview",
    viewport: rawCanvasData.viewport || { x: 0, y: 0, zoom: 1 },
    nodes: sanitizeCanvasNodes(rawCanvasData.nodes || []),
    edges: cloneCanvasEdges(rawCanvasData.edges || []),
    strokes: rawCanvasData.meta?.strokes || rawCanvasData.strokes || [],
  };

  return {
    version: CURRENT_SCHEMA_VERSION,
    id: rawCanvasData.id || createCanvasNodeId("canvas"),
    name: rawCanvasData.name || "Untitled Canvas",
    projectId: rawCanvasData.projectId || null,
    activePageId: initialPage.id,
    pages: [initialPage],
    meta: rawCanvasData.meta || {},
    updatedAt: new Date().toISOString(),
  };
};

