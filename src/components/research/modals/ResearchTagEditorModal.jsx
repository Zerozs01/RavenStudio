import React from "react";
import { Hash } from "lucide-react";
import { TagInputWithAutocomplete } from "../../TagInput";

const ResearchTagEditorModal = ({
  tagEditorModal,
  setTagEditorModal,
  dbTags,
  onCreateTag,
  onClose,
  onSave,
}) => {
  if (!tagEditorModal.visible) return null;

  return (
    <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-96">
        <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
          <Hash size={16} className="text-indigo-400" /> Manage Tags
        </h3>
        <p className="text-xs text-gray-500 mb-4 truncate">File: {tagEditorModal.file?.name}</p>

        <div className="mb-4">
          <TagInputWithAutocomplete
            value={tagEditorModal.tags}
            onChange={(newTags) => setTagEditorModal((prev) => ({ ...prev, tags: newTags }))}
            allTags={dbTags}
            onCreateTag={onCreateTag}
            placeholder="Search or create tags..."
          />
        </div>

        <div className="flex gap-2 justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
          >
            Save Tags
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchTagEditorModal;
