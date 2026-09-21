import React, { useRef, useCallback, useEffect } from 'react';
import { ChevronRight, MousePointer, Pencil, Highlighter, Eraser } from 'lucide-react';
import 'reactflow/dist/style.css';
import '@reactflow/node-resizer/dist/style.css';
import { requireIpcRenderer } from '../../utils/electronBridge';
import { extractImageFilesFromEvent, savePastedImageToVault } from '../../utils/clipboardImageHelper';

import CanvasEntityPalette from './workspace/CanvasEntityPalette';
import CanvasFlowSurface from './workspace/CanvasFlowSurface';
import CanvasTopToolbar from './workspace/CanvasTopToolbar';
import CanvasWorkspaceModals from './workspace/CanvasWorkspaceModals';
import { EDGE_STYLES, RELATIONSHIP_PRESETS } from './workspace/canvasConstants';
import useCanvasWorkspaceController from './workspace/useCanvasWorkspaceController';

import { useUIStore } from '../../stores';

const CanvasWorkspace = ({ 
  canvasId, 
  projectId,
  canvasName = 'Untitled Canvas',
  characters = [], 
  places = [],
  scenes = [],           // Available scenes from project (for SceneNode linking)
  initialNodes = [],
  initialEdges = [],
  initialMeta = {},
  initialViewport = null,
  onSave,
  onClose,
  onCreateCharacter,     // Callback to create new character
  onCreatePlace,         // Callback to create new place
  onOpenProfile,         // Callback to open full profile modal (refId, type: 'character'|'place')
  onNavigateToScene,     // Callback to navigate to editor (docId, chapterIdx, sceneIdx)
  onSaveCharacter,       // Callback to save character (required for relationship sync)
}) => {
  const reactFlowWrapper = useRef(null);
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === 'light';
  const {
    addCharacterNode,
    addImageNode,
    addImageNodeFromResearch,
    addPlaceNode,
    addSceneNode,
    addTextNode,
    closeEdgeEditor,
    closeResearchBrowser,
    closeScenePicker,
    deleteEdge,
    edgeDashedInput,
    edgeNoteInput,
    edgeLabelInput,
    edgeStyleInput,
    edges,
    editingEdge,
    handleFitView,
    handleOpenResearchBrowser,
    handleRedo,
    handleResetView,
    handleSave,
    handleSceneSelect,
    handleUndo,
    hasRelationshipChanges,
    handleExportRelationships,
    hasUnsavedChanges,
    isEdgeColorChartVisible,
    isMiniMapVisible,
    isPaletteCollapsed,
    nodes,
    onConnect,
    onEdgeClick,
    onEdgesChangeTracked,
    onNodesChangeTracked,
    saveStatus,
    scenePicker,
    selectedEdgeStyle,
    setEdgeDashedInput,
    setEdgeNoteInput,
    setEdgeLabelInput,
    setEdgeStyleInput,
    setReactFlowInstance,
    setSelectedEdgeStyle,
    showResearchBrowser,
    togglePaletteCollapsed,
    toggleEdgeColorChartVisible,
    toggleMiniMapVisible,
    updateEdge,
    reactFlowInstance,
    activeSidebarMenu,
    setActiveSidebarMenu,
    currentTool,
    setCurrentTool,
    selectedDrawColor,
    setSelectedDrawColor,
    selectedDrawThickness,
    setSelectedDrawThickness,
    strokes,
    drawingCanvasRef,
    handleDrawingPointerDown,
    handleDrawingPointerMove,
    handleDrawingPointerUp,
  } = useCanvasWorkspaceController({
    canvasId,
    projectId,
    canvasName,
    characters,
    places,
    scenes,
    initialNodes,
    initialEdges,
    initialMeta,
    initialViewport,
    onSave,
    onOpenProfile,
    onNavigateToScene,
    onSaveCharacter,
  });

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    async (event) => {
      event.preventDefault();
      if (!reactFlowWrapper.current || !reactFlowInstance) return;

      const position = reactFlowInstance.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      // === THE BIOLOGICAL VAULT PROTOCOL: DROP HANDLER ===
      const ipcRenderer = requireIpcRenderer();

      // 1. Local files drop
      if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
        const files = Array.from(event.dataTransfer.files);
        const imageFiles = files.filter(f => f.type.startsWith('image/'));
        if (imageFiles.length > 0) {
          for (const file of imageFiles) {
            try {
              if (file.path) {
                const res = await ipcRenderer.invoke("vault:cacheCanvasAsset", {
                  canvasId,
                  sourcePath: file.path,
                  isWebImage: false,
                  filename: file.name
                });
                if (res && res.success) {
                  addImageNodeFromResearch(res.path, file.name, position);
                }
              } else {
                const res = await savePastedImageToVault(ipcRenderer, {
                  file,
                  targetFolder: `canvases/${canvasId}`,
                });
                if (res && res.success && res.url) {
                  addImageNodeFromResearch(res.url, res.filename || file.name, position);
                }
              }
            } catch (err) {
              console.error("Failed to cache dropped local file:", err);
            }
          }
          return;
        }
      }

      // 2. Web image drop (URL)
      const htmlData = event.dataTransfer.getData('text/html');
      if (htmlData) {
        const match = htmlData.match(/<img[^>]+src="([^">]+)"/);
        let webUrl = match ? match[1] : null;
        if (!webUrl) {
          const plainUrl = event.dataTransfer.getData('text/plain');
          if (plainUrl && (plainUrl.startsWith('http://') || plainUrl.startsWith('https://'))) {
            webUrl = plainUrl;
          }
        }

        if (webUrl) {
          try {
            const res = await ipcRenderer.invoke("vault:cacheCanvasAsset", {
              canvasId,
              sourcePath: webUrl,
              isWebImage: true
            });
            if (res && res.success) {
              addImageNodeFromResearch(res.path, res.filename || 'Web Image', position);
            }
          } catch (err) {
            console.error("Failed to cache dropped web URL:", err);
          }
          return;
        }
      }

      // 3. Fallback: Internal drag flow
      const type = event.dataTransfer.getData('application/reactflow/type');
      const payloadStr = event.dataTransfer.getData('application/reactflow/payload');

      if (!type) return;

      let payload = null;
      if (payloadStr) {
        try {
          payload = JSON.parse(payloadStr);
        } catch (e) {
          console.error("Failed to parse drag payload", e);
        }
      }

      if (type === 'characterNode' && payload) {
        addCharacterNode(payload, position);
      } else if (type === 'placeNode' && payload) {
        addPlaceNode(payload, position);
      } else if (type === 'sceneNode') {
        addSceneNode(position, payload);
      } else if (type === 'textNode') {
        addTextNode(position, payload);
      } else if (type === 'imageNode') {
        if (payload && payload.src) {
          addImageNodeFromResearch(payload.src, payload.name, position);
        } else {
          addImageNode(position);
        }
      }
    },
    [
      canvasId,
      reactFlowInstance,
      addCharacterNode,
      addPlaceNode,
      addSceneNode,
      addTextNode,
      addImageNode,
      addImageNodeFromResearch,
    ]
  );

  useEffect(() => {
    const canvas = drawingCanvasRef.current;
    if (canvas && reactFlowWrapper.current) {
      const rect = reactFlowWrapper.current.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
    }
  }, [currentTool, drawingCanvasRef]);

  // === 📋 CLIPBOARD PASTE HANDLER (SNIPPING TOOL / SCREENSHOTS) ===
  useEffect(() => {
    const handlePaste = async (e) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === 'INPUT' ||
          activeEl.tagName === 'TEXTAREA' ||
          activeEl.isContentEditable)
      ) {
        return;
      }

      const imageFiles = extractImageFilesFromEvent(e);
      if (imageFiles.length === 0) return;

      e.preventDefault();
      const ipcRenderer = requireIpcRenderer();

      let position = { x: 250, y: 200 };
      if (reactFlowInstance) {
        const bounds = reactFlowWrapper.current?.getBoundingClientRect();
        if (bounds) {
          position = reactFlowInstance.screenToFlowPosition({
            x: bounds.left + bounds.width / 2,
            y: bounds.top + bounds.height / 2,
          });
        }
      }

      for (const file of imageFiles) {
        try {
          const res = await savePastedImageToVault(ipcRenderer, {
            file,
            targetFolder: `canvases/${canvasId}`,
          });
          if (res?.success && res.url) {
            addImageNodeFromResearch(res.url, res.filename || file.name, position);
            position = { x: position.x + 40, y: position.y + 40 };
          }
        } catch (err) {
          console.error('Failed to paste image in canvas:', err);
        }
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [canvasId, reactFlowInstance, addImageNodeFromResearch]);

  return (
    <div className="w-full h-full flex flex-col bg-[#0a0a0a] overflow-hidden">
      {/* Full-width Canva-Style Top Header Bar */}
      <CanvasTopToolbar
        canvasName={canvasName}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onSave={handleSave}
        onClose={onClose}
        saveStatus={saveStatus}
        hasUnsavedChanges={hasUnsavedChanges}
        onToggleMiniMap={toggleMiniMapVisible}
        isMiniMapVisible={isMiniMapVisible}
        hasRelationshipChanges={hasRelationshipChanges}
        onExportRelationships={handleExportRelationships}
      />

      <div className="flex-1 w-full flex relative overflow-hidden">
        {!isPaletteCollapsed && (
          <CanvasEntityPalette
            addTextNode={addTextNode}
            addSceneNode={addSceneNode}
            addImageNode={addImageNode}
            onOpenResearchBrowser={handleOpenResearchBrowser}
            onCreateCharacter={onCreateCharacter}
            onCreatePlace={onCreatePlace}
            characters={characters}
            places={places}
            scenes={scenes}
            addCharacterNode={addCharacterNode}
            addPlaceNode={addPlaceNode}
            selectedEdgeStyle={selectedEdgeStyle}
            onSelectEdgeStyle={setSelectedEdgeStyle}
            edgeStyles={EDGE_STYLES}
            onTogglePalette={togglePaletteCollapsed}
            isEdgeColorChartVisible={isEdgeColorChartVisible}
            onToggleEdgeColorChart={toggleEdgeColorChartVisible}
            activeSidebarMenu={activeSidebarMenu}
            setActiveSidebarMenu={setActiveSidebarMenu}
          />
        )}

        <div
          className="flex-1 relative h-full"
          ref={reactFlowWrapper}
          onDragOver={onDragOver}
          onDrop={onDrop}
        >
        {isPaletteCollapsed && (
          <button
            onClick={togglePaletteCollapsed}
            className="absolute left-3 top-3 z-40 p-2 rounded-xl bg-[#0e1017]/90 border border-[#21273a] text-gray-300 hover:text-white hover:bg-[#151824] transition-colors shadow-xl animate-fade-in"
            title="แสดง Entity Palette"
            aria-label="Show entity palette"
          >
            <ChevronRight size={16} />
          </button>
        )}

        {/* Floating Drawing Toolbar */}
        <div className={`absolute bottom-3 left-3 z-40 p-1.5 rounded-xl flex items-center gap-1.5 backdrop-blur-md transition-colors ${
          isLight
            ? "bg-white/95 border border-slate-200 text-slate-800 shadow-xl ring-1 ring-black/5"
            : "bg-[#0e1017]/90 border border-[#21273a] text-gray-200 shadow-2xl"
        }`}>
          <button
            onClick={() => setCurrentTool("pan")}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              currentTool === "pan"
                ? "bg-[#578088] text-white shadow-md"
                : isLight
                ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
            title="Pan & Edit Tool"
          >
            <MousePointer size={14} />
          </button>
          <button
            onClick={() => setCurrentTool("pencil")}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              currentTool === "pencil"
                ? "bg-[#578088] text-white shadow-md"
                : isLight
                ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
            title="Pencil Drawing Tool"
          >
            <Pencil size={14} />
          </button>
          <button
            onClick={() => setCurrentTool("highlighter")}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              currentTool === "highlighter"
                ? "bg-[#578088] text-white shadow-md"
                : isLight
                ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
            title="Highlighter Tool"
          >
            <Highlighter size={14} />
          </button>
          <button
            onClick={() => setCurrentTool("eraser")}
            className={`p-2 rounded-lg transition-colors cursor-pointer ${
              currentTool === "eraser"
                ? "bg-[#578088] text-white shadow-md"
                : isLight
                ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
            title="Eraser Tool"
          >
            <Eraser size={14} />
          </button>

          {(currentTool === "pencil" || currentTool === "highlighter") && (
            <>
              <div className={`w-px h-5 mx-1 ${isLight ? "bg-slate-200" : "bg-white/10"}`}></div>
              
              {/* Color Selector */}
              <div className="flex gap-1.5 px-1.5">
                {(isLight 
                  ? ["#334155", "#578088", "#2563eb", "#d97706", "#dc2626", "#059669"]
                  : ["#578088", "#74948C", "#CFB580", "#864E3E", "#CA7C4C", "#ffffff"]
                ).map((color) => (
                  <button
                    key={color}
                    onClick={() => setSelectedDrawColor(color)}
                    className={`w-4 h-4 rounded-full border transition-transform cursor-pointer hover:scale-110 ${
                      selectedDrawColor === color 
                        ? (isLight ? "border-slate-800 scale-110 shadow-sm" : "border-white scale-110") 
                        : (isLight ? "border-slate-200" : "border-transparent")
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>

              <div className={`w-px h-5 mx-1 ${isLight ? "bg-slate-200" : "bg-white/10"}`}></div>

              {/* Thickness Selector */}
              <div className="flex items-center gap-1.5 px-1.5">
                <span className={`text-[10px] font-bold uppercase ${isLight ? "text-slate-500" : "text-gray-500"}`}>Size</span>
                <input
                  type="range"
                  min="1"
                  max="20"
                  value={selectedDrawThickness}
                  onChange={(e) => setSelectedDrawThickness(parseInt(e.target.value))}
                  className={`w-16 h-1 rounded-lg appearance-none cursor-pointer accent-[#578088] ${isLight ? "bg-slate-200" : "bg-white/10"}`}
                />
                <span className={`text-[10px] font-mono w-4 text-right ${isLight ? "text-slate-700" : "text-white"}`}>
                  {selectedDrawThickness}
                </span>
              </div>
            </>
          )}
        </div>

        {currentTool !== "pan" && (
          <canvas
            ref={drawingCanvasRef}
            className="absolute inset-0 z-30 cursor-crosshair"
            onPointerDown={handleDrawingPointerDown}
            onPointerMove={handleDrawingPointerMove}
            onPointerUp={handleDrawingPointerUp}
          />
        )}

        <CanvasFlowSurface
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChangeTracked}
          onEdgesChange={onEdgesChangeTracked}
          onConnect={onConnect}
          onEdgeClick={onEdgeClick}
          onInit={setReactFlowInstance}
          selectedEdgeStyle={selectedEdgeStyle}
          onUndo={handleUndo}
          onRedo={handleRedo}
          onSave={handleSave}
          onClose={onClose}
          saveStatus={saveStatus}
          hasUnsavedChanges={hasUnsavedChanges}
          onFitView={handleFitView}
          onResetView={handleResetView}
          onToggleMiniMap={toggleMiniMapVisible}
          isMiniMapVisible={isMiniMapVisible}
          hasRelationshipChanges={hasRelationshipChanges}
          onExportRelationships={handleExportRelationships}
          currentTool={currentTool}
          strokes={strokes}
        />

        <CanvasWorkspaceModals
          editingEdge={editingEdge}
          onCloseEdgeEditor={closeEdgeEditor}
          edgeLabelInput={edgeLabelInput}
          setEdgeLabelInput={setEdgeLabelInput}
          edgeStyleInput={edgeStyleInput}
          setEdgeStyleInput={setEdgeStyleInput}
          edgeDashedInput={edgeDashedInput}
          setEdgeDashedInput={setEdgeDashedInput}
          edgeNoteInput={edgeNoteInput}
          setEdgeNoteInput={setEdgeNoteInput}
          onDeleteEdge={deleteEdge}
          onApplyEdge={updateEdge}
          edgeStyles={EDGE_STYLES}
          relationshipPresets={RELATIONSHIP_PRESETS}
          scenePicker={scenePicker}
          scenes={scenes}
          onCloseScenePicker={closeScenePicker}
          onSelectScene={handleSceneSelect}
          showResearchBrowser={showResearchBrowser}
          onCloseResearchBrowser={closeResearchBrowser}
          onSelectResearchImage={addImageNodeFromResearch}
        />
      </div>
    </div>
  </div>
);
};

export default CanvasWorkspace;

