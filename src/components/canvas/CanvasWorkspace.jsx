import React, { useRef } from 'react';
import { ChevronRight } from 'lucide-react';
import 'reactflow/dist/style.css';
import '@reactflow/node-resizer/dist/style.css';

import CanvasEntityPalette from './workspace/CanvasEntityPalette';
import CanvasFlowSurface from './workspace/CanvasFlowSurface';
import CanvasWorkspaceModals from './workspace/CanvasWorkspaceModals';
import { EDGE_STYLES, RELATIONSHIP_PRESETS } from './workspace/canvasConstants';
import useCanvasWorkspaceController from './workspace/useCanvasWorkspaceController';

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
  onSaveCharacter,       // Callback to save character (required for relationship sync)
}) => {
  const reactFlowWrapper = useRef(null);
  const {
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
    setSelectedEdgeStyle,
    showResearchBrowser,
    togglePaletteCollapsed,
    toggleEdgeColorChartVisible,
    toggleMiniMapVisible,
    updateEdge,
  } = useCanvasWorkspaceController({
    canvasId,
    projectId,
    canvasName,
    characters,
    places,
    scenes,
    initialNodes,
    initialEdges,
    onSave,
    onOpenProfile,
    onNavigateToScene,
    onSaveCharacter,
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
          hasRelationshipChanges={hasRelationshipChanges}
          onExportRelationships={handleExportRelationships}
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
          edgeNoteInput={edgeNoteInput}
          setEdgeNoteInput={setEdgeNoteInput}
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

