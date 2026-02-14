import React from "react";
import {
  Folder,
  FolderPlus,
  Hash,
} from "lucide-react";
import { TagInputWithAutocomplete } from "../TagInput";
import MediaPreviewModal from "../MediaPreviewModal";
import ResearchFilePropertiesModal from "./modals/ResearchFilePropertiesModal";
import ResearchFileRenameModal from "./modals/ResearchFileRenameModal";
import ResearchExportOptionsModal from "./modals/ResearchExportOptionsModal";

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

      <ResearchFilePropertiesModal
        propertiesPopup={propertiesPopup}
        setPropertiesPopup={setPropertiesPopup}
        onClose={() => setPropertiesPopup(EMPTY_PROPERTIES_POPUP)}
        onSave={saveProperties}
      />

      <ResearchFileRenameModal
        fileRenameModal={fileRenameModal}
        setFileRenameModal={setFileRenameModal}
        onClose={() => setFileRenameModal(EMPTY_FILE_RENAME_MODAL)}
        onRename={handleFileRename}
      />

      <ResearchExportOptionsModal
        exportModal={exportModal}
        onClose={() => setExportModal(EMPTY_EXPORT_MODAL)}
        onExport={performExport}
      />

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
