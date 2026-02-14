/**
 * TimelineView - Scrivener-style Timeline/Corkboard View
 * 
 * Features:
 * - Color-coded lanes for story threads (Main Plot, Subplot, Ideas, etc.)
 * - Drag & drop scenes freely without affecting manuscript structure
 * - Custom positions saved separately from manuscript
 * - Visual overview of story structure
 * 
 * @format
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { 
  GripHorizontal, Plus, Settings, Palette, X, Move,
  ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Maximize2
} from 'lucide-react';
import { showAlert } from '../../utils/dialogs';

// Default color palette for lanes
const LANE_COLORS = [
  { id: 'orange', color: '#f97316', name: 'Orange' },
  { id: 'purple', color: '#a855f7', name: 'Purple' },
  { id: 'green', color: '#22c55e', name: 'Green' },
  { id: 'blue', color: '#3b82f6', name: 'Blue' },
  { id: 'pink', color: '#ec4899', name: 'Pink' },
  { id: 'yellow', color: '#eab308', name: 'Yellow' },
  { id: 'cyan', color: '#06b6d4', name: 'Cyan' },
  { id: 'red', color: '#ef4444', name: 'Red' },
];

// Default lane height
const LANE_HEIGHT = 120;

/**
 * TimelineCard - A draggable scene card
 */

// Scene label color mapping
const SCENE_LABEL_COLORS = {
  red: '#ef4444',
  yellow: '#eab308',
  green: '#22c55e',
  blue: '#3b82f6',
  purple: '#a855f7',
  orange: '#f97316',
  pink: '#ec4899',
  cyan: '#06b6d4',
};

const TimelineCard = ({ 
  scene, 
  chapterIdx, 
  sceneIdx, 
  position, 
  laneColor,
  onDragStart,
  onDragEnd,
  onClick,
  onDoubleClick, // Navigate to scene
  isSelected,
  isDragging: isDraggingParent,
  hasDragged // Track if we just finished dragging
}) => {
  const cardRef = useRef(null);

  const handleMouseDown = (e) => {
    // Left click to start drag
    if (e.button === 0) {
      e.preventDefault();
      e.stopPropagation();
      onDragStart?.(chapterIdx, sceneIdx, e);
    }
  };

  const handleClick = (e) => {
    e.stopPropagation();
    // Only trigger click if not dragging and didn't just finish dragging
    if (!isDraggingParent && !hasDragged) {
      onClick?.(chapterIdx, sceneIdx);
    }
  };

  const handleDoubleClick = (e) => {
    e.stopPropagation();
    if (!isDraggingParent && !hasDragged) {
      onDoubleClick?.(chapterIdx, sceneIdx);
    }
  };

  // Get card border color from scene label (not lane)
  const cardBorderColor = scene.label 
    ? SCENE_LABEL_COLORS[scene.label] || '#666'
    : '#888'; // Default gray if no label

  return (
    <div
      ref={cardRef}
      className={`
        absolute bg-white rounded-lg shadow-lg border-l-4 select-none
        transition-shadow duration-150 hover:shadow-xl
        ${isSelected ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-[#0a0a0a]' : ''}
        ${isDraggingParent ? 'cursor-grabbing shadow-2xl z-50 opacity-90' : 'cursor-grab hover:scale-[1.01]'}
      `}
      style={{
        left: position?.x || 0,
        top: position?.y || 0,
        width: 180,
        borderLeftColor: cardBorderColor,
        transition: isDraggingParent ? 'none' : 'transform 0.15s, box-shadow 0.15s'
      }}
      onMouseDown={handleMouseDown}
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      {/* Card Header */}
      <div className="px-3 py-2 border-b border-gray-200 bg-gray-50 rounded-t-lg">
        <div className="flex items-center justify-between">
          <span className="text-[9px] text-gray-400 font-mono">
            Ch{chapterIdx + 1}.{sceneIdx + 1}
          </span>
          {/* Drag Handle Icon */}
          <Move size={10} className="text-gray-300" />
        </div>
        <h4 className="text-xs font-bold text-gray-800 truncate">
          {scene.title || 'Untitled'}
        </h4>
      </div>

      {/* Card Body */}
      <div className="px-3 py-2">
        <p className="text-[10px] text-gray-600 line-clamp-3">
          {scene.synopsis || scene.summary || 'ไม่มีสรุป...'}
        </p>
      </div>
    </div>
  );
};

/**
 * LaneEditorModal - Modal for editing lane properties
 */
const LaneEditorModal = ({ lane, onSave, onDelete, onClose }) => {
  const [name, setName] = useState(lane?.name || '');
  const [color, setColor] = useState(lane?.color || LANE_COLORS[0].color);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const inputRef = useRef(null);

  // Auto-focus input when modal opens
  useEffect(() => {
    setTimeout(() => inputRef.current?.focus(), 50);
  }, []);

  const handleSave = () => {
    onSave?.({ ...lane, name, color });
    onClose?.();
  };

  const handleDelete = () => {
    onDelete?.(lane.id);
    onClose?.();
  };

  return (
    <div 
      className="fixed inset-0 bg-black/70 flex items-center justify-center z-[100]"
      onClick={onClose}
    >
      <div 
        className="bg-[#1a1a1a] border border-white/10 rounded-xl p-5 w-80 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white">Edit Lane</h3>
          <button onClick={onClose} className="text-gray-500 hover:text-white">
            <X size={14} />
          </button>
        </div>

        {/* Delete Confirmation */}
        {showDeleteConfirm ? (
          <div className="bg-red-950/30 border border-red-500/30 rounded-lg p-4 mb-4">
            <p className="text-sm text-red-300 mb-3">
              ลบ lane "{lane.name}" หรือไม่?
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setShowDeleteConfirm(false)}
                className="px-3 py-1.5 text-[10px] font-bold text-gray-400 hover:text-white transition-colors"
              >
                ยกเลิก
              </button>
              <button
                onClick={handleDelete}
                className="px-3 py-1.5 text-[10px] font-bold bg-red-600 hover:bg-red-500 text-white rounded-lg transition-colors"
              >
                ลบเลย
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Lane Name */}
            <div className="mb-4">
              <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-1">
                Lane Name
              </label>
              <input
                ref={inputRef}
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => e.stopPropagation()}
                className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
                placeholder="Enter lane name..."
              />
            </div>

            {/* Color Picker */}
            <div className="mb-4">
              <label className="block text-[9px] text-gray-500 uppercase tracking-widest mb-2">
                Color
              </label>
              <div className="flex flex-wrap gap-2">
                {LANE_COLORS.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setColor(c.color)}
                    className={`w-8 h-8 rounded-lg transition-all ${
                      color === c.color 
                        ? 'ring-2 ring-white ring-offset-2 ring-offset-[#1a1a1a] scale-110' 
                        : 'hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.color }}
                    title={c.name}
                  />
                ))}
              </div>
            </div>
          </>
        )}

        {/* Actions */}
        {!showDeleteConfirm && (
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <button
              onClick={() => setShowDeleteConfirm(true)}
              className="px-3 py-1.5 text-[10px] font-bold text-red-400 hover:bg-red-500/20 rounded-lg transition-colors"
            >
              Delete Lane
            </button>
            <div className="flex gap-2">
              <button
                onClick={onClose}
                className="px-3 py-1.5 text-[10px] font-bold text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleSave}
                className="px-4 py-1.5 text-[10px] font-bold bg-amber-600 hover:bg-amber-500 text-white rounded-lg transition-colors"
              >
                Save
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/**
 * TimelineLane - A horizontal color-coded lane
 */
const TimelineLane = ({ lane, index, onEdit, onDelete }) => {
  return (
    <div
      className="relative border-b border-[#222] group"
      style={{ 
        height: LANE_HEIGHT,
        backgroundColor: `${lane.color}10`
      }}
    >
      {/* Lane Label */}
      <div 
        className="absolute left-0 top-0 bottom-0 w-32 flex items-center px-3 border-r border-[#222] cursor-pointer hover:bg-white/5"
        style={{ backgroundColor: `${lane.color}20` }}
        onClick={() => onEdit?.(lane)}
      >
        <div 
          className="w-3 h-3 rounded-full mr-2 flex-shrink-0"
          style={{ backgroundColor: lane.color }}
        />
        <span className="text-[10px] font-bold text-white truncate flex-1">
          {lane.name}
        </span>
        
        {/* Edit icon */}
        <Settings size={10} className="text-gray-500 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>

      {/* Lane Line */}
      <div 
        className="absolute left-32 right-0 top-1/2 h-0.5"
        style={{ backgroundColor: `${lane.color}40` }}
      />
    </div>
  );
};

/**
 * Main TimelineView Component
 */
const TimelineView = ({ 
  manuscript = [],
  timelineLayout,
  onLayoutChange,
  onSceneClick,
  onSceneDoubleClick, // Navigate to scene (switch to document view)
  selectedScene
}) => {
  const containerRef = useRef(null);
  const [viewOffset, setViewOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [draggingScene, setDraggingScene] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [showLaneManager, setShowLaneManager] = useState(false);
  const [hasDragged, setHasDragged] = useState(false); // Track if we just finished dragging
  const [editingLane, setEditingLane] = useState(null); // Lane being edited

  // Default lanes if none provided
  const lanes = timelineLayout?.lanes || [
    { id: 'main', name: 'Main Plot', color: '#f97316' },
    { id: 'sub', name: 'Subplot', color: '#a855f7' },
    { id: 'ideas', name: 'Ideas', color: '#22c55e' },
  ];

  // Get position for a scene
  const getScenePosition = (chapterIdx, sceneIdx) => {
    const key = `${chapterIdx}_${sceneIdx}`;
    if (timelineLayout?.positions?.[key]) {
      return timelineLayout.positions[key];
    }
    // Default position: spread across horizontally
    return {
      x: 150 + (chapterIdx * 200) + (sceneIdx * 60),
      y: 20 + (sceneIdx * 30),
      laneId: lanes[0]?.id
    };
  };

  // Get lane color for a scene
  const getSceneLaneColor = (chapterIdx, sceneIdx) => {
    const pos = getScenePosition(chapterIdx, sceneIdx);
    const lane = lanes.find(l => l.id === pos.laneId) || lanes[0];
    return lane?.color || '#666';
  };

  // Handle drag start
  const handleDragStart = useCallback((chapterIdx, sceneIdx, e) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const pos = getScenePosition(chapterIdx, sceneIdx);
    setDraggingScene({ chapterIdx, sceneIdx });
    setDragOffset({
      x: e.clientX - rect.left - pos.x,
      y: e.clientY - rect.top - pos.y
    });
  }, [timelineLayout]);

  // Handle mouse move for dragging
  const handleMouseMove = useCallback((e) => {
    if (!draggingScene || !containerRef.current) return;

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - dragOffset.x;
    const y = e.clientY - rect.top - dragOffset.y;

    // Determine which lane we're in
    const laneIndex = Math.floor(y / LANE_HEIGHT);
    const lane = lanes[Math.max(0, Math.min(laneIndex, lanes.length - 1))];

    // Update position
    const key = `${draggingScene.chapterIdx}_${draggingScene.sceneIdx}`;
    const newPositions = {
      ...timelineLayout?.positions,
      [key]: { x: Math.max(140, x), y: Math.max(0, y), laneId: lane?.id }
    };

    onLayoutChange?.({
      ...timelineLayout,
      lanes,
      positions: newPositions
    });
  }, [draggingScene, dragOffset, lanes, timelineLayout, onLayoutChange]);

  // Handle drag end
  const handleDragEnd = useCallback(() => {
    if (draggingScene) {
      setDraggingScene(null);
      // Set hasDragged to prevent click event from firing
      setHasDragged(true);
      // Reset hasDragged after a short delay
      setTimeout(() => setHasDragged(false), 100);
    }
  }, [draggingScene]);

  // Mouse event listeners
  useEffect(() => {
    if (draggingScene) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleDragEnd);
      return () => {
        window.removeEventListener('mousemove', handleMouseMove);
        window.removeEventListener('mouseup', handleDragEnd);
      };
    }
  }, [draggingScene, handleMouseMove, handleDragEnd]);

  // Add new lane
  const handleAddLane = () => {
    const newLane = {
      id: `lane_${Date.now()}`,
      name: `Lane ${lanes.length + 1}`,
      color: LANE_COLORS[lanes.length % LANE_COLORS.length].color
    };
    onLayoutChange?.({
      ...timelineLayout,
      lanes: [...lanes, newLane],
      positions: timelineLayout?.positions || {}
    });
  };

  // Update lane
  const handleUpdateLane = (updatedLane) => {
    const newLanes = lanes.map(l => l.id === updatedLane.id ? updatedLane : l);
    onLayoutChange?.({
      ...timelineLayout,
      lanes: newLanes,
      positions: timelineLayout?.positions || {}
    });
  };

  // Delete lane
  const handleDeleteLane = (laneId) => {
    if (lanes.length <= 1) {
      void showAlert({ title: 'ไม่สามารถลบได้', message: 'ต้องมี lane อย่างน้อย 1 lane', type: 'warning' });
      return;
    }
    const newLanes = lanes.filter(l => l.id !== laneId);
    onLayoutChange?.({
      ...timelineLayout,
      lanes: newLanes,
      positions: timelineLayout?.positions || {}
    });
  };

  // Flatten all scenes for display
  const allScenes = [];
  manuscript.forEach((chapter, chapterIdx) => {
    (chapter.scenes || []).forEach((scene, sceneIdx) => {
      allScenes.push({ scene, chapterIdx, sceneIdx });
    });
  });

  return (
    <div className="flex flex-col h-full bg-[#0a0a0a]">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#111] border-b border-[#222]">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">
            📅 Timeline View
          </span>
          <span className="text-[9px] text-gray-600">
            {allScenes.length} scenes • {lanes.length} lanes
          </span>
        </div>
        
        <div className="flex items-center gap-2">
          {/* Zoom Controls */}
          <div className="flex items-center gap-1 bg-[#1a1a1a] rounded-lg p-1">
            <button
              onClick={() => setZoom(z => Math.max(0.5, z - 0.1))}
              className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-white"
            >
              <ZoomOut size={12} />
            </button>
            <span className="text-[9px] text-gray-500 w-10 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              onClick={() => setZoom(z => Math.min(2, z + 0.1))}
              className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-white"
            >
              <ZoomIn size={12} />
            </button>
          </div>

          {/* Add Lane */}
          <button
            onClick={handleAddLane}
            className="flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-600/20 text-amber-400 hover:bg-amber-600/30 text-[10px] font-bold"
          >
            <Plus size={12} />
            Add Lane
          </button>
        </div>
      </div>

      {/* Timeline Canvas - Hidden scrollbar but still scrollable via wheel */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-x-scroll overflow-y-hidden relative scrollbar-hide"
        style={{ 
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
          scrollbarWidth: 'none', /* Firefox */
          msOverflowStyle: 'none', /* IE/Edge */
        }}
        onWheel={(e) => {
          // Premiere Pro style: Scroll wheel for horizontal scrolling
          if (!e.ctrlKey && !e.shiftKey) {
            e.preventDefault();
            // deltaY > 0 = scroll down = move right (forward in timeline)
            // deltaY < 0 = scroll up = move left (backward in timeline)
            const container = containerRef.current;
            if (container) {
              container.scrollLeft += e.deltaY * 2; // Multiply for faster scroll
            }
          }
          // Ctrl+Wheel can still be used for zoom if needed in the future
        }}
      >
        {/* Lanes */}
        <div className="min-w-[2000px]">
          {lanes.map((lane, index) => (
            <TimelineLane 
              key={lane.id} 
              lane={lane} 
              index={index}
              onEdit={(l) => setEditingLane(l)}
            />
          ))}
        </div>

        {/* Scene Cards */}
        {allScenes.map(({ scene, chapterIdx, sceneIdx }) => (
          <TimelineCard
            key={`${chapterIdx}_${sceneIdx}`}
            scene={scene}
            chapterIdx={chapterIdx}
            sceneIdx={sceneIdx}
            position={getScenePosition(chapterIdx, sceneIdx)}
            laneColor={getSceneLaneColor(chapterIdx, sceneIdx)}
            onDragStart={handleDragStart}
            onDragEnd={handleDragEnd}
            onClick={onSceneClick}
            onDoubleClick={onSceneDoubleClick}
            isSelected={
              selectedScene?.chapterIdx === chapterIdx && 
              selectedScene?.sceneIdx === sceneIdx
            }
            isDragging={
              draggingScene?.chapterIdx === chapterIdx && 
              draggingScene?.sceneIdx === sceneIdx
            }
            hasDragged={hasDragged}
          />
        ))}
      </div>

      {/* Instructions */}
      <div className="px-4 py-2 bg-[#111] border-t border-[#222] text-center">
        <span className="text-[9px] text-gray-600">
          💡 Scroll wheel to pan left/right • Drag cards to move • Double-click to open scene • Click lane name to edit
        </span>
      </div>

      {/* Lane Editor Modal */}
      {editingLane && (
        <LaneEditorModal
          lane={editingLane}
          onSave={handleUpdateLane}
          onDelete={handleDeleteLane}
          onClose={() => setEditingLane(null)}
        />
      )}
    </div>
  );
};

export default TimelineView;
