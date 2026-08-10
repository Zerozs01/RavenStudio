import React from 'react';
import {
  Download,
  Filter,
  FlaskConical,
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
    <div className="w-full border-b border-[#212638] bg-gradient-to-r from-[#141824] via-[#0f121d] to-[#0a0c13] px-6 py-4 shadow-xl sticky top-0 z-20 backdrop-blur-md shrink-0 electron-drag">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 w-full">
        {/* Title & Subtitle */}
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-400 shadow-[0_0_15px_rgba(139,92,246,0.2)]">
            <FlaskConical size={18} />
          </div>
          <div>
            <div className="flex items-center gap-3">
              <h3 className="text-xl font-black italic uppercase tracking-wider bg-gradient-to-r from-white via-violet-100 to-violet-300 bg-clip-text text-transparent">
                Archive & Research
              </h3>
              <span className="text-[10px] font-mono font-bold bg-[#141824] px-2.5 py-0.5 rounded-full text-violet-300 border border-[#232a3d]">
                {filesCount} Items
              </span>
            </div>
            <p className="text-[11px] text-gray-400 font-medium">
              คลังข้อมูลอ้างอิง เอกสารการวิจัย และสื่อมวลชนประจำเรื่อง (The Alchemist&apos;s Library)
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto pr-36">
          <button
            onClick={onNewFolder}
            className="inline-flex items-center gap-2 bg-[#141824] hover:bg-[#1a2030] text-gray-300 hover:text-white font-bold text-xs px-3.5 py-2 rounded-2xl border border-[#252b3c] transition-all shrink-0"
          >
            <FolderPlus size={15} />
            <span>NEW FOLDER</span>
          </button>

          <button
            onClick={onImportAssets}
            className="inline-flex items-center gap-2 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 px-5 py-2 rounded-2xl text-white font-bold text-xs shadow-lg shadow-violet-500/25 hover:brightness-110 active:scale-95 transition-all shrink-0 border border-violet-400/30"
          >
            <Download size={15} strokeWidth={2.5} />
            <span>IMPORT</span>
          </button>

          <div className="relative flex items-center">
            <Link size={13} className="absolute left-3.5 text-gray-500 pointer-events-none" />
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
              className={`w-44 pl-9 pr-3 py-1.5 bg-[#0d1017] border border-[#252b3c] rounded-2xl text-xs text-white placeholder-gray-500 outline-none focus:border-violet-500/60 focus:ring-1 focus:ring-violet-500/30 transition-all ${linkSaving ? 'opacity-50' : ''}`}
            />
            {linkSaving && (
              <div className="absolute right-2.5 w-3 h-3 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
            )}
          </div>

          <div className="h-4 w-px bg-white/10 mx-1 hidden sm:block" />

          <button
            onClick={onToggleFilterPanel}
            className={`px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider rounded-2xl border transition-all flex items-center gap-2 ${
              filterPanelOpen || hasActiveFilters
                ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                : 'bg-[#0d1017] border-[#252b3c] text-gray-400 hover:text-white hover:border-violet-500/40'
            }`}
          >
            <Filter size={14} /> Filter
            {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-violet-300 animate-pulse" />}
          </button>

          <div className="flex bg-[#0d1017] rounded-2xl p-1 border border-[#252b3c]">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-xl transition-colors ${viewMode === 'grid' ? 'bg-violet-500/20 text-violet-200' : 'text-gray-500 hover:text-violet-200'}`}
              title="Grid View"
            >
              <Grid size={15} />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-xl transition-colors ${viewMode === 'list' ? 'bg-violet-500/20 text-violet-200' : 'text-gray-500 hover:text-violet-200'}`}
              title="List View"
            >
              <ListIcon size={15} />
            </button>
          </div>

          <button
            onClick={onTogglePreviewPanel}
            className={`p-2 rounded-2xl border transition-colors ${
              previewPanelOpen
                ? 'bg-violet-500/20 border-violet-400 text-violet-200'
                : 'bg-[#0d1017] border-[#252b3c] text-gray-400 hover:text-violet-200 hover:border-violet-500/40'
            }`}
            title={previewPanelOpen ? 'Hide Preview Panel' : 'Show Preview Panel'}
          >
            {previewPanelOpen ? <PanelRightClose size={15} /> : <PanelRightOpen size={15} />}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ResearchToolbar;
