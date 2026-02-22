import React from "react";
import { Link, MessageSquare, X } from "lucide-react";

const ResearchFilePropertiesModal = ({
  propertiesPopup,
  setPropertiesPopup,
  onClose,
  onSave,
}) => {
  if (!propertiesPopup.visible) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-96">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Link size={16} className="text-indigo-400" /> Properties
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-white/10 rounded">
            <X size={14} className="text-gray-500" />
          </button>
        </div>
        <p className="text-xs text-gray-500 mb-4 truncate">File: {propertiesPopup.item?.name}</p>

        <div className="space-y-4">
          <div>
            <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">
              Source URL
            </label>
            <input
              type="url"
              value={propertiesPopup.sourceUrl}
              onChange={(event) =>
                setPropertiesPopup((prev) => ({ ...prev, sourceUrl: event.target.value }))
              }
              placeholder="https://pixiv.net/..."
              className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">
              Artist / Contact
            </label>
            <input
              type="url"
              value={propertiesPopup.artistUrl}
              onChange={(event) =>
                setPropertiesPopup((prev) => ({ ...prev, artistUrl: event.target.value }))
              }
              placeholder="https://twitter.com/..."
              className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 flex items-center gap-1">
              <MessageSquare size={10} /> Secret Notes
            </label>
            <textarea
              value={propertiesPopup.notes}
              onChange={(event) =>
                setPropertiesPopup((prev) => ({ ...prev, notes: event.target.value }))
              }
              placeholder="Prompts, passwords, thoughts..."
              rows={3}
              className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none"
            />
          </div>
        </div>

        <div className="flex gap-2 justify-end mt-6">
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
            Save Properties
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchFilePropertiesModal;
