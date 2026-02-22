import React from "react";

const ResearchFolderColorModal = ({
  colorPickerModal,
  folderColors,
  onClose,
  onSaveColor,
  onReset,
}) => {
  if (!colorPickerModal.visible) return null;

  return (
    <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
        <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
          Change Folder Color
        </h3>
        <p className="text-xs text-gray-500 mb-4 truncate">Folder: {colorPickerModal.folder?.name}</p>

        <div className="grid grid-cols-6 gap-2 mb-4">
          {folderColors.map((color) => (
            <button
              key={color}
              onClick={() => onSaveColor(color)}
              className={`w-8 h-8 rounded-lg transition-transform hover:scale-110 ${
                colorPickerModal.color === color
                  ? "ring-2 ring-white ring-offset-2 ring-offset-[#111]"
                  : ""
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
        </div>

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
          >
            Cancel
          </button>
          <button
            onClick={onReset}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm"
          >
            Reset
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchFolderColorModal;
