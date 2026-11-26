import React, { memo, useState, useRef, useCallback, useEffect } from "react";
import { ChevronDown, ChevronRight, Lock } from "lucide-react";
import CanvasNodeResizer from "./CanvasNodeResizer";
import CanvasNodeRotation from "./CanvasNodeRotation";
import CanvasDirectionalHandles from "./CanvasDirectionalHandles";
import CanvasColorPalettePopover from "./CanvasColorPalettePopover";

const DEFAULT_FRAME_FILL = "rgba(22, 27, 34, 0.72)";

/**
 * FrameNode: A Figma-style section/group container.
 * Can contain child cards (CharacterNode, PlaceNode, SceneNode, etc.) via parentId in ReactFlow.
 */
const FrameNode = ({ id, data, selected }) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(data?.label || "Frame");
  const [isColorMenuOpen, setIsColorMenuOpen] = useState(false);
  const frameRef = useRef(null);
  const colorMenuRef = useRef(null);

  useEffect(() => {
    if (!isColorMenuOpen) return undefined;
    const handleOutside = (e) => {
      if (colorMenuRef.current && !colorMenuRef.current.contains(e.target)) {
        setIsColorMenuOpen(false);
      }
    };
    window.addEventListener("pointerdown", handleOutside);
    return () => window.removeEventListener("pointerdown", handleOutside);
  }, [isColorMenuOpen]);

  const isLocked = Boolean(data?.locked);
  const isCollapsed = Boolean(data?.collapsed);
  const isGroup = Boolean(data?.isGroup);
  const sharpLevel = Math.min(5, Math.max(1, Number(data?.sharpLevel) || 1));
  const sharpPrefix = "#".repeat(sharpLevel);
  const width = data?.width || 640;
  const height = data?.height || 420;
  const fillColor = data?.fillColor || (isGroup ? "transparent" : "rgba(22, 27, 34, 0.72)");
  const strokeColor = data?.strokeColor || "#38bdf8";
  const rotation = Number(data?.rotation) || 0;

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

  // Preview size directly on DOM during drag to avoid 100Hz+ root setNodes cascades
  const handleResizeLive = useCallback((_, { width: nextWidth, height: nextHeight }) => {
    const w = Math.round(nextWidth);
    const h = Math.round(nextHeight);
    if (frameRef.current) {
      frameRef.current.style.width = `${w}px`;
      frameRef.current.style.height = `${h}px`;
    }
  }, []);

  const handleResizeCommit = useCallback(
    (_, { width: nextWidth, height: nextHeight }) => {
      if (data?.updateNodeData) {
        data.updateNodeData(id, {
          width: Math.round(nextWidth),
          height: Math.round(nextHeight),
        });
      }
    },
    [data, id]
  );

  const handleRotateCommit = useCallback(
    (deg) => data?.updateNodeData?.(id, { rotation: deg }),
    [data, id]
  );

  const isUnselectedGroup = isGroup && !selected;

  return (
    <div
      ref={frameRef}
      data-group-locked-drag={isUnselectedGroup ? "true" : undefined}
      className={`relative group/node transition-colors duration-150 select-none ${
        isUnselectedGroup ? "pointer-events-none" : ""
      } ${
        isGroup ? "rounded-lg" : "rounded-2xl"
      } ${
        selected
          ? isGroup
            ? "ring-1 ring-sky-400"
            : "ring-2 ring-sky-500/80 shadow-lg shadow-sky-500/10"
          : isGroup
          ? "border border-dashed border-transparent"
          : "border border-dashed border-white/20 hover:border-sky-400/75"
      }`}
      style={{
        width: `${width}px`,
        height: isCollapsed ? (isGroup ? "36px" : "44px") : `${height}px`,
        backgroundColor: fillColor,
        borderColor: selected && !isGroup ? strokeColor : undefined,
        transform: rotation ? `rotate(${rotation}deg)` : undefined,
      }}
    >
      {/* Figma-style Dimension Resizer with Size Badge */}
      <CanvasNodeResizer
        isVisible={selected && !isLocked && !isCollapsed}
        showLines={false}
        minWidth={isGroup ? 120 : 240}
        minHeight={isGroup ? 80 : 140}
        onResize={handleResizeLive}
        onResizeEnd={handleResizeCommit}
      />
      <CanvasNodeRotation
        isVisible={selected && !isLocked && !isCollapsed}
        rotation={rotation}
        onRotate={handleRotateCommit}
      />

      {/* Frame / Group Header */}
      <div
        className={
          isGroup
            ? `flex items-center justify-between gap-2 px-2 py-1 text-[11px] ${
                isCollapsed
                  ? "h-full rounded-lg bg-black/40 border border-white/10"
                  : `absolute -top-6 left-0 rounded-md bg-[#1e1e1e]/90 border border-white/10 transition-opacity ${
                      selected ? "opacity-100" : "opacity-0 group-hover/node:opacity-100"
                    }`
              }`
            : "flex items-center justify-between gap-2 px-3.5 py-2.5 bg-black/40 border-b border-white/10 rounded-t-2xl"
        }
      >
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <span
            className="text-xs font-mono font-bold text-sky-400 shrink-0 leading-none tracking-tighter"
            title={`Heading Level ${sharpLevel} (sharp${sharpLevel})`}
          >
            {sharpPrefix}
          </span>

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

        <div className="flex items-center gap-1.5 shrink-0 mr-1.5 relative z-30">
          {isLocked && (!isGroup || isCollapsed) && (
            <span title="เลเยอร์นี้ถูกล็อกตำแหน่ง">
              <Lock size={12} className="text-amber-400" />
            </span>
          )}
          {!isGroup && (
            <div
              ref={colorMenuRef}
              className="relative nodrag nopan"
              onMouseDown={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsColorMenuOpen((prev) => !prev);
                }}
                className="w-4 h-4 rounded-full border border-white/30 hover:scale-110 transition-transform cursor-pointer block"
                style={{ backgroundColor: fillColor }}
                title="เลือกสีพื้นหลัง Frame"
                aria-label="Choose Frame background color"
              />
              {isColorMenuOpen && (
                <CanvasColorPalettePopover
                  activeColor={fillColor}
                  onSelectColor={(hex) => {
                    data?.updateNodeData?.(id, { fillColor: hex });
                  }}
                  align="right"
                />
              )}
            </div>
          )}
          <button
            type="button"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={handleToggleCollapse}
            className="nodrag nopan p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title={isCollapsed ? "ขยาย Frame" : "ยุบ Frame"}
            aria-label={isCollapsed ? "Expand Frame" : "Collapse Frame"}
          >
            {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Edge-Hover Single Center Handles (hidden on unselected groups to prevent accidental hits) */}
      {!isUnselectedGroup && (
        <CanvasDirectionalHandles
          handleClassName="!w-2.5 !h-2.5 !bg-sky-400 !border-2 !border-black"
        />
      )}
    </div>
  );
};

export default memo(FrameNode);
