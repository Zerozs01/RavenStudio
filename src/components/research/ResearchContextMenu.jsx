import React from 'react';
import { ExternalLink, Hash } from 'lucide-react';

const ResearchContextMenu = ({
  contextMenu,
  closeContextMenu,
  openTagEditor,
  openFileRenameModal,
  openPreview,
  handleExportFile,
  handleDelete,
  handleOpenLink,
  openRenameModal,
  handleNewSubFolder,
  openPropertiesModal,
  openColorPicker,
  handleExportFolder,
  handleDeleteFolder,
}) => {
  if (!contextMenu.visible) return null;

  return (
    <div
      className="fixed z-[200] bg-[#1a1a1a] border border-white/10 rounded-lg shadow-2xl py-2 min-w-[180px] animate-in fade-in zoom-in-95 duration-100"
      style={{ left: contextMenu.x, top: contextMenu.y }}
      onClick={(e) => e.stopPropagation()}
    >
      {contextMenu.targetType === 'file' && (
        <>
          <button onClick={openTagEditor} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <Hash size={14} className="text-indigo-400" /> Manage Tags
          </button>
          <button onClick={openFileRenameModal} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <span className="text-gray-400">✏️</span> Rename
          </button>
          <button onClick={() => { openPreview(contextMenu.target); closeContextMenu(); }} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <span className="text-gray-400">👁️</span> Preview
          </button>
          <div className="border-t border-white/10 my-1" />
          <button onClick={handleExportFile} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-blue-400">
            <span>📤</span> Export
          </button>
          <button onClick={() => handleDelete(null, contextMenu.target)} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-red-400">
            <span>🗑️</span> Delete
          </button>
        </>
      )}

      {contextMenu.targetType === 'link' && (
        <>
          <button
            onClick={() => { handleOpenLink(contextMenu.target?.url); closeContextMenu(); }}
            className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-emerald-400"
          >
            <ExternalLink size={14} /> Open in Browser
          </button>
          <button onClick={openTagEditor} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <Hash size={14} className="text-indigo-400" /> Manage Tags
          </button>
          <button onClick={openFileRenameModal} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <span className="text-gray-400">✏️</span> Rename
          </button>
          <div className="border-t border-white/10 my-1" />
          <button onClick={() => handleDelete(null, contextMenu.target)} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-red-400">
            <span>🗑️</span> Delete
          </button>
        </>
      )}

      {contextMenu.targetType === 'folder' && (
        <>
          <button onClick={openTagEditor} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <Hash size={14} className="text-indigo-400" /> Manage Tags
          </button>
          <button onClick={openRenameModal} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <span className="text-gray-400">✏️</span> Rename
          </button>
          <button onClick={handleNewSubFolder} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <span className="text-gray-400">📂</span> New Sub-folder
          </button>
          <button onClick={openPropertiesModal} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <span className="text-gray-400">ℹ️</span> Properties
          </button>
          <button onClick={openColorPicker} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
            <span className="text-gray-400">🎨</span> Change Color
          </button>
          <div className="border-t border-white/10 my-1" />
          <button onClick={handleExportFolder} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-blue-400">
            <span>📤</span> Export Folder
          </button>
          <button onClick={handleDeleteFolder} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-red-400">
            <span>🗑️</span> Delete
          </button>
        </>
      )}
    </div>
  );
};

export default ResearchContextMenu;
