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

export const useCanvasWorkspaceController = ({
  canvasId,
  projectId,
  canvasName = "Untitled Canvas",
  characters = [],
  places = [],
  scenes = [],
  initialNodes = [],
  initialEdges = [],
  onSave,
  onOpenProfile,
  onNavigateToScene,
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
    scenePicker,
    setScenePicker,
    showResearchBrowser,
    setShowResearchBrowser,
    isPaletteCollapsed,
    isEdgeColorChartVisible,
    handleFitView,
    handleResetView,
    handleOpenResearchBrowser,
    togglePaletteCollapsed,
    toggleEdgeColorChartVisible,
    isMiniMapVisible,
    toggleMiniMapVisible,
  } = useCanvasWorkspaceState();

  const isInitialLoadRef = useCanvasInitialLoadGuard();

  const { handleUndo, handleRedo } = useCanvasHistory({
    nodes,
    edges,
    setNodes,
    setEdges,
  });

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
    setEditingEdge,
    setEdgeLabelInput,
    setEdgeStyleInput,
    setEdgeDashedInput,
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
    setNodes,
    setEdges,
    updateNodeData,
    markAsChanged,
    onOpenProfile,
    onNavigateToScene,
    setScenePicker,
    setShowResearchBrowser,
  });

  const { handleSave } = useCanvasPersistence({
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
    setEdgeLabelInput,
    setEdgeStyleInput,
    setReactFlowInstance,
    setSelectedEdgeStyle,
    showResearchBrowser,
    toggleEdgeColorChartVisible,
    toggleMiniMapVisible,
    togglePaletteCollapsed,
    updateEdge,
  };
};

export default useCanvasWorkspaceController;
