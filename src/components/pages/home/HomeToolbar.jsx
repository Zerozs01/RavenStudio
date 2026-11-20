import React from "react";
import { FilePlus, FolderPlus, Layers, LayoutGrid, List } from "lucide-react";

const HomeToolbar = ({
  currentPath,
  visibleCount,
  setModals,
  homeViewMode,
  setHomeViewMode,
  hideTitle = false,
}) => {
  const titleLabel =
    currentPath.length > 0 ? currentPath[currentPath.length - 1].title : "All Documents";

  const controls = (
    <div className="flex items-center gap-1.5 pr-0">
      <div className="flex gap-0.5">
        <button
          onClick={() => setModals({ active: "newDocument", data: null })}
          className="p-1.5 text-indigo-400 hover:text-white hover:bg-indigo-600 rounded-lg transition-all"
          title="New Document"
        >
          <FilePlus size={15} />
        </button>
        <button
          onClick={() => setModals({ active: "newFolder", data: null })}
          className="p-1.5 text-amber-400 hover:text-white hover:bg-amber-600 rounded-lg transition-all"
          title="New Folder"
        >
          <FolderPlus size={15} />
        </button>
      </div>

      <div className="w-px h-4 bg-white/10"></div>

      <div className="flex gap-0.5 bg-[#0a0a0a] p-0.5 rounded-xl border border-white/5">
        <button
          onClick={() => setHomeViewMode("grid")}
          className={`p-1.5 rounded-lg transition-colors ${
            homeViewMode === "grid" ? "bg-[#1a1a1a] text-white" : "text-gray-600 hover:text-white"
          }`}
          title="Grid View"
        >
          <LayoutGrid size={14} />
        </button>
        <button
          onClick={() => setHomeViewMode("corkboard")}
          className={`p-1.5 rounded-lg transition-colors ${
            homeViewMode === "corkboard"
              ? "bg-[#1a1a1a] text-white"
              : "text-gray-600 hover:text-white"
          }`}
          title="Corkboard View"
        >
          <Layers size={14} />
        </button>
        <button
          onClick={() => setHomeViewMode("list")}
          className={`p-1.5 rounded-lg transition-colors ${
            homeViewMode === "list" ? "bg-[#1a1a1a] text-white" : "text-gray-600 hover:text-white"
          }`}
          title="Outliner View"
        >
          <List size={14} />
        </button>
      </div>
    </div>
  );

  if (hideTitle) {
    return <div className="shrink-0">{controls}</div>;
  }

  return (
    <div className="flex items-center justify-between mb-4">
      <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em]">
        {titleLabel} ({visibleCount})
      </h3>
      {controls}
    </div>
  );
};

export default HomeToolbar;
