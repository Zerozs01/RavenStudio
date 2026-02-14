import React from "react";
import { FolderPlus } from "lucide-react";

const ResearchNewFolderModal = ({
  showFolderModal,
  setShowFolderModal,
  newFolderName,
  setNewFolderName,
  onCreate,
}) => {
  if (!showFolderModal) return null;

  return (
    <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80 transform scale-100 animate-in zoom-in-95 duration-200">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <FolderPlus size={16} className="text-yellow-500" /> New Folder
        </h3>
        <input
          autoFocus
          type="text"
          placeholder="Enter folder name..."
          value={newFolderName}
          onChange={(event) => setNewFolderName(event.target.value)}
          onKeyDown={(event) => event.key === "Enter" && onCreate()}
          className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none mb-4"
        />
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setShowFolderModal(false)}
            className="px-3 py-1.5 text-xs text-gray-400 hover:text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onCreate}
            className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchNewFolderModal;
