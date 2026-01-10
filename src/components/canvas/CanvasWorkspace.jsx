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

import { 
  Plus, Save, Trash2, Users, MapPin, StickyNote, Film, Image as ImageIcon,
  Maximize2, RotateCcw, Link2, X, Edit3, UserPlus, FolderOpen
} from 'lucide-react';

const { ipcRenderer } = window.require('electron');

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

// Extended edge style presets with more colors
const EDGE_STYLES = {
  red: { stroke: '#ef4444', label: 'Red', dashed: false },
  crimson: { stroke: '#dc143c', label: 'Crimson', dashed: false },
  orange: { stroke: '#f97316', label: 'Orange', dashed: false },
  amber: { stroke: '#f59e0b', label: 'Amber', dashed: false },
  yellow: { stroke: '#eab308', label: 'Yellow', dashed: false },
  lime: { stroke: '#84cc16', label: 'Lime', dashed: false },
  green: { stroke: '#22c55e', label: 'Green', dashed: false },
  teal: { stroke: '#14b8a6', label: 'Teal', dashed: false },
  cyan: { stroke: '#06b6d4', label: 'Cyan', dashed: false },
  blue: { stroke: '#3b82f6', label: 'Blue', dashed: false },
  indigo: { stroke: '#6366f1', label: 'Indigo', dashed: false },
  purple: { stroke: '#a855f7', label: 'Purple', dashed: false },
  pink: { stroke: '#ec4899', label: 'Pink', dashed: false },
  rose: { stroke: '#f43f5e', label: 'Rose', dashed: false },
  white: { stroke: '#ffffff', label: 'White', dashed: false },
  gray: { stroke: '#6b7280', label: 'Gray', dashed: false },
};

// Semantic relationship presets (The Red String System)
const RELATIONSHIP_PRESETS = {
  lovers: { 
    stroke: '#ef4444', 
    label: '❤️ Lovers', 
    dashed: false, 
    strokeWidth: 3,
    description: 'รักแท้ / คู่รัก'
  },
  soulmates: { 
    stroke: '#f43f5e', 
    label: '💕 Soulmates', 
    dashed: false, 
    strokeWidth: 3,
    animated: true,
    description: 'คู่แท้ / ชะตากรรม'
  },
  enemies: { 
    stroke: '#1f2937', 
    label: '⚔️ Enemies', 
    dashed: true, 
    strokeWidth: 2,
    description: 'ศัตรู / เกลียดชัง'
  },
  rivals: { 
    stroke: '#f97316', 
    label: '🔥 Rivals', 
    dashed: true, 
    strokeWidth: 2,
    description: 'คู่แข่ง / ปรปักษ์'
  },
  secret: { 
    stroke: '#a855f7', 
    label: '🌙 Secret', 
    dashed: true, 
    strokeWidth: 2,
    animated: true,
    description: 'ความลับ / FWB'
  },
  lust: { 
    stroke: '#ec4899', 
    label: '💋 Lust', 
    dashed: true, 
    strokeWidth: 2,
    description: 'ตัณหา / ใคร่'
  },
  family: { 
    stroke: '#3b82f6', 
    label: '👨‍👩‍👧 Family', 
    dashed: false, 
    strokeWidth: 2,
    description: 'ครอบครัว / สายเลือด'
  },
  alliance: { 
    stroke: '#06b6d4', 
    label: '🤝 Alliance', 
    dashed: false, 
    strokeWidth: 2,
    description: 'พันธมิตร / ร่วมมือ'
  },
  master: { 
    stroke: '#6366f1', 
    label: '👑 Master/Slave', 
    dashed: false, 
    strokeWidth: 2,
    description: 'เจ้านาย / บริวาร'
  },
  betrayal: { 
    stroke: '#7c3aed', 
    label: '🗡️ Betrayal', 
    dashed: true, 
    strokeWidth: 2,
    description: 'หักหลัง / ทรยศ'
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
  
  // Edge editing state
  const [editingEdge, setEditingEdge] = useState(null); // { edge, x, y }
  const [edgeLabelInput, setEdgeLabelInput] = useState('');
  const [edgeStyleInput, setEdgeStyleInput] = useState('red');
  const [edgeDashedInput, setEdgeDashedInput] = useState(false);
  
  // Context menu state
  const [contextMenu, setContextMenu] = useState(null); // { type: 'node'|'edge', item, x, y }
  
  // Scene picker state
  const [scenePicker, setScenePicker] = useState(null); // { nodeId, onSelect }

  // === GLOBAL UPDATE FUNCTIONS ===
  const updateNodeData = useCallback((nodeId, newData) => {
    setNodes((nds) => 
      nds.map((node) => 
        node.id === nodeId ? { ...node, data: { ...node.data, ...newData } } : node
      )
    );
  }, [setNodes]);

  // Re-inject callback functions into nodes after loading
  // Also sync with live database data (Real-time Update)
  useEffect(() => {
    setNodes((nds) => nds.map((node) => {
      let updatedData = { ...node.data, updateNodeData, onOpenProfile };
      
      // Sync Character Node with live database
      if (node.type === 'characterNode' && node.data.refId) {
        const liveChar = characters.find(c => c.id === node.data.refId);
        if (liveChar) {
          updatedData = {
            ...updatedData,
            label: liveChar.name,
            avatar: liveChar.avatar,
            role: liveChar.role,
          };
        }
      }
      
      // Sync Place Node with live database
      if (node.type === 'placeNode' && node.data.refId) {
        const livePlace = places.find(p => p.id === node.data.refId);
        if (livePlace) {
          updatedData = {
            ...updatedData,
            label: livePlace.name,
            cover: livePlace.cover,
            type: livePlace.type,
          };
        }
      }
      
      // Add SceneNode callbacks
      if (node.type === 'sceneNode') {
        updatedData = {
          ...updatedData,
          onNavigateToScene,
          onOpenScenePicker: (nodeId, onSelectCallback) => {
            setScenePicker({ nodeId, onSelect: onSelectCallback });
          },
        };
      }
      
      return { ...node, data: updatedData };
    }));
  }, [characters, places, onOpenProfile, onNavigateToScene]); 

  // Track changes
  useEffect(() => {
    setHasUnsavedChanges(true);
  }, [nodes, edges]);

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
    },
    [setEdges, selectedEdgeStyle]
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
  }, [editingEdge, edgeLabelInput, edgeStyleInput, edgeDashedInput, setEdges]);

  // Delete edge
  const deleteEdge = useCallback(() => {
    if (!editingEdge) return;
    setEdges((eds) => eds.filter((e) => e.id !== editingEdge.edge.id));
    setEditingEdge(null);
  }, [editingEdge, setEdges]);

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
  }, [setNodes, updateNodeData]);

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
  }, [setNodes, nodes, updateNodeData, onNavigateToScene]);

  const addImageNode = useCallback(() => {
    const newNode = {
      id: generateId(),
      type: 'imageNode',
      position: { x: 200, y: 200 },
      data: { src: '', label: '', updateNodeData },
    };
    setNodes((nds) => [...nds, newNode]);
  }, [setNodes, updateNodeData]);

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
  }, [setNodes, updateNodeData]);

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
  }, [setNodes, updateNodeData]);

  // Delete selected nodes
  const deleteSelectedNodes = useCallback(() => {
    setNodes((nds) => nds.filter((node) => !node.selected));
    setEdges((eds) => eds.filter((edge) => !edge.selected));
  }, [setNodes, setEdges]);

  // Save canvas
  const handleSave = useCallback(async () => {
    if (!reactFlowInstance) return;
    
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
    }
  }, [nodes, edges, reactFlowInstance, canvasId, canvasName, projectId, onSave]);

  const handleFitView = useCallback(() => {
    if (reactFlowInstance) reactFlowInstance.fitView({ padding: 0.2 });
  }, [reactFlowInstance]);

  const handleResetView = useCallback(() => {
    if (reactFlowInstance) reactFlowInstance.setViewport({ x: 0, y: 0, zoom: 1 });
  }, [reactFlowInstance]);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (!editingEdge) deleteSelectedNodes();
      }
      if (e.ctrlKey && e.key === 's') {
        e.preventDefault();
        handleSave();
      }
      if (e.key === 'Escape') {
        setEditingEdge(null);
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [deleteSelectedNodes, handleSave, editingEdge]);

  return (
    <div className="w-full h-full flex bg-[#0a0a0a]">
      {/* Left Sidebar - Entity Palette */}
      <div className="w-64 bg-[#0d0d0d] border-r border-white/10 flex flex-col">
        {/* Header */}
        <div className="p-4 border-b border-white/5">
          <h3 className="text-xs font-black text-white uppercase tracking-widest">Entity Palette</h3>
          <p className="text-[9px] text-gray-600 mt-1">ลากหรือคลิกเพื่อเพิ่มลงกระดาน</p>
        </div>

        {/* Quick Add Buttons */}
        <div className="p-3 border-b border-white/5 grid grid-cols-2 gap-2">
          <button onClick={addTextNode} className="flex items-center gap-2 p-2 bg-yellow-950/30 hover:bg-yellow-900/50 border border-yellow-900/30 rounded-lg text-yellow-500 text-[10px] font-bold transition-colors">
            <StickyNote size={14} /> Note
          </button>
          <button onClick={addSceneNode} className="flex items-center gap-2 p-2 bg-amber-950/30 hover:bg-amber-900/50 border border-amber-900/30 rounded-lg text-amber-500 text-[10px] font-bold transition-colors">
            <Film size={14} /> Scene
          </button>
          <button onClick={addImageNode} className="flex items-center gap-2 p-2 bg-pink-950/30 hover:bg-pink-900/50 border border-pink-900/30 rounded-lg text-pink-500 text-[10px] font-bold transition-colors">
            <ImageIcon size={14} /> Image
          </button>
          <button onClick={deleteSelectedNodes} className="flex items-center gap-2 p-2 bg-red-950/30 hover:bg-red-900/50 border border-red-900/30 rounded-lg text-red-500 text-[10px] font-bold transition-colors">
            <Trash2 size={14} /> Delete
          </button>
        </div>

        {/* Characters Section */}
        <div className="flex-1 overflow-y-auto">
          <div className="p-3 border-b border-white/5">
            <div className="flex items-center justify-between mb-3">
              <h4 className="flex items-center gap-2 text-[10px] font-black text-indigo-400 uppercase tracking-widest">
                <Users size={12} /> Characters
              </h4>
              {onCreateCharacter && (
                <button 
                  onClick={onCreateCharacter}
                  className="p-1 rounded hover:bg-indigo-900/30 text-indigo-500 hover:text-indigo-400 transition-colors"
                  title="สร้างตัวละครใหม่"
                >
                  <UserPlus size={14} />
                </button>
              )}
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {characters.length === 0 ? (
                <p className="text-[9px] text-gray-600 italic">ไม่มีตัวละคร</p>
              ) : (
                characters.slice(0, 20).map(char => (
                  <button
                    key={char.id}
                    onClick={() => addCharacterNode(char)}
                    className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-indigo-950/30 border border-transparent hover:border-indigo-900/30 transition-colors text-left"
                  >
                    {char.avatar ? (
                      <img src={char.avatar} className="w-6 h-6 rounded object-cover" alt="" />
                    ) : (
                      <div className="w-6 h-6 rounded bg-indigo-900/50 flex items-center justify-center">
                        <Users size={12} className="text-indigo-400" />
                      </div>
                    )}
                    <span className="text-xs text-white truncate">{char.name}</span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Places Section */}
          <div className="p-3 border-b border-white/5">
            <div className="flex items-center justify-between mb-3">
              <h4 className="flex items-center gap-2 text-[10px] font-black text-emerald-400 uppercase tracking-widest">
                <MapPin size={12} /> Places
              </h4>
              {onCreatePlace && (
                <button 
                  onClick={onCreatePlace}
                  className="p-1 rounded hover:bg-emerald-900/30 text-emerald-500 hover:text-emerald-400 transition-colors"
                  title="สร้างสถานที่ใหม่"
                >
                  <Plus size={14} />
                </button>
              )}
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {places.length === 0 ? (
                <p className="text-[9px] text-gray-600 italic">ไม่มีสถานที่</p>
              ) : (
                places.slice(0, 20).map(place => (
                  <button
                    key={place.id}
                    onClick={() => addPlaceNode(place)}
                    className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-emerald-950/30 border border-transparent hover:border-emerald-900/30 transition-colors text-left"
                  >
                    {place.cover ? (
                      <img src={place.cover} className="w-6 h-6 rounded object-cover" alt="" />
                    ) : (
                      <div className="w-6 h-6 rounded bg-emerald-900/50 flex items-center justify-center">
                        <MapPin size={12} className="text-emerald-400" />
                      </div>
                    )}
                    <span className="text-xs text-white truncate">{place.name}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Edge Style Selector */}
        <div className="p-3 border-t border-white/5">
          <h4 className="flex items-center gap-2 text-[10px] font-black text-red-400 uppercase tracking-widest mb-2">
            <Link2 size={12} /> New Edge Color
          </h4>
          <div className="flex flex-wrap gap-1">
            {Object.entries(EDGE_STYLES).slice(0, 10).map(([key, style]) => (
              <button
                key={key}
                onClick={() => setSelectedEdgeStyle(key)}
                className={`w-5 h-5 rounded-full border-2 transition-transform hover:scale-110 ${
                  selectedEdgeStyle === key ? 'ring-2 ring-white/50 scale-110' : 'border-white/20'
                }`}
                style={{ backgroundColor: style.stroke }}
                title={style.label}
              />
            ))}
          </div>
          <p className="text-[8px] text-gray-600 mt-2">คลิกที่เส้นเพื่อแก้ไขสี/Label</p>
        </div>
      </div>

      {/* Main Canvas Area */}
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
            <button
              onClick={handleSave}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
                hasUnsavedChanges 
                  ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/50' 
                  : 'bg-green-900/30 text-green-500 border border-green-900/30'
              }`}
            >
              <Save size={14} /> {hasUnsavedChanges ? 'Save' : 'Saved'}
            </button>
            {onClose && (
              <button onClick={onClose} className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl font-bold text-xs transition-colors">
                Close
              </button>
            )}
          </Panel>

          <Panel position="bottom-right" className="flex flex-col gap-1 bg-[#0d0d0d] border border-white/10 rounded-xl p-1">
            <button onClick={handleFitView} className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white transition-colors" title="Fit View">
              <Maximize2 size={16} />
            </button>
            <button onClick={handleResetView} className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white transition-colors" title="Reset View">
              <RotateCcw size={16} />
            </button>
          </Panel>

          <Background variant="dots" gap={20} size={1} color="#1a1a1a" />
          
          <MiniMap 
            nodeStrokeColor="#333"
            nodeColor={(node) => {
              switch (node.type) {
                case 'characterNode': return '#6366f1';
                case 'placeNode': return '#10b981';
                case 'sceneNode': return '#f59e0b';
                case 'textNode': return '#fbbf24';
                case 'imageNode': return '#ec4899';
                default: return '#666';
              }
            }}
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

        {/* Edge Editor Modal */}
        {editingEdge && (
          <>
            <div 
              className="fixed inset-0 z-[100]" 
              onClick={() => setEditingEdge(null)}
            />
            <div 
              className="fixed z-[101] bg-[#0d0d0d] border border-white/20 rounded-2xl p-4 shadow-2xl w-80"
              style={{ 
                left: Math.min(editingEdge.x, window.innerWidth - 340), 
                top: Math.min(editingEdge.y, window.innerHeight - 500) 
              }}
            >
              <div className="flex items-center justify-between mb-4">
                <h4 className="text-sm font-bold text-white flex items-center gap-2">
                  <Edit3 size={14} className="text-red-500" />
                  Edit Connection
                </h4>
                <button onClick={() => setEditingEdge(null)} className="p-1 hover:bg-white/10 rounded text-gray-500 hover:text-white">
                  <X size={14} />
                </button>
              </div>

              {/* Relationship Presets */}
              <div className="mb-4">
                <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-2">Quick Presets</label>
                <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
                  {Object.entries(RELATIONSHIP_PRESETS).map(([key, preset]) => (
                    <button
                      key={key}
                      onClick={() => {
                        setEdgeLabelInput(preset.label);
                        // Find matching color in EDGE_STYLES or use stroke directly
                        const matchingStyle = Object.entries(EDGE_STYLES).find(([_, s]) => s.stroke === preset.stroke);
                        if (matchingStyle) setEdgeStyleInput(matchingStyle[0]);
                        setEdgeDashedInput(preset.dashed);
                      }}
                      className="flex items-center gap-1.5 px-2 py-1.5 text-[10px] text-left bg-white/5 hover:bg-white/10 rounded-lg transition-colors border border-transparent hover:border-white/20"
                    >
                      <div 
                        className={`w-3 h-3 rounded-full ${preset.dashed ? 'border-2 border-dashed' : ''}`}
                        style={{ backgroundColor: preset.stroke, borderColor: preset.stroke }}
                      />
                      <span className="text-white truncate">{preset.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Label Input */}
              <div className="mb-4">
                <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">Relationship Label</label>
                <input
                  type="text"
                  value={edgeLabelInput}
                  onChange={(e) => setEdgeLabelInput(e.target.value)}
                  placeholder="e.g. รัก, เกลียด, แอบชอบ..."
                  className="w-full bg-black border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-red-500"
                />
              </div>

              {/* Color Picker */}
              <div className="mb-4">
                <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-2">Line Color</label>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(EDGE_STYLES).map(([key, style]) => (
                    <button
                      key={key}
                      onClick={() => setEdgeStyleInput(key)}
                      className={`w-5 h-5 rounded-full border-2 transition-all hover:scale-110 ${
                        edgeStyleInput === key ? 'ring-2 ring-white scale-110' : 'border-white/20'
                      }`}
                      style={{ backgroundColor: style.stroke }}
                      title={style.label}
                    />
                  ))}
                </div>
              </div>

              {/* Dashed Toggle */}
              <div className="mb-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={edgeDashedInput}
                    onChange={(e) => setEdgeDashedInput(e.target.checked)}
                    className="w-4 h-4 rounded border-white/20 bg-black text-red-500 focus:ring-red-500"
                  />
                  <span className="text-xs text-gray-400">เส้นประ (Dashed)</span>
                </label>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  onClick={deleteEdge}
                  className="flex-1 py-2 bg-red-900/30 hover:bg-red-600 text-red-500 hover:text-white text-xs font-bold rounded-lg transition-colors flex items-center justify-center gap-1"
                >
                  <Trash2 size={12} /> Delete
                </button>
                <button
                  onClick={updateEdge}
                  className="flex-1 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
                >
                  Apply
                </button>
              </div>
            </div>
          </>
        )}

        {/* Scene Picker Modal */}
        {scenePicker && (
          <>
            <div 
              className="fixed inset-0 bg-black/80 z-[200]" 
              onClick={() => setScenePicker(null)}
            />
            <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-[201] bg-[#0d0d0d] border border-amber-500/30 rounded-2xl p-6 w-full max-w-md shadow-2xl max-h-[80vh] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <Film size={20} className="text-amber-500" />
                  เลือก Scene เพื่อเชื่อมโยง
                </h3>
                <button 
                  onClick={() => setScenePicker(null)} 
                  className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white"
                >
                  <X size={18} />
                </button>
              </div>
              
              <p className="text-[10px] text-gray-500 mb-4">
                เลือก Scene จากโปรเจกต์เพื่อเชื่อมโยงกับ Node นี้ เมื่อเชื่อมแล้วจะสามารถ Ctrl+Double-click เพื่อเปิด Editor ได้
              </p>

              <div className="flex-1 overflow-y-auto space-y-3">
                {scenes.length === 0 ? (
                  <div className="text-center py-8 text-gray-600">
                    <Film size={32} className="mx-auto mb-2 opacity-50" />
                    <p className="text-sm">ไม่มี Scene ในระบบ</p>
                    <p className="text-[10px]">สร้าง Project และ Scene ในหน้า Home/Editor ก่อน</p>
                  </div>
                ) : (
                  scenes.map((project) => (
                    <div key={project.projectId} className="border border-indigo-900/30 rounded-xl overflow-hidden">
                      {/* Project Header */}
                      <div className="flex items-center gap-2 px-3 py-2 bg-indigo-950/30 border-b border-white/5">
                        <FolderOpen size={14} className="text-indigo-400" />
                        <span className="text-xs font-bold text-indigo-300">{project.projectTitle}</span>
                      </div>
                      
                      {/* Chapters */}
                      <div className="p-2 space-y-2">
                        {project.chapters?.map((chapter) => (
                          <div key={chapter.chapterIdx} className="bg-amber-950/10 rounded-lg overflow-hidden">
                            <div className="flex items-center gap-2 px-3 py-1.5 border-b border-white/5">
                              <span className="text-[10px] font-bold text-amber-400">{chapter.title}</span>
                            </div>
                            <div className="p-1 space-y-0.5">
                              {chapter.scenes?.map((scene) => (
                                <button
                                  key={scene.id}
                                  onClick={() => {
                                    const scenePath = `${project.projectTitle} > ${chapter.title} > ${scene.title}`;
                                    // Pass projectId as docId, not scene.id
                                    scenePicker.onSelect(project.projectId, chapter.chapterIdx, scene.sceneIdx, scenePath);
                                    setScenePicker(null);
                                  }}
                                  className="w-full flex items-center gap-2 px-3 py-1.5 text-left hover:bg-amber-950/40 rounded transition-colors"
                                >
                                  <Film size={10} className="text-amber-400" />
                                  <span className="text-[10px] text-white flex-1 truncate">{scene.title}</span>
                                  <span className="text-[8px] text-gray-600 uppercase">{scene.status}</span>
                                </button>
                              ))}
                              {(!chapter.scenes || chapter.scenes.length === 0) && (
                                <p className="text-[9px] text-gray-600 italic px-3 py-1">ไม่มี Scene</p>
                              )}
                            </div>
                          </div>
                        ))}
                        {(!project.chapters || project.chapters.length === 0) && (
                          <p className="text-[10px] text-gray-600 italic px-3 py-2">ไม่มี Chapter ในโปรเจกต์นี้</p>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-4 border-t border-white/5 mt-4">
                <button
                  onClick={() => setScenePicker(null)}
                  className="w-full py-2 text-gray-500 hover:text-white text-sm font-bold hover:bg-white/5 rounded-lg transition-colors"
                >
                  ยกเลิก
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default CanvasWorkspace;

