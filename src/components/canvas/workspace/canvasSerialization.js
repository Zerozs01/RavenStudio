const NON_SERIALIZABLE_NODE_FIELDS = [
  'updateNodeData',
  'onTextChange',
  'onColorChange',
  'onImageChange',
  'onOpenProfile',
  'onNavigateToScene',
  'onOpenScenePicker',
];

export const createCanvasNodeId = () =>
  `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const sanitizeCanvasNode = (node) => {
  const sanitizedData = { ...(node?.data || {}) };
  NON_SERIALIZABLE_NODE_FIELDS.forEach((field) => {
    sanitizedData[field] = undefined;
  });
  return {
    ...node,
    data: sanitizedData,
  };
};

export const sanitizeCanvasNodes = (nodes = []) => nodes.map((node) => sanitizeCanvasNode(node));

export const cloneCanvasNodes = (nodes = []) => JSON.parse(JSON.stringify(sanitizeCanvasNodes(nodes)));

export const cloneCanvasEdges = (edges = []) => JSON.parse(JSON.stringify(edges));
