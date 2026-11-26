import React, { useCallback } from 'react';
import { Moon, PanelLeft, Sun } from 'lucide-react';
import SidebarMainMenu from './sidebar/SidebarMainMenu';
import SidebarLayersPanel from './sidebar/SidebarLayersPanel';
import SidebarTemplatesPanel from './sidebar/SidebarTemplatesPanel';
import SidebarToolsPanel from './sidebar/SidebarToolsPanel';
import SidebarScenePanel from './sidebar/SidebarScenePanel';
import SidebarSettingsPanel from './sidebar/SidebarSettingsPanel';
import { useUIStore } from '../../../stores';

const CanvasEntityPalette = ({
  canvasName = 'Untitled Canvas',
  addTextNode,
  addSceneNode,
  addImageNode,
  onOpenResearchBrowser,
  onCreateCharacter,
  onCreatePlace,
  characters = [],
  places = [],
  scenes = [],
  addCharacterNode,
  addPlaceNode,
  selectedEdgeStyle,
  onSelectEdgeStyle,
  edgeStyles = {},
  onTogglePalette,
  activeSidebarMenu,
  setActiveSidebarMenu,
  pages = [],
  activePageId,
  onSwitchPage,
  onAddPage,
  onRenamePage,
  onRemovePage,
  onDuplicatePage,
  nodes = [],
  onSelectNode,
  onLayerContextMenu,
  onToggleNodeVisibility,
  onToggleNodeLock,
  onReorderZIndex,
  onReorderLayer,
  templates = [],
  onApplyTemplate,
  onDeleteCustomTemplate,
  hasSelectedFrame = false,
  selectedFrameLabel = '',
  onSaveSelectedFrameTemplate,
}) => {
  const handleClose = useCallback(() => {
    setActiveSidebarMenu(null);
  }, [setActiveSidebarMenu]);

  // Render the appropriate detail panel based on active tab
  const renderDetailPanel = useCallback(() => {
    switch (activeSidebarMenu) {
      case 'layers':
        return (
          <SidebarLayersPanel
            pages={pages}
            activePageId={activePageId}
            onSwitchPage={onSwitchPage}
            onAddPage={onAddPage}
            onRenamePage={onRenamePage}
            onRemovePage={onRemovePage}
            onDuplicatePage={onDuplicatePage}
            nodes={nodes}
            onSelectNode={onSelectNode}
            onLayerContextMenu={onLayerContextMenu}
            onToggleNodeVisibility={onToggleNodeVisibility}
            onToggleNodeLock={onToggleNodeLock}
            onReorderZIndex={onReorderZIndex}
            onReorderLayer={onReorderLayer}
            onClose={handleClose}
          />
        );
      case 'templates':
        return (
          <SidebarTemplatesPanel
            templates={templates}
            onApplyTemplate={onApplyTemplate}
            onDeleteCustomTemplate={onDeleteCustomTemplate}
            hasSelectedFrame={hasSelectedFrame}
            selectedFrameLabel={selectedFrameLabel}
            onSaveSelectedFrameTemplate={onSaveSelectedFrameTemplate}
            onClose={handleClose}
          />
        );
      case 'tools':
        return (
          <SidebarToolsPanel
            addTextNode={addTextNode}
            addSceneNode={addSceneNode}
            addImageNode={addImageNode}
            onOpenResearchBrowser={onOpenResearchBrowser}
            onClose={handleClose}
          />
        );
      case 'scene':
        return (
          <SidebarScenePanel
            characters={characters}
            places={places}
            scenes={scenes}
            addCharacterNode={addCharacterNode}
            addPlaceNode={addPlaceNode}
            addSceneNode={addSceneNode}
            onCreateCharacter={onCreateCharacter}
            onCreatePlace={onCreatePlace}
            onClose={handleClose}
          />
        );

      case 'settings':
        return (
          <SidebarSettingsPanel
            selectedEdgeStyle={selectedEdgeStyle}
            onSelectEdgeStyle={onSelectEdgeStyle}
            edgeStyles={edgeStyles}
            onClose={handleClose}
          />
        );
      default:
        return null;
    }
  }, [
    activeSidebarMenu,
    pages,
    activePageId,
    onSwitchPage,
    onAddPage,
    onRenamePage,
    onRemovePage,
    onDuplicatePage,
    nodes,
    onSelectNode,
    onLayerContextMenu,
    onToggleNodeVisibility,
    onToggleNodeLock,
    onReorderZIndex,
    onReorderLayer,
    templates,
    onApplyTemplate,
    onDeleteCustomTemplate,
    hasSelectedFrame,
    selectedFrameLabel,
    onSaveSelectedFrameTemplate,
    handleClose,
    addTextNode,
    addSceneNode,
    addImageNode,
    onOpenResearchBrowser,
    onCreateCharacter,
    onCreatePlace,
    characters,
    places,
    scenes,
    addCharacterNode,
    addPlaceNode,
    selectedEdgeStyle,
    onSelectEdgeStyle,
    edgeStyles,
  ]);



  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const toggleCanvasTheme = useUIStore((state) => state.toggleCanvasTheme);
  const isLight = canvasTheme === 'light';

  return (
    <div className={`flex h-full select-none z-30 relative shrink-0 transition-colors ${
      isLight ? 'bg-white border-r border-slate-200' : 'bg-[#1e1e1e] border-r border-[#333333]'
    }`}>
      {/* Level 1: Main vertical bar */}
      <SidebarMainMenu
        activeMenu={activeSidebarMenu}
        setActiveMenu={setActiveSidebarMenu}
        onToggleCollapse={onTogglePalette}
      />

      {/* Level 2: Sliding detail panel */}
      <div
        className={`
          transition-all duration-300 ease-in-out h-full overflow-hidden
          ${isLight ? 'bg-white' : 'bg-[#252526]'}
          ${activeSidebarMenu ? (isLight ? 'w-52 border-r border-slate-200' : 'w-52 border-r border-[#333333]') : 'w-0 border-r-0'}
        `}
      >
        <div className="w-52 h-full flex flex-col">
          {/* Top Canvas Name + Sidebar Toggle Row */}
          <div className={`px-3 py-2.5 border-b flex items-center justify-between gap-2 shrink-0 ${
            isLight ? 'border-slate-200 bg-white' : 'border-[#333333] bg-[#252526]'
          }`}>
            <span
              className={`text-xs font-semibold truncate ${isLight ? 'text-slate-900' : 'text-white'}`}
              title={canvasName || 'Untitled Canvas'}
            >
              {canvasName || 'Untitled Canvas'}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={toggleCanvasTheme}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  isLight
                    ? 'text-amber-600 hover:bg-slate-100'
                    : 'text-[#CFB580] hover:bg-white/10'
                }`}
                title={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
                aria-label={isLight ? 'Switch to Dark Mode' : 'Switch to Light Mode'}
              >
                {isLight ? <Moon size={14} /> : <Sun size={14} />}
              </button>
              <button
                type="button"
                onClick={onTogglePalette}
                className={`p-1 rounded-md transition-colors cursor-pointer ${
                  isLight
                    ? 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                    : 'text-gray-400 hover:text-white hover:bg-white/10'
                }`}
                title="ซ่อน/แสดง Sidebar"
                aria-label="Toggle Sidebar"
              >
                <PanelLeft size={15} />
              </button>
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-hidden">
            {renderDetailPanel()}
          </div>
        </div>
      </div>
    </div>
  );
};

export default React.memo(CanvasEntityPalette);
