import React, { memo, useEffect, useRef } from "react";
import { FolderPlus, FolderMinus, Lock, Unlock, Eye, EyeOff, Trash2 } from "lucide-react";

/**
 * Context menu for Canvas nodes/selection and Layers panel items.
 */
const CanvasContextMenu = ({
  contextMenu,
  selectedNodes = [],
  nodes = [],
  isLight = false,
  onClose,
  onGroup,
  onUngroup,
  onToggleLock,
  onToggleVisibility,
  onDelete,
}) => {
  const menuRef = useRef(null);

  useEffect(() => {
    if (!contextMenu) return;

    const handlePointerDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        onClose();
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("mousedown", handlePointerDown);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("mousedown", handlePointerDown);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [contextMenu, onClose]);

  if (!contextMenu || selectedNodes.length === 0) return null;

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const isGroupNode = (n) => Boolean(n && n.type === "frameNode" && n.data?.isGroup);
  const isInsideGroup = (n) => Boolean(n?.parentId && isGroupNode(nodeMap.get(n.parentId)));

  const unlockedSelected = selectedNodes.filter((n) => !n.locked);
  const anyInOrIsGroup = selectedNodes.some((n) => isGroupNode(n) || isInsideGroup(n));

  // Do not show "Group" in context menu when right-clicking a group or an item already inside a group
  // (nested sub-groups remain available explicitly via Ctrl+G)
  const canGroup =
    !anyInOrIsGroup &&
    (unlockedSelected.length >= 2 ||
      (unlockedSelected.length === 1 &&
        unlockedSelected[0].type !== "frameNode" &&
        unlockedSelected[0].type !== "timelineNode"));
  const canUngroup = anyInOrIsGroup;
  const allLocked = selectedNodes.every((n) => Boolean(n.locked));
  const anyHidden = selectedNodes.some((n) => n.visible === false);

  const menuWidth = 220;
  const menuHeight = 220;
  const left = Math.min(contextMenu.x, Math.max(8, window.innerWidth - menuWidth - 8));
  const top = Math.min(contextMenu.y, Math.max(8, window.innerHeight - menuHeight - 8));

  const itemBaseClass = `w-full flex items-center justify-between px-3 py-1.5 text-xs rounded-lg transition-colors text-left ${
    isLight
      ? "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
      : "text-gray-200 hover:bg-white/10 hover:text-white"
  }`;

  const shortcutClass = `text-[10px] font-mono ${
    isLight ? "text-slate-400" : "text-gray-500"
  }`;

  return (
    <div
      ref={menuRef}
      style={{ left, top }}
      onContextMenu={(e) => e.preventDefault()}
      className={`fixed z-[400] w-56 p-1.5 rounded-xl border shadow-2xl backdrop-blur-md select-none ${
        isLight
          ? "bg-white/95 border-slate-200 text-slate-800"
          : "bg-[#1a1c23]/95 border-white/10 text-gray-200"
      }`}
    >
      <div className={`px-3 py-1 text-[10px] font-medium ${isLight ? "text-slate-400" : "text-gray-500"}`}>
        เลือกอยู่ {selectedNodes.length} รายการ
      </div>

      {canGroup && (
        <button
          type="button"
          onClick={() => {
            onGroup();
            onClose();
          }}
          className={itemBaseClass}
        >
          <span className="flex items-center gap-2">
            <FolderPlus size={14} className="text-sky-400" />
            <span>จัดกลุ่ม (Group)</span>
          </span>
          <span className={shortcutClass}>Ctrl+G</span>
        </button>
      )}

      {canUngroup && (
        <button
          type="button"
          onClick={() => {
            onUngroup();
            onClose();
          }}
          className={itemBaseClass}
        >
          <span className="flex items-center gap-2">
            <FolderMinus size={14} className="text-amber-400" />
            <span>แยกกลุ่ม</span>
          </span>
          <span className={shortcutClass}>Ctrl+Shift+G</span>
        </button>
      )}

      {(canGroup || canUngroup) && (
        <div className={`my-1 border-t ${isLight ? "border-slate-200" : "border-white/10"}`} />
      )}

      <button
        type="button"
        onClick={() => {
          selectedNodes.forEach((n) => onToggleLock(n.id));
          onClose();
        }}
        className={itemBaseClass}
      >
        <span className="flex items-center gap-2">
          {allLocked ? <Unlock size={14} /> : <Lock size={14} />}
          <span>{allLocked ? "ปลดล็อกตำแหน่ง" : "ล็อกตำแหน่ง"}</span>
        </span>
      </button>

      <button
        type="button"
        onClick={() => {
          selectedNodes.forEach((n) => onToggleVisibility(n.id));
          onClose();
        }}
        className={itemBaseClass}
      >
        <span className="flex items-center gap-2">
          {anyHidden ? <Eye size={14} /> : <EyeOff size={14} />}
          <span>{anyHidden ? "แสดงเลเยอร์" : "ซ่อนเลเยอร์"}</span>
        </span>
      </button>

      <div className={`my-1 border-t ${isLight ? "border-slate-200" : "border-white/10"}`} />

      <button
        type="button"
        onClick={() => {
          onDelete();
          onClose();
        }}
        className={`w-full flex items-center justify-between px-3 py-1.5 text-xs rounded-lg transition-colors text-left ${
          isLight
            ? "text-rose-600 hover:bg-rose-50"
            : "text-rose-400 hover:bg-rose-500/15"
        }`}
      >
        <span className="flex items-center gap-2">
          <Trash2 size={14} />
          <span>ลบ</span>
        </span>
        <span className={shortcutClass}>Del</span>
      </button>
    </div>
  );
};

export default memo(CanvasContextMenu);
