import React from "react";

const ResearchSubFolderModal = ({
  subFolderModal,
  setSubFolderModal,
  onClose,
  onCreate,
}) => {
  if (!subFolderModal.visible) return null;

  return (
    <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
        <h3 className="text-sm font-bold text-white mb-1">New Sub-folder</h3>
        <p className="text-xs text-gray-500 mb-4">Inside: {subFolderModal.parentFolder?.name}</p>
        <input
          type="text"
          value={subFolderModal.name}
          onChange={(event) =>
            setSubFolderModal((prev) => ({ ...prev, name: event.target.value }))
          }
          onKeyDown={(event) => event.key === "Enter" && onCreate()}
          placeholder="Folder name..."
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
            onClick={onCreate}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
          >
            Create
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchSubFolderModal;
