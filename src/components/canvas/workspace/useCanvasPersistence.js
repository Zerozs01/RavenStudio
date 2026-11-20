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
  strokes = [],
  initialMeta = {},
  reactFlowInstance,
  onSave,
  hasUnsavedChanges,
  setHasUnsavedChanges,
  saveStatus,
  setSaveStatus,
  isInitialLoadRef,
  pages = null,
  activePageId = null,
}) => {
  const hasUnsavedRef = useRef(hasUnsavedChanges);
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  const strokesRef = useRef(strokes);
  const initialMetaRef = useRef(initialMeta);
  const reactFlowInstanceRef = useRef(reactFlowInstance);
  const onSaveRef = useRef(onSave);
  const pagesRef = useRef(pages);
  const activePageIdRef = useRef(activePageId);
  const autoSaveTimerRef = useRef(null);
  const saveStatusTimerRef = useRef(null);
  const inFlightSaveRef = useRef(null);
  const lastSavedFingerprintRef = useRef("");

  useEffect(() => {
    hasUnsavedRef.current = hasUnsavedChanges;
    nodesRef.current = nodes;
    edgesRef.current = edges;
    strokesRef.current = strokes;
    initialMetaRef.current = initialMeta;
    reactFlowInstanceRef.current = reactFlowInstance;
    onSaveRef.current = onSave;
    pagesRef.current = pages;
    activePageIdRef.current = activePageId;
  }, [hasUnsavedChanges, nodes, edges, strokes, initialMeta, reactFlowInstance, onSave, pages, activePageId]);

  const buildCanvasData = useCallback(
    (
      targetNodes = nodesRef.current, 
      targetEdges = edgesRef.current, 
      targetStrokes = strokesRef.current
    ) => {
      const cleanMeta = { ...initialMetaRef.current };
      delete cleanMeta.id;
      delete cleanMeta.name;
      delete cleanMeta.nodes;
      delete cleanMeta.edges;
      delete cleanMeta.viewport;
      delete cleanMeta.meta;

      return buildCanvasSavePayload({
        canvasId,
        canvasName,
        projectId,
        nodes: targetNodes,
        edges: targetEdges,
        meta: { ...cleanMeta, strokes: targetStrokes },
        reactFlowInstance: reactFlowInstanceRef.current,
        pages: pagesRef.current,
        activePageId: activePageIdRef.current,
      });
    },
    [canvasId, canvasName, projectId]
  );


  const persistCanvas = useCallback(async ({ targetNodes, targetEdges, targetStrokes, reason = 'manual' } = {}) => {
    if (!reactFlowInstanceRef.current || typeof onSaveRef.current !== 'function') {
      return;
    }

    const canvasData = buildCanvasData(targetNodes, targetEdges, targetStrokes);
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
    return persistCanvas({ 
      targetNodes: nodesRef.current, 
      targetEdges: edgesRef.current, 
      targetStrokes: strokesRef.current, 
      reason: 'manual' 
    });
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
