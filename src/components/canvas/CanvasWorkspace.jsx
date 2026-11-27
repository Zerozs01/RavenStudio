import React, { useRef, useCallback, useEffect, useState, useMemo } from 'react';
import { Moon, PanelLeft, Sun } from 'lucide-react';
import 'reactflow/dist/style.css';
import '@reactflow/node-resizer/dist/style.css';
import { requireIpcRenderer } from '../../utils/electronBridge';
import { extractImageFilesFromEvent, savePastedImageToVault } from '../../utils/clipboardImageHelper';

import CanvasEntityPalette from './workspace/CanvasEntityPalette';
import CanvasFlowSurface from './workspace/CanvasFlowSurface';
import CanvasWorkspaceModals from './workspace/CanvasWorkspaceModals';
import CanvasBottomDock from './workspace/CanvasBottomDock';
import CanvasDesignInspector from './workspace/CanvasDesignInspector';
import CanvasContextMenu from './workspace/CanvasContextMenu';
import CanvasShapeDragOverlay from './workspace/CanvasShapeDragOverlay';
import { EDGE_STYLES, RELATIONSHIP_PRESETS, DRAW_CREATE_TOOLS } from './workspace/canvasConstants';
import { findDropTargetFrame } from './workspace/canvasLayerOrder';
import {
  CANVAS_POINTER_DROP_EVENT,
  resolveSafeDropClientPosition,
} from './workspace/canvasPointerDrag';

import useCanvasWorkspaceController from './workspace/useCanvasWorkspaceController';

import { useUIStore } from '../../stores';

const EMPTY_SELECTED_NODES = [];

/**
 * Computes a structural signature for the Layers panel that ignores x/y/dragging,
 * so dragging a node at 100-144Hz preserves the previous array reference and avoids
 * re-rendering CanvasEntityPalette / SidebarLayersPanel.
 */
const buildLayerPanelSignature = (nodes) => {
  let sig = `${nodes.length}`;
  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    const label = n.data?.label || n.data?.name || n.data?.title || n.name || '';
    sig += `|${n.id}:${n.type}:${label}:${n.selected ? 1 : 0}:${n.locked ? 1 : 0}:${n.visible === false ? 0 : 1}:${n.parentId || ''}:${n.zIndex || 1}:${n.data?.isGroup ? 1 : 0}`;
  }
  return sig;
};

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
  const toggleCanvasTheme = useUIStore((state) => state.toggleCanvasTheme);
  const canvasBgColors = useUIStore((state) => state.canvasBgColors);
  const isLight = canvasTheme === 'light';
  const canvasBgColor = canvasBgColors?.[canvasTheme] || (isLight ? '#cbd5e1' : '#27272a');
  const {
    addCharacterNode,
    addImageNode,
    addImageNodeFromResearch,
    addPlaceNode,
    addSceneNode,
    addTextNode,
    addFrameNode,
    addTimelineNode,
    addMetricsRibbonNode,
    toggleNodeVisibility,
    toggleNodeLock,
    selectNode,
    groupSelectedNodes,
    ungroupSelectedNodes,
    reorderNodeZIndex,
    reorderLayer,
    autoReparentNodesOnDrop,
    cloneSceneNodesIntoTimeline,
    deleteSelectedNodes,
    pages,
    activePageId,
    switchPage,
    addPage,
    removePage,
    renamePage,
    updatePageMeta,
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

  const lastDragOverClientRef = useRef(null);

  const spawnDroppedNode = useCallback(
    (type, payload, position) => {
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
    [addCharacterNode, addPlaceNode, addSceneNode, addTextNode, addImageNode, addImageNodeFromResearch]
  );

  useEffect(() => {
    const handlePointerDrop = (e) => {
      const detail = e?.detail;
      if (!detail || !reactFlowWrapper.current || !reactFlowInstance) return;
      const rect = reactFlowWrapper.current.getBoundingClientRect();
      const { clientX, clientY, type, payload } = detail;
      if (
        clientX < rect.left ||
        clientX > rect.right ||
        clientY < rect.top ||
        clientY > rect.bottom
      ) {
        return;
      }
      const position = reactFlowInstance.screenToFlowPosition({ x: clientX, y: clientY });
      spawnDroppedNode(type, payload, position);
    };

    window.addEventListener(CANVAS_POINTER_DROP_EVENT, handlePointerDrop);
    return () => window.removeEventListener(CANVAS_POINTER_DROP_EVENT, handlePointerDrop);
  }, [reactFlowInstance, spawnDroppedNode]);

  const onDragOver = useCallback((event) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
    if (event.clientX !== 0 || event.clientY !== 0) {
      lastDragOverClientRef.current = { x: event.clientX, y: event.clientY };
    }
  }, []);

  const onDrop = useCallback(
    async (event) => {
      event.preventDefault();
      if (!reactFlowWrapper.current || !reactFlowInstance) return;

      const safeClientPos = resolveSafeDropClientPosition(
        event,
        reactFlowWrapper.current,
        lastDragOverClientRef.current
      );
      lastDragOverClientRef.current = null;
      const position = reactFlowInstance.screenToFlowPosition(safeClientPos);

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

      // 2. Internal drag flow (check before text/html so dragging Pose thumbnails or palette cards won't trigger web URL caching)
      const type = event.dataTransfer.getData('application/reactflow/type');
      const payloadStr = event.dataTransfer.getData('application/reactflow/payload');

      if (type) {
        let payload = null;
        if (payloadStr) {
          try {
            payload = JSON.parse(payloadStr);
          } catch (e) {
            console.error("Failed to parse drag payload", e);
          }
        }

        spawnDroppedNode(type, payload, position);
        return;
      }

      // 3. Web image drop (URL)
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
    },
    [
      canvasId,
      reactFlowInstance,
      spawnDroppedNode,
      addImageNodeFromResearch,
    ]
  );

  useEffect(() => {
    const canvas = drawingCanvasRef.current;
    if (canvas && reactFlowWrapper.current) {
      const rect = reactFlowWrapper.current.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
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

  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const edgesRef = useRef(edges);
  edgesRef.current = edges;

  const selectedFrameId = selectedNode?.type === 'frameNode' ? selectedNode.id : null;
  const selectedFrameLabel =
    selectedNode?.type === 'frameNode' ? (selectedNode.data?.label || 'New Frame') : '';

  const handleSaveSelectedFrameTemplate = useCallback(
    (templateName) => {
      if (!selectedFrameId) return null;
      const currentNodes = nodesRef.current || [];
      const frameNode = currentNodes.find((n) => n.id === selectedFrameId && n.type === 'frameNode');
      if (!frameNode) return null;

      const childIds = new Set();
      const childNodes = [];
      const collectDescendants = (parentId) => {
        currentNodes.forEach((n) => {
          if (n.parentId === parentId && !childIds.has(n.id)) {
            childIds.add(n.id);
            childNodes.push(n);
            collectDescendants(n.id);
          }
        });
      };
      collectDescendants(frameNode.id);

      const intraEdges = (edgesRef.current || []).filter(
        (e) => childIds.has(e.source) && childIds.has(e.target)
      );

      return saveAsTemplate({
        name: templateName,
        frameNode,
        childNodes,
        intraEdges,
      });
    },
    [selectedFrameId, saveAsTemplate]
  );

  // Preserve stable reference for Layers sidebar while dragging nodes (ignores x/y/dragging)
  const layerNodesCacheRef = useRef({ sig: '', nodes: [] });
  const layerNodes = useMemo(() => {
    const sig = buildLayerPanelSignature(nodes);
    if (sig === layerNodesCacheRef.current.sig) {
      return layerNodesCacheRef.current.nodes;
    }
    layerNodesCacheRef.current = { sig, nodes };
    return nodes;
  }, [nodes]);

  // Toggle CSS fast-path directly on wrapper DOM during pan/zoom/drag (0 React re-renders)
  const interactionCountRef = useRef(0);
  const activeDropFrameIdRef = useRef(null);
  const dragStartPositionsRef = useRef(new Map());

  const clearDropFrameHighlight = useCallback(() => {
    const prevId = activeDropFrameIdRef.current;
    if (!prevId) return;
    activeDropFrameIdRef.current = null;
    const escapedId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(prevId) : prevId;
    reactFlowWrapper.current
      ?.querySelector(`.react-flow__node-frameNode[data-id="${escapedId}"], .react-flow__node-timelineNode[data-id="${escapedId}"]`)
      ?.classList.remove('frame-drop-target');
  }, []);

  const handleInteractionStart = useCallback(() => {
    interactionCountRef.current += 1;
    reactFlowWrapper.current?.classList.add('canvas-interacting');
  }, []);
  const handleInteractionEnd = useCallback(() => {
    interactionCountRef.current = Math.max(0, interactionCountRef.current - 1);
    if (interactionCountRef.current === 0) {
      reactFlowWrapper.current?.classList.remove('canvas-interacting');
    }
  }, []);

  const handleNodeDragStart = useCallback(
    (_event, node, draggedNodes) => {
      handleInteractionStart();
      dragStartPositionsRef.current.clear();
      const draggedList = Array.isArray(draggedNodes) && draggedNodes.length > 0 ? draggedNodes : node ? [node] : [];
      const nodeMap = new Map(nodesRef.current.map((n) => [n.id, n]));
      draggedList.forEach((d) => {
        const current = nodeMap.get(d.id) || d;
        if (current.type === 'sceneNode') {
          dragStartPositionsRef.current.set(current.id, {
            position: { x: current.position?.x || 0, y: current.position?.y || 0 },
            parentId: current.parentId || null,
          });
        }
      });
    },
    [handleInteractionStart]
  );

  const handleNodeDrag = useCallback(
    (_event, node, draggedNodes) => {
      if (!node || !reactFlowWrapper.current) return;
      const draggedList = Array.isArray(draggedNodes) && draggedNodes.length > 0 ? draggedNodes : [node];
      const draggedIds = new Set(draggedList.map((n) => n.id));
      const allNodes = nodesRef.current;
      const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
      draggedList.forEach((d) => {
        const existing = nodeMap.get(d.id);
        if (existing) {
          nodeMap.set(d.id, {
            ...existing,
            position: d.position ?? existing.position,
            width: d.width ?? existing.width,
            height: d.height ?? existing.height,
          });
        }
      });

      const primary = nodeMap.get(node.id) || node;
      const parentNode = primary.parentId ? nodeMap.get(primary.parentId) : null;
      const isLockedInGroup = parentNode?.type === 'frameNode' && parentNode.data?.isGroup;
      const targetFrame =
        (primary.parentId && draggedIds.has(primary.parentId)) || isLockedInGroup
          ? null
          : findDropTargetFrame(allNodes, primary, nodeMap, draggedIds);
      const nextId = targetFrame?.id || null;

      if (nextId !== activeDropFrameIdRef.current) {
        clearDropFrameHighlight();
        if (nextId) {
          activeDropFrameIdRef.current = nextId;
          const escapedId = typeof CSS !== 'undefined' && CSS.escape ? CSS.escape(nextId) : nextId;
          reactFlowWrapper.current
            .querySelector(`.react-flow__node-frameNode[data-id="${escapedId}"], .react-flow__node-timelineNode[data-id="${escapedId}"]`)
            ?.classList.add('frame-drop-target');
        }
      }
    },
    [clearDropFrameHighlight]
  );

  const handleNodeDragStop = useCallback(
    (_event, node, draggedNodes) => {
      handleInteractionEnd();
      clearDropFrameHighlight();
      const draggedList = Array.isArray(draggedNodes) && draggedNodes.length > 0 ? draggedNodes : node ? [node] : [];
      const allNodes = nodesRef.current;
      const nodeMap = new Map(allNodes.map((n) => [n.id, n]));
      const draggedIds = new Set(draggedList.map((n) => n.id));
      draggedList.forEach((d) => {
        const existing = nodeMap.get(d.id);
        if (existing) {
          nodeMap.set(d.id, {
            ...existing,
            position: d.position ?? existing.position,
            width: d.width ?? existing.width,
            height: d.height ?? existing.height,
          });
        }
      });

      const scenesByTimeline = new Map();
      const regularDragged = [];
      draggedList.forEach((d) => {
        const current = nodeMap.get(d.id) || d;
        if (current.type === 'sceneNode') {
          const target = findDropTargetFrame(allNodes, current, nodeMap, draggedIds);
          if (target?.type === 'timelineNode' && current.parentId !== target.id) {
            if (!scenesByTimeline.has(target.id)) scenesByTimeline.set(target.id, []);
            scenesByTimeline.get(target.id).push(current);
            return;
          }
        }
        regularDragged.push(d);
      });

      scenesByTimeline.forEach((scenesToClone, timelineId) => {
        cloneSceneNodesIntoTimeline(scenesToClone, timelineId, dragStartPositionsRef.current);
      });

      if (regularDragged.length > 0) {
        autoReparentNodesOnDrop(regularDragged);
      }
      dragStartPositionsRef.current.clear();
    },
    [handleInteractionEnd, clearDropFrameHighlight, autoReparentNodesOnDrop, cloneSceneNodesIntoTimeline]
  );

  const isShapeToolActive = DRAW_CREATE_TOOLS.includes(activeTool);

  const [contextMenu, setContextMenu] = useState(null);
  const closeContextMenu = useCallback(() => setContextMenu(null), []);

  const selectedNodesForMenu = useMemo(
    () => (contextMenu ? nodes.filter((n) => n.selected) : EMPTY_SELECTED_NODES),
    [contextMenu, nodes]
  );

  const handleNodeContextMenu = useCallback(
    (e, node) => {
      e.preventDefault();
      e.stopPropagation();
      if (!node.selected) {
        selectNode(node.id, false);
      }
      setContextMenu({ x: e.clientX, y: e.clientY });
    },
    [selectNode]
  );

  const handleSelectionContextMenu = useCallback((e) => {
    e.preventDefault();
    e.stopPropagation();
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  const handlePaneContextMenu = useCallback((e) => {
    e.preventDefault();
    if (nodesRef.current.some((n) => n.selected)) {
      setContextMenu({ x: e.clientX, y: e.clientY });
    } else {
      setContextMenu(null);
    }
  }, []);

  const handleLayerContextMenu = useCallback((e) => {
    setContextMenu({ x: e.clientX, y: e.clientY });
  }, []);

  const handleSelectTool = useCallback(
    (toolId) => {
      const getCanvasCenter = () => {
        if (reactFlowInstance && reactFlowWrapper.current) {
          const rect = reactFlowWrapper.current.getBoundingClientRect();
          return reactFlowInstance.screenToFlowPosition({
            x: rect.left + rect.width / 2,
            y: rect.top + rect.height / 2,
          });
        }
        return { x: 300, y: 250 };
      };

      if (toolId === 'scene_card') {
        addSceneNode(getCanvasCenter());
        setActiveTool('select');
        return;
      }
      if (toolId === 'image_card') {
        addImageNode(getCanvasCenter());
        setActiveTool('select');
        return;
      }

      if (activeTool === toolId) {
        const center = getCanvasCenter();
        if (toolId === 'shape_rect') {
          addTextNode(center, { text: '', label: 'Rectangle', color: '#CA7C4C', shape: 'square' });
          setActiveTool('select');
          return;
        } else if (toolId === 'shape_circle') {
          addTextNode(center, { text: '', label: 'Circle', color: '#578088', shape: 'circle' });
          setActiveTool('select');
          return;
        } else if (toolId === 'shape_line') {
          addTextNode(center, {
            text: '',
            label: 'Line',
            color: '#94a3b8',
            shape: 'line',
            width: 180,
            height: 32,
            linePoints: { x1: 4, y1: 50, x2: 96, y2: 50 },
          });
          setActiveTool('select');
          return;
        } else if (toolId === 'shape_arrow') {
          addTextNode(center, {
            text: '',
            label: 'Arrow',
            color: '#38bdf8',
            shape: 'arrow',
            width: 180,
            height: 36,
            linePoints: { x1: 4, y1: 50, x2: 94, y2: 50 },
          });
          setActiveTool('select');
          return;
        } else if (toolId === 'shape_triangle') {
          addTextNode(center, { text: '', label: 'Polygon', color: '#CFB580', shape: 'triangle' });
          setActiveTool('select');
          return;
        } else if (toolId === 'shape_hexagon') {
          addTextNode(center, { text: '', label: 'Hexagon', color: '#864E3E', shape: 'hexagon' });
          setActiveTool('select');
          return;
        } else if (toolId === 'frame') {
          addFrameNode(center);
          setActiveTool('select');
          return;
        } else if (toolId === 'timeline') {
          addTimelineNode(center);
          setActiveTool('select');
          return;
        } else if (toolId === 'metrics_ribbon') {
          addMetricsRibbonNode(center);
          setActiveTool('select');
          return;
        } else if (toolId === 'text') {
          addTextNode(center, { text: '', label: 'Text', color: 'transparent', shape: 'text', fontFamily: 'Sarabun', fontSizePx: 18 });
          setActiveTool('select');
          return;
        } else if (toolId === 'note') {
          addTextNode(center, { color: '#fbbf24', text: '', label: 'Sticky Note', shape: 'note' });
          setActiveTool('select');
          return;
        }
      }

      setActiveTool(toolId);
      if (toolId === 'draw') {
        setCurrentTool('pencil');
      } else if (toolId === 'select' || toolId === 'hand' || toolId === 'scale') {
        setCurrentTool('pan');
      } else if (toolId === 'entity') {
        setActiveSidebarMenu('scene');
        if (isPaletteCollapsed) togglePaletteCollapsed();
      } else if (toolId === 'template') {
        setActiveSidebarMenu('templates');
        if (isPaletteCollapsed) togglePaletteCollapsed();
      }
    },
    [
      activeTool,
      reactFlowInstance,
      addTextNode,
      addSceneNode,
      addImageNode,
      addFrameNode,
      addTimelineNode,
      addMetricsRibbonNode,
      setActiveTool,
      setCurrentTool,
      setActiveSidebarMenu,
      isPaletteCollapsed,
      togglePaletteCollapsed,
    ]
  );

  useEffect(() => {
    const handleCanvasClose = () => {
      onClose?.();
    };
    window.addEventListener('raven:canvas-close', handleCanvasClose);
    return () => window.removeEventListener('raven:canvas-close', handleCanvasClose);
  }, [onClose]);

  const handleAddPoseImage = useCallback(
    (pose) => {
      if (!pose) return;
      let position = { x: 300, y: 240 };
      if (reactFlowInstance && reactFlowWrapper.current) {
        const rect = reactFlowWrapper.current.getBoundingClientRect();
        position = reactFlowInstance.screenToFlowPosition({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height / 2,
        });
      }
      if (pose.thumbnail) {
        addImageNodeFromResearch(pose.thumbnail, pose.name || 'Pose', position);
      } else {
        addTextNode(position, {
          text: `[ท่า ${pose.name || 'Pose'}]`,
          label: pose.name || 'Pose',
          shape: 'note',
          color: '#7c3aed',
        });
      }
    },
    [reactFlowInstance, addImageNodeFromResearch, addTextNode]
  );

  return (
    <div
      className="w-full h-full flex flex-col overflow-hidden transition-colors"
      style={{ backgroundColor: canvasBgColor }}
    >
      <div className="flex-1 w-full flex relative overflow-hidden">
        {!isPaletteCollapsed && (
          <CanvasEntityPalette
            canvasName={canvasName}
            pages={pages}
            activePageId={activePageId}
            onSwitchPage={switchPage}
            onAddPage={addPage}
            onRenamePage={renamePage}
            onRemovePage={removePage}
            onDuplicatePage={duplicatePage}
            nodes={layerNodes}
            onSelectNode={selectNode}
            onLayerContextMenu={handleLayerContextMenu}
            onToggleNodeVisibility={toggleNodeVisibility}
            onToggleNodeLock={toggleNodeLock}
            onReorderZIndex={reorderNodeZIndex}
            onReorderLayer={reorderLayer}
            templates={templates}
            onApplyTemplate={applyTemplate}
            onDeleteCustomTemplate={deleteCustomTemplate}
            hasSelectedFrame={Boolean(selectedFrameId)}
            selectedFrameLabel={selectedFrameLabel}
            onSaveSelectedFrameTemplate={handleSaveSelectedFrameTemplate}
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
          onMouseDownCapture={(e) => {
            // Prevent Windows Chromium/WebView2 native middle-click autoscroll from fighting d3-zoom pan
            if (e.button === 1) {
              e.preventDefault();
            }
          }}
          onAuxClickCapture={(e) => {
            if (e.button === 1) {
              e.preventDefault();
            }
          }}
        >
        {isPaletteCollapsed && (
          <div
            className={`absolute left-3 top-3 z-40 flex items-center gap-1.5 pl-3.5 pr-1.5 py-1.5 rounded-2xl border transition-colors animate-fade-in ${
              isLight
                ? 'bg-white border-slate-200/90 text-slate-800 shadow-[0_6px_24px_rgba(15,23,42,0.12),0_2px_6px_rgba(15,23,42,0.06)]'
                : 'bg-[#252526] border-[#3c3c3c] text-gray-100 shadow-[0_8px_28px_rgba(0,0,0,0.45),0_2px_8px_rgba(0,0,0,0.28)]'
            }`}
          >
            <span
              className="text-xs font-semibold truncate max-w-[160px] pr-1 select-none"
              title={canvasName || 'Untitled Canvas'}
            >
              {canvasName || 'Untitled Canvas'}
            </span>
            <div className={`w-px h-4 ${isLight ? 'bg-slate-200' : 'bg-white/10'}`} />
            <button
              type="button"
              onClick={toggleCanvasTheme}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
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
              onClick={togglePaletteCollapsed}
              className={`p-1.5 rounded-xl transition-colors cursor-pointer ${
                isLight
                  ? 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  : 'text-gray-300 hover:text-white hover:bg-white/10'
              }`}
              title="แสดงแถบเครื่องมือและเลเยอร์"
              aria-label="Show entity palette"
            >
              <PanelLeft size={15} />
            </button>
          </div>
        )}

        {/* Figma-Style Bottom Floating Command Center */}
        <CanvasBottomDock
          activeTool={activeTool}
          onSelectTool={handleSelectTool}
          canvasMode={canvasMode}
          onToggleCanvasMode={toggleCanvasMode}
          isLight={isLight}
        />

        {/* Floating Drawing Options (Shown when activeTool is draw/pencil/highlighter) */}
        {(currentTool === "pencil" || currentTool === "highlighter" || activeTool === "draw") && (
          <div
            className={`absolute bottom-20 left-1/2 -translate-x-1/2 z-40 p-1.5 rounded-xl flex items-center gap-1.5 transition-colors shadow-lg ${
              isLight
                ? "bg-white/95 border border-slate-200 text-slate-800 ring-1 ring-black/5"
                : "bg-[#0e1017]/95 border border-[#21273a] text-gray-200"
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

        {/* Drag-to-Create Shape Overlay for Figma/Canva-style creation (rAF DOM-driven) */}
        {isShapeToolActive && (
          <CanvasShapeDragOverlay
            activeTool={activeTool}
            reactFlowInstance={reactFlowInstance}
            addTextNode={addTextNode}
            addFrameNode={addFrameNode}
            addTimelineNode={addTimelineNode}
            addMetricsRibbonNode={addMetricsRibbonNode}
            setActiveTool={setActiveTool}
          />
        )}

        <CanvasFlowSurface
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChangeTracked}
          onEdgesChange={onEdgesChangeTracked}
          onConnect={onConnect}
          onEdgeClick={onEdgeClick}
          onPaneClick={closeContextMenu}
          onNodeContextMenu={handleNodeContextMenu}
          onSelectionContextMenu={handleSelectionContextMenu}
          onPaneContextMenu={handlePaneContextMenu}
          onMoveStart={handleInteractionStart}
          onMoveEnd={handleInteractionEnd}
          onNodeDragStart={handleNodeDragStart}
          onNodeDrag={handleNodeDrag}
          onNodeDragStop={handleNodeDragStop}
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
          isInspectorOpen={isInspectorOpen}
          onToggleInspector={toggleInspector}
          hasRelationshipChanges={hasRelationshipChanges}
          onExportRelationships={handleExportRelationships}
          currentTool={currentTool}
          activeTool={activeTool}
          strokes={strokes}
        />

        <CanvasContextMenu
          contextMenu={contextMenu}
          selectedNodes={selectedNodesForMenu}
          nodes={nodes}
          isLight={isLight}
          onClose={closeContextMenu}
          onGroup={groupSelectedNodes}
          onUngroup={ungroupSelectedNodes}
          onToggleLock={toggleNodeLock}
          onToggleVisibility={toggleNodeVisibility}
          onDelete={deleteSelectedNodes}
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
          onUpdatePageMeta={updatePageMeta}
          onAddPoseImage={handleAddPoseImage}
          onFitView={handleFitView}
          onResetView={handleResetView}
          totalNodesCount={nodes.length}
          totalEdgesCount={edges.length}
          isOpen={isInspectorOpen}
          onClose={toggleInspector}
          isMiniMapVisible={isMiniMapVisible}
          onToggleMiniMap={toggleMiniMapVisible}
          isLight={isLight}
        />
      )}
    </div>
  </div>
);

};

export default CanvasWorkspace;


