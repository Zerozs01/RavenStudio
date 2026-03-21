import React from 'react';
import { RotateCcw, Save, Check, Loader2, LayoutGrid, Network } from 'lucide-react';

const CanvasTopToolbar = ({
  onUndo,
  onRedo,
  onSave,
  onClose,
  saveStatus,
  hasUnsavedChanges,
  onToggleMiniMap,
  isMiniMapVisible,
  hasRelationshipChanges,
  onExportRelationships,
}) => {
  return (
    <div className="flex gap-2">
      <div className="flex bg-white/5 rounded-xl border border-white/10">
        <button
          onClick={onUndo}
          className="px-3 py-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-l-xl transition-colors"
          title="Undo (Ctrl+Z)"
        >
          <RotateCcw size={14} />
        </button>
        <button
          onClick={onRedo}
          className="px-3 py-2 text-gray-400 hover:text-white hover:bg-white/10 rounded-r-xl transition-colors border-l border-white/10"
          title="Redo (Ctrl+Y)"
        >
          <RotateCcw size={14} className="scale-x-[-1]" />
        </button>
      </div>

      <button
        onClick={onSave}
        disabled={saveStatus === 'saving'}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all ${
          saveStatus === 'saving'
            ? 'bg-yellow-600 text-white cursor-wait animate-pulse'
            : saveStatus === 'saved'
              ? 'bg-green-600 text-white shadow-lg shadow-green-900/50'
              : hasUnsavedChanges
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-900/50'
                : 'bg-green-900/30 text-green-500 border border-green-900/30'
        }`}
      >
        {saveStatus === 'saving' ? (
          <>
            <Loader2 size={14} className="animate-spin" /> Saving...
          </>
        ) : saveStatus === 'saved' ? (
          <>
            <Check size={14} /> Saved!
          </>
        ) : (
          <>
            <Save size={14} /> {hasUnsavedChanges ? 'Save' : 'Saved'}
          </>
        )}
      </button>

      {onToggleMiniMap && (
        <button
          onClick={onToggleMiniMap}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-xs transition-colors ${
            isMiniMapVisible
              ? 'bg-blue-500/15 text-blue-300 border border-blue-400/30 hover:bg-blue-500/25'
              : 'bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10'
          }`}
          title={isMiniMapVisible ? 'Hide MiniMap' : 'Show MiniMap'}
        >
          <LayoutGrid size={14} />
          MiniMap
        </button>
      )}

      {onExportRelationships && (
        <button
          onClick={onExportRelationships}
          disabled={!hasRelationshipChanges}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-xs transition-colors ${
            hasRelationshipChanges
              ? 'bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-900/50'
              : 'bg-white/5 text-gray-500 cursor-not-allowed border border-white/10 opacity-50'
          }`}
          title="Export Canvas Relationships to Character Profiles"
        >
          <Network size={14} />
          Export Relations
        </button>
      )}

      {onClose && (
        <button
          onClick={onClose}
          className="px-4 py-2 bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white rounded-xl font-bold text-xs transition-colors"
        >
          Close
        </button>
      )}
    </div>
  );
};

export default CanvasTopToolbar;
