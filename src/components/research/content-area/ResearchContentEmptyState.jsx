import React from "react";
import { Download } from "lucide-react";

const ResearchContentEmptyState = ({ onImportAssets }) => {
  return (
    <div
      onClick={onImportAssets}
      className="flex flex-col items-center justify-center h-64 text-gray-500 border-2 border-dashed border-white/10 rounded-xl hover:border-violet-500/30 hover:bg-violet-500/5 transition-all cursor-pointer group"
    >
      <div className="p-4 bg-white/5 rounded-full mb-4 group-hover:scale-110 transition-transform">
        <Download size={32} className="opacity-50" />
      </div>
      <p className="font-medium text-gray-300">This folder is empty</p>
      <p className="text-xs mt-2">Click to import files or drag & drop here</p>
      <p className="text-[10px] uppercase tracking-widest mt-4 text-gray-600">
        Supports PNG, JPG, PDF, MD
      </p>
    </div>
  );
};

export default React.memo(ResearchContentEmptyState);
