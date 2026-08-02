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
    <div className="flex items-center gap-2">
      <div className="flex bg-[#131622] rounded-xl border border-[#21273a]">
        <button
          onClick={onUndo}
          className="px-3 py-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-l-xl transition-colors"
          title="Undo (Ctrl+Z)"
        >
          <RotateCcw size={14} />
        </button>
        <button
          onClick={onRedo}
          className="px-3 py-2 text-gray-400 hover:text-white hover:bg-white/5 rounded-r-xl transition-colors border-l border-[#21273a]"
          title="Redo (Ctrl+Y)"
        >
          <RotateCcw size={14} className="scale-x-[-1]" />
        </button>
      </div>

      <button
        onClick={onSave}
        disabled={saveStatus === 'saving'}
        className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-xs transition-all shadow-sm ${
          saveStatus === 'saving'
            ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30 cursor-wait animate-pulse'
            : saveStatus === 'saved'
              ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
              : hasUnsavedChanges
                ? 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-md shadow-indigo-900/30'
                : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
        }`}
      >
        {saveStatus === 'saving' ? (
          <>
            <Loader2 size={14} className="animate-spin" /> Saving...
          </>
        ) : saveStatus === 'saved' ? (
          <>
            <Check size={14} /> Saved
          </>
        ) : (
          <>
            <Save size={14} /> {hasUnsavedChanges ? 'Save' : 'Saved'}
          </>
        )}
      </button>

      {onExportRelationships && (
        <button
          onClick={onExportRelationships}
          disabled={!hasRelationshipChanges}
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl font-bold text-xs transition-all shadow-sm ${
            hasRelationshipChanges
              ? 'bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 hover:bg-indigo-600 hover:text-white'
              : 'bg-[#131622] text-gray-500 cursor-not-allowed border border-[#21273a] opacity-50'
          }`}
          title="Export Canvas Relationships to Character Profiles"
        >
          <Network size={14} />
          Relations
        </button>
      )}

      {onToggleMiniMap && (
        <button
          onClick={onToggleMiniMap}
          className={`flex items-center gap-2 px-3 py-2 rounded-xl font-bold text-xs transition-colors ${
            isMiniMapVisible
              ? 'bg-indigo-500/15 text-indigo-300 border border-indigo-400/30 hover:bg-indigo-500/25'
              : 'bg-[#131622] hover:bg-white/5 text-gray-400 hover:text-white border border-[#21273a]'
          }`}
          title={isMiniMapVisible ? 'Hide MiniMap' : 'Show MiniMap'}
        >
          <LayoutGrid size={14} />
        </button>
      )}

      {onClose && (
        <button
          onClick={onClose}
          className="px-4 py-2 bg-[#131622] hover:bg-white/10 text-gray-300 hover:text-white rounded-xl font-bold text-xs transition-colors border border-[#21273a]"
        >
          Close
        </button>
      )}
    </div>
  );
};

export default CanvasTopToolbar;
