import { useCallback, useEffect, useRef } from 'react';
import { cloneCanvasEdges, cloneCanvasNodes } from './canvasSerialization';

const MAX_HISTORY = 50;
const HISTORY_DEBOUNCE_MS = 500;

export const hasDraggingNode = (nodes = []) => {
  for (let i = 0; i < nodes.length; i += 1) {
    if (nodes[i]?.dragging === true) return true;
  }
  return false;
};

/**
 * Lightweight signature ignoring volatile UI flags (selected/dragging)
 * so clicking to select/deselect nodes never triggers deep clones or duplicates history entries.
 */
export const buildHistorySignature = (nodes = [], edges = []) => {
  const nodeSig = nodes
    .map((n) => {
      const pos = n?.position || {};
      const data = n?.data || {};
      return [
        n?.id ?? '',
        n?.type ?? '',
        Math.round(pos.x || 0),
        Math.round(pos.y || 0),
        n?.width ?? data.width ?? '',
        n?.height ?? data.height ?? '',
        n?.parentId ?? '',
        n?.zIndex ?? 1,
        n?.locked ? 1 : 0,
        n?.visible === false ? 0 : 1,
        data.label ?? '',
        data.title ?? '',
        data.text ?? '',
        data.summary ?? '',
        data.color ?? '',
        data.fillColor ?? '',
        data.textColor ?? '',
        data.fontFamily ?? '',
        data.fontSizePx ?? data.fontSize ?? '',
        data.fontWeight ?? '',
        data.rotation ?? 0,
        data.opacity ?? 1,
        data.collapsed ? 1 : 0,
        data.sharpLevel ?? 1,
        data.src ? data.src.length : 0,
      ].join(':');
    })
    .join('|');

  const edgeSig = edges
    .map((e) =>
      [
        e?.id ?? '',
        e?.source ?? '',
        e?.target ?? '',
        e?.label ?? '',
        e?.data?.relationshipStyle ?? '',
        e?.data?.dashed ? 1 : 0,
        e?.data?.relationshipNote ?? '',
      ].join(':')
    )
    .join('|');

  return `${nodeSig}##${edgeSig}`;
};

const useCanvasHistory = ({ nodes, edges, setNodes, setEdges }) => {
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const isUndoRedoActionRef = useRef(false);
  const lastSignatureRef = useRef('');
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  nodesRef.current = nodes;
  edgesRef.current = edges;

  const isDragging = hasDraggingNode(nodes);

  const saveToHistory = useCallback(() => {
    const currentNodes = nodesRef.current;
    const currentEdges = edgesRef.current;

    if (isUndoRedoActionRef.current) {
      isUndoRedoActionRef.current = false;
      lastSignatureRef.current = buildHistorySignature(currentNodes, currentEdges);
      return;
    }

    if (currentNodes.length === 0 && currentEdges.length === 0) {
      return;
    }

    if (hasDraggingNode(currentNodes)) {
      return;
    }

    const signature = buildHistorySignature(currentNodes, currentEdges);
    if (signature === lastSignatureRef.current) {
      return;
    }

    const snapshot = {
      nodes: cloneCanvasNodes(currentNodes),
      edges: cloneCanvasEdges(currentEdges),
    };

    lastSignatureRef.current = signature;
    undoStackRef.current.push(snapshot);
    if (undoStackRef.current.length > MAX_HISTORY) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
  }, []);

  useEffect(() => {
    // Never schedule a snapshot while a node is actively being dragged at 60-144Hz
    if (isDragging) {
      return undefined;
    }

    const timer = setTimeout(() => {
      saveToHistory();
    }, HISTORY_DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [nodes, edges, isDragging, saveToHistory]);

  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length <= 1) {
      return;
    }

    const currentState = undoStackRef.current.pop();
    redoStackRef.current.push(currentState);

    const previousState = undoStackRef.current[undoStackRef.current.length - 1];
    if (!previousState) {
      return;
    }

    isUndoRedoActionRef.current = true;
    lastSignatureRef.current = buildHistorySignature(previousState.nodes, previousState.edges);
    setNodes(previousState.nodes);
    setEdges(previousState.edges);
  }, [setNodes, setEdges]);

  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) {
      return;
    }

    const nextState = redoStackRef.current.pop();
    if (!nextState) {
      return;
    }

    undoStackRef.current.push(nextState);
    isUndoRedoActionRef.current = true;
    lastSignatureRef.current = buildHistorySignature(nextState.nodes, nextState.edges);
    setNodes(nextState.nodes);
    setEdges(nextState.edges);
  }, [setNodes, setEdges]);

  return {
    handleUndo,
    handleRedo,
  };
};

export default useCanvasHistory;
