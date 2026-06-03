import { useCallback, useState } from "react";

const useCanvasWorkspaceState = () => {
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [selectedEdgeStyle, setSelectedEdgeStyle] = useState("red");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState("idle");

  const [editingEdge, setEditingEdge] = useState(null);
  const [edgeLabelInput, setEdgeLabelInput] = useState("");
  const [edgeStyleInput, setEdgeStyleInput] = useState("red");
  const [edgeDashedInput, setEdgeDashedInput] = useState(false);
  const [edgeNoteInput, setEdgeNoteInput] = useState("");

  const [scenePicker, setScenePicker] = useState(null);
  const [showResearchBrowser, setShowResearchBrowser] = useState(false);
  const [isPaletteCollapsed, setIsPaletteCollapsed] = useState(false);
  const [isEdgeColorChartVisible, setIsEdgeColorChartVisible] = useState(true);
  const [isMiniMapVisible, setIsMiniMapVisible] = useState(false);
  const [activeSidebarMenu, setActiveSidebarMenu] = useState('tools');

  const handleFitView = useCallback(() => {
    if (reactFlowInstance) {
      reactFlowInstance.fitView({ padding: 0.2 });
    }
  }, [reactFlowInstance]);

  const handleResetView = useCallback(() => {
    if (reactFlowInstance) {
      reactFlowInstance.setViewport({ x: 0, y: 0, zoom: 1 });
    }
  }, [reactFlowInstance]);

  const handleOpenResearchBrowser = useCallback(() => {
    setShowResearchBrowser(true);
  }, []);

  const togglePaletteCollapsed = useCallback(() => {
    setIsPaletteCollapsed((current) => !current);
  }, []);

  const toggleEdgeColorChartVisible = useCallback(() => {
    setIsEdgeColorChartVisible((current) => !current);
  }, []);

  const toggleMiniMapVisible = useCallback(() => {
    setIsMiniMapVisible((current) => !current);
  }, []);

  return {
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
  };
};

export default useCanvasWorkspaceState;
