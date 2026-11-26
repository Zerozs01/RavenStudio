import React from 'react';
import { Maximize2, PanelRight } from 'lucide-react';
import { useUIStore } from '../../../stores';

const CanvasViewControls = ({
  onFitView,
  isInspectorOpen = true,
  onToggleInspector,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';

  if (isInspectorOpen) {
    return null;
  }

  return (
    <div className={`flex flex-col gap-1 border rounded-xl p-1 shadow-lg transition-colors ${
      isLight ? 'bg-white/90 border-slate-200 backdrop-blur-md' : 'bg-[#0d0d0d] border-white/10'
    }`}>
      {onToggleInspector && (
        <button
          onClick={onToggleInspector}
          className={`p-2 rounded-lg transition-colors cursor-pointer ${
            isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100' : 'text-gray-500 hover:text-white hover:bg-white/10'
          }`}
          title="แสดง Right Sidebar"
          aria-label="Open Right Sidebar"
        >
          <PanelRight size={16} />
        </button>
      )}
      <button
        onClick={onFitView}
        className={`p-2 rounded-lg transition-colors cursor-pointer ${
          isLight ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100' : 'text-gray-500 hover:text-white hover:bg-white/10'
        }`}
        title="Fit View"
        aria-label="Fit View"
      >
        <Maximize2 size={16} />
      </button>
    </div>
  );
};

export default CanvasViewControls;
