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
    isEdgeColorChartVisible,
    handleFitView,
    handleResetView,
    handleOpenResearchBrowser,
    togglePaletteCollapsed,
    toggleEdgeColorChartVisible,
    isMiniMapVisible,
    toggleMiniMapVisible,
    activeSidebarMenu,
    setActiveSidebarMenu,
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
    handleExportRelationships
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
  };
};

export default useCanvasWorkspaceController;
