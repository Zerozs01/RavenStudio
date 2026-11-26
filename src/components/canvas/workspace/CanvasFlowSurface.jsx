import React, { memo, useEffect, useMemo, useRef } from "react";
import ReactFlow, {
  MiniMap,
  ConnectionLineType,
  ConnectionMode,
  Panel,
  useStore,
  useUpdateNodeInternals,
} from "reactflow";

import CanvasViewControls from "./CanvasViewControls";
import DrawingSvgLayer from "./DrawingSvgLayer";
import { EDGE_STYLES, DRAW_CREATE_TOOLS, getMiniMapNodeColor } from "./canvasConstants";
import { CANVAS_NODE_TYPES, DEFAULT_EDGE_OPTIONS } from "./canvasFlowConfig";

import { useUIStore } from "../../../stores";

const PRO_OPTIONS = { hideAttribution: true };

const selectHiddenNodeKey = (s) => {
  let key = "";
  s.nodeInternals.forEach((n) => {
    if (n.hidden) key += `${n.id}|`;
  });
  return key;
};

/**
 * Watches ReactFlow's internal `nodeInternals` hidden set (0 re-renders during drag)
 * so AFTER StoreUpdater commits `hidden: false` and mounts the node DOM elements,
 * we call `updateNodeInternals` to restore `handleBounds` and reconnect relation edges.
 */
const CanvasHiddenNodeInternalsSync = memo(() => {
  const hiddenKey = useStore(selectHiddenNodeKey);
  const updateNodeInternals = useUpdateNodeInternals();
  const prevHiddenIdsRef = useRef(new Set());

  useEffect(() => {
    const nextHiddenIds = new Set(hiddenKey ? hiddenKey.split("|").filter(Boolean) : []);
    const unhiddenIds = [];

    prevHiddenIdsRef.current.forEach((id) => {
      if (!nextHiddenIds.has(id)) {
        unhiddenIds.push(id);
      }
    });

    prevHiddenIdsRef.current = nextHiddenIds;
    if (unhiddenIds.length > 0) {
      updateNodeInternals(unhiddenIds);
    }
  }, [hiddenKey, updateNodeInternals]);

  return null;
});

const CanvasFlowSurface = ({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onEdgeClick,
  onPaneClick,
  onNodeContextMenu,
  onSelectionContextMenu,
  onPaneContextMenu,
  onMoveStart,
  onMoveEnd,
  onNodeDragStart,
  onNodeDrag,
  onNodeDragStop,
  onInit,
  selectedEdgeStyle,
  onUndo,
  onRedo,
  onSave,
  onClose,
  saveStatus,
  hasUnsavedChanges,
  onFitView,
  onResetView,
  onToggleMiniMap,
  isMiniMapVisible,
  isInspectorOpen = true,
  onToggleInspector,
  hasRelationshipChanges,
  onExportRelationships,
  currentTool = "pan",
  activeTool = "select",
  strokes = [],
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const canvasBgColors = useUIStore((state) => state.canvasBgColors);

  const connectionLineStyle = useMemo(
    () => ({
      stroke: EDGE_STYLES[selectedEdgeStyle].stroke,
      strokeWidth: 2,
    }),
    [selectedEdgeStyle]
  );

  const isDrawing = currentTool !== "pan";
  const isLight = canvasTheme === "light";
  const canvasBgColor = canvasBgColors?.[canvasTheme] || (isLight ? "#cbd5e1" : "#27272a");
  const isShapeToolActive = DRAW_CREATE_TOOLS.includes(activeTool);
  const isHandTool = activeTool === "hand";
  const isScaleTool = activeTool === "scale";

  const visibleEdges = useMemo(() => {
    if (!Array.isArray(edges) || edges.length === 0) return edges;
    const nodeById = new Map();
    const hiddenNodeIds = new Set();
    for (let i = 0; i < nodes.length; i += 1) {
      const n = nodes[i];
      if (!n?.id) continue;
      nodeById.set(n.id, n);
      if (n.hidden) hiddenNodeIds.add(n.id);
    }

    const getMaxAncestorZ = (node) => {
      let maxZ = -Infinity;
      let curr = node;
      const visited = new Set([node?.id]);
      while (curr?.parentId && nodeById.has(curr.parentId) && !visited.has(curr.parentId)) {
        visited.add(curr.parentId);
        curr = nodeById.get(curr.parentId);
        maxZ = Math.max(maxZ, curr?.zIndex ?? 0);
      }
      return maxZ;
    };

    let changed = false;
    const next = edges.map((e) => {
      const shouldHide = hiddenNodeIds.has(e.source) || hiddenNodeIds.has(e.target);
      const srcNode = nodeById.get(e.source);
      const tgtNode = nodeById.get(e.target);
      const maxParentZ = Math.max(getMaxAncestorZ(srcNode), getMaxAncestorZ(tgtNode));
      const minEndpointZ = Math.min(srcNode?.zIndex ?? 1, tgtNode?.zIndex ?? 1);
      // Keep edges strictly above any parent Frame background while staying below endpoint cards
      const requiredZ =
        maxParentZ > -Infinity
          ? Math.max(e.zIndex ?? 0, maxParentZ + 1, minEndpointZ)
          : e.zIndex;

      const zChanged = requiredZ !== undefined && e.zIndex !== requiredZ;
      const hideChanged = Boolean(e.hidden) !== shouldHide;

      if (zChanged || hideChanged) {
        changed = true;
        return {
          ...e,
          ...(hideChanged ? { hidden: shouldHide } : {}),
          ...(zChanged ? { zIndex: requiredZ } : {}),
        };
      }
      return e;
    });
    return changed ? next : edges;
  }, [nodes, edges]);

  return (
    <ReactFlow
      nodes={nodes}
      edges={visibleEdges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onEdgeClick={onEdgeClick}
      onPaneClick={onPaneClick}
      onNodeContextMenu={onNodeContextMenu}
      onSelectionContextMenu={onSelectionContextMenu}
      onPaneContextMenu={onPaneContextMenu}
      onMoveStart={onMoveStart}
      onMoveEnd={onMoveEnd}
      onNodeDragStart={onNodeDragStart}
      onNodeDrag={onNodeDrag}
      onNodeDragStop={onNodeDragStop}
      onInit={onInit}
      nodeTypes={CANVAS_NODE_TYPES}
      defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
      connectionMode={ConnectionMode.Loose}
      connectionLineType={ConnectionLineType.SmoothStep}
      connectionLineStyle={connectionLineStyle}
      panOnDrag={!isDrawing && !isShapeToolActive}
      zoomOnScroll={true}
      minZoom={0.02}
      maxZoom={32}
      nodesDraggable={!isDrawing && !isShapeToolActive && !isHandTool && !isScaleTool}
      nodesConnectable={!isDrawing && !isShapeToolActive && !isHandTool && !isScaleTool}
      elementsSelectable={!isDrawing && !isShapeToolActive && !isHandTool}
      multiSelectionKeyCode={["Control", "Meta", "Shift"]}
      panActivationKeyCode="Space"
      fitView
      onlyRenderVisibleElements
      elevateNodesOnSelect={false}
      proOptions={PRO_OPTIONS}
      style={{ backgroundColor: canvasBgColor }}
      className={`${isLight ? "text-slate-900" : "text-white"} ${
        isShapeToolActive ? "!cursor-crosshair" : isHandTool ? "!cursor-grab active:!cursor-grabbing" : ""
      }`}
    >
      <CanvasHiddenNodeInternalsSync />
      <DrawingSvgLayer strokes={strokes} />

      <Panel position="bottom-right">
        <CanvasViewControls
          onFitView={onFitView}
          onResetView={onResetView}
          onToggleMiniMap={onToggleMiniMap}
          isMiniMapVisible={isMiniMapVisible}
          isInspectorOpen={isInspectorOpen}
          onToggleInspector={onToggleInspector}
        />
      </Panel>

      {isMiniMapVisible && (
        <MiniMap
          nodeStrokeColor={isLight ? "#64748b" : "#444"}
          nodeColor={getMiniMapNodeColor}
          nodeBorderRadius={4}
          maskColor={isLight ? "rgba(203, 213, 225, 0.75)" : "rgba(30, 30, 30, 0.8)"}
          className={isLight ? "!bg-white/95 !border !border-slate-200 !rounded-xl shadow-md" : "!bg-[#252526] !border !border-[#333333] !rounded-xl"}
        />
      )}

    </ReactFlow>
  );
};

export default memo(CanvasFlowSurface);
