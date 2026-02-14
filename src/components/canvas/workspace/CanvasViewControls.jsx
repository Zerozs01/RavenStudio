import React from 'react';
import { Maximize2, RotateCcw } from 'lucide-react';

const CanvasViewControls = ({ onFitView, onResetView }) => {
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
    </div>
  );
};

export default CanvasViewControls;
