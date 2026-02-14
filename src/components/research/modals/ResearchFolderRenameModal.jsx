import React from "react";

const ResearchFolderRenameModal = ({
  renameModal,
  setRenameModal,
  onClose,
  onRename,
}) => {
  if (!renameModal.visible) return null;

  return (
    <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
        <h3 className="text-sm font-bold text-white mb-4">Rename Folder</h3>
        <input
          type="text"
          value={renameModal.newName}
          onChange={(event) =>
            setRenameModal((prev) => ({ ...prev, newName: event.target.value }))
          }
          onKeyDown={(event) => event.key === "Enter" && onRename()}
          className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500 mb-4"
          autoFocus
        />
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

export default ResearchFolderRenameModal;
