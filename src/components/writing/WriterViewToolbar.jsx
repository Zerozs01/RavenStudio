import React from "react";
import { FileText, GitCommit, LayoutGrid, List, PanelLeft, PanelRight } from "lucide-react";

const WriterViewToolbar = ({
  isBinderOpen,
  setBinderOpen,
  selectedScene,
  selectedChapter,
  getManuscript,
  getSelectedSceneObj,
  currentDocTitle,
  viewMode,
  setViewMode,
  isRightSidebarOpen,
  setRightSidebarOpen,
}) => {
  return (
    <div className="h-9 flex items-center justify-between px-3 border-b border-[#1a1a1a] bg-[#0a0a0a]">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setBinderOpen(!isBinderOpen)}
          className={`p-1.5 rounded hover:bg-white/10 transition-colors ${
            isBinderOpen ? "text-indigo-400" : "text-gray-600 hover:text-white"
          }`}
          title={isBinderOpen ? "Hide Binder" : "Show Binder"}
        >
          <PanelLeft size={14} />
        </button>
        <span className="text-[9px] text-gray-600 font-mono uppercase">
          {selectedScene
            ? `${getManuscript()[selectedScene.chapterIdx]?.title} -> ${getSelectedSceneObj()?.title}`
            : selectedChapter !== null
              ? getManuscript()[selectedChapter]?.title
              : currentDocTitle}
        </span>
      </div>

      <div className="flex items-center gap-1 bg-[#0d0d0d] rounded-lg p-0.5 border border-white/5">
        <button
          onClick={() => setViewMode("document")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
            viewMode === "document"
              ? "bg-indigo-600 text-white shadow-md"
              : "text-gray-500 hover:text-white"
          }`}
          title="Document Editor"
        >
          <FileText size={13} />
          <span>Editor</span>
        </button>
         <button
          onClick={() => setViewMode("timeline")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
            viewMode === "timeline"
              ? "bg-indigo-600 text-white shadow-md"
              : "text-gray-500 hover:text-white"
          }`}
          title="Pulse Timeline View"
        >
          <GitCommit size={13} />
          <span>Timeline</span>
        </button>

        <button
          onClick={() => setViewMode("outline")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
            viewMode === "outline"
              ? "bg-indigo-600 text-white shadow-md"
              : "text-gray-500 hover:text-white"
          }`}
          title="Outline Ledger Table"
        >
          <List size={13} />
          <span>Outline</span>
        </button>

        <button
          onClick={() => setViewMode("corkboard")}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-[10px] font-bold transition-all ${
            viewMode === "corkboard"
              ? "bg-indigo-600 text-white shadow-md"
              : "text-gray-500 hover:text-white"
          }`}
          title="Corkboard Index Cards Grid"
        >
          <LayoutGrid size={13} />
          <span>Corkboard</span>
        </button>

       
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={() => setRightSidebarOpen(!isRightSidebarOpen)}
          className={`p-1.5 rounded hover:bg-white/10 transition-colors ${isRightSidebarOpen ? "text-indigo-400" : "text-gray-600 hover:text-white"}`}
          title="Toggle Inspector"
        >
          <PanelRight size={14} />
        </button>
      </div>
    </div>
  );
};

export default WriterViewToolbar;
