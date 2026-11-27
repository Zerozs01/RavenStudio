import React, { memo, useState } from "react";
import { useNodeId, useStore } from "reactflow";
import { NodeResizeControl, ResizeControlVariant } from "@reactflow/node-resizer";
import { useUIStore } from "../../stores";

const LINE_POSITIONS = ["top", "right", "bottom", "left"];
const EXTRA_CORNER_POSITIONS = ["top-right", "bottom-left"];
const COMPACT_HEIGHT_THRESHOLD = 250;

const CanvasNodeResizer = ({
  isVisible,
  minWidth = 160,
  minHeight = 100,
  maxWidth = 2400,
  maxHeight = 2400,
  showLines = true,
  onResizeStart,
  onResize,
  onResizeEnd,
}) => {
  const [dimensions, setDimensions] = useState(null);
  const canvasMode = useUIStore((state) => state.canvasMode);
  const nodeId = useNodeId();
  const { storeWidth, storeHeight } = useStore((s) => {
    const node = nodeId ? s.nodeInternals?.get(nodeId) : null;
    return {
      storeWidth: node?.width ?? node?.data?.width ?? null,
      storeHeight: node?.height ?? node?.data?.height ?? null,
    };
  });
  const active = Boolean(isVisible) && canvasMode === "design";
  const currentWidth = dimensions?.width ?? storeWidth ?? minWidth;
  const currentHeight = dimensions?.height ?? storeHeight ?? minHeight;
  const isCompactHeight = currentHeight <= COMPACT_HEIGHT_THRESHOLD;

  // Proportional sizing so handles stay easy to grab on larger elements
  const cornerSize = Math.min(18, Math.max(12, Math.round(Math.min(currentWidth, currentHeight) * 0.05)));
  const sidePillHeight = Math.min(160, Math.max(16, Math.round(currentHeight * 0.2)));
  const sidePillWidth = Math.min(9, Math.max(6, Math.round(cornerSize * 0.5)));

  const handleResizeStart = (event, params) => {
    onResizeStart?.(event, params);
  };

  const handleResize = (event, params) => {
    setDimensions({
      width: Math.round(params.width),
      height: Math.round(params.height),
    });
    onResize?.(event, params);
  };

  const handleResizeEnd = (event, params) => {
    setDimensions(null);
    onResizeEnd?.(event, params);
  };

  const sharedControlProps = {
    minWidth,
    minHeight,
    maxWidth,
    maxHeight,
    onResizeStart: handleResizeStart,
    onResize: handleResize,
    onResizeEnd: handleResizeEnd,
  };

  const lineClass = showLines
    ? "canvas-node-resizer-line !border-sky-500"
    : "canvas-node-resizer-line !border-transparent";
  const handleClass = "canvas-node-resizer-handle !bg-white !border-2 !border-sky-500 shadow-md";

  return (
    <>
      {active && (
        <>
          {/* Selection Border Lines */}
          {LINE_POSITIONS.map((pos) => (
            <NodeResizeControl
              key={`line-${pos}`}
              position={pos}
              variant={ResizeControlVariant.Line}
              {...sharedControlProps}
              className={lineClass}
            />
          ))}

          {/* Top-Left & Bottom-Right Corner Handles (always visible) */}
          <NodeResizeControl
            position="top-left"
            variant={ResizeControlVariant.Handle}
            {...sharedControlProps}
            style={{ width: `${cornerSize}px`, height: `${cornerSize}px` }}
            className={handleClass}
          />
          <NodeResizeControl
            position="bottom-right"
            variant={ResizeControlVariant.Handle}
            {...sharedControlProps}
            style={{ width: `${cornerSize}px`, height: `${cornerSize}px` }}
            className={handleClass}
          />

          {/* Right Side Width Handle (27% of side height, always visible) */}
          <NodeResizeControl
            position="right"
            variant={ResizeControlVariant.Handle}
            {...sharedControlProps}
            style={{ width: `${sidePillWidth}px`, height: `${sidePillHeight}px` }}
            className={handleClass}
          />

          {/* Left Side Width Handle: visible when height > 520px, hover-only when compact */}
          <NodeResizeControl
            position="left"
            variant={ResizeControlVariant.Handle}
            {...sharedControlProps}
            style={{ width: `${sidePillWidth}px`, height: `${sidePillHeight}px` }}
            className={`${handleClass} ${isCompactHeight ? "opacity-0 hover:opacity-100" : ""}`}
          />

          {/* Other 3 Corners: always draggable with resize cursor; revealed on hover when compact (<= 520px) */}
          {EXTRA_CORNER_POSITIONS.map((pos) => (
            <NodeResizeControl
              key={`corner-${pos}`}
              position={pos}
              variant={ResizeControlVariant.Handle}
              {...sharedControlProps}
              style={{ width: `${cornerSize}px`, height: `${cornerSize}px` }}
              className={`${handleClass} ${isCompactHeight ? "opacity-0 hover:opacity-100" : ""}`}
            />
          ))}
        </>
      )}

      {/* Figma-like Blue Size Badge below Node */}
      {active && dimensions && (
        <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-sky-600/95 border border-sky-400/40 text-[10px] font-mono font-medium text-white shadow-md pointer-events-none z-50 whitespace-nowrap">
          {dimensions.width} × {dimensions.height}
        </div>
      )}
    </>
  );
};

export default memo(CanvasNodeResizer);

