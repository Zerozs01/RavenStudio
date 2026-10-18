import React, { useCallback } from 'react';
import SidebarMainMenu from './sidebar/SidebarMainMenu';
import SidebarLayersPanel from './sidebar/SidebarLayersPanel';
import SidebarTemplatesPanel from './sidebar/SidebarTemplatesPanel';
import SidebarToolsPanel from './sidebar/SidebarToolsPanel';
import SidebarScenePanel from './sidebar/SidebarScenePanel';
import SidebarSettingsPanel from './sidebar/SidebarSettingsPanel';

const CanvasEntityPalette = ({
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
  onToggleNodeVisibility,
  onToggleNodeLock,
  onReorderZIndex,
  templates = [],
  onApplyTemplate,
  onDeleteCustomTemplate,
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
            onToggleNodeVisibility={onToggleNodeVisibility}
            onToggleNodeLock={onToggleNodeLock}
            onReorderZIndex={onReorderZIndex}
            onClose={handleClose}
          />
        );
      case 'templates':
        return (
          <SidebarTemplatesPanel
            templates={templates}
            onApplyTemplate={onApplyTemplate}
            onDeleteCustomTemplate={onDeleteCustomTemplate}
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
    onToggleNodeVisibility,
    onToggleNodeLock,
    onReorderZIndex,
    templates,
    onApplyTemplate,
    onDeleteCustomTemplate,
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



  return (
    <div className="flex h-full bg-[#0a0a0b] select-none z-30 relative shrink-0">
      {/* Level 1: Main vertical bar */}
      <SidebarMainMenu
        activeMenu={activeSidebarMenu}
        setActiveMenu={setActiveSidebarMenu}
        onToggleCollapse={onTogglePalette}
      />

      {/* Level 2: Sliding detail panel */}
      <div
        className={`
          transition-all duration-300 ease-in-out h-full overflow-hidden bg-[#0c0c0e]
          ${activeSidebarMenu ? 'w-64 border-r border-white/5' : 'w-0 border-r-0'}
        `}
      >
        <div className="w-64 h-full">
          {renderDetailPanel()}
        </div>
      </div>
    </div>
  );
};

export default React.memo(CanvasEntityPalette);
