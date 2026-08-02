import React from "react";
import { FilePlus, Filter, FolderPlus, Layers, LayoutGrid, List } from "lucide-react";
import HomeFilterPanel from "./HomeFilterPanel";

const HomeToolbar = ({
  currentPath,
  visibleCount,
  setModals,
  filterPanelOpen,
  setFilterPanelOpen,
  currentFilters,
  setCurrentFilters,
  hasActiveFilters,
  homeViewMode,
  setHomeViewMode,
  hideTitle = false,
}) => {
  const titleLabel =
    currentPath.length > 0 ? currentPath[currentPath.length - 1].title : "All Documents";

  const controls = (
    <div className="flex items-center gap-2 pr-36">
     <div className="flex gap-1">
        <button
          onClick={() => setModals({ active: "newDocument", data: null })}
          className="p-2 text-indigo-400 hover:text-white hover:bg-indigo-600 rounded-lg transition-all"
          title="New Document"
        >
          <FilePlus size={16} />
        </button>
        <button
          onClick={() => setModals({ active: "newFolder", data: null })}
          className="p-2 text-amber-400 hover:text-white hover:bg-amber-600 rounded-lg transition-all"
          title="New Folder"
        >
          <FolderPlus size={16} />
        </button>
      </div>
        <div className="relative">
        <button
          onClick={() => setFilterPanelOpen((prev) => !prev)}
          className={`px-3 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all flex items-center gap-2 ${
            filterPanelOpen || hasActiveFilters
              ? "bg-indigo-600/20 border-indigo-500 text-indigo-400"
              : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"
          }`}
          title="Filter Documents"
        >
          <Filter size={14} /> 
          {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />}
        </button>

        <HomeFilterPanel
          filterPanelOpen={filterPanelOpen}
          setFilterPanelOpen={setFilterPanelOpen}
          currentFilters={currentFilters}
          setCurrentFilters={setCurrentFilters}
        />
      </div>
      <div className="w-px h-5 bg-white/10"></div>

      <div className="flex gap-1 bg-[#0a0a0a] p-1 rounded-xl border border-white/5">
        <button
          onClick={() => setHomeViewMode("grid")}
          className={`p-2 rounded-lg transition-colors ${
            homeViewMode === "grid" ? "bg-[#1a1a1a] text-white" : "text-gray-600 hover:text-white"
          }`}
          title="Grid View"
        >
          <LayoutGrid size={14} />
        </button>
        <button
          onClick={() => setHomeViewMode("corkboard")}
          className={`p-2 rounded-lg transition-colors ${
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
          className={`p-2 rounded-lg transition-colors ${
            homeViewMode === "list" ? "bg-[#1a1a1a] text-white" : "text-gray-600 hover:text-white"
          }`}
          title="Outliner View"
        >
          <List size={14} />
        </button>
      </div>
     

      <div className="w-px h-5 bg-white/10"></div>

      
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
