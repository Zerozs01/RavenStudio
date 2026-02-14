import React, { useState, useCallback, useRef, useEffect } from 'react';
import ReactFlow, {
  Controls,
  MiniMap,
  Background,
  useNodesState,
  useEdgesState,
  addEdge,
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
import { debugLog } from '../../utils/debug';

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


  // === UNDO/REDO SYSTEM ===
  const undoStackRef = useRef([]);
  const redoStackRef = useRef([]);
  const isUndoRedoActionRef = useRef(false);
  const MAX_HISTORY = 50;

  // Track if this is the initial load (to prevent marking as changed on load)
  const isInitialLoadRef = useRef(true);
  useEffect(() => {
    // After initial load, set to false
    const timer = setTimeout(() => {
      isInitialLoadRef.current = false;
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  // Save state to undo stack (debounced to avoid too many saves)
  const saveToHistory = useCallback(() => {
    if (isUndoRedoActionRef.current) {
      isUndoRedoActionRef.current = false;
      return;
    }
    
    // Don't save if nodes/edges are empty (initial load)
    if (nodes.length === 0 && edges.length === 0) return;

    const snapshot = {
      nodes: JSON.parse(JSON.stringify(nodes.map(n => ({...n, data: {...n.data, updateNodeData: undefined, onOpenProfile: undefined, onNavigateToScene: undefined, onOpenScenePicker: undefined}})))),
      edges: JSON.parse(JSON.stringify(edges)),
    };
    
    undoStackRef.current.push(snapshot);
    if (undoStackRef.current.length > MAX_HISTORY) {
      undoStackRef.current.shift();
    }
    // Clear redo stack when new action is made
    redoStackRef.current = [];
  }, [nodes, edges]);

  // Debounced history save
  useEffect(() => {
    const timer = setTimeout(() => {
      saveToHistory();
    }, 500);
    return () => clearTimeout(timer);
  }, [nodes, edges]);

  // Undo action
  const handleUndo = useCallback(() => {
    if (undoStackRef.current.length <= 1) return; // Keep at least 1 state
    
    const currentState = undoStackRef.current.pop();
    redoStackRef.current.push(currentState);
    
    const previousState = undoStackRef.current[undoStackRef.current.length - 1];
    if (previousState) {
      isUndoRedoActionRef.current = true;
      setNodes(previousState.nodes);
      setEdges(previousState.edges);
    }
  }, [setNodes, setEdges]);

  // Redo action
  const handleRedo = useCallback(() => {
    if (redoStackRef.current.length === 0) return;
    
    const nextState = redoStackRef.current.pop();
    if (nextState) {
      undoStackRef.current.push(nextState);
      isUndoRedoActionRef.current = true;
      setNodes(nextState.nodes);
      setEdges(nextState.edges);
    }
  }, [setNodes, setEdges]);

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

  // Flatten scenes for efficient lookup
  const sceneMap = React.useMemo(() => {
    const map = new Map();
    scenes.forEach(project => {
      project.chapters?.forEach(chapter => {
        chapter.scenes?.forEach(scene => {
          if (scene.id) {
            map.set(scene.id, { ...scene, projectTitle: project.projectTitle });
          }
        });
      });
    });
    return map;
  }, [scenes]);

  // Re-inject callback functions into nodes after loading
  // Also sync with live database data (Real-time Update)
  useEffect(() => {
    setNodes((nds) => nds.map((node) => {
      let updatedData = { ...node.data, updateNodeData, onOpenProfile };
      
      // 1. Sync Character Node
      if (node.type === 'characterNode' && node.data.refId) {
        const liveChar = characters.find(c => c.id === node.data.refId);
        if (liveChar) {
          updatedData = {
            ...updatedData,
            label: liveChar.name,
            avatar: liveChar.avatar,
            role: liveChar.role,
            isOrphan: false
          };
        } else {
          // ORPHAN DETECTED: Mark as missing but keep minimal info
          updatedData = {
            ...updatedData,
            label: updatedData.label.includes('(Deleted)') ? updatedData.label : `${updatedData.label} (Deleted)`,
            isOrphan: true,
            status: 'unknown'
          };
        }
      }
      
      // 2. Sync Place Node
      if (node.type === 'placeNode' && node.data.refId) {
        const livePlace = places.find(p => p.id === node.data.refId);
        if (livePlace) {
          updatedData = {
            ...updatedData,
            label: livePlace.name,
            cover: livePlace.cover,
            type: livePlace.type,
            isOrphan: false
          };
        } else {
          // ORPHAN DETECTED
          updatedData = {
            ...updatedData,
            label: updatedData.label.includes('(Deleted)') ? updatedData.label : `${updatedData.label} (Deleted)`,
            isOrphan: true,
            type: 'Unknown'
          };
        }
      }
      
      // 3. Sync Scene Node (Fixing "Illusion of Sync")
      if (node.type === 'sceneNode') {
        // Setup callbacks
        updatedData = {
          ...updatedData,
          onNavigateToScene,
          onOpenScenePicker: (nodeId, onSelectCallback) => {
            setScenePicker({ nodeId, onSelect: onSelectCallback });
          },
        };

        if (node.data.refId) {
            const liveScene = sceneMap.get(node.data.refId);
            if (liveScene) {
                updatedData = {
                    ...updatedData,
                    title: liveScene.title,
                    status: liveScene.status,
                    isOrphan: false,
                    // Optionally sync summary if available in liveScene
                };
            } else {
                // ORPHAN SCENE
                updatedData = {
                    ...updatedData,
                    title: updatedData.title.includes('(Deleted)') ? updatedData.title : `${updatedData.title} (Deleted)`,
                    status: 'unknown',
                    isOrphan: true
                };
            }
        }
      }
      
      return { ...node, data: updatedData };
    }));
  }, [characters, places, sceneMap, onOpenProfile, onNavigateToScene]); 

  // Mark changes only for user actions (not sync/initial load)
  const markAsChanged = useCallback(() => {
    if (!isInitialLoadRef.current) {
      setHasUnsavedChanges(true);
    }
  }, []);

  // Handle new connections
  const onConnect = useCallback(
    (params) => {
      const style = EDGE_STYLES[selectedEdgeStyle];
      const newEdge = {
        ...params,
        type: 'smoothstep',
        animated: false,
        style: { 
          stroke: style.stroke, 
          strokeWidth: 2,
          strokeDasharray: style.dashed ? '5 5' : undefined
        },
        markerEnd: {
          type: MarkerType.ArrowClosed,
          color: style.stroke,
        },
        label: '',
        labelStyle: { fill: '#fff', fontWeight: 700, fontSize: 10 },
        labelBgStyle: { fill: '#1a1a1a', fillOpacity: 0.9 },
        labelBgPadding: [4, 4],
        labelBgBorderRadius: 4,
        data: { colorKey: selectedEdgeStyle, dashed: false }
      };
      setEdges((eds) => addEdge(newEdge, eds));
      markAsChanged();
    },
    [setEdges, selectedEdgeStyle, markAsChanged]
  );

  // Handle edge click - open editor
  const onEdgeClick = useCallback((event, edge) => {
    event.stopPropagation();
    const colorKey = edge.data?.colorKey || 'red';
    setEditingEdge({ edge, x: event.clientX, y: event.clientY });
    setEdgeLabelInput(edge.label || '');
    setEdgeStyleInput(colorKey);
    setEdgeDashedInput(edge.data?.dashed || false);
  }, []);

  // Update edge with new style/label
  const updateEdge = useCallback(() => {
    if (!editingEdge) return;
    
    const style = EDGE_STYLES[edgeStyleInput];
    setEdges((eds) => eds.map((e) => {
      if (e.id === editingEdge.edge.id) {
        return {
          ...e,
          label: edgeLabelInput,
          style: {
            ...e.style,
            stroke: style.stroke,
            strokeDasharray: edgeDashedInput ? '5 5' : undefined
          },
          markerEnd: {
            type: MarkerType.ArrowClosed,
            color: style.stroke,
          },
          data: { colorKey: edgeStyleInput, dashed: edgeDashedInput }
        };
      }
      return e;
    }));
    setEditingEdge(null);
    markAsChanged();
  }, [editingEdge, edgeLabelInput, edgeStyleInput, edgeDashedInput, setEdges, markAsChanged]);

  // Delete edge
  const deleteEdge = useCallback(() => {
    if (!editingEdge) return;
    setEdges((eds) => eds.filter((e) => e.id !== editingEdge.edge.id));
    setEditingEdge(null);
    markAsChanged();
  }, [editingEdge, setEdges, markAsChanged]);

  // Generate unique ID
  const generateId = () => `node_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  // Add new node functions
  const addTextNode = useCallback(() => {
    const newNode = {
      id: generateId(),
      type: 'textNode',
      position: { x: 250, y: 250 },
      data: { text: '', color: '#fbbf24', updateNodeData },
    };
    setNodes((nds) => [...nds, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const addSceneNode = useCallback(() => {
    const newNode = {
      id: generateId(),
      type: 'sceneNode',
      position: { x: 300, y: 200 },
      data: { 
        title: 'New Scene',
        summary: '',
        status: 'draft',
        number: nodes.filter(n => n.type === 'sceneNode').length + 1,
        updateNodeData,
        onNavigateToScene,
        onOpenScenePicker: (nodeId, onSelectCallback) => {
          setScenePicker({ nodeId, onSelect: onSelectCallback });
        },
      },
    };
    setNodes((nds) => [...nds, newNode]);
    markAsChanged();
  }, [setNodes, nodes, updateNodeData, onNavigateToScene, markAsChanged]);

  const addImageNode = useCallback(() => {
    const newNode = {
      id: generateId(),
      type: 'imageNode',
      position: { x: 200, y: 200 },
      data: { src: '', label: '', updateNodeData },
    };
    setNodes((nds) => [...nds, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  // Add ImageNode from Research Browser
  const addImageNodeFromResearch = useCallback((imageSrc, imageName) => {
    // Create image to get natural dimensions
    const img = new window.Image();
    img.onload = () => {
      const maxInitialSize = 300;
      const scale = Math.min(1, maxInitialSize / Math.max(img.naturalWidth, img.naturalHeight));
      
      const newNode = {
        id: generateId(),
        type: 'imageNode',
        position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
        data: { 
          src: imageSrc, 
          label: imageName || '', 
          width: Math.round(img.naturalWidth * scale),
          height: Math.round(img.naturalHeight * scale),
          originalWidth: img.naturalWidth,
          originalHeight: img.naturalHeight,
          updateNodeData 
        },
      };
      setNodes((nds) => [...nds, newNode]);
      markAsChanged();
    };
    img.onerror = () => {
      // If image fails to load, still create node with default size
      const newNode = {
        id: generateId(),
        type: 'imageNode',
        position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
        data: { src: imageSrc, label: imageName || '', updateNodeData },
      };
      setNodes((nds) => [...nds, newNode]);
      markAsChanged();
    };
    img.src = imageSrc;
    
    // Close the modal
    setShowResearchBrowser(false);
  }, [setNodes, updateNodeData, markAsChanged]);

  const addCharacterNode = useCallback((character) => {
    const newNode = {
      id: generateId(),
      type: 'characterNode',
      position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
      data: { 
        refId: character.id,
        label: character.name,
        avatar: character.avatar,
        role: character.role,
        status: 'alive',
        updateNodeData,
      },
    };
    setNodes((nds) => [...nds, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const addPlaceNode = useCallback((place) => {
    const newNode = {
      id: generateId(),
      type: 'placeNode',
      position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
      data: { 
        refId: place.id,
        label: place.name,
        cover: place.cover,
        type: place.type || 'Public',
        updateNodeData,
      },
    };
    setNodes((nds) => [...nds, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  // Delete selected nodes
  const deleteSelectedNodes = useCallback(() => {
    setNodes((nds) => nds.filter((node) => !node.selected));
    setEdges((eds) => eds.filter((edge) => !edge.selected));
    markAsChanged();
  }, [setNodes, setEdges, markAsChanged]);

  // Save canvas with animation feedback
  const handleSave = useCallback(async () => {
    if (!reactFlowInstance) return;
    
    // Show saving status
    setSaveStatus('saving');
    
    const canvasData = {
      id: canvasId || generateId(),
      name: canvasName,
      projectId,
      nodes: nodes.map(n => ({
        ...n,
        data: {
          ...n.data,
          // Remove all callback functions (they can't be serialized)
          updateNodeData: undefined,
          onTextChange: undefined,
          onColorChange: undefined,
          onImageChange: undefined,
          onOpenProfile: undefined,
          onNavigateToScene: undefined,
          onOpenScenePicker: undefined,
        }
      })),
      edges,
      viewport: reactFlowInstance.getViewport(),
      updatedAt: new Date().toISOString(),
    };

    if (onSave) {
      await onSave(canvasData);
      setHasUnsavedChanges(false);
      
      // Show saved animation
      setSaveStatus('saved');
      setTimeout(() => setSaveStatus('idle'), 2000);
    }
  }, [nodes, edges, reactFlowInstance, canvasId, canvasName, projectId, onSave]);

  // === AUTOSAVE SYSTEM (every 2 seconds when changes exist) ===
  useEffect(() => {
    // Don't autosave if: no changes, no instance, already saving, or initial load
    if (!hasUnsavedChanges || !reactFlowInstance || saveStatus === 'saving' || isInitialLoadRef.current) {
      return;
    }
    
    const autoSaveTimer = setTimeout(() => {
      handleSave();
    }, 2000);
    
    return () => clearTimeout(autoSaveTimer);
  }, [hasUnsavedChanges, reactFlowInstance, saveStatus]);

  // === SAVE ON UNMOUNT (when switching pages) ===
  // Use refs to access latest values in cleanup function
  const hasUnsavedRef = useRef(hasUnsavedChanges);
  const nodesRef = useRef(nodes);
  const edgesRef = useRef(edges);
  
  useEffect(() => {
    hasUnsavedRef.current = hasUnsavedChanges;
    nodesRef.current = nodes;
    edgesRef.current = edges;
  }, [hasUnsavedChanges, nodes, edges]);

  useEffect(() => {
    // Cleanup function runs when component unmounts (page switch)
    return () => {
      if (hasUnsavedRef.current && onSave && reactFlowInstance) {
        // Synchronous save before unmount
        const canvasData = {
          id: canvasId || generateId(),
          name: canvasName,
          projectId,
          nodes: nodesRef.current.map(n => ({
            ...n,
            data: {
              ...n.data,
              updateNodeData: undefined,
              onTextChange: undefined,
              onColorChange: undefined,
              onImageChange: undefined,
              onOpenProfile: undefined,
              onNavigateToScene: undefined,
              onOpenScenePicker: undefined,
            }
          })),
          edges: edgesRef.current,
          viewport: reactFlowInstance.getViewport(),
          updatedAt: new Date().toISOString(),
        };
        
        // Fire and forget save
        onSave(canvasData);
        debugLog('Canvas: Auto-saved on page switch');
      }
    };
  }, [canvasId, canvasName, projectId, onSave, reactFlowInstance]);

  const handleFitView = useCallback(() => {
    if (reactFlowInstance) reactFlowInstance.fitView({ padding: 0.2 });
  }, [reactFlowInstance]);

  const handleResetView = useCallback(() => {
    if (reactFlowInstance) reactFlowInstance.setViewport({ x: 0, y: 0, zoom: 1 });
  }, [reactFlowInstance]);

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
        onOpenResearchBrowser={() => setShowResearchBrowser(true)}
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

