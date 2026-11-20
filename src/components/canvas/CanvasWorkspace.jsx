import React, { useRef, useCallback, useEffect, useState } from 'react';
import { ChevronRight, MousePointer, Pencil, Highlighter, Eraser } from 'lucide-react';
import 'reactflow/dist/style.css';
import '@reactflow/node-resizer/dist/style.css';
import { requireIpcRenderer } from '../../utils/electronBridge';
import { extractImageFilesFromEvent, savePastedImageToVault } from '../../utils/clipboardImageHelper';

import CanvasEntityPalette from './workspace/CanvasEntityPalette';
import CanvasFlowSurface from './workspace/CanvasFlowSurface';
import CanvasTopToolbar from './workspace/CanvasTopToolbar';
import CanvasWorkspaceModals from './workspace/CanvasWorkspaceModals';
import CanvasBottomDock from './workspace/CanvasBottomDock';
import CanvasDesignInspector from './workspace/CanvasDesignInspector';
import { EDGE_STYLES, RELATIONSHIP_PRESETS } from './workspace/canvasConstants';

import useCanvasWorkspaceController from './workspace/useCanvasWorkspaceController';
import { exportCanvasAsImage } from './workspace/canvasExportUtils';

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
    addFrameNode,
    toggleNodeVisibility,
    toggleNodeLock,
    selectNode,
    reorderNodeZIndex,
    pages,
    activePageId,
    switchPage,
    addPage,
    removePage,
    renamePage,
    duplicatePage,
    activeTool,
    setActiveTool,
    canvasMode,
    toggleCanvasMode,
    closeEdgeEditor,
    closeResearchBrowser,
    showResearchBrowser,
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
toggleMiniMapVisible,
    isPaletteCollapsed,
    togglePaletteCollapsed,
    toggleEdgeColorChartVisible,
    nodes,
    onConnect,
    onEdgeClick,
    onEdgesChangeTracked,
    onNodesChangeTracked,
    saveStatus,
    scenePicker,
    selectedEdgeStyle,
    setSelectedEdgeStyle,
    setEdgeDashedInput,
    setEdgeNoteInput,
    setEdgeLabelInput,
    setEdgeStyleInput,
    setReactFlowInstance,
    updateEdge,
    updateNodeData,
    updateNodePosition,
    updateNodeAttributes,
    selectedNode,
    selectedEdge,
    activePage,
    isInspectorOpen,
    toggleInspector,
    templates,
    applyTemplate,
    saveAsTemplate,
    deleteCustomTemplate,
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

  // Drag-to-create shape state
  const [shapeDragBox, setShapeDragBox] = useState(null);
  const isDraggingShapeRef = useRef(false);
  const shapeDragStartRef = useRef(null);

  const isShapeToolActive = ['shape_rect', 'shape_circle', 'frame', 'text', 'note'].includes(activeTool);

  const handleShapeOverlayPointerDown = useCallback((e) => {
    if (e.button !== 0 || !isShapeToolActive) return;
    e.preventDefault();
    e.stopPropagation();
    isDraggingShapeRef.current = true;
    shapeDragStartRef.current = { clientX: e.clientX, clientY: e.clientY };
    setShapeDragBox({
      startX: e.clientX,
      startY: e.clientY,
      currentX: e.clientX,
      currentY: e.clientY,
    });
  }, [isShapeToolActive]);

  const handleShapeOverlayPointerMove = useCallback((e) => {
    if (!isDraggingShapeRef.current || !shapeDragStartRef.current) return;
    setShapeDragBox((prev) => (prev ? { ...prev, currentX: e.clientX, currentY: e.clientY } : null));
  }, []);

  const handleShapeOverlayPointerUp = useCallback((e) => {
    if (!isDraggingShapeRef.current || !shapeDragStartRef.current || !reactFlowInstance) {
      isDraggingShapeRef.current = false;
      shapeDragStartRef.current = null;
      setShapeDragBox(null);
      return;
    }

    const startX = shapeDragStartRef.current.clientX;
    const startY = shapeDragStartRef.current.clientY;
    const endX = e.clientX;
    const endY = e.clientY;

    const dragDistance = Math.hypot(endX - startX, endY - startY);

    if (dragDistance < 8) {
      // Simple click without drag -> create with standard dimensions
      const position = reactFlowInstance.screenToFlowPosition({ x: startX, y: startY });
      if (activeTool === 'shape_rect') {
        addTextNode(position, { text: 'สี่เหลี่ยม', color: '#CA7C4C', shape: 'square' });
      } else if (activeTool === 'shape_circle') {
        addTextNode(position, { text: 'วงกลม', color: '#578088', shape: 'circle' });
      } else if (activeTool === 'frame') {
        addFrameNode(position);
      } else if (activeTool === 'text') {
        addTextNode(position, { text: '', color: '#CFB580', shape: 'square' });
      } else if (activeTool === 'note') {
        addTextNode(position, { color: '#fbbf24', text: 'Sticky Note', shape: 'square' });
      }
    } else {
      // Drag-to-create: compute bounding box in flow coordinates
      const minScreenX = Math.min(startX, endX);
      const minScreenY = Math.min(startY, endY);
      const maxScreenX = Math.max(startX, endX);
      const maxScreenY = Math.max(startY, endY);

      const flowTopLeft = reactFlowInstance.screenToFlowPosition({ x: minScreenX, y: minScreenY });
      const flowBottomRight = reactFlowInstance.screenToFlowPosition({ x: maxScreenX, y: maxScreenY });

      const flowWidth = Math.max(80, Math.round(flowBottomRight.x - flowTopLeft.x));
      const flowHeight = Math.max(60, Math.round(flowBottomRight.y - flowTopLeft.y));

      if (activeTool === 'shape_rect') {
        addTextNode(flowTopLeft, {
          text: '',
          color: '#CA7C4C',
          shape: 'square',
          width: flowWidth,
          height: flowHeight,
        });
      } else if (activeTool === 'shape_circle') {
        addTextNode(flowTopLeft, {
          text: '',
          color: '#578088',
          shape: 'circle',
          width: flowWidth,
          height: flowHeight,
        });
      } else if (activeTool === 'frame') {
        addFrameNode(flowTopLeft, {
          width: Math.max(200, flowWidth),
          height: Math.max(150, flowHeight),
        });
      } else if (activeTool === 'text') {
        addTextNode(flowTopLeft, {
          text: '',
          color: '#CFB580',
          shape: 'square',
          width: flowWidth,
          height: flowHeight,
        });
      } else if (activeTool === 'note') {
        addTextNode(flowTopLeft, {
          color: '#fbbf24',
          text: 'Sticky Note',
          shape: 'square',
          width: flowWidth,
          height: flowHeight,
        });
      }
    }

    isDraggingShapeRef.current = false;
    shapeDragStartRef.current = null;
    setShapeDragBox(null);
    setActiveTool('select');
  }, [activeTool, reactFlowInstance, addTextNode, addFrameNode, setActiveTool]);

  return (
    <div className={`w-full h-full flex flex-col overflow-hidden transition-colors ${isLight ? 'bg-slate-100' : 'bg-[#1e1e1e]'}`}>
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
        isInspectorOpen={isInspectorOpen}
        onToggleInspector={toggleInspector}
        hasRelationshipChanges={hasRelationshipChanges}
        onExportRelationships={handleExportRelationships}
      />

      <div className="flex-1 w-full flex relative overflow-hidden">
        {!isPaletteCollapsed && (
          <CanvasEntityPalette
            pages={pages}
            activePageId={activePageId}
            onSwitchPage={switchPage}
            onAddPage={addPage}
            onRenamePage={renamePage}
            onRemovePage={removePage}
            onDuplicatePage={duplicatePage}
            nodes={nodes}
            onSelectNode={selectNode}
            onToggleNodeVisibility={toggleNodeVisibility}
            onToggleNodeLock={toggleNodeLock}
            onReorderZIndex={reorderNodeZIndex}
            templates={templates}
            onApplyTemplate={applyTemplate}
            onDeleteCustomTemplate={deleteCustomTemplate}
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
            title="แสดงแถบเครื่องมือและเลเยอร์"
            aria-label="Show entity palette"
          >
            <ChevronRight size={16} />
          </button>
        )}

        {/* Figma-Style Bottom Floating Command Center */}
        <CanvasBottomDock
          activeTool={activeTool}
          onSelectTool={(toolId) => {
            if (activeTool === toolId) {
              let center = { x: 300, y: 250 };
              if (reactFlowInstance && reactFlowWrapper.current) {
                const rect = reactFlowWrapper.current.getBoundingClientRect();
                center = reactFlowInstance.screenToFlowPosition({
                  x: rect.left + rect.width / 2,
                  y: rect.top + rect.height / 2,
                });
              }
              if (toolId === "shape_rect") {
                addTextNode(center, { text: 'สี่เหลี่ยม', color: '#CA7C4C', shape: 'square' });
                setActiveTool("select");
                return;
              } else if (toolId === "shape_circle") {
                addTextNode(center, { text: 'วงกลม', color: '#578088', shape: 'circle' });
                setActiveTool("select");
                return;
              } else if (toolId === "frame") {
                addFrameNode(center);
                setActiveTool("select");
                return;
              } else if (toolId === "text") {
                addTextNode(center, { text: '', color: '#CFB580', shape: 'square' });
                setActiveTool("select");
                return;
              } else if (toolId === "note") {
                addTextNode(center, { color: '#fbbf24', text: 'Sticky Note', shape: 'square' });
                setActiveTool("select");
                return;
              }
            }

            setActiveTool(toolId);
            if (toolId === "draw") {
              setCurrentTool("pencil");
            } else if (toolId === "select") {
              setCurrentTool("pan");
            } else if (toolId === "entity") {
              setActiveSidebarMenu("scene");
              if (isPaletteCollapsed) togglePaletteCollapsed();
            } else if (toolId === "template") {
              setActiveSidebarMenu("templates");
              if (isPaletteCollapsed) togglePaletteCollapsed();
            }
          }}
          canvasMode={canvasMode}
          onToggleCanvasMode={toggleCanvasMode}
          isLight={isLight}
        />

        {/* Floating Drawing Options (Shown when activeTool is draw/pencil/highlighter) */}
        {(currentTool === "pencil" || currentTool === "highlighter" || activeTool === "draw") && (
          <div
            className={`absolute bottom-20 left-1/2 -translate-x-1/2 z-40 p-1.5 rounded-xl flex items-center gap-1.5 backdrop-blur-md transition-all shadow-xl ${
              isLight
                ? "bg-white/95 border border-slate-200 text-slate-800 ring-1 ring-black/5"
                : "bg-[#0e1017]/90 border border-[#21273a] text-gray-200"
            }`}
          >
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
                      ? isLight
                        ? "border-slate-800 scale-110 shadow-sm"
                        : "border-white scale-110"
                      : isLight
                      ? "border-slate-200"
                      : "border-transparent"
                  }`}
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>

            <div className={`w-px h-5 mx-1 ${isLight ? "bg-slate-200" : "bg-white/10"}`} />

            <div className="flex items-center gap-1.5 px-1.5">
              <span className={`text-[10px] font-bold uppercase ${isLight ? "text-slate-500" : "text-gray-500"}`}>
                Size
              </span>
              <input
                type="range"
                min="1"
                max="20"
                value={selectedDrawThickness}
                onChange={(e) => setSelectedDrawThickness(parseInt(e.target.value))}
                className={`w-16 h-1 rounded-lg appearance-none cursor-pointer accent-[#578088] ${
                  isLight ? "bg-slate-200" : "bg-white/10"
                }`}
              />
              <span className={`text-[10px] font-mono w-4 text-right ${isLight ? "text-slate-700" : "text-white"}`}>
                {selectedDrawThickness}
              </span>
            </div>
          </div>
        )}


        {currentTool !== "pan" && (
          <canvas
            ref={drawingCanvasRef}
            className="absolute inset-0 z-30 cursor-crosshair"
            onPointerDown={handleDrawingPointerDown}
            onPointerMove={handleDrawingPointerMove}
            onPointerUp={handleDrawingPointerUp}
          />
        )}

        {/* Drag-to-Create Shape Overlay for Figma/Canva-style creation */}
        {isShapeToolActive && (
          <div
            className="absolute inset-0 z-30 cursor-crosshair select-none"
            onPointerDown={handleShapeOverlayPointerDown}
            onPointerMove={handleShapeOverlayPointerMove}
            onPointerUp={handleShapeOverlayPointerUp}
          >
            {shapeDragBox && (
              <div
                className="absolute border-2 border-dashed border-sky-400 bg-sky-400/10 pointer-events-none rounded-sm transition-none"
                style={{
                  left: Math.min(shapeDragBox.startX, shapeDragBox.currentX),
                  top: Math.min(shapeDragBox.startY, shapeDragBox.currentY),
                  width: Math.abs(shapeDragBox.currentX - shapeDragBox.startX),
                  height: Math.abs(shapeDragBox.currentY - shapeDragBox.startY),
                }}
              >
                <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black/80 text-white text-[10px] font-mono px-1.5 py-0.5 rounded shadow whitespace-nowrap">
                  {Math.round(Math.abs(shapeDragBox.currentX - shapeDragBox.startX))} × {Math.round(Math.abs(shapeDragBox.currentY - shapeDragBox.startY))}
                </div>
              </div>
            )}
          </div>
        )}

        <CanvasFlowSurface
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChangeTracked}
          onEdgesChange={onEdgesChangeTracked}
          onConnect={onConnect}
          onEdgeClick={onEdgeClick}
          onPaneClick={undefined}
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
          activeTool={activeTool}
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

      {/* Right-Side Figma Design Inspector */}
      {isInspectorOpen && (
        <CanvasDesignInspector
          selectedNode={selectedNode}
          selectedEdge={selectedEdge}
          onUpdateNode={updateNodeAttributes}
          onUpdateNodeData={updateNodeData}
          onUpdateEdge={updateEdge}
          onDeleteEdge={deleteEdge}
          onSaveAsTemplate={saveAsTemplate}
          activePage={activePage}
          onRenamePage={renamePage}
          onFitView={handleFitView}
          onResetView={handleResetView}
          totalNodesCount={nodes.length}
          totalEdgesCount={edges.length}
          isOpen={isInspectorOpen}
          onClose={toggleInspector}
          isLight={isLight}
        />
      )}
    </div>
  </div>
);

};

export default CanvasWorkspace;


