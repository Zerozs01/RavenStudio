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

const CanvasFlowSurface = ({
  nodes,
  edges,
  onNodesChange,
  onEdgesChange,
  onConnect,
  onEdgeClick,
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

  return (
    <ReactFlow
      nodes={nodes}
      edges={edges}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onConnect={onConnect}
      onEdgeClick={onEdgeClick}
      onInit={onInit}
      nodeTypes={CANVAS_NODE_TYPES}
      defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
      connectionLineType={ConnectionLineType.SmoothStep}
      connectionLineStyle={connectionLineStyle}
      panOnDrag={!isDrawing}
      zoomOnScroll={true}
      nodesDraggable={!isDrawing}
      nodesConnectable={!isDrawing}
      elementsSelectable={!isDrawing}
      panActivationKeyCode="Space"
      fitView
      snapToGrid
      snapGrid={[15, 15]}
      className={isLight ? "bg-[#e2e8f0] text-slate-900 transition-colors" : "bg-[#0a0a0a] text-white transition-colors"}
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

      <Background variant="dots" gap={24} size={2} color={isLight ? "#94a3b8" : "#262626"} />

      {isMiniMapVisible && (
        <MiniMap
          nodeStrokeColor={isLight ? "#94a3b8" : "#333"}
          nodeColor={getMiniMapNodeColor}
          nodeBorderRadius={4}
          maskColor={isLight ? "rgba(226, 232, 240, 0.75)" : "rgba(0, 0, 0, 0.8)"}
          className={isLight ? "!bg-white !border !border-slate-300 !rounded-xl shadow-xl" : "!bg-[#0d0d0d] !border !border-white/10 !rounded-xl"}
        />
      )}

    </ReactFlow>
  );
};

export default memo(CanvasFlowSurface);
