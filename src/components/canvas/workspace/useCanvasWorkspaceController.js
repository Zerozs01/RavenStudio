import { useEffect, useState, useCallback, useRef } from "react";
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
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  const {
    reactFlowInstance,
    setReactFlowInstance,
    selectedEdgeStyle,
    setSelectedEdgeStyle,
    hasUnsavedChanges,
    setHasUnsavedChanges,
    saveStatus,
    setSaveStatus,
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
  } = useCanvasWorkspaceState();

  const isInitialLoadRef = useCanvasInitialLoadGuard();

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

  const getCanvasCoords = useCallback((clientX, clientY) => {
    if (!reactFlowInstance) return { x: 0, y: 0 };
    return reactFlowInstance.screenToFlowPosition({ x: clientX, y: clientY });
  }, [reactFlowInstance]);

  const drawLiveStroke = useCallback(() => {
    const canvas = drawingCanvasRef.current;
    if (!canvas || !reactFlowInstance) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const points = activePointsRef.current;
    if (points.length < 2) return;

    ctx.save();
    const viewport = reactFlowInstance.getViewport();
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

        const isNear = points.some(p => Math.hypot(p.x - coords.x, p.y - coords.y) < threshold);
        if (isNear) {
          changed = true;
          return false;
        }
        return true;
      });

      if (changed) {
        setHasUnsavedChanges(true);
      }
      return remaining;
    });
  }, [getCanvasCoords, setHasUnsavedChanges]);

  const handleDrawingPointerDown = useCallback((e) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);

    const canvas = drawingCanvasRef.current;
    if (canvas) {
      const rect = canvas.getBoundingClientRect();
      if (canvas.width !== Math.round(rect.width) || canvas.height !== Math.round(rect.height)) {
        canvas.width = Math.round(rect.width);
        canvas.height = Math.round(rect.height);
      }
    }

    const coords = getCanvasCoords(e.clientX, e.clientY);

    if (currentTool === "eraser") {
      eraseStrokesAt(e.clientX, e.clientY);
      return;
    }

    if (currentTool === "pencil" || currentTool === "highlighter") {
      activePointsRef.current = [coords];
      activeStrokeRef.current = {
        id: `stroke_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        toolType: currentTool,
        color: selectedDrawColor,
        thickness: selectedDrawThickness,
      };

      const rafLoop = () => {
        drawLiveStroke();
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
    activePointsRef.current.push(coords);
  }, [currentTool, getCanvasCoords, eraseStrokesAt]);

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
    activePointsRef.current.push(coords);

    const canvas = drawingCanvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }

    const completedStroke = {
      ...activeStrokeRef.current,
      pathData: JSON.stringify(activePointsRef.current),
    };

    setStrokes((prev) => [...prev, completedStroke]);
    setHasUnsavedChanges(true);

    activeStrokeRef.current = null;
    activePointsRef.current = [];
  }, [currentTool, getCanvasCoords, setHasUnsavedChanges]);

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
    handleSave,
    handleUndo,
    handleRedo,
    editingEdge,
    clearEditingEdge: closeEdgeEditor,
  });

  return {
    addCharacterNode,
    addImageNode,
    addImageNodeFromResearch,
    addPlaceNode,
    addSceneNode,
    addTextNode,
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
