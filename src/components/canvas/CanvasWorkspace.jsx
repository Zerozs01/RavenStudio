import React, { useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import { useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import '@reactflow/node-resizer/dist/style.css';

import CanvasEntityPalette from './workspace/CanvasEntityPalette';
import CanvasFlowSurface from './workspace/CanvasFlowSurface';
import CanvasWorkspaceModals from './workspace/CanvasWorkspaceModals';
import { EDGE_STYLES, RELATIONSHIP_PRESETS } from './workspace/canvasConstants';
import useCanvasHistory from './workspace/useCanvasHistory';
import useCanvasNodeActions from './workspace/useCanvasNodeActions';
import useCanvasPersistence from './workspace/useCanvasPersistence';
import useCanvasEdgeActions from './workspace/useCanvasEdgeActions';
import useCanvasNodeSync from './workspace/useCanvasNodeSync';
import useCanvasInitialLoadGuard from './workspace/useCanvasInitialLoadGuard';
import useCanvasKeyboardShortcuts from './workspace/useCanvasKeyboardShortcuts';
import useCanvasWorkspaceState from './workspace/useCanvasWorkspaceState';
import useCanvasChangeTracking from './workspace/useCanvasChangeTracking';
import useCanvasModalHandlers from './workspace/useCanvasModalHandlers';

const CanvasWorkspace = ({ 
  canvasId, 
  projectId,
  canvasName = 'Untitled Canvas',
  characters = [], 
  places = [],
  scenes = [],           // Available scenes from project (for SceneNode linking)
  initialNodes = [],
  initialEdges = [],
  onSave,
  onClose,
  onCreateCharacter,     // Callback to create new character
  onCreatePlace,         // Callback to create new place
  onOpenProfile,         // Callback to open full profile modal (refId, type: 'character'|'place')
  onNavigateToScene,     // Callback to navigate to editor (docId, chapterIdx, sceneIdx)
}) => {
  const reactFlowWrapper = useRef(null);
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

  // Track if this is the initial load (to prevent marking as changed on load)
  const isInitialLoadRef = useCanvasInitialLoadGuard();

  const { handleUndo, handleRedo } = useCanvasHistory({
    nodes,
    edges,
    setNodes,
    setEdges,
  });

  const { updateNodeData, markAsChanged, onNodesChangeTracked, onEdgesChangeTracked } = useCanvasChangeTracking({
    setNodes,
    setHasUnsavedChanges,
    isInitialLoadRef,
    onNodesChange,
    onEdgesChange,
  });
  const {
    closeEdgeEditor,
    closeScenePicker,
    closeResearchBrowser,
    handleSceneSelect,
  } = useCanvasModalHandlers({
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

  return (
    <div className="w-full h-full flex bg-[#0a0a0a]">
      {!isPaletteCollapsed && (
        <CanvasEntityPalette
          addTextNode={addTextNode}
          addSceneNode={addSceneNode}
          addImageNode={addImageNode}
          onOpenResearchBrowser={handleOpenResearchBrowser}
          onCreateCharacter={onCreateCharacter}
          onCreatePlace={onCreatePlace}
          characters={characters}
          places={places}
          addCharacterNode={addCharacterNode}
          addPlaceNode={addPlaceNode}
          selectedEdgeStyle={selectedEdgeStyle}
          onSelectEdgeStyle={setSelectedEdgeStyle}
          edgeStyles={EDGE_STYLES}
          onTogglePalette={togglePaletteCollapsed}
          isEdgeColorChartVisible={isEdgeColorChartVisible}
          onToggleEdgeColorChart={toggleEdgeColorChartVisible}
        />
      )}

      <div className="flex-1 relative" ref={reactFlowWrapper}>
        {isPaletteCollapsed && (
          <button
            onClick={togglePaletteCollapsed}
            className="absolute left-3 top-3 z-40 p-2 rounded-xl bg-[#0d0d0d]/90 border border-white/10 text-gray-300 hover:text-white hover:bg-[#151515] transition-colors shadow-lg"
            title="แสดง Entity Palette"
            aria-label="Show entity palette"
          >
            <ChevronRight size={16} />
          </button>
        )}

        <CanvasFlowSurface
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChangeTracked}
          onEdgesChange={onEdgesChangeTracked}
          onConnect={onConnect}
          onEdgeClick={onEdgeClick}
          onInit={setReactFlowInstance}
          selectedEdgeStyle={selectedEdgeStyle}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSave={handleSave}
          onClose={onClose}
          saveStatus={saveStatus}
          hasUnsavedChanges={hasUnsavedChanges}
          onFitView={handleFitView}
          onResetView={handleResetView}
          onToggleMiniMap={toggleMiniMapVisible}
          isMiniMapVisible={isMiniMapVisible}
        />

        <CanvasWorkspaceModals
          editingEdge={editingEdge}
          onCloseEdgeEditor={closeEdgeEditor}
          edgeLabelInput={edgeLabelInput}
          setEdgeLabelInput={setEdgeLabelInput}
          edgeStyleInput={edgeStyleInput}
          setEdgeStyleInput={setEdgeStyleInput}
          edgeDashedInput={edgeDashedInput}
          setEdgeDashedInput={setEdgeDashedInput}
          onDeleteEdge={deleteEdge}
          onApplyEdge={updateEdge}
          edgeStyles={EDGE_STYLES}
          relationshipPresets={RELATIONSHIP_PRESETS}
          scenePicker={scenePicker}
          scenes={scenes}
          onCloseScenePicker={closeScenePicker}
          onSelectScene={handleSceneSelect}
          showResearchBrowser={showResearchBrowser}
          onCloseResearchBrowser={closeResearchBrowser}
          onSelectResearchImage={addImageNodeFromResearch}
        />
      </div>
    </div>
  );
};

export default CanvasWorkspace;

