import React from "react";
import { Download, Eye, Hash, X } from "lucide-react";

const ResearchExportOptionsModal = ({ exportModal, onClose, onExport }) => {
  if (!exportModal.visible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[280] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0a0a12] border border-white/10 rounded-2xl shadow-2xl w-[420px] overflow-hidden">
        <div className="p-6 pb-4 flex items-center gap-4">
          <div className="p-3 bg-gradient-to-br from-indigo-500/30 to-purple-500/30 rounded-xl">
            <Download size={28} className="text-indigo-400" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Export Options</h2>
            <p className="text-sm text-gray-500">
              {exportModal.items.length} {exportModal.type === "folder" ? "folder" : "file"}
              {exportModal.items.length > 1 ? "s" : ""} selected
            </p>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-b border-white/5 bg-white/[0.02]">
          <p className="text-sm text-gray-300 mb-1">
            Do you want to include tags in the exported files?
          </p>
          <p className="text-xs text-gray-500">
            Tags will be embedded as IPTC/XMP metadata (Keywords), readable by Windows
            Explorer, Lightroom, etc.
          </p>
        </div>

        <div className="mx-6 my-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
          <div className="flex items-start gap-3">
            <div className="p-1 bg-amber-500/20 rounded">
              <Eye size={14} className="text-amber-400" />
            </div>
            <div>
              <p className="text-sm font-medium text-amber-300">Ghost Mode Notice</p>
              <p className="text-xs text-amber-400/70 mt-0.5">
                "No Tags" keeps files clean with no trace of your organization system.
              </p>
            </div>
          </div>
        </div>

        <div className="p-6 pt-2 space-y-3">
          <button
            onClick={() => onExport(false)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-gray-300 hover:text-white transition-all group"
          >
            <X size={18} className="text-red-400 group-hover:scale-110 transition-transform" />
            <span className="font-medium">No Tags</span>
            <span className="text-xs text-gray-500 ml-1">(Clean Export)</span>
          </button>

          <button
            onClick={() => onExport(true)}
            className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-500 hover:to-blue-400 rounded-xl text-white font-medium transition-all shadow-lg shadow-indigo-500/20 group"
          >
            <Hash size={18} className="group-hover:rotate-12 transition-transform" />
            <span>With Tags</span>
            <span className="text-xs text-indigo-200 ml-1">(Embed Metadata)</span>
          </button>

          <button
            onClick={onClose}
            className="w-full py-2 text-sm text-gray-500 hover:text-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchExportOptionsModal;
