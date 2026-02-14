import React from "react";
import { Edit3, FileText, Plus, Trash2 } from "lucide-react";

const ActionSection = ({
  target,
  onCreateSubfolder,
  onCreateSubTag,
  onRenameItem,
  onRenameTag,
  onDelete,
}) => {
  return (
    <div className="border-t border-white/5">
      {target?.type === "folder" && !target?._type && (
        <button
          onClick={onCreateSubfolder}
          className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
        >
          <Plus size={12} /> Create Subfolder
        </button>
      )}

      {target?._type === "tag" && (
        <button
          onClick={onCreateSubTag}
          className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
        >
          <Plus size={12} /> Create Sub-tag
        </button>
      )}

      {!target?._type && (
        <button
          onClick={onRenameItem}
          className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
        >
          <FileText size={12} /> Rename
        </button>
      )}

      {target?._type === "tag" && (
        <button
          onClick={onRenameTag}
          className="w-full px-4 py-2.5 text-left text-xs text-gray-400 hover:text-white hover:bg-white/5 transition-colors flex items-center gap-2"
        >
          <Edit3 size={12} /> Rename Tag
        </button>
      )}

      <button
        onClick={onDelete}
        className="w-full px-4 py-2.5 text-left text-xs text-red-400 hover:text-red-300 hover:bg-red-950/30 transition-colors flex items-center gap-2"
      >
        <Trash2 size={12} /> {target?._type === "tag" ? "Delete Tag" : "Move to Trash"}
      </button>
    </div>
  );
};

export default ActionSection;
