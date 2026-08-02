import React from 'react';
import { LayoutGrid, Maximize2, RotateCcw } from 'lucide-react';
import { useUIStore } from '../../../stores';

const CanvasViewControls = ({ onFitView, onResetView, onToggleMiniMap, isMiniMapVisible }) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';

  return (
    <div className={`flex flex-col gap-1 border rounded-xl p-1 shadow-lg transition-colors ${
      isLight ? 'bg-white/90 border-slate-200 backdrop-blur-md' : 'bg-[#0d0d0d] border-white/10'
    }`}>
      <button
        onClick={onFitView}
        className={`p-2 rounded-lg transition-colors ${
          isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100' : 'text-gray-500 hover:text-white hover:bg-white/10'
        }`}
        title="Fit View"
      >
        <Maximize2 size={16} />
      </button>
      <button
        onClick={onResetView}
        className={`p-2 rounded-lg transition-colors ${
          isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100' : 'text-gray-500 hover:text-white hover:bg-white/10'
        }`}
        title="Reset View"
      >
        <RotateCcw size={16} />
      </button>
      <button
        onClick={onToggleMiniMap}
        className={`p-2 rounded-lg transition-colors ${
          isMiniMapVisible
            ? 'text-[#578088] bg-[#578088]/15 hover:bg-[#578088]/25 font-bold'
            : isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100' : 'text-gray-500 hover:text-white hover:bg-white/10'
        }`}
        title={isMiniMapVisible ? 'Hide MiniMap' : 'Show MiniMap'}
      >
        <LayoutGrid size={16} />
      </button>
    </div>
  );
};

export default CanvasViewControls;
