import React from 'react';
import { RotateCcw, Save, Check, Loader2, LayoutGrid, Network, Sun, Moon, Sliders, Download, X } from 'lucide-react';
import { useUIStore } from '../../../stores';

const CanvasTopToolbar = ({
  canvasName,
  onUndo,
  onRedo,
  onSave,
  onClose,
  saveStatus,
  hasUnsavedChanges,
  onToggleMiniMap,
  isMiniMapVisible,
  isInspectorOpen,
  onToggleInspector,
  hasRelationshipChanges,
  onExportRelationships,
  onExportImage,
}) => {

  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const toggleCanvasTheme = useUIStore((state) => state.toggleCanvasTheme);
  const isLight = canvasTheme === 'light';

  return (
    <header
      className={`w-full h-10 shrink-0 flex items-center justify-between px-3 border-b select-none z-50 transition-colors ${
        isLight
          ? 'bg-[#dbe0e6] text-slate-800 border-slate-300 shadow-sm'
          : 'bg-[#0e1114] text-white border-white/10'
      }`}
      style={{ WebkitAppRegion: 'drag' }}
    >
      {/* Left side: Canvas Title & Status */}
      <div className="flex items-center gap-3" style={{ WebkitAppRegion: 'no-drag' }}>
        <div className="flex items-center gap-2">
          <LayoutGrid size={15} className="text-[#578088]" />
          <h1 className="font-semibold text-xs tracking-wide truncate max-w-[200px]" title={canvasName || 'Untitled Canvas'}>
            {canvasName || 'Untitled Canvas'}
          </h1>
        </div>

        {/* Unsaved Badge */}
        {hasUnsavedChanges && (
          <span className="flex items-center gap-1 text-[10px] text-amber-400 bg-amber-400/10 px-1.5 py-0.5 rounded border border-amber-400/20 font-medium">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
            Unsaved
          </span>
        )}
      </div>

      {/* Middle: History & Actions */}
      <div className="flex items-center gap-1.5" style={{ WebkitAppRegion: 'no-drag' }}>
        {/* Undo */}
        <button
          onClick={onUndo}
          className={`p-1.5 rounded-lg border transition-colors ${
            isLight
              ? 'bg-black/5 text-slate-700 border-black/10 hover:bg-black/10'
              : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
          }`}
          title="Undo (Ctrl+Z)"
        >
          <RotateCcw size={12} />
        </button>

        {/* Redo */}
        <button
          onClick={onRedo}
          className={`p-1.5 rounded-lg border transition-colors ${
            isLight
              ? 'bg-black/5 text-slate-700 border-black/10 hover:bg-black/10'
              : 'bg-white/5 text-gray-300 border-white/10 hover:bg-white/10'
          }`}
          title="Redo (Ctrl+Y)"
        >
          <RotateCcw size={12} className="-scale-x-100" />
        </button>

        <div className={`w-[1px] h-4 mx-1 ${isLight ? 'bg-black/10' : 'bg-white/10'}`} />

        {/* Save Button */}
        <button
          onClick={onSave}
          disabled={saveStatus === 'saving'}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition-colors shadow-sm ${
            saveStatus === 'saving'
              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              : saveStatus === 'saved'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-[#578088] hover:bg-[#578088]/80 text-white'
          }`}
        >
          {saveStatus === 'saving' ? (
            <>
              <Loader2 size={12} className="animate-spin" /> Saving...
            </>
          ) : saveStatus === 'saved' ? (
            <>
              <Check size={12} /> Saved!
            </>
          ) : (
            <>
              <Save size={12} /> {hasUnsavedChanges ? 'Save' : 'Saved'}
            </>
          )}
        </button>

        {/* Relations Export */}
        {onExportRelationships && (
          <button
            onClick={onExportRelationships}
            disabled={!hasRelationshipChanges}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-xs transition-colors ${
              hasRelationshipChanges
                ? 'bg-[#CA7C4C] hover:bg-[#CA7C4C]/80 text-white shadow-md'
                : isLight
                  ? 'bg-black/5 text-slate-400 cursor-not-allowed border border-black/10 opacity-50'
                  : 'bg-white/5 text-gray-500 cursor-not-allowed border border-white/10 opacity-50'
            }`}
            title="Export Canvas Relationships to Character Profiles"
          >
            <Network size={12} />
            Relations
          </button>
        )}

        {/* Canvas Image Export */}
        {onExportImage && (
          <button
            onClick={() => onExportImage('png')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold text-xs transition-colors border ${
              isLight
                ? 'bg-black/5 hover:bg-black/10 text-slate-800 border-slate-300'
                : 'bg-white/5 hover:bg-white/10 text-white/90 border-white/10'
            }`}
            title="Export Canvas as High-Resolution PNG"
          >
            <Download size={12} className="text-[#578088]" />
            Export PNG
          </button>
        )}
      </div>

      {/* Right side: Theme, MiniMap, Close & Titlebar spacing */}
      <div className="flex items-center gap-2 pr-32" style={{ WebkitAppRegion: 'no-drag' }}>
        {/* Theme Switcher */}
        <button
          onClick={toggleCanvasTheme}
          className={`flex items-center justify-center p-1.5 rounded-lg border transition-colors ${
            isLight
              ? 'bg-amber-500/15 text-amber-700 border-amber-500/40 hover:bg-amber-500/25'
              : 'bg-white/5 text-amber-300 border-white/10 hover:bg-white/10'
          }`}
          title={canvasTheme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
        >
          {canvasTheme === 'dark' ? <Sun size={13} className="text-[#CFB580]" /> : <Moon size={13} className="text-[#578088]" />}
        </button>

        {/* MiniMap Toggle */}
        {onToggleMiniMap && (
          <button
            onClick={onToggleMiniMap}
            className={`flex items-center justify-center p-1.5 rounded-lg border transition-colors ${
              isMiniMapVisible
                ? 'bg-[#578088]/20 text-[#578088] border-[#578088]/40'
                : isLight
                  ? 'bg-black/5 text-slate-400 border-black/10 hover:bg-black/10'
                  : 'bg-white/5 text-gray-500 border-white/10 hover:bg-white/10'
            }`}
            title={isMiniMapVisible ? 'Hide MiniMap' : 'Show MiniMap'}
          >
            <LayoutGrid size={13} />
          </button>
        )}

        {/* Close Button */}
        {onClose && (
          <button
            onClick={onClose}
            className={`flex items-center justify-center p-1.5 rounded-lg border transition-colors ${
              isLight
                ? "bg-black/5 text-slate-500 border-black/10 hover:bg-rose-500/10 hover:text-rose-600"
                : "bg-white/5 text-gray-400 border-white/10 hover:bg-rose-500/20 hover:text-rose-400"
            }`}
            title="Close Canvas"
          >
            <X size={13} />
            <span className="text-[10px] ml-1 font-bold">Close</span>
          </button>
        )}

        {/* Right Design Inspector Toggle */}
        {onToggleInspector && (
          <button
            onClick={onToggleInspector}
            className={`flex items-center justify-center p-1.5 rounded-lg border transition-colors ${
              isInspectorOpen
                ? 'bg-[#578088]/20 text-[#578088] border-[#578088]/40 shadow-sm'
                : isLight
                  ? 'bg-black/5 text-slate-500 border-black/10 hover:bg-black/10'
                  : 'bg-white/5 text-gray-400 border-white/10 hover:bg-white/10'
            }`}
            title={isInspectorOpen ? 'Close Design Inspector' : 'Open Design Inspector'}
          >
            <Sliders size={13} />
          </button>
        )}
      </div>
    </header>
  );
};

export default CanvasTopToolbar;
