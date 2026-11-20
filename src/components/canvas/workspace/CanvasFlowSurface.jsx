import React, { memo, useMemo } from "react";
import ReactFlow, {
  Controls,
  MiniMap,
  Background,
  ConnectionLineType,
  Panel,
} from "reactflow";

import CanvasTopToolbar from "./CanvasTopToolbar";
import CanvasViewControls from "./CanvasViewControls";
import DrawingSvgLayer from "./DrawingSvgLayer";
import { EDGE_STYLES, getMiniMapNodeColor } from "./canvasConstants";
import { CANVAS_NODE_TYPES, DEFAULT_EDGE_OPTIONS } from "./canvasFlowConfig";

import { useUIStore } from "../../../stores";

const SNAP_GRID = [15, 15];

const CanvasFlowSurface = ({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onEdgeClick,
  onPaneClick,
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
  hasRelationshipChanges,
  onExportRelationships,
  currentTool = "pan",
  activeTool = "select",
  strokes = [],
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);

  const connectionLineStyle = useMemo(
    () => ({
      stroke: EDGE_STYLES[selectedEdgeStyle].stroke,
      strokeWidth: 2,
    }),
    [selectedEdgeStyle]
  );

  const isDrawing = currentTool !== "pan";
  const isLight = canvasTheme === "light";
  const isShapeToolActive = ["shape_rect", "shape_circle", "frame", "text", "note"].includes(activeTool);

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onEdgeClick={onEdgeClick}
      onPaneClick={onPaneClick}
      onInit={onInit}
      nodeTypes={CANVAS_NODE_TYPES}
      defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
      connectionLineType={ConnectionLineType.SmoothStep}
      connectionLineStyle={connectionLineStyle}
      panOnDrag={!isDrawing && !isShapeToolActive}
      zoomOnScroll={true}
      nodesDraggable={!isDrawing && !isShapeToolActive}
      nodesConnectable={!isDrawing && !isShapeToolActive}
      elementsSelectable={!isDrawing && !isShapeToolActive}
      panActivationKeyCode="Space"
      fitView
      onlyRenderVisibleElements
      snapToGrid
      snapGrid={SNAP_GRID}
      className={`${isLight ? "bg-[#cbd5e1] text-slate-900" : "bg-[#1e1e1e] text-white"} ${
        isShapeToolActive ? "!cursor-crosshair" : ""
      }`}
    >
      <DrawingSvgLayer strokes={strokes} />

      <Panel position="bottom-right">
        <CanvasViewControls
          onFitView={onFitView}
          onResetView={onResetView}
          onToggleMiniMap={onToggleMiniMap}
          isMiniMapVisible={isMiniMapVisible}
        />
      </Panel>

      <Background variant="dots" gap={24} size={2} color={isLight ? "#64748b" : "#383a3e"} />

      {isMiniMapVisible && (
        <MiniMap
          nodeStrokeColor={isLight ? "#64748b" : "#444"}
          nodeColor={getMiniMapNodeColor}
          nodeBorderRadius={4}
          maskColor={isLight ? "rgba(203, 213, 225, 0.75)" : "rgba(30, 30, 30, 0.8)"}
          className={isLight ? "!bg-white/90 !border !border-slate-200 !rounded-xl shadow-xl backdrop-blur-md" : "!bg-[#252526] !border !border-[#333333] !rounded-xl"}
        />
      )}

    </ReactFlow>
  );
};

export default memo(CanvasFlowSurface);
