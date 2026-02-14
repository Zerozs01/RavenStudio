import React, { useState, useCallback, useRef, useEffect } from 'react';
import ReactFlow, {
  Controls,
  MiniMap,
  Background,
  useNodesState,
  useEdgesState,
  ConnectionLineType,
  Panel,
  MarkerType,
} from 'reactflow';
import 'reactflow/dist/style.css';

import CharacterNode from './CharacterNode';
import PlaceNode from './PlaceNode';
import TextNode from './TextNode';
import SceneNode from './SceneNode';
import ImageNode from './ImageNode';

import ResearchBrowserModal from '../ResearchBrowserModal';
import CanvasEntityPalette from './workspace/CanvasEntityPalette';
import CanvasTopToolbar from './workspace/CanvasTopToolbar';
import CanvasViewControls from './workspace/CanvasViewControls';
import EdgeEditorModal from './workspace/EdgeEditorModal';
import ScenePickerModal from './workspace/ScenePickerModal';
import { EDGE_STYLES, RELATIONSHIP_PRESETS, getMiniMapNodeColor } from './workspace/canvasConstants';
import useCanvasHistory from './workspace/useCanvasHistory';
import useCanvasNodeActions from './workspace/useCanvasNodeActions';
import useCanvasPersistence from './workspace/useCanvasPersistence';
import useCanvasEdgeActions from './workspace/useCanvasEdgeActions';
import useCanvasNodeSync from './workspace/useCanvasNodeSync';

// Define node types
const nodeTypes = {
  characterNode: CharacterNode,
  placeNode: PlaceNode,
  textNode: TextNode,
  sceneNode: SceneNode,
  imageNode: ImageNode,
};

// Default edge options
const defaultEdgeOptions = {
  type: 'smoothstep',
  animated: false,
  style: { stroke: '#ef4444', strokeWidth: 2 },
  markerEnd: {
    type: MarkerType.ArrowClosed,
    color: '#ef4444',
  },
};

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
  const [reactFlowInstance, setReactFlowInstance] = useState(null);
  const [selectedEdgeStyle, setSelectedEdgeStyle] = useState('red');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  
  // Save status for animation feedback
  const [saveStatus, setSaveStatus] = useState('idle'); // 'idle' | 'saving' | 'saved'
  
  // Edge editing state
  const [editingEdge, setEditingEdge] = useState(null); // { edge, x, y }
  const [edgeLabelInput, setEdgeLabelInput] = useState('');
  const [edgeStyleInput, setEdgeStyleInput] = useState('red');
  const [edgeDashedInput, setEdgeDashedInput] = useState(false);
  
  // Scene picker state
  const [scenePicker, setScenePicker] = useState(null); // { nodeId, onSelect }
  
  // Research Browser Modal state
  const [showResearchBrowser, setShowResearchBrowser] = useState(false);

  // Track if this is the initial load (to prevent marking as changed on load)
  const isInitialLoadRef = useRef(true);
  useEffect(() => {
    // After initial load, set to false
    const timer = setTimeout(() => {
      isInitialLoadRef.current = false;
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const { handleUndo, handleRedo } = useCanvasHistory({
    nodes,
    edges,
    setNodes,
    setEdges,
  });

  // === GLOBAL UPDATE FUNCTIONS ===
  const updateNodeData = useCallback((nodeId, newData) => {
    setNodes((nds) => 
      nds.map((node) => 
        node.id === nodeId ? { ...node, data: { ...node.data, ...newData } } : node
      )
    );
    // Mark as changed for autosave (but only after initial load)
    if (!isInitialLoadRef.current) {
      setHasUnsavedChanges(true);
    }
  }, [setNodes]);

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

  // Mark changes only for user actions (not sync/initial load)
  const markAsChanged = useCallback(() => {
    if (!isInitialLoadRef.current) {
      setHasUnsavedChanges(true);
    }
  }, []);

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

  const handleFitView = useCallback(() => {
    if (reactFlowInstance) reactFlowInstance.fitView({ padding: 0.2 });
  }, [reactFlowInstance]);

  const handleResetView = useCallback(() => {
    if (reactFlowInstance) reactFlowInstance.setViewport({ x: 0, y: 0, zoom: 1 });
  }, [reactFlowInstance]);

  const handleOpenResearchBrowser = useCallback(() => {
    setShowResearchBrowser(true);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      // Delete selected nodes
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!editingEdge) deleteSelectedNodes();
      }
      // Save
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      // Undo (Ctrl+Z)
      if (e.ctrlKey && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
      }
      // Redo (Ctrl+Y or Ctrl+Shift+Z)
      if ((e.ctrlKey && e.key === 'y') || (e.ctrlKey && e.shiftKey && e.key === 'z')) {
        e.preventDefault();
        handleRedo();
      }
      // Escape
      if (e.key === 'Escape') {
        setEditingEdge(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [deleteSelectedNodes, handleSave, editingEdge, handleUndo, handleRedo]);

  return (
    <div className="w-full h-full flex bg-[#0a0a0a]">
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
      />

      <div className="flex-1 relative" ref={reactFlowWrapper}>
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onEdgeClick={onEdgeClick}
          onInit={setReactFlowInstance}
          nodeTypes={nodeTypes}
          defaultEdgeOptions={defaultEdgeOptions}
          connectionLineType={ConnectionLineType.SmoothStep}
          connectionLineStyle={{ stroke: EDGE_STYLES[selectedEdgeStyle].stroke, strokeWidth: 2 }}
          fitView
          snapToGrid
          snapGrid={[15, 15]}
          className="bg-[#0a0a0a]"
        >
          <Panel position="top-right" className="flex gap-2">
            <CanvasTopToolbar
              onUndo={handleUndo}
              onRedo={handleRedo}
              onSave={handleSave}
              onClose={onClose}
              saveStatus={saveStatus}
              hasUnsavedChanges={hasUnsavedChanges}
            />
          </Panel>

          <Panel position="bottom-right">
            <CanvasViewControls onFitView={handleFitView} onResetView={handleResetView} />
          </Panel>

          <Background variant="dots" gap={20} size={1} color="#1a1a1a" />
          
          <MiniMap 
            nodeStrokeColor="#333"
            nodeColor={getMiniMapNodeColor}
            nodeBorderRadius={4}
            maskColor="rgba(0, 0, 0, 0.8)"
            className="!bg-[#0d0d0d] !border !border-white/10 !rounded-xl"
          />
          
          <Controls 
            className="!bg-[#0d0d0d] !border !border-white/10 !rounded-xl !shadow-xl"
            showZoom={true}
            showFitView={false}
            showInteractive={false}
          />
        </ReactFlow>

        <EdgeEditorModal
          editingEdge={editingEdge}
          onClose={() => setEditingEdge(null)}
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
        />

        <ScenePickerModal
          scenePicker={scenePicker}
          scenes={scenes}
          onClose={() => setScenePicker(null)}
          onSelectScene={(project, chapter, scene) => {
            const scenePath = `${project.projectTitle} > ${chapter.title} > ${scene.title}`;
            scenePicker.onSelect(project.projectId, chapter.chapterIdx, scene.sceneIdx, scenePath);
            setScenePicker(null);
          }}
        />
      </div>
      
      <ResearchBrowserModal
        isOpen={showResearchBrowser}
        onClose={() => setShowResearchBrowser(false)}
        onSelectImage={addImageNodeFromResearch}
      />
    </div>
  );
};

export default CanvasWorkspace;

