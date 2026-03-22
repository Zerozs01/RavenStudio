import { useCallback, useEffect, useRef } from 'react';
import { debugLog } from '../../../utils/debug';
import {
  buildCanvasSavePayload,
  createCanvasSaveFingerprint,
} from './canvasPersistenceUtils';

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
  const reactFlowInstanceRef = useRef(reactFlowInstance);
  const onSaveRef = useRef(onSave);
  const autoSaveTimerRef = useRef(null);
  const saveStatusTimerRef = useRef(null);
  const inFlightSaveRef = useRef(null);
  const lastSavedFingerprintRef = useRef("");

  useEffect(() => {
    hasUnsavedRef.current = hasUnsavedChanges;
    nodesRef.current = nodes;
    edgesRef.current = edges;
    reactFlowInstanceRef.current = reactFlowInstance;
    onSaveRef.current = onSave;
  }, [hasUnsavedChanges, nodes, edges, reactFlowInstance, onSave]);

  const buildCanvasData = useCallback(
    (targetNodes = nodesRef.current, targetEdges = edgesRef.current) =>
      buildCanvasSavePayload({
        canvasId,
        canvasName,
        projectId,
        nodes: targetNodes,
        edges: targetEdges,
        reactFlowInstance: reactFlowInstanceRef.current,
      }),
    [canvasId, canvasName, projectId]
  );

  const persistCanvas = useCallback(async ({ targetNodes, targetEdges, reason = 'manual' } = {}) => {
    if (!reactFlowInstanceRef.current || typeof onSaveRef.current !== 'function') {
      return;
    }

    const canvasData = buildCanvasData(targetNodes, targetEdges);
    if (!canvasData) {
      return;
    }

    const fingerprint = createCanvasSaveFingerprint(canvasData);
    if (inFlightSaveRef.current?.fingerprint === fingerprint) {
      return inFlightSaveRef.current.promise;
    }

    if (fingerprint === lastSavedFingerprintRef.current) {
      hasUnsavedRef.current = false;
      setHasUnsavedChanges(false);
      return canvasData;
    }

    if (saveStatusTimerRef.current) {
      clearTimeout(saveStatusTimerRef.current);
      saveStatusTimerRef.current = null;
    }

    if (reason !== 'cleanup') {
      setSaveStatus('saving');
    }

    const savePromise = Promise.resolve(onSaveRef.current(canvasData))
      .then(() => {
        lastSavedFingerprintRef.current = fingerprint;
        hasUnsavedRef.current = false;
        setHasUnsavedChanges(false);

        if (reason !== 'cleanup') {
          setSaveStatus('saved');
          saveStatusTimerRef.current = setTimeout(() => {
            setSaveStatus('idle');
          }, 2000);
        }

        return canvasData;
      })
      .catch((error) => {
        if (reason !== 'cleanup') {
          setSaveStatus('idle');
        }
        throw error;
      })
      .finally(() => {
        if (inFlightSaveRef.current?.fingerprint === fingerprint) {
          inFlightSaveRef.current = null;
        }
      });

    inFlightSaveRef.current = {
      fingerprint,
      promise: savePromise,
    };

    return savePromise;
  }, [buildCanvasData, setHasUnsavedChanges, setSaveStatus]);

  const handleSave = useCallback(async () => {
    return persistCanvas({ reason: 'manual' });
  }, [persistCanvas]);

  useEffect(() => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }

    if (
      !hasUnsavedChanges ||
      !reactFlowInstance ||
      saveStatus === 'saving' ||
      isInitialLoadRef.current ||
      !onSave
    ) {
      return;
    }

    autoSaveTimerRef.current = setTimeout(() => {
      void persistCanvas({ reason: 'autosave' });
    }, 2000);

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [hasUnsavedChanges, reactFlowInstance, saveStatus, isInitialLoadRef, onSave, persistCanvas]);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      if (saveStatusTimerRef.current) {
        clearTimeout(saveStatusTimerRef.current);
      }

      if (
        !hasUnsavedRef.current ||
        typeof onSaveRef.current !== 'function' ||
        !reactFlowInstanceRef.current ||
        inFlightSaveRef.current
      ) {
        return;
      }

      void persistCanvas({
        targetNodes: nodesRef.current,
        targetEdges: edgesRef.current,
        reason: 'cleanup',
      });
      debugLog('Canvas: Auto-saved on page switch');
    };
  }, [persistCanvas]);

  useEffect(() => {
    const handleFlushRequest = (event) => {
      const registerFlush = event?.detail?.registerFlush;
      if (typeof registerFlush !== "function") {
        return;
      }

      if (
        !hasUnsavedRef.current ||
        typeof onSaveRef.current !== 'function' ||
        !reactFlowInstanceRef.current
      ) {
        return;
      }

      registerFlush(persistCanvas({ reason: 'flush' }));
    };

    window.addEventListener("raven:flush-pending-saves", handleFlushRequest);
    return () => {
      window.removeEventListener("raven:flush-pending-saves", handleFlushRequest);
    };
  }, [persistCanvas]);

  return {
    handleSave,
  };
};

export default useCanvasPersistence;
