import React, { memo, useState, useRef, useCallback, useEffect } from "react";
import { ChevronDown, ChevronRight, Clock, Lock } from "lucide-react";
import { useStore } from "reactflow";
import CanvasNodeResizer from "./CanvasNodeResizer";
import CanvasNodeRotation from "./CanvasNodeRotation";
import CanvasDirectionalHandles from "./CanvasDirectionalHandles";
import CanvasColorPalettePopover from "./CanvasColorPalettePopover";

/**
 * TimelineNode: A container element for previewing cloned SceneNodes on a timeline track.
 * Dropping a SceneNode onto this element clones it as a child (parentId = id)
 * so deleting from the timeline never removes the original SceneNode.
 */
const TimelineNode = ({ id, data, selected }) => {
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState(data?.label || "Timeline");
  const [isColorMenuOpen, setIsColorMenuOpen] = useState(false);
  const containerRef = useRef(null);
  const colorMenuRef = useRef(null);

  const sceneCount = useStore(
    useCallback(
      (s) => {
        let count = 0;
        s.nodeInternals.forEach((n) => {
          if (n.parentId === id && n.type === "sceneNode") {
            count += 1;
          }
        });
        return count;
      },
      [id]
    )
  );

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

  useEffect(() => {
    if (!isEditingTitle) {
      setTitleInput(data?.label || "Timeline");
    }
  }, [data?.label, isEditingTitle]);

  const isLocked = Boolean(data?.locked);
  const isCollapsed = Boolean(data?.collapsed);
  const width = data?.width || 860;
  const height = data?.height || 340;
  const fillColor = data?.fillColor || "rgba(18, 20, 28, 0.72)";
  const accentColor = /^#[0-9a-fA-F]{6}$/.test(data?.strokeColor || "")
    ? data.strokeColor
    : "#f59e0b";
  const rotation = Number(data?.rotation) || 0;

  const handleTitleSubmit = () => {
    setIsEditingTitle(false);
    if (data?.updateNodeData && titleInput.trim()) {
      data.updateNodeData(id, { label: titleInput.trim() });
    }
  };

  const handleToggleCollapse = (e) => {
    e.stopPropagation();
    data?.updateNodeData?.(id, { collapsed: !isCollapsed });
  };

  const handleResizeLive = useCallback((_, { width: nextWidth, height: nextHeight }) => {
    if (containerRef.current) {
      containerRef.current.style.width = `${Math.round(nextWidth)}px`;
      containerRef.current.style.height = `${Math.round(nextHeight)}px`;
    }
  }, []);

  const handleResizeCommit = useCallback(
    (_, { width: nextWidth, height: nextHeight }) => {
      data?.updateNodeData?.(id, {
        width: Math.round(nextWidth),
        height: Math.round(nextHeight),
      });
    },
    [data, id]
  );

  const handleRotateCommit = useCallback(
    (deg) => data?.updateNodeData?.(id, { rotation: deg }),
    [data, id]
  );

  return (
    <div
      ref={containerRef}
      className={`relative group/node rounded-2xl transition-colors duration-150 select-none ${
        selected
          ? "ring-2 shadow-lg"
          : "border border-dashed border-white/20 hover:border-amber-400/75"
      }`}
      style={{
        width: `${width}px`,
        height: isCollapsed ? "44px" : `${height}px`,
        backgroundColor: fillColor,
        borderColor: selected ? accentColor : undefined,
        boxShadow: selected ? `0 0 0 2px ${accentColor}40` : undefined,
        transform: rotation ? `rotate(${rotation}deg)` : undefined,
      }}
    >
      <CanvasNodeResizer
        isVisible={selected && !isLocked && !isCollapsed}
        showLines={false}
        minWidth={360}
        minHeight={200}
        onResize={handleResizeLive}
        onResizeEnd={handleResizeCommit}
      />
      <CanvasNodeRotation
        isVisible={selected && !isLocked && !isCollapsed}
        rotation={rotation}
        onRotate={handleRotateCommit}
      />
      <CanvasDirectionalHandles
        targetClassName="!w-3 !h-3 !bg-amber-400 !border-2 !border-[#161b22]"
        sourceClassName="!w-3 !h-3 !bg-amber-400 !border-2 !border-[#161b22]"
      />

      {/* Timeline Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-black/45 border-b border-white/10 rounded-t-2xl">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <div
            ref={colorMenuRef}
            className="relative nodrag nopan shrink-0"
            onMouseDown={(e) => e.stopPropagation()}
            onPointerDown={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsColorMenuOpen((prev) => !prev);
              }}
              className="p-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 transition-colors cursor-pointer flex items-center justify-center"
              title="เปลี่ยนสี Timeline"
            >
              <Clock size={13} style={{ color: accentColor }} />
            </button>
            {isColorMenuOpen && (
              <CanvasColorPalettePopover
                activeColor={accentColor}
                isLight={false}
                onSelectColor={(hex) => data?.updateNodeData?.(id, { strokeColor: hex })}
                align="left"
              />
            )}
          </div>

          {isEditingTitle ? (
            <input
              type="text"
              value={titleInput}
              onChange={(e) => setTitleInput(e.target.value)}
              onBlur={handleTitleSubmit}
              onKeyDown={(e) => {
                e.stopPropagation();
                if (e.key === "Enter") handleTitleSubmit();
                if (e.key === "Escape") {
                  setTitleInput(data?.label || "Timeline");
                  setIsEditingTitle(false);
                }
              }}
              autoFocus
              className="nodrag nopan bg-black/60 text-xs font-bold text-white px-2 py-0.5 rounded border border-amber-500/50 outline-none w-48"
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <span
              onDoubleClick={(e) => {
                e.stopPropagation();
                setIsEditingTitle(true);
              }}
              className="text-xs font-bold text-gray-100 truncate cursor-text"
              title="ดับเบิลคลิกเพื่อเปลี่ยนชื่อ Timeline"
            >
              {data?.label || "Timeline"}
            </span>
          )}

          <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-gray-400 shrink-0">
            {sceneCount} {sceneCount === 1 ? "scene" : "scenes"}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isLocked && <Lock size={12} className="text-amber-400" />}
          <button
            type="button"
            onClick={handleToggleCollapse}
            onMouseDown={(e) => e.stopPropagation()}
            className="nodrag p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            title={isCollapsed ? "Expand Timeline" : "Collapse Timeline"}
          >
            {isCollapsed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
          </button>
        </div>
      </div>

      {/* Timeline Track Area */}
      {!isCollapsed && (
        <div className="relative w-full h-[calc(100%-44px)] pointer-events-none overflow-hidden rounded-b-2xl">
          {/* Center horizontal timeline guide line */}
          <div
            className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-[2px] opacity-35"
            style={{ backgroundColor: accentColor }}
          />
          {sceneCount === 0 && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="px-4 py-2 rounded-xl border border-dashed border-white/15 bg-black/30 text-[11px] text-gray-400">
                ลาก <span className="text-amber-400 font-semibold">Scene Card</span> มาวางเพื่อโคลนเข้า Timeline
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

TimelineNode.displayName = "TimelineNode";

export default memo(TimelineNode);
