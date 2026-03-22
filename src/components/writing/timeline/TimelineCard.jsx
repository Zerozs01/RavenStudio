/** @format */

/**
 * TimelineCard — A draggable scene card on the timeline canvas
 */

import React, { useRef } from 'react';
import { Move } from 'lucide-react';
import { SCENE_LABEL_COLORS } from './timelineConstants';
import { getSceneMetricEntries } from '../../../utils/sceneMetadata';

const TimelineCard = ({ 
  scene, 
  chapterIdx, 
  sceneIdx, 
  position, 
  laneColor,
  onDragStart,
  onDragEnd,
  onClick,
  onDoubleClick,
  isSelected,
  isDragging: isDraggingParent,
  hasDragged
}) => {
  const cardRef = useRef(null);

  const handleMouseDown = (e) => {
    if (e.button === 0) {
      e.preventDefault();
      e.stopPropagation();
      onDragStart?.(chapterIdx, sceneIdx, e);
    }
  };

  const handleClick = (e) => {
    e.stopPropagation();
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

  const cardBorderColor = scene.label 
    ? SCENE_LABEL_COLORS[scene.label] || '#666'
    : '#888';
  const sceneMetricEntries = getSceneMetricEntries(scene?.metrics);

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
        {isSelected && (
          <div className="mt-2 grid grid-cols-5 gap-1">
            {sceneMetricEntries.map((entry) => (
              <div
                key={entry.key}
                className="rounded-md border px-1 py-1 text-center"
                style={{
                  borderColor: `${entry.color}55`,
                  backgroundColor: `${entry.color}18`,
                  color: entry.color,
                }}
                title={`${entry.label}: ${entry.value}/5`}
              >
                <div className="text-[7px] font-black uppercase tracking-wide">
                  {entry.badge}
                </div>
                <div className="text-[9px] font-black">
                  {entry.value}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TimelineCard;
