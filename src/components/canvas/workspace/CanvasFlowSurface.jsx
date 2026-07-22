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
  const connectionLineStyle = useMemo(
    () => ({
      stroke: EDGE_STYLES[selectedEdgeStyle].stroke,
      strokeWidth: 2,
    }),
    [selectedEdgeStyle]
  );

  const isDrawing = currentTool !== "pan";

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
      className="bg-[#0a0a0a]"
    >
      <DrawingSvgLayer strokes={strokes} />

      <Panel position="top-right" className="flex gap-2">
        <CanvasTopToolbar
          onUndo={onUndo}
          onRedo={onRedo}
          onSave={onSave}
          onClose={onClose}
          saveStatus={saveStatus}
          hasUnsavedChanges={hasUnsavedChanges}
          onToggleMiniMap={onToggleMiniMap}
          isMiniMapVisible={isMiniMapVisible}
          hasRelationshipChanges={hasRelationshipChanges}
          onExportRelationships={onExportRelationships}
        />
      </Panel>

      <Panel position="bottom-right">
        <CanvasViewControls
          onFitView={onFitView}
          onResetView={onResetView}
          onToggleMiniMap={onToggleMiniMap}
          isMiniMapVisible={isMiniMapVisible}
        />
      </Panel>

      <Background variant="dots" gap={20} size={1} color="#1a1a1a" />

      {isMiniMapVisible && (
        <MiniMap
          nodeStrokeColor="#333"
          nodeColor={getMiniMapNodeColor}
          nodeBorderRadius={4}
          maskColor="rgba(0, 0, 0, 0.8)"
          className="!bg-[#0d0d0d] !border !border-white/10 !rounded-xl"
        />
      )}

    </ReactFlow>
  );
};

export default memo(CanvasFlowSurface);
