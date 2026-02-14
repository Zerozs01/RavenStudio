import React from "react";
import {
  Download,
  Eye,
  FileText,
  Folder,
  FolderPlus,
  Hash,
  Link,
  MessageSquare,
  X,
} from "lucide-react";
import { TagInputWithAutocomplete } from "../TagInput";
import MediaPreviewModal from "../MediaPreviewModal";

const EMPTY_PROPERTIES_POPUP = {
  visible: false,
  item: null,
  sourceUrl: "",
  artistUrl: "",
  notes: "",
};

const EMPTY_FILE_RENAME_MODAL = { visible: false, file: null, newName: "" };
const EMPTY_EXPORT_MODAL = { visible: false, items: [], type: "file" };
const EMPTY_RENAME_MODAL = { visible: false, folder: null, newName: "" };
const EMPTY_PROPERTIES_MODAL = { visible: false, folder: null, stats: null };
const EMPTY_SUBFOLDER_MODAL = { visible: false, parentFolder: null, name: "" };
const EMPTY_TAG_EDITOR_MODAL = { visible: false, file: null, tags: [] };
const EMPTY_COLOR_PICKER_MODAL = { visible: false, folder: null, color: null };

const ResearchModals = ({
  previewItem,
  setPreviewItem,
  propertiesPopup,
  setPropertiesPopup,
  saveProperties,
  fileRenameModal,
  setFileRenameModal,
  handleFileRename,
  exportModal,
  setExportModal,
  performExport,
  renameModal,
  setRenameModal,
  handleRename,
  propertiesModal,
  setPropertiesModal,
  subFolderModal,
  setSubFolderModal,
  confirmNewSubFolder,
  tagEditorModal,
  setTagEditorModal,
  dbTags,
  handleCreateTag,
  saveFileTags,
  colorPickerModal,
  setColorPickerModal,
  folderColors,
  saveFolderColor,
  showFolderModal,
  setShowFolderModal,
  newFolderName,
  setNewFolderName,
  confirmNewFolder,
}) => {
  return (
    <>
      {previewItem && (
        <MediaPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}

      {propertiesPopup.visible && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-96">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Link size={16} className="text-indigo-400" /> Properties
              </h3>
              <button
                onClick={() => setPropertiesPopup(EMPTY_PROPERTIES_POPUP)}
                className="p-1 hover:bg-white/10 rounded"
              >
                <X size={14} className="text-gray-500" />
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-4 truncate">
              File: {propertiesPopup.item?.name}
            </p>

            <div className="space-y-4">
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">
                  Source URL
                </label>
                <input
                  type="url"
                  value={propertiesPopup.sourceUrl}
                  onChange={(e) =>
                    setPropertiesPopup((prev) => ({ ...prev, sourceUrl: e.target.value }))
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
                  onChange={(e) =>
                    setPropertiesPopup((prev) => ({ ...prev, artistUrl: e.target.value }))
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
                  onChange={(e) =>
                    setPropertiesPopup((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Prompts, passwords, thoughts..."
                  rows={3}
                  className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>
            </div>

            <div className="flex gap-2 justify-end mt-6">
              <button
                onClick={() => setPropertiesPopup(EMPTY_PROPERTIES_POPUP)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                onClick={saveProperties}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
              >
                Save Properties
              </button>
            </div>
          </div>
        </div>
      )}

      {fileRenameModal.visible && (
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
              onChange={(e) =>
                setFileRenameModal((prev) => ({ ...prev, newName: e.target.value }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") handleFileRename();
                if (e.key === "Escape") setFileRenameModal(EMPTY_FILE_RENAME_MODAL);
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
                onClick={() => setFileRenameModal(EMPTY_FILE_RENAME_MODAL)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleFileRename}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {exportModal.visible && (
        <div className="fixed inset-0 z-[280] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0a0a12] border border-white/10 rounded-2xl shadow-2xl w-[420px] overflow-hidden">
            <div className="p-6 pb-4 flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-indigo-500/30 to-purple-500/30 rounded-xl">
                <Download size={28} className="text-indigo-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Export Options</h2>
                <p className="text-sm text-gray-500">
                  {exportModal.items.length}{" "}
                  {exportModal.type === "folder" ? "folder" : "file"}
                  {exportModal.items.length > 1 ? "s" : ""} selected
                </p>
              </div>
            </div>

            <div className="px-6 py-4 border-t border-b border-white/5 bg-white/[0.02]">
              <p className="text-sm text-gray-300 mb-1">
                Do you want to include tags in the exported files?
              </p>
              <p className="text-xs text-gray-500">
                Tags will be embedded as IPTC/XMP metadata (Keywords), readable by
                Windows Explorer, Lightroom, etc.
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
                onClick={() => performExport(false)}
                className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-gray-300 hover:text-white transition-all group"
              >
                <X size={18} className="text-red-400 group-hover:scale-110 transition-transform" />
                <span className="font-medium">No Tags</span>
                <span className="text-xs text-gray-500 ml-1">(Clean Export)</span>
              </button>

              <button
                onClick={() => performExport(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-500 hover:to-blue-400 rounded-xl text-white font-medium transition-all shadow-lg shadow-indigo-500/20 group"
              >
                <Hash size={18} className="group-hover:rotate-12 transition-transform" />
                <span>With Tags</span>
                <span className="text-xs text-indigo-200 ml-1">(Embed Metadata)</span>
              </button>

              <button
                onClick={() => setExportModal(EMPTY_EXPORT_MODAL)}
                className="w-full py-2 text-sm text-gray-500 hover:text-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {renameModal.visible && (
        <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
            <h3 className="text-sm font-bold text-white mb-4">Rename Folder</h3>
            <input
              type="text"
              value={renameModal.newName}
              onChange={(e) => setRenameModal((prev) => ({ ...prev, newName: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && handleRename()}
              className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500 mb-4"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setRenameModal(EMPTY_RENAME_MODAL)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleRename}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {propertiesModal.visible && propertiesModal.stats && (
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
                onClick={() => setPropertiesModal(EMPTY_PROPERTIES_MODAL)}
                className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {subFolderModal.visible && (
        <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
            <h3 className="text-sm font-bold text-white mb-1">New Sub-folder</h3>
            <p className="text-xs text-gray-500 mb-4">Inside: {subFolderModal.parentFolder?.name}</p>
            <input
              type="text"
              value={subFolderModal.name}
              onChange={(e) => setSubFolderModal((prev) => ({ ...prev, name: e.target.value }))}
              onKeyDown={(e) => e.key === "Enter" && confirmNewSubFolder()}
              placeholder="Folder name..."
              className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500 mb-4"
              autoFocus
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setSubFolderModal(EMPTY_SUBFOLDER_MODAL)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                onClick={confirmNewSubFolder}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}

      {tagEditorModal.visible && (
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
                onCreateTag={handleCreateTag}
                placeholder="Search or create tags..."
              />
            </div>

            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setTagEditorModal(EMPTY_TAG_EDITOR_MODAL)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                onClick={saveFileTags}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
              >
                Save Tags
              </button>
            </div>
          </div>
        </div>
      )}

      {colorPickerModal.visible && (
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
                  onClick={() => saveFolderColor(color)}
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
                onClick={() => setColorPickerModal(EMPTY_COLOR_PICKER_MODAL)}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => saveFolderColor(null)}
                className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {showFolderModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80 transform scale-100 animate-in zoom-in-95 duration-200">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
              <FolderPlus size={16} className="text-yellow-500" /> New Folder
            </h3>
            <input
              autoFocus
              type="text"
              placeholder="Enter folder name..."
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && confirmNewFolder()}
              className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none mb-4"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setShowFolderModal(false)}
                className="px-3 py-1.5 text-xs text-gray-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmNewFolder}
                className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
              >
                Create
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ResearchModals;
