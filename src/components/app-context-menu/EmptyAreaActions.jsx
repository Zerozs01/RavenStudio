import React from "react";
import { Plus } from "lucide-react";

const EmptyAreaActions = ({ onNewFolder, onNewDocument }) => {
  return (
    <div className="p-2">
      <button
        onClick={onNewFolder}
        className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2 rounded-lg"
      >
        <Plus size={12} /> New Folder
      </button>
      <button
        onClick={onNewDocument}
        className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2 rounded-lg"
      >
        <Plus size={12} /> New Document
      </button>
    </div>
  );
};

export default EmptyAreaActions;
