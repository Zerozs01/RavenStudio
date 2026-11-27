import React, { useState, useRef, useCallback, useEffect, memo, useMemo } from "react";
import {
  FileText,
  Plus,
  Search,
  Hash,
  User,
  MapPin,
  Film,
  Type,
  Image as ImageIcon,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  ChevronRight,
  ChevronDown,
  Trash2,
  Copy,
  Folder,
  Clock,
  Activity,
} from "lucide-react";
import { useUIStore } from "../../../../stores";

/**
 * Returns appropriate icon and accent color for each node type.
 */
const getNodeIcon = (type, isLight = false) => {
  const iconClass = isLight ? "text-slate-700 shrink-0" : "text-white/85 shrink-0";
  switch (type) {
    case "frameNode":
      return <Hash size={13} className={iconClass} />;
    case "timelineNode":
      return <Clock size={13} className="text-amber-400 shrink-0" />;
    case "metricsRibbonNode":
      return <Activity size={13} className="text-violet-400 shrink-0" />;
    case "characterNode":
      return <User size={13} className={iconClass} />;
    case "placeNode":
      return <MapPin size={13} className={iconClass} />;
    case "sceneNode":
      return <Film size={13} className={iconClass} />;
    case "textNode":
      return <Type size={13} className={iconClass} />;
    case "imageNode":
      return <ImageIcon size={13} className={iconClass} />;
    default:
      return <FileText size={13} className={iconClass} />;
  }
};

const SHAPE_LABELS = {
  square: "Rectangle",
  line: "Line",
  arrow: "Arrow",
  circle: "Ellipse",
  triangle: "Polygon",
  hexagon: "Hexagon",
  callout: "Callout",
  text: "Text",
  note: "Note",
};

const getNodeLabel = (node) => {
  return (
    node.data?.label ||
    node.data?.name ||
    node.data?.title ||
    (typeof node.data?.text === "string" && node.data.text.trim() ? node.data.text.trim() : "") ||
    node.name ||
    (node.type === "frameNode"
      ? "Frame"
      : node.type === "timelineNode"
      ? "Timeline"
      : node.type === "metricsRibbonNode"
      ? "Metrics Ribbon"
      : node.type === "textNode" && node.data?.shape
      ? SHAPE_LABELS[node.data.shape] || "Shape"
      : node.type)
  );
};

const SidebarLayersPanel = ({
  pages = [],
  activePageId,
  onSwitchPage,
  onAddPage,
  onRenamePage,
  onRemovePage,
  onDuplicatePage,
  nodes = [],
  onSelectNode,
  onLayerContextMenu,
  onToggleNodeVisibility,
  onToggleNodeLock,
  onReorderZIndex,
  onReorderLayer,
  onClose,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === "light";

  const [pageSearchQuery, setPageSearchQuery] = useState("");
  const [layerSearchQuery, setLayerSearchQuery] = useState("");
  const [isEditingPageId, setIsEditingPageId] = useState(null);
  const [pageNameInput, setPageNameInput] = useState("");
  const [collapsedFrames, setCollapsedFrames] = useState({});
  const [showCollapseAll, setShowCollapseAll] = useState(false);
  const [draggingNodeId, setDraggingNodeId] = useState(null);
  const [dropTarget, setDropTarget] = useState(null);
  const lastSelectedNodeIdRef = useRef(null);

  // Filtered pages
  const filteredPages = useMemo(() => {
    if (!pageSearchQuery.trim()) return pages;
    const query = pageSearchQuery.toLowerCase();
    return pages.filter((p) => p.name?.toLowerCase().includes(query));
  }, [pages, pageSearchQuery]);

  // Unified stacking tree: top-level items (Frames + standalone nodes) sorted by zIndex descending
  // so the Layers list strictly mirrors actual canvas front-to-back stacking order.
  const { rootItems, childrenByParent } = useMemo(() => {
    const roots = [];
    const childrenMap = {};
    const validIds = new Set(nodes.map((n) => n.id));

    const filtered = nodes.filter((node) => {
      if (!layerSearchQuery.trim()) return true;
      const label = getNodeLabel(node).toLowerCase();
      return label.includes(layerSearchQuery.toLowerCase());
    });

    // Sort by zIndex descending (higher zIndex on top = frontmost)
    const sorted = [...filtered].sort((a, b) => (b.zIndex ?? 1) - (a.zIndex ?? 1));

    sorted.forEach((node) => {
      if (node.parentId && validIds.has(node.parentId)) {
        if (!childrenMap[node.parentId]) {
          childrenMap[node.parentId] = [];
        }
        childrenMap[node.parentId].push(node);
      } else {
        roots.push(node);
      }
    });

    return { rootItems: roots, childrenByParent: childrenMap };
  }, [nodes, layerSearchQuery]);

  const isContainerNode = (n) => n?.type === "frameNode" || n?.type === "timelineNode";

  const collapsibleFrameIds = useMemo(
    () =>
      nodes
        .filter((n) => isContainerNode(n) && (childrenByParent[n.id]?.length || 0) > 0)
        .map((n) => n.id),
    [nodes, childrenByParent]
  );

  const expandedFrameCount = useMemo(
    () => collapsibleFrameIds.filter((id) => !collapsedFrames[id]).length,
    [collapsibleFrameIds, collapsedFrames]
  );

  useEffect(() => {
    if (expandedFrameCount > 1) {
      setShowCollapseAll(true);
    } else if (expandedFrameCount === 0) {
      setShowCollapseAll(false);
    }
  }, [expandedFrameCount]);

  const handleCollapseAllFrames = useCallback(() => {
    if (collapsibleFrameIds.length === 0) return;
    setCollapsedFrames((prev) => {
      const next = { ...prev };
      collapsibleFrameIds.forEach((id) => {
        next[id] = true;
      });
      return next;
    });
    setShowCollapseAll(false);
  }, [collapsibleFrameIds]);

  // Flat top-to-bottom visible layer order for Shift+Click range selection
  const visibleLayerIds = useMemo(() => {
    const ids = [];
    const appendTree = (list) => {
      list.forEach((item) => {
        ids.push(item.id);
        if (isContainerNode(item) && !collapsedFrames[item.id]) {
          appendTree(childrenByParent[item.id] || []);
        }
      });
    };
    appendTree(rootItems);
    return ids;
  }, [rootItems, childrenByParent, collapsedFrames]);

  const handleLayerDragStart = useCallback((e, nodeId) => {
    e.stopPropagation();
    setDraggingNodeId(nodeId);
    e.dataTransfer.setData("application/raven-layer-id", nodeId);
    e.dataTransfer.effectAllowed = "move";
  }, []);

  const handleLayerDragOver = useCallback(
    (e, targetNode) => {
      if (!draggingNodeId || draggingNodeId === targetNode.id) return;
      e.preventDefault();
      e.stopPropagation();
      e.dataTransfer.dropEffect = "move";

      const rect = e.currentTarget.getBoundingClientRect();
      const ratio = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.5;

      let position = "before";
      if (isContainerNode(targetNode)) {
        if (ratio < 0.28) position = "before";
        else if (ratio > 0.72) position = "after";
        else position = "inside";
      } else {
        position = ratio < 0.5 ? "before" : "after";
      }

      setDropTarget((prev) =>
        prev?.id === targetNode.id && prev?.position === position
          ? prev
          : { id: targetNode.id, position }
      );
    },
    [draggingNodeId]
  );

  const handleLayerDrop = useCallback(
    (e, targetNode) => {
      e.preventDefault();
      e.stopPropagation();
      const sourceId =
        e.dataTransfer.getData("application/raven-layer-id") || draggingNodeId;
      const position =
        dropTarget?.id === targetNode.id ? dropTarget.position : "before";

      setDraggingNodeId(null);
      setDropTarget(null);

      if (sourceId && sourceId !== targetNode.id && onReorderLayer) {
        onReorderLayer(sourceId, targetNode.id, position);
      }
    },
    [draggingNodeId, dropTarget, onReorderLayer]
  );

  const handleLayerDragEnd = useCallback(() => {
    setDraggingNodeId(null);
    setDropTarget(null);
  }, []);

  const getDropIndicatorClass = (nodeId) => {
    if (!dropTarget || dropTarget.id !== nodeId) return "";
    if (dropTarget.position === "before") return "border-t-2 !border-t-sky-400";
    if (dropTarget.position === "after") return "border-b-2 !border-b-sky-400";
    if (dropTarget.position === "inside") return "ring-2 ring-sky-400 bg-sky-500/15";
    return "";
  };

  const handleLayerClick = useCallback(
    (e, nodeId) => {
      const isToggle = e.ctrlKey || e.metaKey;
      if (e.shiftKey) {
        const anchorId =
          lastSelectedNodeIdRef.current && visibleLayerIds.includes(lastSelectedNodeIdRef.current)
            ? lastSelectedNodeIdRef.current
            : nodes.find((n) => n.selected)?.id;
        const anchorIdx = anchorId ? visibleLayerIds.indexOf(anchorId) : -1;
        const targetIdx = visibleLayerIds.indexOf(nodeId);

        if (anchorIdx !== -1 && targetIdx !== -1) {
          const start = Math.min(anchorIdx, targetIdx);
          const end = Math.max(anchorIdx, targetIdx);
          const rangeIds = visibleLayerIds.slice(start, end + 1);
          onSelectNode(rangeIds, isToggle);
          return;
        }
      }

      lastSelectedNodeIdRef.current = nodeId;
      onSelectNode(nodeId, isToggle);
    },
    [visibleLayerIds, nodes, onSelectNode]
  );

  const handleLayerContextMenu = useCallback(
    (e, node) => {
      if (!onLayerContextMenu) return;
      e.preventDefault();
      e.stopPropagation();
      if (!node.selected) {
        lastSelectedNodeIdRef.current = node.id;
        onSelectNode(node.id, false);
      }
      onLayerContextMenu(e, node);
    },
    [onLayerContextMenu, onSelectNode]
  );

  const toggleFrameCollapse = (frameId) => {
    setCollapsedFrames((prev) => ({ ...prev, [frameId]: !prev[frameId] }));
  };

  const handleStartRenamePage = (page) => {
    setIsEditingPageId(page.id);
    setPageNameInput(page.name);
  };

  const handleFinishRenamePage = (pageId) => {
    if (pageNameInput.trim()) {
      onRenamePage(pageId, pageNameInput.trim());
    }
    setIsEditingPageId(null);
  };

  const renderNodeItem = (node, depth = 0) => {
    const isSelected = Boolean(node.selected);
    const isLocked = Boolean(node.locked);
    const isVisible = node.visible !== false;
    const isDragging = draggingNodeId === node.id;
    const label = getNodeLabel(node);

    return (
      <div
        key={node.id}
        draggable
        onDragStart={(e) => handleLayerDragStart(e, node.id)}
        onDragOver={(e) => handleLayerDragOver(e, node)}
        onDrop={(e) => handleLayerDrop(e, node)}
        onDragEnd={handleLayerDragEnd}
        onClick={(e) => handleLayerClick(e, node.id)}
        onContextMenu={(e) => handleLayerContextMenu(e, node)}
        className={`group/layer flex items-center justify-between px-1.5 py-1.5 rounded-lg text-xs cursor-grab active:cursor-grabbing transition-colors ${
          isDragging ? "opacity-40" : !isVisible ? "opacity-55" : ""
        } ${
          isSelected
            ? isLight
              ? "bg-sky-50 text-sky-700 font-medium border border-sky-300"
              : "bg-sky-500/20 text-sky-300 font-medium border border-sky-500/30"
            : isLight
            ? "text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-transparent"
            : "text-gray-300 hover:text-white hover:bg-white/5 border border-transparent"
        } ${getDropIndicatorClass(node.id)}`}
      >
        <div className="flex items-center gap-1.5 min-w-0 flex-1 pl-0.5">
          {getNodeIcon(node.type, isLight)}
          <span className="truncate max-w-[125px]" title={label}>
            {label}
          </span>
        </div>

        {/* Hover Action Controls: Lock & Visibility */}
        <div className="flex items-center gap-0.5 opacity-0 pointer-events-none group-hover/layer:opacity-100 group-hover/layer:pointer-events-auto transition-opacity">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleNodeLock(node.id);
            }}
            className={`p-1 rounded ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
            title={isLocked ? "ปลดล็อก" : "ล็อกตำแหน่ง"}
          >
            {isLocked ? <Lock size={11} className="text-amber-400" /> : <Unlock size={11} />}
          </button>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleNodeVisibility(node.id);
            }}
            className={`p-1 rounded ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
            title={isVisible ? "ซ่อนเลเยอร์" : "แสดงเลเยอร์"}
          >
            {isVisible ? <Eye size={11} /> : <EyeOff size={11} className={isLight ? "text-slate-400" : "text-gray-500"} />}
          </button>
        </div>
      </div>
    );
  };

  const renderLayerTreeItem = (node, depth = 0) => {
    if (!isContainerNode(node)) {
      return renderNodeItem(node, depth);
    }

    const isCollapsed = Boolean(collapsedFrames[node.id]);
    const isDragging = draggingNodeId === node.id;
    const children = childrenByParent[node.id] || [];

    return (
      <div key={node.id} className="space-y-0.5">
        <div
          draggable
          onDragStart={(e) => handleLayerDragStart(e, node.id)}
          onDragOver={(e) => handleLayerDragOver(e, node)}
          onDrop={(e) => handleLayerDrop(e, node)}
          onDragEnd={handleLayerDragEnd}
          onClick={(e) => handleLayerClick(e, node.id)}
          onContextMenu={(e) => handleLayerContextMenu(e, node)}
          className={`group/layer flex items-center justify-between px-1 py-1.5 rounded-lg text-xs cursor-grab active:cursor-grabbing transition-colors ${
            isDragging ? "opacity-40" : node.visible === false ? "opacity-55" : ""
          } ${
            node.selected
              ? isLight
                ? "bg-sky-50 text-sky-700 font-semibold border border-sky-300"
                : "bg-sky-500/20 text-sky-300 font-semibold border border-sky-500/30"
              : isLight
              ? "text-slate-700 hover:text-slate-900 hover:bg-slate-100 border border-transparent"
              : "text-gray-300 hover:text-white hover:bg-white/5 border border-transparent"
          } ${getDropIndicatorClass(node.id)}`}
        >
          <div className="flex items-center gap-1 min-w-0 flex-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                toggleFrameCollapse(node.id);
              }}
              className={`p-0.5 rounded shrink-0 ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
            >
              {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
            </button>
            {node.type === "timelineNode" ? (
              <Clock size={13} className="text-amber-400 shrink-0" />
            ) : node.data?.isGroup ? (
              <Folder size={13} className={`${isLight ? "text-slate-700" : "text-white/85"} shrink-0`} />
            ) : (
              <Hash size={13} className={`${isLight ? "text-slate-700" : "text-white/85"} shrink-0`} />
            )}
            <span className="truncate max-w-[112px] font-medium">
              {getNodeLabel(node)}
            </span>
            <span className={`text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>
              ({children.length})
            </span>
          </div>

          <div className="flex items-center gap-0.5 opacity-0 pointer-events-none group-hover/layer:opacity-100 group-hover/layer:pointer-events-auto transition-opacity">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleNodeLock(node.id);
              }}
              className={`p-1 rounded ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
            >
              {node.locked ? <Lock size={11} className="text-amber-400" /> : <Unlock size={11} />}
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleNodeVisibility(node.id);
              }}
              className={`p-1 rounded ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
            >
              {node.visible !== false ? <Eye size={11} /> : <EyeOff size={11} className={isLight ? "text-slate-400" : "text-gray-500"} />}
            </button>
          </div>
        </div>

        {!isCollapsed && children.length > 0 && (
          <div className={`space-y-0.5 border-l ml-2.5 pl-1 ${isLight ? "border-slate-200" : "border-white/5"}`}>
            {children.map((child) => renderLayerTreeItem(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={`flex flex-col h-full border-r select-none w-52 transition-colors ${
      isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#252526] border-[#333333] text-gray-300"
    }`}>
      {/* ================= SECTION 1: PAGES ================= */}
      <div className={`p-3 border-b flex flex-col gap-2 ${isLight ? "border-slate-200" : "border-[#333333]"}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-gray-400"}`}>
              Pages{" "}
              <span className="text-[9px] font-medium opacity-70">({pages.length})</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => onAddPage()}
            className={`p-1 rounded-md transition-colors ${
              isLight ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100" : "text-gray-400 hover:text-white hover:bg-white/10"
            }`}
            title="เพิ่มหน้าใหม่ (+)"
          >
            <Plus size={14} />
          </button>
        </div>

        {/* Page Search Box */}
        <div className="relative">
          <Search size={12} className={`absolute left-2.5 top-1/2 -translate-y-1/2 ${isLight ? "text-slate-400" : "text-gray-500"}`} />
          <input
            type="text"
            value={pageSearchQuery}
            onChange={(e) => setPageSearchQuery(e.target.value)}
            placeholder="ค้นหาหน้า..."
            className={`w-full pl-7 pr-2 py-1 text-xs rounded-lg border focus:outline-none ${
              isLight
                ? "bg-slate-100 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-sky-500"
                : "bg-white/5 border-white/5 text-gray-200 placeholder-gray-500 focus:border-sky-500/50"
            }`}
          />
        </div>

        {/* Pages List */}
        <div className="max-h-36 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
          {filteredPages.map((page) => {
            const isActive = page.id === activePageId;
            const isEditing = page.id === isEditingPageId;

            return (
              <div
                key={page.id}
                onClick={() => onSwitchPage(page.id)}
                className={`group flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                  isActive
                    ? isLight
                      ? "text-sky-600 font-semibold"
                      : "text-sky-400 font-semibold"
                    : isLight
                    ? "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
                    : "text-gray-400 hover:text-gray-200 hover:bg-white/5"
                }`}
              >
                {isEditing ? (
                  <input
                    type="text"
                    value={pageNameInput}
                    onChange={(e) => setPageNameInput(e.target.value)}
                    onBlur={() => handleFinishRenamePage(page.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleFinishRenamePage(page.id);
                      if (e.key === "Escape") setIsEditingPageId(null);
                    }}
                    autoFocus
                    className={`w-full px-1 py-0.5 rounded text-xs outline-none border ${
                      isLight ? "bg-white text-slate-800 border-sky-500" : "bg-white/10 text-white border-sky-400"
                    }`}
                  />
                ) : (
                  <span
                    onDoubleClick={() => handleStartRenamePage(page)}
                    className="truncate max-w-[130px]"
                    title="ดับเบิลคลิกเพื่อเปลี่ยนชื่อ"
                  >
                    {page.name}
                  </span>
                )}

                {/* Page Action Buttons */}
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDuplicatePage(page.id);
                    }}
                    className={`p-1 rounded ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
                    title="คัดลอกหน้า"
                  >
                    <Copy size={11} />
                  </button>

                  {pages.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onRemovePage(page.id);
                      }}
                      className="p-1 rounded text-rose-500 hover:text-rose-600"
                      title="ลบหน้า"
                    >
                      <Trash2 size={11} />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ================= SECTION 2: LAYERS TREE ================= */}
      <div className="flex-1 px-2 py-2.5 flex flex-col gap-2 overflow-hidden">
        <div className="flex items-center justify-between px-1">
          <span className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-gray-400"}`}>
            Layers{" "}
            <span className="text-[9px] font-medium opacity-70">({nodes.length})</span>
          </span>
          {showCollapseAll && (
            <button
              type="button"
              onClick={handleCollapseAllFrames}
              className={`p-1 rounded-md transition-colors cursor-pointer ${
                isLight
                  ? "text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                  : "text-gray-400 hover:text-white hover:bg-white/10"
              }`}
              title="พับ Frame / Group ทั้งหมด"
              aria-label="Collapse all layers"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2.5 4.5h6.5M2.5 8h5.5M2.5 11.5h6.5" />
                <path d="M11 3.5L12.75 5.25L14.5 3.5" />
                <path d="M11 12.5L12.75 10.75L14.5 12.5" />
              </svg>
            </button>
          )}
        </div>

        {/* Layer Search Box */}
        <div className="relative">
          <Search size={12} className={`absolute left-2.5 top-1/2 -translate-y-1/2 ${isLight ? "text-slate-400" : "text-gray-500"}`} />
          <input
            type="text"
            value={layerSearchQuery}
            onChange={(e) => setLayerSearchQuery(e.target.value)}
            placeholder="ค้นหาเลเยอร์..."
            className={`w-full pl-7 pr-2 py-1 text-xs rounded-lg border focus:outline-none ${
              isLight
                ? "bg-slate-100 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-sky-500"
                : "bg-white/5 border-white/5 text-gray-200 placeholder-gray-500 focus:border-sky-500/50"
            }`}
          />
        </div>

        {/* Recursive Layer Tree */}
        <div className="flex-1 overflow-y-auto space-y-1 pr-1 custom-scrollbar">
          {nodes.length === 0 ? (
            <div className={`text-center py-6 text-xs ${isLight ? "text-slate-400" : "text-gray-500"}`}>
              ยังไม่มีเลเยอร์บนกระดานนี้
            </div>
          ) : (
            <>
              {rootItems.map((item) => renderLayerTreeItem(item, 0))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(SidebarLayersPanel);
