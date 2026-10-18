import React, { memo, useState } from "react";
import { NodeResizer } from "@reactflow/node-resizer";

const CanvasNodeResizer = ({
  isVisible,
  minWidth = 160,
  minHeight = 100,
  maxWidth = 2400,
  maxHeight = 2400,
  onResize,
  onResizeEnd,
}) => {
  const [dimensions, setDimensions] = useState(null);

  return (
    <>
      <NodeResizer
        isVisible={Boolean(isVisible)}
        minWidth={minWidth}
        minHeight={minHeight}
        maxWidth={maxWidth}
        maxHeight={maxHeight}
        onResize={(event, params) => {
          setDimensions({
            width: Math.round(params.width),
            height: Math.round(params.height),
          });
          onResize?.(event, params);
        }}
        onResizeEnd={(event, params) => {
          setDimensions(null);
          onResizeEnd?.(event, params);
        }}
        lineClassName="canvas-node-resizer-line !border-sky-500 !border-1"
        handleClassName="canvas-node-resizer-handle !w-2.5 !h-2.5 !bg-white !border-2 !border-sky-500 !rounded-xs shadow-md"
      />

      {/* Figma-like Blue Size Badge below Node */}
      {isVisible && dimensions && (
        <div className="absolute -bottom-7 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-sky-600/90 border border-sky-400/40 text-[10px] font-mono font-medium text-white shadow-lg pointer-events-none z-50 whitespace-nowrap animate-fade-in backdrop-blur-xs">
          {dimensions.width} × {dimensions.height}
        </div>
      )}
    </>
  );
};

export default memo(CanvasNodeResizer);

