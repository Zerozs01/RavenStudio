import { useEffect, useState, useCallback, useRef, useMemo } from "react";
import { useEdgesState, useNodesState } from "reactflow";
import { EDGE_STYLES } from "./canvasConstants";
import useCanvasHistory from "./useCanvasHistory";
import useCanvasNodeActions from "./useCanvasNodeActions";
import useCanvasPersistence from "./useCanvasPersistence";
import useCanvasEdgeActions from "./useCanvasEdgeActions";
import useCanvasNodeSync from "./useCanvasNodeSync";
import useCanvasInitialLoadGuard from "./useCanvasInitialLoadGuard";
import useCanvasKeyboardShortcuts from "./useCanvasKeyboardShortcuts";
import useCanvasWorkspaceState from "./useCanvasWorkspaceState";
import useCanvasChangeTracking from "./useCanvasChangeTracking";
import useCanvasModalHandlers from "./useCanvasModalHandlers";
import useCanvasRelationshipSync from "./useCanvasRelationshipSync";
import useCanvasTemplates from "./useCanvasTemplates";
import { shouldAcceptStrokePoint, simplifyStrokePoints } from "./strokeGeometry";
import { syncNodesVisibility } from "./canvasSerialization";


export const useCanvasWorkspaceController = ({
  canvasId,
  projectId,
  canvasName = "Untitled Canvas",
  characters = [],
  places = [],
  scenes = [],
  initialNodes = [],
  initialEdges = [],
  initialMeta = {},
  initialViewport = null,
  onSave,
  onOpenProfile,
  onNavigateToScene,
  onSaveCharacter,
}) => {
  const initialPagesResolved = useMemo(() => {
    if (Array.isArray(initialMeta?.pages) && initialMeta.pages.length > 0) {
      return initialMeta.pages;
    }
    return [
      {
        id: "page_main",
        name: "Page 1: Overview",
        viewport: initialViewport || { x: 0, y: 0, zoom: 1 },
        nodes: initialNodes || [],
        edges: initialEdges || [],
        strokes: initialMeta?.strokes || [],
      },
    ];
  }, [initialMeta, initialViewport, initialNodes, initialEdges]);

  const {
    reactFlowInstance,
    setReactFlowInstance,
    selectedEdgeStyle,
    setSelectedEdgeStyle,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    saveStatus,
    setSaveStatus,
    pages,
    setPages,
    activePageId,
    setActivePageId,
    activeTool,
    setActiveTool,
    canvasMode,
    setCanvasMode,
    toggleCanvasMode,
    layerSearchQuery,
    setLayerSearchQuery,
    addPage,
    removePage,
    renamePage,
    updatePageMeta,
    duplicatePage,
    editingEdge,
    setEditingEdge,
    edgeLabelInput,
    setEdgeLabelInput,
    edgeStyleInput,
    setEdgeStyleInput,
    edgeDashedInput,
    setEdgeDashedInput,
    edgeNoteInput,
    setEdgeNoteInput,
    scenePicker,
    setScenePicker,
    showResearchBrowser,
    setShowResearchBrowser,
    isPaletteCollapsed,
    setIsPaletteCollapsed,
    isEdgeColorChartVisible,
    setIsEdgeColorChartVisible,
    isMiniMapVisible,
    setIsMiniMapVisible,
    activeSidebarMenu,
    setActiveSidebarMenu,
    handleFitView,
    handleResetView,
    handleOpenResearchBrowser,
    togglePaletteCollapsed,
    toggleEdgeColorChartVisible,
    toggleMiniMapVisible,
  } = useCanvasWorkspaceState({
    initialPages: initialPagesResolved,
    initialActivePageId: initialMeta?.activePageId || "page_main",
  });

  // Sanitize initialNodes to ensure no orphaned parentId can cause ReactFlow StoreUpdater to crash
  const sanitizedInitialNodes = useMemo(() => {
    if (!Array.isArray(initialNodes)) return [];
    const validIds = new Set(initialNodes.map((n) => n?.id).filter(Boolean));
    return initialNodes.map((n) => {
      if (n?.parentId && !validIds.has(n.parentId)) {
        const { parentId, extent, ...rest } = n;
        return rest;
      }
      return n;
    });
  }, [initialNodes]);

  const [nodes, setNodes, onNodesChange] = useNodesState(sanitizedInitialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  // Drawing states
  const [currentTool, setCurrentToolState] = useState("pan");
  const [selectedDrawColor, setSelectedDrawColor] = useState("#ef4444");
  const [selectedDrawThickness, setSelectedDrawThickness] = useState(4);
  const [strokes, setStrokes] = useState(() => {
    try {
      if (Array.isArray(initialMeta?.strokes)) {
        return initialMeta.strokes;
      }
      if (Array.isArray(initialMeta?.meta?.strokes)) {
        return initialMeta.meta.strokes;
      }
      return [];
    } catch {
      return [];
    }
  });


  const isInitialLoadRef = useCanvasInitialLoadGuard();

  // Multi-Page Switching: Snapshots current page and restores target page state
  const switchPage = useCallback(
    (targetPageId) => {
      if (targetPageId === activePageId) return;

      const currentViewport = reactFlowInstance?.getViewport() || { x: 0, y: 0, zoom: 1 };
      
      // Save current page state
      setPages((prevPages) =>
        prevPages.map((p) =>
          p.id === activePageId
            ? {
                ...p,
                nodes,
                edges,
                strokes,
                viewport: currentViewport,
              }
            : p
        )
      );

      // Restore target page
      const target = pages.find((p) => p.id === targetPageId);
      if (target) {
        setNodes(target.nodes || []);
        setEdges(target.edges || []);
        setStrokes(target.strokes || []);
        setActivePageId(targetPageId);

        if (reactFlowInstance && target.viewport) {
          reactFlowInstance.setViewport(target.viewport);
        }
      }
    },
    [activePageId, reactFlowInstance, nodes, edges, strokes, pages, setNodes, setEdges, setActivePageId, setPages]
  );


  // Viewport restore effect
  useEffect(() => {
    if (reactFlowInstance && initialViewport) {
      try {
        const vp = typeof initialViewport === 'string' ? JSON.parse(initialViewport) : initialViewport;
        if (vp && typeof vp.x === 'number') {
          reactFlowInstance.setViewport({ x: vp.x, y: vp.y, zoom: vp.zoom || 1 });
        }
      } catch (e) {
        console.error("Failed to restore canvas viewport:", e);
      }
    }
  }, [reactFlowInstance, initialViewport]);


  const setCurrentTool = useCallback((tool) => {
    setCurrentToolState(tool);
    if (tool === "pencil") {
      setSelectedDrawThickness(3);
    } else if (tool === "highlighter") {
      setSelectedDrawThickness(20);
    }
  }, []);

  const drawingCanvasRef = useRef(null);
  const activePointsRef = useRef([]);
  const activeStrokeRef = useRef(null);
  const drawingRafRef = useRef(null);
  const isStrokeDirtyRef = useRef(false);

  const getCanvasCoords = useCallback((clientX, clientY) => {
    if (!reactFlowInstance) return { x: 0, y: 0 };
    return reactFlowInstance.screenToFlowPosition({ x: clientX, y: clientY });
  }, [reactFlowInstance]);

  const drawLiveStroke = useCallback(() => {
    const canvas = drawingCanvasRef.current;
    if (!canvas || !reactFlowInstance) return;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const points = activePointsRef.current;
    if (points.length < 2) return;

    ctx.save();
    const viewport = reactFlowInstance.getViewport();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.scale(dpr, dpr);
    ctx.translate(viewport.x, viewport.y);
    ctx.scale(viewport.zoom, viewport.zoom);

    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    
    if (points.length === 2) {
      ctx.lineTo(points[1].x, points[1].y);
    } else if (points.length > 2) {
      let i;
      for (i = 1; i < points.length - 2; i++) {
        const xc = (points[i].x + points[i + 1].x) / 2;
        const yc = (points[i].y + points[i + 1].y) / 2;
        ctx.quadraticCurveTo(points[i].x, points[i].y, xc, yc);
      }
      ctx.quadraticCurveTo(
        points[i].x,
        points[i].y,
        points[i + 1].x,
        points[i + 1].y
      );
    }

    ctx.strokeStyle = selectedDrawColor;
    ctx.lineWidth = selectedDrawThickness;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";

    if (currentTool === "highlighter") {
      ctx.globalAlpha = 0.5;
    } else {
      ctx.globalAlpha = 1.0;
    }

    ctx.stroke();
    ctx.restore();
  }, [reactFlowInstance, selectedDrawColor, selectedDrawThickness, currentTool]);

  const eraseStrokesAt = useCallback((clientX, clientY) => {
    const coords = getCanvasCoords(clientX, clientY);
    let changed = false;

    setStrokes((prevStrokes) => {
      const remaining = prevStrokes.filter((stroke) => {
        const threshold = stroke.thickness + 15;
        let points = [];
        try {
          points = typeof stroke.pathData === "string" ? JSON.parse(stroke.pathData) : stroke.pathData;
        } catch (e) {
          console.error("Failed to parse stroke:", e);
        }

        if (!points || points.length === 0) return true;

        const thresholdSq = threshold * threshold;
        const isNear = points.some((p) => {
          const dx = p.x - coords.x;
          const dy = p.y - coords.y;
          return dx * dx + dy * dy < thresholdSq;
        });
        if (isNear) {
          changed = true;
          return false;
        }
        return true;
      });

      if (changed) {
        setHasUnsavedChanges(true);
      }
      return changed ? remaining : prevStrokes;
    });
  }, [getCanvasCoords, setHasUnsavedChanges]);

  const handleDrawingPointerDown = useCallback((e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const canvas = drawingCanvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(rect.width * dpr) || canvas.height !== Math.round(rect.height * dpr)) {
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
      }
    }

    const coords = getCanvasCoords(e.clientX, e.clientY);

    if (currentTool === "eraser") {
      eraseStrokesAt(e.clientX, e.clientY);
      return;
    }

    if (currentTool === "pencil" || currentTool === "highlighter") {
      activePointsRef.current = [coords];
      isStrokeDirtyRef.current = true;
      activeStrokeRef.current = {
        id: `stroke_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        toolType: currentTool,
        color: selectedDrawColor,
        thickness: selectedDrawThickness,
      };

      const rafLoop = () => {
        if (isStrokeDirtyRef.current) {
          isStrokeDirtyRef.current = false;
          drawLiveStroke();
        }
        if (activeStrokeRef.current) {
          drawingRafRef.current = requestAnimationFrame(rafLoop);
        }
      };
      drawingRafRef.current = requestAnimationFrame(rafLoop);
    }
  }, [currentTool, selectedDrawColor, selectedDrawThickness, getCanvasCoords, drawLiveStroke, eraseStrokesAt]);

  const handleDrawingPointerMove = useCallback((e) => {
    if (currentTool === "eraser" && e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      eraseStrokesAt(e.clientX, e.clientY);
      return;
    }

    if (!activeStrokeRef.current) return;
    const coords = getCanvasCoords(e.clientX, e.clientY);
    const points = activePointsRef.current;
    const prevPoint = points[points.length - 1];
    const zoom = reactFlowInstance?.getViewport?.()?.zoom || 1;
    const minDist = 1.5 / Math.max(zoom, 0.25);
    if (shouldAcceptStrokePoint(prevPoint, coords, minDist * minDist)) {
      points.push(coords);
      isStrokeDirtyRef.current = true;
    }
  }, [currentTool, getCanvasCoords, eraseStrokesAt, reactFlowInstance]);

  const handleDrawingPointerUp = useCallback((e) => {
    if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (currentTool === "eraser") {
      return;
    }

    if (!activeStrokeRef.current) return;

    if (drawingRafRef.current !== null) {
      cancelAnimationFrame(drawingRafRef.current);
      drawingRafRef.current = null;
    }

    // Capture the final point at pointer up to avoid clip-offs!
    const coords = getCanvasCoords(e.clientX, e.clientY);
    const points = activePointsRef.current;
    const prevPoint = points[points.length - 1];
    const zoom = reactFlowInstance?.getViewport?.()?.zoom || 1;
    const minDist = 1.5 / Math.max(zoom, 0.25);
    if (shouldAcceptStrokePoint(prevPoint, coords, minDist * minDist)) {
      points.push(coords);
      isStrokeDirtyRef.current = true;
    }

    const canvas = drawingCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.setTransform(1, 0, 0, 1, 0, 0);
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    const completedStroke = {
      ...activeStrokeRef.current,
      pathData: JSON.stringify(simplifyStrokePoints(activePointsRef.current, 1.25)),
    };

    setStrokes((prev) => [...prev, completedStroke]);
    setHasUnsavedChanges(true);

    activeStrokeRef.current = null;
    activePointsRef.current = [];
    isStrokeDirtyRef.current = false;
  }, [currentTool, getCanvasCoords, setHasUnsavedChanges, reactFlowInstance]);

  const { handleUndo: flowUndo, handleRedo } = useCanvasHistory({
    nodes,
    edges,
    setNodes,
    setEdges,
  });

  const handleUndo = useCallback(() => {
    if (currentTool !== "pan" && strokes.length > 0) {
      setStrokes((prev) => prev.slice(0, -1));
      setHasUnsavedChanges(true);
    } else {
      flowUndo();
    }
  }, [currentTool, strokes, flowUndo, setHasUnsavedChanges]);

  const { updateNodeData, markAsChanged, onNodesChangeTracked, onEdgesChangeTracked } =
    useCanvasChangeTracking({
      setNodes,
      setHasUnsavedChanges,
      isInitialLoadRef,
      onNodesChange,
      onEdgesChange,
    });

  const { closeEdgeEditor, closeScenePicker, closeResearchBrowser, handleSceneSelect } =
    useCanvasModalHandlers({
      scenePicker,
      setScenePicker,
      setEditingEdge,
      setShowResearchBrowser,
    });

  useCanvasNodeSync({
    setNodes,
    characters,
    places,
    scenes,
    updateNodeData,
    onOpenProfile,
    onNavigateToScene,
    setScenePicker,
  });

  const { onConnect, onEdgeClick, updateEdge, deleteEdge } = useCanvasEdgeActions({
    selectedEdgeStyle,
    edgeStyles: EDGE_STYLES,
    setEdges,
    markAsChanged,
    editingEdge,
    edgeLabelInput,
    edgeStyleInput,
    edgeDashedInput,
    edgeNoteInput,
    setEditingEdge,
    setEdgeLabelInput,
    setEdgeStyleInput,
    setEdgeDashedInput,
    setEdgeNoteInput,
  });

  const {
    addTextNode,
    addSceneNode,
    addImageNode,
    addImageNodeFromResearch,
    addCharacterNode,
    addPlaceNode,
    addFrameNode,
    addTimelineNode,
    addMetricsRibbonNode,
    toggleNodeVisibility,
    toggleNodeLock,
    selectNode,
    groupSelectedNodes,
    ungroupSelectedNodes,
    reorderNodeZIndex,
    reorderLayer,
    autoReparentNodesOnDrop,
    cloneSceneNodesIntoTimeline,
    deleteSelectedNodes,
  } = useCanvasNodeActions({
    nodes,
    setNodes,
    setEdges,
    updateNodeData,
    markAsChanged,
    onOpenProfile,
    onNavigateToScene,
    setScenePicker,
    setShowResearchBrowser,
    characters,
  });

  const { handleSave } = useCanvasPersistence({
    canvasId,
    canvasName,
    projectId,
    nodes,
    edges,
    strokes,
    initialMeta,
    reactFlowInstance,
    onSave,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    saveStatus,
    setSaveStatus,
    isInitialLoadRef,
    pages,
    activePageId,
  });

  const {
    hasRelationshipChanges,
    handleExportRelationships,
  } = useCanvasRelationshipSync({
    nodes,
    edges,
    characters,
    onSaveCharacter,
  });

  useCanvasKeyboardShortcuts({
    deleteSelectedNodes,
    groupSelectedNodes,
    ungroupSelectedNodes,
    handleSave,
    handleUndo,
    handleRedo,
    editingEdge,
    clearEditingEdge: closeEdgeEditor,
    activeTool,
    setActiveTool,
    toggleCanvasMode,
  });

  const {
    allTemplates,
    saveAsTemplate,
    deleteCustomTemplate,
    applyTemplate,
  } = useCanvasTemplates({
    setNodes,
    setEdges,
    markAsChanged,
  });

  const [isInspectorOpen, setIsInspectorOpen] = useState(true);
  const toggleInspector = useCallback(() => {
    setIsInspectorOpen((prev) => !prev);
  }, []);

  const updateNodePosition = useCallback((nodeId, { position }) => {
    setNodes((prev) =>
      prev.map((n) => (n.id === nodeId ? { ...n, position } : n))
    );
    markAsChanged();
  }, [setNodes, markAsChanged]);

  const updateNodeAttributes = useCallback((nodeId, patch) => {
    setNodes((prev) =>
      ((next) => ("visible" in (patch || {}) ? syncNodesVisibility(next) : next))(
        prev.map((n) => (n.id === nodeId ? { ...n, ...patch } : n))
      )
    );
    markAsChanged();
  }, [setNodes, markAsChanged]);

  const selectedNode = useMemo(() => nodes.find((n) => n.selected) || null, [nodes]);
  const selectedEdge = useMemo(() => edges.find((e) => e.selected) || null, [edges]);
  const activePage = useMemo(
    () => pages.find((p) => p.id === activePageId) || pages[0],
    [pages, activePageId]
  );

  return {
    addCharacterNode,
    addImageNode,
    addImageNodeFromResearch,
    addPlaceNode,
    addSceneNode,
    addTextNode,
    addFrameNode,
    addTimelineNode,
    addMetricsRibbonNode,
    toggleNodeVisibility,
    toggleNodeLock,
    selectNode,
    groupSelectedNodes,
    ungroupSelectedNodes,
    reorderNodeZIndex,
    reorderLayer,
    autoReparentNodesOnDrop,
    cloneSceneNodesIntoTimeline,
    deleteSelectedNodes,
    pages,
    setPages,
    activePageId,
    setActivePageId,
    switchPage,
    addPage,
    removePage,
    renamePage,
    updatePageMeta,
    duplicatePage,
    activeTool,
    setActiveTool,
    canvasMode,
    setCanvasMode,
    toggleCanvasMode,
    closeEdgeEditor,
    closeResearchBrowser,
    closeScenePicker,
    deleteEdge,
    edgeDashedInput,
    edgeNoteInput,
    edgeLabelInput,
    edgeStyleInput,
    edges,
    editingEdge,
    handleFitView,
    handleOpenResearchBrowser,
    handleRedo,
    handleResetView,
    handleSave,
    handleSceneSelect,
    handleUndo,
    hasRelationshipChanges,
    handleExportRelationships,
    hasUnsavedChanges,
    isEdgeColorChartVisible,
    isMiniMapVisible,
    isPaletteCollapsed,
    nodes,
    onConnect,
    onEdgeClick,
    onEdgesChangeTracked,
    onNodesChangeTracked,
    saveStatus,
    scenePicker,
    selectedEdgeStyle,
    setEdgeDashedInput,
    setEdgeNoteInput,
    setEdgeLabelInput,
    setEdgeStyleInput,
    setReactFlowInstance,
    reactFlowInstance,
    setSelectedEdgeStyle,
    showResearchBrowser,
    toggleEdgeColorChartVisible,
    toggleMiniMapVisible,
    togglePaletteCollapsed,
    updateEdge,
    updateNodeData,
    updateNodePosition,
    updateNodeAttributes,
    selectedNode,
    selectedEdge,
    activePage,
    isInspectorOpen,
    setIsInspectorOpen,
    toggleInspector,
    templates: allTemplates,
    applyTemplate,
    saveAsTemplate,
    deleteCustomTemplate,
    activeSidebarMenu,
    setActiveSidebarMenu,
    currentTool,
    setCurrentTool,
    selectedDrawColor,
    setSelectedDrawColor,
    selectedDrawThickness,
    setSelectedDrawThickness,
    strokes,
    setStrokes,
    drawingCanvasRef,
    handleDrawingPointerDown,
    handleDrawingPointerMove,
    handleDrawingPointerUp,
  };
};



export default useCanvasWorkspaceController;
