import React, { useState, memo, useMemo } from "react";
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
} from "lucide-react";
import { useUIStore } from "../../../../stores";

/**
 * Returns appropriate icon and accent color for each node type.
 */
const getNodeIcon = (type) => {
  switch (type) {
    case "frameNode":
      return <Hash size={13} className="text-sky-400" />;
    case "characterNode":
      return <User size={13} className="text-emerald-400" />;
    case "placeNode":
      return <MapPin size={13} className="text-amber-400" />;
    case "sceneNode":
      return <Film size={13} className="text-rose-400" />;
    case "textNode":
      return <Type size={13} className="text-yellow-400" />;
    case "imageNode":
      return <ImageIcon size={13} className="text-purple-400" />;
    default:
      return <FileText size={13} className="text-gray-400" />;
  }
};

const getNodeLabel = (node) => {
  return (
    node.data?.label ||
    node.data?.name ||
    node.data?.title ||
    node.name ||
    (node.type === "frameNode" ? "Frame" : node.type)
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
  onToggleNodeVisibility,
  onToggleNodeLock,
  onReorderZIndex,
  onClose,
}) => {
  const canvasTheme = useUIStore((state) => state.canvasTheme);
  const isLight = canvasTheme === "light";

  const [pageSearchQuery, setPageSearchQuery] = useState("");
  const [layerSearchQuery, setLayerSearchQuery] = useState("");
  const [isEditingPageId, setIsEditingPageId] = useState(null);
  const [pageNameInput, setPageNameInput] = useState("");
  const [collapsedFrames, setCollapsedFrames] = useState({});

  // Filtered pages
  const filteredPages = useMemo(() => {
    if (!pageSearchQuery.trim()) return pages;
    const query = pageSearchQuery.toLowerCase();
    return pages.filter((p) => p.name?.toLowerCase().includes(query));
  }, [pages, pageSearchQuery]);

  // Group nodes into Frames and Top-level Nodes
  const { frameNodes, topLevelNodes, childrenByParent } = useMemo(() => {
    const frames = [];
    const topLevel = [];
    const childrenMap = {};

    const filtered = nodes.filter((node) => {
      if (!layerSearchQuery.trim()) return true;
      const label = getNodeLabel(node).toLowerCase();
      return label.includes(layerSearchQuery.toLowerCase());
    });

    // Sort by zIndex descending (higher zIndex on top)
    const sorted = [...filtered].sort((a, b) => (b.zIndex || 1) - (a.zIndex || 1));

    sorted.forEach((node) => {
      if (node.type === "frameNode") {
        frames.push(node);
      }
      if (node.parentId) {
        if (!childrenMap[node.parentId]) {
          childrenMap[node.parentId] = [];
        }
        childrenMap[node.parentId].push(node);
      } else if (node.type !== "frameNode") {
        topLevel.push(node);
      }
    });

    return { frameNodes: frames, topLevelNodes: topLevel, childrenByParent: childrenMap };
  }, [nodes, layerSearchQuery]);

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

  const renderNodeItem = (node, isChild = false) => {
    const isSelected = Boolean(node.selected);
    const isLocked = Boolean(node.locked);
    const isVisible = node.visible !== false;
    const label = getNodeLabel(node);

    return (
      <div
        key={node.id}
        onClick={() => onSelectNode(node.id)}
        className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
          isChild ? "ml-5" : ""
        } ${
          isSelected
            ? isLight
              ? "bg-sky-50 text-sky-700 font-medium border border-sky-300"
              : "bg-sky-500/20 text-sky-300 font-medium border border-sky-500/30"
            : isLight
            ? "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
            : "text-gray-300 hover:text-white hover:bg-white/5"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {getNodeIcon(node.type)}
          <span className="truncate max-w-[130px]" title={label}>
            {label}
          </span>
        </div>

        {/* Hover Action Controls: Lock & Visibility */}
        <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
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

  return (
    <div className={`flex flex-col h-full border-r select-none w-64 transition-colors ${
      isLight ? "bg-white border-slate-200 text-slate-800" : "bg-[#252526] border-[#333333] text-gray-300"
    }`}>
      {/* ================= SECTION 1: PAGES ================= */}
      <div className={`p-3 border-b flex flex-col gap-2 ${isLight ? "border-slate-200" : "border-[#333333]"}`}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <span className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-gray-400"}`}>
              Pages ({pages.length})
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
                      ? "bg-sky-50 text-sky-700 font-semibold border border-sky-300"
                      : "bg-sky-500/15 text-sky-400 font-semibold border border-sky-500/30"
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
      <div className="flex-1 p-3 flex flex-col gap-2 overflow-hidden">
        <div className="flex items-center justify-between">
          <span className={`text-[11px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-gray-400"}`}>
            Layers ({nodes.length})
          </span>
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
              {/* 1. Frames with Child Nodes */}
              {frameNodes.map((frame) => {
                const isCollapsed = Boolean(collapsedFrames[frame.id]);
                const children = childrenByParent[frame.id] || [];

                return (
                  <div key={frame.id} className="space-y-0.5">
                    <div
                      onClick={() => onSelectNode(frame.id)}
                      className={`group flex items-center justify-between px-2 py-1.5 rounded-lg text-xs cursor-pointer transition-colors ${
                        frame.selected
                          ? isLight
                            ? "bg-sky-50 text-sky-700 font-semibold border border-sky-300"
                            : "bg-sky-500/20 text-sky-300 font-semibold border border-sky-500/30"
                          : isLight
                          ? "text-slate-700 hover:text-slate-900 hover:bg-slate-100"
                          : "text-gray-300 hover:text-white hover:bg-white/5"
                      }`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFrameCollapse(frame.id);
                          }}
                          className={`p-0.5 rounded ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
                        >
                          {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                        </button>
                        <Hash size={13} className="text-sky-400 shrink-0" />
                        <span className="truncate max-w-[120px] font-medium">
                          {getNodeLabel(frame)}
                        </span>
                        <span className={`text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>({children.length})</span>
                      </div>

                      {/* Frame Hover Controls */}
                      <div className="flex items-center gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleNodeLock(frame.id);
                          }}
                          className={`p-1 rounded ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
                        >
                          {frame.locked ? <Lock size={11} className="text-amber-400" /> : <Unlock size={11} />}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleNodeVisibility(frame.id);
                          }}
                          className={`p-1 rounded ${isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"}`}
                        >
                          {frame.visible !== false ? <Eye size={11} /> : <EyeOff size={11} className={isLight ? "text-slate-400" : "text-gray-500"} />}
                        </button>
                      </div>
                    </div>

                    {/* Children of Frame */}
                    {!isCollapsed && (
                      <div className={`space-y-0.5 border-l ml-3 ${isLight ? "border-slate-200" : "border-white/5"}`}>
                        {children.map((child) => renderNodeItem(child, true))}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* 2. Top-level Independent Nodes */}
              {topLevelNodes.map((node) => renderNodeItem(node, false))}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default memo(SidebarLayersPanel);
