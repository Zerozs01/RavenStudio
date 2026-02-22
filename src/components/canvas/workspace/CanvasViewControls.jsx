import React from 'react';
import { LayoutGrid, Maximize2, RotateCcw } from 'lucide-react';

const CanvasViewControls = ({ onFitView, onResetView, onToggleMiniMap, isMiniMapVisible }) => {
  return (
    <div className="flex flex-col gap-1 bg-[#0d0d0d] border border-white/10 rounded-xl p-1">
      <button
        onClick={onFitView}
        className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white transition-colors"
        title="Fit View"
      >
        <Maximize2 size={16} />
      </button>
      <button
        onClick={onResetView}
        className="p-2 hover:bg-white/10 rounded-lg text-gray-500 hover:text-white transition-colors"
        title="Reset View"
      >
        <RotateCcw size={16} />
      </button>
      <button
        onClick={onToggleMiniMap}
        className={`p-2 rounded-lg transition-colors ${
          isMiniMapVisible
            ? 'text-blue-400 bg-blue-500/10 hover:bg-blue-500/20'
            : 'text-gray-500 hover:text-white hover:bg-white/10'
        }`}
        title={isMiniMapVisible ? 'Hide MiniMap' : 'Show MiniMap'}
      >
        <LayoutGrid size={16} />
      </button>
    </div>
  );
};

export default CanvasViewControls;
