import React, { useCallback } from 'react';
import SidebarMainMenu from './sidebar/SidebarMainMenu';
import SidebarToolsPanel from './sidebar/SidebarToolsPanel';
import SidebarElementsPanel from './sidebar/SidebarElementsPanel';
import SidebarScenePanel from './sidebar/SidebarScenePanel';
import SidebarResearchPanel from './sidebar/SidebarResearchPanel';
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
}) => {
  // Render the appropriate detail panel based on active tab
  const renderDetailPanel = useCallback(() => {
    switch (activeSidebarMenu) {
      case 'tools':
        return (
          <SidebarToolsPanel
            addTextNode={addTextNode}
            addSceneNode={addSceneNode}
            onClose={() => setActiveSidebarMenu(null)}
          />
        );
      case 'elements':
        return (
          <SidebarElementsPanel
            addTextNode={addTextNode}
            onClose={() => setActiveSidebarMenu(null)}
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
            onClose={() => setActiveSidebarMenu(null)}
          />
        );
      case 'research':
        return (
          <SidebarResearchPanel
            addImageNode={addImageNode}
            onOpenResearchBrowser={onOpenResearchBrowser}
            onClose={() => setActiveSidebarMenu(null)}
          />
        );
      case 'settings':
        return (
          <SidebarSettingsPanel
            selectedEdgeStyle={selectedEdgeStyle}
            onSelectEdgeStyle={onSelectEdgeStyle}
            edgeStyles={edgeStyles}
            onClose={() => setActiveSidebarMenu(null)}
          />
        );
      default:
        return null;
    }
  }, [
    activeSidebarMenu,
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
    setActiveSidebarMenu,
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
