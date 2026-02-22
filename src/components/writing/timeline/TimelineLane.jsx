/** @format */

/**
 * TimelineLane — A horizontal color-coded lane in the timeline
 */

import React from 'react';
import { Settings } from 'lucide-react';
import { LANE_HEIGHT } from './timelineConstants';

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

export default TimelineLane;
