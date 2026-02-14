import { useCallback, useEffect, useRef } from 'react';
import { debugLog } from '../../../utils/debug';
import { createCanvasNodeId, sanitizeCanvasNodes } from './canvasSerialization';

const useCanvasPersistence = ({
  canvasId,
  canvasName,
  projectId,
  nodes,
  edges,
  reactFlowInstance,
  onSave,
  hasUnsavedChanges,
  setHasUnsavedChanges,
  saveStatus,
  setSaveStatus,
  isInitialLoadRef,
}) => {
  const hasUnsavedRef = useRef(hasUnsavedChanges);
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);

  useEffect(() => {
    hasUnsavedRef.current = hasUnsavedChanges;
    nodesRef.current = nodes;
    edgesRef.current = edges;
  }, [hasUnsavedChanges, nodes, edges]);

  const buildCanvasData = useCallback(
    (targetNodes = nodes, targetEdges = edges) => {
      if (!reactFlowInstance) {
        return null;
      }

      return {
        id: canvasId || createCanvasNodeId(),
        name: canvasName,
        projectId,
        nodes: sanitizeCanvasNodes(targetNodes),
        edges: targetEdges,
        viewport: reactFlowInstance.getViewport(),
        updatedAt: new Date().toISOString(),
      };
    },
    [canvasId, canvasName, projectId, nodes, edges, reactFlowInstance]
  );

  const handleSave = useCallback(async () => {
    if (!reactFlowInstance || !onSave) {
      return;
    }

    const canvasData = buildCanvasData();
    if (!canvasData) {
      return;
    }

    setSaveStatus('saving');
    await onSave(canvasData);
    setHasUnsavedChanges(false);
    setSaveStatus('saved');
    setTimeout(() => setSaveStatus('idle'), 2000);
  }, [reactFlowInstance, onSave, buildCanvasData, setHasUnsavedChanges, setSaveStatus]);

  useEffect(() => {
    if (!hasUnsavedChanges || !reactFlowInstance || saveStatus === 'saving' || isInitialLoadRef.current || !onSave) {
      return;
    }

    const autoSaveTimer = setTimeout(() => {
      void handleSave();
    }, 2000);

    return () => clearTimeout(autoSaveTimer);
  }, [hasUnsavedChanges, reactFlowInstance, saveStatus, isInitialLoadRef, onSave, handleSave]);

  useEffect(() => {
    return () => {
      if (!hasUnsavedRef.current || !onSave || !reactFlowInstance) {
        return;
      }

      const canvasData = buildCanvasData(nodesRef.current, edgesRef.current);
      if (!canvasData) {
        return;
      }

      void onSave(canvasData);
      debugLog('Canvas: Auto-saved on page switch');
    };
  }, [onSave, reactFlowInstance, buildCanvasData]);

  useEffect(() => {
    const handleFlushRequest = (event) => {
      const registerFlush = event?.detail?.registerFlush;
      if (typeof registerFlush !== "function") {
        return;
      }

      if (!hasUnsavedRef.current || !onSave || !reactFlowInstance) {
        return;
      }

      registerFlush(handleSave());
    };

    window.addEventListener("raven:flush-pending-saves", handleFlushRequest);
    return () => {
      window.removeEventListener("raven:flush-pending-saves", handleFlushRequest);
    };
  }, [handleSave, onSave, reactFlowInstance]);

  return {
    handleSave,
  };
};

export default useCanvasPersistence;
