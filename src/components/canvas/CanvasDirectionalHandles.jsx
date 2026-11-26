import React, { memo } from "react";
import { Handle, Position } from "reactflow";
import { useUIStore } from "../../stores";

const EDGE_HANDLES = [
  {
    id: "source-top",
    position: Position.Top,
    stripClass: "peer/top -top-2.5 left-5 right-5 h-5",
    hoverClass: "peer-hover/top:opacity-100",
  },
  {
    id: "source-bottom",
    position: Position.Bottom,
    stripClass: "peer/bottom -bottom-2.5 left-5 right-5 h-5",
    hoverClass: "peer-hover/bottom:opacity-100",
  },
  {
    id: "source-left",
    position: Position.Left,
    stripClass: "peer/left -left-2.5 top-5 bottom-5 w-5",
    hoverClass: "peer-hover/left:opacity-100",
  },
  {
    id: "source-right",
    position: Position.Right,
    stripClass: "peer/right -right-2.5 top-5 bottom-5 w-5",
    hoverClass: "peer-hover/right:opacity-100",
  },
];

/**
 * Single centered handle per side, visible only when hovering that specific edge.
 */
const CanvasDirectionalHandles = ({
  handleClassName,
  sourceClassName,
  targetClassName = "!w-2.5 !h-2.5 !bg-[#578088] !border-2 !border-[#0d0d0d] hover:scale-125 transition-all shadow-md",
}) => {
  const canvasMode = useUIStore((state) => state.canvasMode);
  const isRelationsMode = canvasMode === "relations";
  const baseHandleClass = handleClassName || sourceClassName || targetClassName;

  return (
    <>
      {EDGE_HANDLES.map((edge) => (
        <React.Fragment key={edge.id}>
          {isRelationsMode && <div className={`absolute ${edge.stripClass} z-[45]`} />}
          <Handle
            type="source"
            id={edge.id}
            position={edge.position}
            className={
              isRelationsMode
                ? `opacity-0 ${edge.hoverClass} hover:opacity-100 [&.connectingto]:opacity-100 !z-50 transition-opacity duration-150 ${baseHandleClass}`
                : `!opacity-0 !pointer-events-none ${baseHandleClass}`
            }
          />
        </React.Fragment>
      ))}
    </>
  );
};

export default memo(CanvasDirectionalHandles);
