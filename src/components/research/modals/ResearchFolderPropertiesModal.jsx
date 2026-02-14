import React from "react";
import { Folder } from "lucide-react";

const ResearchFolderPropertiesModal = ({ propertiesModal, onClose }) => {
  if (!propertiesModal.visible || !propertiesModal.stats) return null;

  return (
    <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
        <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
          <Folder size={16} className="text-yellow-500" /> Folder Properties
        </h3>
        <div className="space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-gray-500">Name</span>
            <span className="text-white font-medium">{propertiesModal.stats.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Path</span>
            <span className="text-white font-mono text-xs truncate max-w-[150px]">
              {propertiesModal.stats.path}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-gray-500">Items Inside</span>
            <span className="text-white">{propertiesModal.stats.itemCount}</span>
          </div>
        </div>
        <div className="mt-6 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchFolderPropertiesModal;
