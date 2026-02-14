import React from "react";
import { FileText } from "lucide-react";

const ResearchFileRenameModal = ({
  fileRenameModal,
  setFileRenameModal,
  onClose,
  onRename,
}) => {
  if (!fileRenameModal.visible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[260] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-96">
        <div className="flex items-center gap-3 mb-4">
          <div className="p-2 bg-indigo-500/20 rounded-lg">
            <FileText size={18} className="text-indigo-400" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">Rename File</h3>
            <p className="text-[10px] text-gray-500">
              Change display name (doesn't rename physical file)
            </p>
          </div>
        </div>

        <input
          type="text"
          value={fileRenameModal.newName}
          onChange={(event) =>
            setFileRenameModal((prev) => ({ ...prev, newName: event.target.value }))
          }
          onKeyDown={(event) => {
            if (event.key === "Enter") onRename();
            if (event.key === "Escape") onClose();
          }}
          placeholder="New display name..."
          className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500"
          autoFocus
        />

        <p className="text-[9px] text-gray-600 mt-2 mb-4">
          This changes the display name in RavenStudio and will be used when exporting.
        </p>

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
          >
            Cancel
          </button>
          <button
            onClick={onRename}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
          >
            Rename
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchFileRenameModal;
