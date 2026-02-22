import React, { memo } from "react";
import { Handle, Position } from "reactflow";

const CanvasDirectionalHandles = ({
  targetClassName = "",
  sourceClassName = "",
  offset = 10,
}) => {
  const topTargetStyle = { left: `calc(50% - ${offset}px)` };
  const topSourceStyle = { left: `calc(50% + ${offset}px)` };
  const bottomTargetStyle = { left: `calc(50% - ${offset}px)` };
  const bottomSourceStyle = { left: `calc(50% + ${offset}px)` };
  const leftTargetStyle = { top: `calc(50% - ${offset}px)` };
  const leftSourceStyle = { top: `calc(50% + ${offset}px)` };
  const rightTargetStyle = { top: `calc(50% - ${offset}px)` };
  const rightSourceStyle = { top: `calc(50% + ${offset}px)` };

  return (
    <>
      <Handle
        type="target"
        id="target-top"
        position={Position.Top}
        style={topTargetStyle}
        className={targetClassName}
      />
      <Handle
        type="source"
        id="source-top"
        position={Position.Top}
        style={topSourceStyle}
        className={sourceClassName}
      />

      <Handle
        type="target"
        id="target-bottom"
        position={Position.Bottom}
        style={bottomTargetStyle}
        className={targetClassName}
      />
      <Handle
        type="source"
        id="source-bottom"
        position={Position.Bottom}
        style={bottomSourceStyle}
        className={sourceClassName}
      />

      <Handle
        type="target"
        id="target-left"
        position={Position.Left}
        style={leftTargetStyle}
        className={targetClassName}
      />
      <Handle
        type="source"
        id="source-left"
        position={Position.Left}
        style={leftSourceStyle}
        className={sourceClassName}
      />

      <Handle
        type="target"
        id="target-right"
        position={Position.Right}
        style={rightTargetStyle}
        className={targetClassName}
      />
      <Handle
        type="source"
        id="source-right"
        position={Position.Right}
        style={rightSourceStyle}
        className={sourceClassName}
      />
    </>
  );
};

export default memo(CanvasDirectionalHandles);
