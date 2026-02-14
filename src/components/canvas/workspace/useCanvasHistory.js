import { useCallback, useEffect, useRef } from 'react';
import { cloneCanvasEdges, cloneCanvasNodes } from './canvasSerialization';

const MAX_HISTORY = 50;

const useCanvasHistory = ({ nodes, edges, setNodes, setEdges }) => {
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const isUndoRedoActionRef = useRef(false);

  const saveToHistory = useCallback(() => {
    if (isUndoRedoActionRef.current) {
      isUndoRedoActionRef.current = false;
      return;
    }

    if (nodes.length === 0 && edges.length === 0) {
      return;
    }

    const snapshot = {
      nodes: cloneCanvasNodes(nodes),
      edges: cloneCanvasEdges(edges),
    };

    undoStackRef.current.push(snapshot);
    if (undoStackRef.current.length > MAX_HISTORY) {
      undoStackRef.current.shift();
    }
    redoStackRef.current = [];
  }, [nodes, edges]);

  useEffect(() => {
    const timer = setTimeout(() => {
      saveToHistory();
    }, 500);
    return () => clearTimeout(timer);
  }, [saveToHistory]);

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
    setNodes(nextState.nodes);
    setEdges(nextState.edges);
  }, [setNodes, setEdges]);

  return {
    handleUndo,
    handleRedo,
  };
};

export default useCanvasHistory;
