import React from 'react';
import {
  Download,
  Filter,
  FolderPlus,
  Grid,
  Link,
  List as ListIcon,
  PanelRightClose,
  PanelRightOpen,
} from 'lucide-react';

const ResearchToolbar = ({
  filesCount,
  onNewFolder,
  onImportAssets,
  quickLinkInput,
  setQuickLinkInput,
  onQuickSaveLink,
  linkSaving,
  filterPanelOpen,
  hasActiveFilters,
  onToggleFilterPanel,
  viewMode,
  setViewMode,
  previewPanelOpen,
  onTogglePreviewPanel,
}) => {
  return (
    <div className="h-14 px-4 border-b border-white/10 flex items-center justify-between bg-[#0a0a0a] shrink-0">
      <div>
        <h1 className="text-lg font-bold text-[#FFD166]">
          Archive & Research
        </h1>
        <p className="text-[10px] text-gray-500 flex items-center gap-1">
          The Alchemist&apos;s Library <span className="w-1 h-1 rounded-full bg-gray-500" /> {filesCount} items
        </p>
      </div>

      <div className="flex items-center gap-3">
        <button
          onClick={onNewFolder}
          className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-wider rounded-lg border border-white/10 transition-colors flex items-center gap-2"
        >
          <FolderPlus size={14} /> New Folder
        </button>
        <button
          onClick={onImportAssets}
          className="px-4 py-1.5 bg-[#FFD166] hover:brightness-110 text-[#111] text-xs font-bold uppercase tracking-wider rounded-lg shadow-lg shadow-[#FFD166]/20 transition-all flex items-center gap-2"
        >
          <Download size={14} /> Import Assets
        </button>

        <div className="relative flex items-center">
          <Link size={14} className="absolute left-3 text-gray-500 pointer-events-none" />
          <input
            type="url"
            placeholder="Paste URL & Enter..."
            value={quickLinkInput}
            onChange={(e) => setQuickLinkInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && quickLinkInput.trim()) {
                onQuickSaveLink(quickLinkInput);
              }
            }}
            disabled={linkSaving}
            className={`w-44 pl-9 pr-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 transition-all ${linkSaving ? 'opacity-50' : ''}`}
          />
          {linkSaving && (
            <div className="absolute right-2 w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
          )}
        </div>

        <div className="h-4 w-px bg-white/10 mx-2" />

        <div className="relative">
          <button
            onClick={onToggleFilterPanel}
            className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all flex items-center gap-2 ${
              filterPanelOpen || hasActiveFilters
                ? 'bg-[#FFD166]/20 border-[#FFD166] text-[#FFD166]'
                : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
            }`}
          >
            <Filter size={14} /> Filter
            {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-[#FFD166] animate-pulse" />}
          </button>
        </div>

        <div className="flex bg-black rounded-lg p-0.5 border border-white/10">
          <button
            onClick={() => setViewMode('grid')}
            className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white/20 text-white' : 'text-gray-500 hover:text-white'}`}
          >
            <Grid size={16} />
          </button>
          <button
            onClick={() => setViewMode('list')}
            className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white/20 text-white' : 'text-gray-500 hover:text-white'}`}
          >
            <ListIcon size={16} />
          </button>
        </div>

        <button
          onClick={onTogglePreviewPanel}
          className={`p-1.5 rounded-lg border transition-colors ${
            previewPanelOpen
              ? 'bg-[#FFD166]/20 border-[#FFD166] text-[#FFD166]'
              : 'bg-white/5 border-white/10 text-gray-500 hover:text-white'
          }`}
          title={previewPanelOpen ? 'Hide Preview Panel' : 'Show Preview Panel'}
        >
          {previewPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
        </button>
      </div>
    </div>
  );
};

export default ResearchToolbar;
