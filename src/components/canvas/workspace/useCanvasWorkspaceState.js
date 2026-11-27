import { useCallback, useState } from "react";
import { createDefaultPage, createCanvasNodeId } from "./canvasSerialization";
import { useUIStore } from "../../../stores";

const useCanvasWorkspaceState = (initialProps = {}) => {
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [selectedEdgeStyle, setSelectedEdgeStyle] = useState("red");
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saveStatus, setSaveStatus] = useState("idle");

  // Multi-Page & Tools State
  const [pages, setPages] = useState(() => {
    if (Array.isArray(initialProps.initialPages) && initialProps.initialPages.length > 0) {
      return initialProps.initialPages;
    }
    return [createDefaultPage("page_main", "Page 1: Overview")];
  });

  const [activePageId, setActivePageId] = useState(() => {
    return initialProps.initialActivePageId || "page_main";
  });

  const [activeTool, setActiveTool] = useState("select");
  const canvasMode = useUIStore((state) => state.canvasMode);
  const setCanvasMode = useUIStore((state) => state.setCanvasMode);
  const toggleCanvasMode = useUIStore((state) => state.toggleCanvasMode);
  const [layerSearchQuery, setLayerSearchQuery] = useState("");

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
  const [activeSidebarMenu, setActiveSidebarMenu] = useState("layers"); // 'layers' | 'assets' | 'vault'

  // Page CRUD Operations
  const addPage = useCallback((customName) => {
    const pageIndex = pages.length + 1;
    const newPage = createDefaultPage(
      createCanvasNodeId("page"),
      customName || `Page ${pageIndex}`
    );
    setPages((prev) => [...prev, newPage]);
    setHasUnsavedChanges(true);
    return newPage;
  }, [pages.length]);

  const removePage = useCallback((pageId) => {
    setPages((prev) => {
      if (prev.length <= 1) return prev; // Don't delete the last remaining page
      const nextPages = prev.filter((p) => p.id !== pageId);
      if (activePageId === pageId) {
        setActivePageId(nextPages[0]?.id || "page_main");
      }
      return nextPages;
    });
    setHasUnsavedChanges(true);
  }, [activePageId]);

  const renamePage = useCallback((pageId, nextName) => {
    if (!nextName?.trim()) return;
    setPages((prev) =>
      prev.map((page) =>
        page.id === pageId ? { ...page, name: nextName.trim() } : page
      )
    );
    setHasUnsavedChanges(true);
  }, []);

  const updatePageMeta = useCallback((pageId, patch) => {
    if (!pageId || !patch) return;
    setPages((prev) =>
      prev.map((page) =>
        page.id === pageId ? { ...page, ...patch } : page
      )
    );
    setHasUnsavedChanges(true);
  }, []);

  const duplicatePage = useCallback((pageId) => {
    setPages((prev) => {
      const source = prev.find((p) => p.id === pageId);
      if (!source) return prev;
      const duplicated = {
        ...JSON.parse(JSON.stringify(source)),
        id: createCanvasNodeId("page"),
        name: `${source.name} (Copy)`,
      };
      return [...prev, duplicated];
    });
    setHasUnsavedChanges(true);
  }, []);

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
  };
};

export default useCanvasWorkspaceState;
