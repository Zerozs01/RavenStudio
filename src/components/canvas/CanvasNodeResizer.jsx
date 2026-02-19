import React, { memo } from "react";
import { NodeResizer } from "@reactflow/node-resizer";

const CanvasNodeResizer = ({
  isVisible,
  minWidth = 160,
  minHeight = 100,
  maxWidth = 1200,
  maxHeight = 1200,
  onResize,
  onResizeEnd,
}) => {
  return (
    <NodeResizer
      isVisible={Boolean(isVisible)}
      minWidth={minWidth}
      minHeight={minHeight}
      maxWidth={maxWidth}
      maxHeight={maxHeight}
      onResize={onResize}
      onResizeEnd={onResizeEnd}
      lineClassName="canvas-node-resizer-line"
      handleClassName="canvas-node-resizer-handle"
    />
  );
};

export default memo(CanvasNodeResizer);
