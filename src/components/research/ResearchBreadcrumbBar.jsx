import React from 'react';
import { ChevronRight, Folder } from 'lucide-react';

const ResearchBreadcrumbBar = ({
  currentPath,
  navigateUp,
  handleDragOver,
  handleDragEnterBreadcrumb,
  handleDropBreadcrumbFinal,
  dragOverTarget,
}) => {
  return (
    <div className="px-6 py-3 border-b border-white/5 bg-[#0a0a0a]/50 flex items-center gap-2 text-sm text-gray-400 overflow-x-auto">
      <button
        onClick={() => navigateUp(-1)}
        onDragOver={handleDragOver}
        onDragEnter={(e) => handleDragEnterBreadcrumb(e, 'root')}
        onDrop={(e) => handleDropBreadcrumbFinal(e, -1)}
        className={`flex items-center gap-1 transition-all duration-200 px-2 py-1 rounded ${
          dragOverTarget === 'root'
            ? 'bg-violet-500/20 text-violet-200 shadow-[0_0_15px_rgba(139,92,246,0.3)] font-bold scale-105'
            : currentPath.length === 0
              ? 'text-white font-bold'
              : 'hover:text-violet-100'
        }`}
      >
        <Folder size={14} /> Root
      </button>

      {currentPath.map((folder, idx) => (
        <div key={folder.id || idx} className="flex items-center gap-2">
          <ChevronRight size={12} className="opacity-50" />
          <button
            onClick={() => navigateUp(idx)}
            onDragOver={handleDragOver}
            onDragEnter={(e) => handleDragEnterBreadcrumb(e, idx)}
            onDrop={(e) => handleDropBreadcrumbFinal(e, idx)}
            className={`whitespace-nowrap transition-all duration-200 px-2 py-1 rounded ${
              dragOverTarget === idx
                ? 'bg-violet-500/20 text-violet-200 shadow-[0_0_15px_rgba(139,92,246,0.3)] font-bold scale-105'
                : idx === currentPath.length - 1
                  ? 'text-white font-bold'
                  : 'hover:text-violet-100'
            }`}
          >
            {folder.name}
          </button>
        </div>
      ))}
    </div>
  );
};

export default ResearchBreadcrumbBar;
