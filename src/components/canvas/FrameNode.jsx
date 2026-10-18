import React, { memo, useState } from "react";
import { Handle, Position } from "reactflow";
import { Hash, ChevronDown, ChevronRight, Lock } from "lucide-react";
import CanvasNodeResizer from "./CanvasNodeResizer";

/**
 * FrameNode: A Figma-style section/group container.
 * Can contain child cards (CharacterNode, PlaceNode, SceneNode, etc.) via parentId in ReactFlow.
 */
const FrameNode = ({ id, data, selected }) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(data?.label || "Frame");

  const isLocked = Boolean(data?.locked);
  const isCollapsed = Boolean(data?.collapsed);
  const width = data?.width || 640;
  const height = data?.height || 420;
  const fillColor = data?.fillColor || "rgba(22, 27, 34, 0.45)";
  const strokeColor = data?.strokeColor || "#38bdf8";

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (data?.updateNodeData && titleInput.trim()) {
      data.updateNodeData(id, { label: titleInput.trim() });
    }
  };

  const handleToggleCollapse = (e) => {
    e.stopPropagation();
    if (data?.updateNodeData) {
      data.updateNodeData(id, { collapsed: !isCollapsed });
    }
  };

  return (
    <div
      className={`relative rounded-2xl transition-all duration-150 backdrop-blur-md select-none ${
        selected
          ? "ring-2 ring-sky-500/80 shadow-2xl shadow-sky-500/10"
          : "border border-dashed border-white/20 hover:border-white/40"
      }`}
      style={{
        width: `${width}px`,
        height: isCollapsed ? "44px" : `${height}px`,
        backgroundColor: fillColor,
        borderColor: selected ? strokeColor : undefined,
      }}
    >
      {/* Figma-style Dimension Resizer with Size Badge */}
      <CanvasNodeResizer
        isVisible={selected && !isLocked && !isCollapsed}
        minWidth={240}
        minHeight={140}
        onResize={(_, { width: nextWidth, height: nextHeight }) => {
          if (data?.updateNodeData) {
            data.updateNodeData(id, {
              width: Math.round(nextWidth),
              height: Math.round(nextHeight),
            });
          }
        }}
      />

      {/* Frame Top Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 bg-black/40 border-b border-white/10 rounded-t-2xl">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <button
            type="button"
            onClick={handleToggleCollapse}
            className="p-0.5 rounded text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
            title={isCollapsed ? "ขยาย Frame" : "ยุบ Frame"}
          >
            {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
          </button>

          <Hash size={14} className="text-sky-400 shrink-0" />

          {isEditingTitle ? (
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleTitleSubmit();
                if (e.key === "Escape") {
                  setTitleInput(data?.label || "Frame");
                  setIsEditingTitle(false);
                }
              }}
              autoFocus
              className="text-xs font-semibold bg-white/10 text-white px-1.5 py-0.5 rounded border border-sky-500/50 outline-none w-full max-w-[200px]"
            />
          ) : (
            <span
              onDoubleClick={() => !isLocked && setIsEditingTitle(true)}
              className="text-xs font-semibold text-gray-200 truncate cursor-pointer hover:text-sky-300"
              title="ดับเบิลคลิกเพื่อเปลี่ยนชื่อ Frame"
            >
              {data?.label || "Untitled Frame"}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {isLocked && (
            <span title="เลเยอร์นี้ถูกล็อกตำแหน่ง">
              <Lock size={12} className="text-amber-400" />
            </span>
          )}
          <span className="text-[10px] font-mono text-gray-400 opacity-70">
            {width} × {height}
          </span>
        </div>
      </div>

      {/* ReactFlow Connector Handles for High-level Relationships */}
      <Handle
        type="target"
        position={Position.Top}
        className="!w-2.5 !h-2.5 !bg-sky-400 !border-2 !border-black"
      />
      <Handle
        type="source"
        position={Position.Bottom}
        className="!w-2.5 !h-2.5 !bg-sky-400 !border-2 !border-black"
      />
    </div>
  );
};

export default memo(FrameNode);
