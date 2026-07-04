/**
 * TimelineView - Scrivener-style Timeline/Corkboard View
 * 
 * Features:
 * - Color-coded lanes for story threads (Main Plot, Subplot, Ideas, etc.)
 * - Drag & drop scenes freely without affecting manuscript structure
 * - Custom positions saved separately from manuscript
 * - Visual overview of story structure
 * 
 * v11.x Phase C2: Decomposed into focused sub-components
 * - TimelineCard (timeline/TimelineCard.jsx)
 * - LaneEditorModal (timeline/LaneEditorModal.jsx)
 * - TimelineLane (timeline/TimelineLane.jsx)
 * - Constants (timeline/timelineConstants.js)
 * 
 * @format
 */

import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Plus, ZoomIn, ZoomOut } from 'lucide-react';
import { showAlert } from '../../utils/dialogs';
import { LANE_COLORS, LANE_HEIGHT } from './timeline/timelineConstants';
import TimelineCard from './timeline/TimelineCard';
import LaneEditorModal from './timeline/LaneEditorModal';
import TimelineLane from './timeline/TimelineLane';
import TimelineMetricsRibbon from './timeline/TimelineMetricsRibbon';

/**
 * Main TimelineView Component (Orchestrator)
 */
const TimelineView = ({ 
  manuscript = [],
  timelineLayout,
  onLayoutChange,
  onSceneClick,
  onSceneDoubleClick,
  onMetricPointClick,
  selectedScene
}) => {
  const containerRef = useRef(null);
  const dragStartPointerRef = useRef(null);
  const didDragSceneRef = useRef(false);
  const [zoom, setZoom] = useState(1);
  const [draggingScene, setDraggingScene] = useState(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [hasDragged, setHasDragged] = useState(false);
  const [editingLane, setEditingLane] = useState(null);

  // จัดการ Scroll แนวนอนด้วย Wheel เมาส์แบบ non-passive เพื่อป้องกันแจ้งเตือนใน Console
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheel = (e) => {
      if (!e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        container.scrollLeft += e.deltaY * 2;
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => {
      container.removeEventListener('wheel', handleWheel);
    };
  }, []);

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
    dragStartPointerRef.current = { x: e.clientX, y: e.clientY };
    didDragSceneRef.current = false;
    setDraggingScene({ chapterIdx, sceneIdx });
    setDragOffset({
      x: e.clientX - rect.left - pos.x,
      y: e.clientY - rect.top - pos.y
    });
  }, [timelineLayout]);

  // Handle mouse move for dragging
  const handleMouseMove = useCallback((e) => {
    if (!draggingScene || !containerRef.current) return;

    const dragStartPointer = dragStartPointerRef.current;
    if (dragStartPointer) {
      const dragDistance = Math.hypot(
        e.clientX - dragStartPointer.x,
        e.clientY - dragStartPointer.y
      );

      if (!didDragSceneRef.current && dragDistance < 4) {
        return;
      }

      didDragSceneRef.current = true;
    }

    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - dragOffset.x;
    const y = e.clientY - rect.top - dragOffset.y;

    const laneIndex = Math.floor(y / LANE_HEIGHT);
    const lane = lanes[Math.max(0, Math.min(laneIndex, lanes.length - 1))];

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
      dragStartPointerRef.current = null;
      if (didDragSceneRef.current) {
        setHasDragged(true);
        setTimeout(() => setHasDragged(false), 100);
      }
      didDragSceneRef.current = false;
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

      <TimelineMetricsRibbon
        manuscript={manuscript}
        selectedScene={selectedScene}
        onInspectMetricScene={onMetricPointClick}
      />

      {/* Timeline Canvas */}
      <div 
        ref={containerRef}
        className="flex-1 overflow-x-scroll overflow-y-hidden relative scrollbar-hide"
        style={{ 
          transform: `scale(${zoom})`,
          transformOrigin: 'top left',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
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
          💡 Scroll wheel to pan left/right • Single-click to inspect • Double-click to open scene • Drag cards to move • Click lane name to edit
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
