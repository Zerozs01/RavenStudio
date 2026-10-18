import React from 'react';
import { RotateCcw, Save, Check, Loader2, LayoutGrid, Network, Sun, Moon, Sliders } from 'lucide-react';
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
      {/* Left side: Logo, Tab & Document Tools */}
      <div className="flex items-center gap-2.5" style={{ WebkitAppRegion: 'no-drag' }}>
        {/* Brand Badge */}
        <span className="font-black text-[10px] tracking-widest text-[#578088] uppercase italic pr-1">
          RAVENSTUDIO
        </span>

        <div className="h-4 w-px bg-current opacity-20" />

        {/* Canvas Name Badge */}
        <div className={`flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold ${
          isLight ? 'bg-white/70 text-slate-800 border border-slate-300' : 'bg-white/10 text-white border border-white/10'
        }`}>
          <span className="truncate max-w-[180px]">{canvasName || 'Untitled Canvas'}</span>
        </div>

        <div className="h-4 w-px bg-current opacity-20" />

        {/* Undo / Redo */}
        <div className={`flex rounded-lg border transition-colors ${isLight ? 'bg-white/60 border-slate-300' : 'bg-white/5 border-white/10'}`}>
          <button
            onClick={onUndo}
            className={`p-1 px-2 rounded-l-lg transition-colors ${isLight ? 'text-slate-700 hover:bg-slate-200' : 'text-gray-400 hover:text-white hover:bg-white/10'}`}
            title="Undo (Ctrl+Z)"
          >
            <RotateCcw size={13} />
          </button>
          <button
            onClick={onRedo}
            className={`p-1 px-2 rounded-r-lg transition-colors border-l ${isLight ? 'text-slate-700 hover:bg-slate-200 border-slate-300' : 'text-gray-400 hover:text-white hover:bg-white/10 border-white/10'}`}
            title="Redo (Ctrl+Y)"
          >
            <RotateCcw size={13} className="scale-x-[-1]" />
          </button>
        </div>

        {/* Save Button */}
        <button
          onClick={onSave}
          disabled={saveStatus === 'saving'}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg font-bold text-xs transition-all ${
            saveStatus === 'saving'
              ? 'bg-[#CFB580]/80 text-black cursor-wait animate-pulse'
              : saveStatus === 'saved'
                ? 'bg-[#CFB580]/20 text-[#CFB580] border border-[#CFB580]/40'
                : hasUnsavedChanges
                  ? 'bg-[#578088] hover:bg-[#578088]/80 text-white shadow-md'
                  : 'bg-[#CFB580]/15 text-[#CFB580] border border-[#CFB580]/30'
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
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-xs transition-colors ${
              isMiniMapVisible
                ? 'bg-[#578088]/20 text-[#578088] border border-[#578088]/40'
                : isLight
                  ? 'bg-black/5 hover:bg-black/10 text-slate-700 border border-slate-300'
                  : 'bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10'
            }`}
            title={isMiniMapVisible ? 'Hide MiniMap' : 'Show MiniMap'}
          >
            <LayoutGrid size={13} />
          </button>
        )}

        {/* Design Inspector Toggle */}
        {onToggleInspector && (
          <button
            onClick={onToggleInspector}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg font-bold text-xs transition-colors ${
              isInspectorOpen
                ? 'bg-sky-500/20 text-sky-400 border border-sky-500/40'
                : isLight
                  ? 'bg-black/5 hover:bg-black/10 text-slate-700 border border-slate-300'
                  : 'bg-white/5 hover:bg-white/10 text-gray-400 hover:text-white border border-white/10'
            }`}
            title={isInspectorOpen ? 'Hide Design Inspector' : 'Show Design Inspector'}
          >
            <Sliders size={13} />
          </button>
        )}


        {/* Close Button */}
        {onClose && (
          <button
            onClick={onClose}
            className={`px-3 py-1 rounded-lg font-bold text-xs transition-colors ${
              isLight
                ? 'bg-slate-200 hover:bg-slate-300 text-slate-800'
                : 'bg-white/10 hover:bg-white/20 text-gray-200'
            }`}
          >
            Close
          </button>
        )}
      </div>
    </header>
  );
};

export default CanvasTopToolbar;
