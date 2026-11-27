import React, { memo, useState, useEffect, useMemo, useCallback } from "react";
import {
  Sliders,
  Maximize2,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  Hash,
  User,
  MapPin,
  Film,
  Type,
  Image as ImageIcon,
  Spline,
  Sparkles,
  ArrowUp,
  ArrowDown,
  Layers,
  RotateCcw,
  RotateCw,
  FlipHorizontal2,
  FlipVertical2,
  ChevronDown,
  PanelRightClose,
  Wind,
  Tag,
  Users,
  Activity,
} from "lucide-react";
import { useShallow } from "zustand/react/shallow";
import { EDGE_STYLES, RELATIONSHIP_PRESETS } from "./canvasConstants";
import { WRITER_FONTS, resolveCanvasFontSizePx } from "../../../constants/writerFonts";
import { useVaultStore, useUIStore } from "../../../stores";
import { useDocumentStore } from "../../../stores/useDocumentStore";
import SceneInfoTab from "../../writing/inspector/SceneInfoTab";
import SceneSupportTab from "../../writing/inspector/SceneSupportTab";
import SceneSymbolicBombsTab from "../../writing/inspector/SceneSymbolicBombsTab";
import SceneCharacterArcSection from "../../writing/inspector/SceneCharacterArcSection";
import SceneMetricsTab from "../../writing/inspector/SceneMetricsTab";

const CANVAS_WRITER_TABS = [
  { key: "scene", title: "Scene Info", icon: Layers },
  { key: "body", title: "Poses", icon: Wind },
  { key: "symbols", title: "Symbolic Bombs", icon: Tag },
  { key: "arc", title: "Character Arc Check", icon: Users },
  { key: "metrics", title: "Scene Metrics", icon: Activity },
];

const VIRTUAL_SELECTED_SCENE = { chapterIdx: 0, sceneIdx: 0 };
const LEGACY_CANVAS_STATUS_MAP = {
  draft: "todo",
  writing: "in_progress",
  revision: "revised_draft",
};
const normalizeCanvasInspectorStatus = (status) =>
  LEGACY_CANVAS_STATUS_MAP[status] || status || "todo";

const COLOR_PRESETS = [
  "rgba(18, 22, 32, 0.7)",
  "rgba(25, 20, 20, 0.7)",
  "rgba(18, 28, 26, 0.7)",
  "rgba(35, 25, 15, 0.7)",
  "#578088",
  "#74948C",
  "#CFB580",
  "#864E3E",
  "#CA7C4C",
  "#ef4444",
  "#38bdf8",
  "#10b981",
];

const CanvasDesignInspector = ({
  selectedNode,
  selectedEdge,
  onUpdateNode,
  onUpdateNodeData,
  onUpdateEdge,
  onDeleteEdge,
  onSaveAsTemplate,
  activePage,
  onRenamePage,
  onUpdatePageMeta,
  onAddPoseImage,
  onFitView,
  onResetView,
  totalNodesCount = 0,
  totalEdgesCount = 0,
  isOpen = true,
  onClose,
  isMiniMapVisible = false,
  onToggleMiniMap,
  isLight = false,
}) => {
  const [posX, setPosX] = useState(0);
  const [posY, setPosY] = useState(0);
  const [width, setWidth] = useState(0);
  const [height, setHeight] = useState(0);
  const [rotation, setRotation] = useState(0);
  const [opacity, setOpacity] = useState(100);
  const [cornerRadius, setCornerRadius] = useState(0);
  const [isSharpMenuOpen, setIsSharpMenuOpen] = useState(false);
  const [overviewTab, setOverviewTab] = useState("scene");
  const [sceneNodeInspectorMode, setSceneNodeInspectorMode] = useState("scene"); // 'scene' | 'design'
  const [localAtlasCat, setLocalAtlasCat] = useState("standing");

  const currentDoc = useDocumentStore((state) => state?.currentDoc);
  const dbAtlas = useVaultStore((state) => state?.dbAtlas);

  const uiStoreSlice = useUIStore(
    useShallow((state) => ({
      atlasCat: state?.atlasCat,
      setAtlasCat: state?.setAtlasCat,
      setModals: state?.setModals,
    }))
  );
  const resolvedAtlasCat = uiStoreSlice?.atlasCat ?? localAtlasCat;
  const handleSetAtlasCat = uiStoreSlice?.setAtlasCat || setLocalAtlasCat;
  const setModals = uiStoreSlice?.setModals;

  const isSceneNodeSelected = selectedNode?.type === "sceneNode";
  const showWriterInspector =
    (!selectedNode && !selectedEdge) ||
    (isSceneNodeSelected && sceneNodeInspectorMode === "scene");

  const inspectorContextKey = isSceneNodeSelected
    ? `node:${selectedNode.id}`
    : `page:${activePage?.id || "page_main"}`;

  const virtualSceneObj = useMemo(() => {
    if (isSceneNodeSelected) {
      const data = selectedNode.data || {};
      return {
        id: selectedNode.id,
        title: data.title || "Untitled Scene",
        synopsis: data.summary ?? data.synopsis ?? "",
        notes: data.notes || "",
        status: normalizeCanvasInspectorStatus(data.status),
        label: data.label ?? null,
        metrics: data.metrics,
        symbolBeats: data.symbolBeats,
        targetWords: data.targetWords,
        rating: data.rating,
        characterArcBeats: data.characterArcBeats,
      };
    }

    return {
      id: activePage?.id || "page_main",
      title: activePage?.name || "Canvas Page",
      synopsis: activePage?.synopsis || "",
      notes: activePage?.notes || "",
      status: normalizeCanvasInspectorStatus(activePage?.status),
      label: activePage?.label ?? null,
      metrics: activePage?.metrics,
      symbolBeats: activePage?.symbolBeats,
      targetWords: activePage?.targetWords,
      rating: activePage?.rating,
      characterArcBeats: activePage?.characterArcBeats,
    };
  }, [isSceneNodeSelected, selectedNode, activePage]);

  const virtualChapterObj = useMemo(
    () => ({
      id: activePage?.id || "canvas_page",
      title: activePage?.name || "Canvas Page",
      characters: Array.isArray(currentDoc?.characters)
        ? currentDoc.characters.filter((c) => c && !c.isTrashed).map((c) => c.id)
        : [],
      scenes: [virtualSceneObj],
    }),
    [activePage?.id, activePage?.name, currentDoc?.characters, virtualSceneObj]
  );

  const virtualManuscript = useMemo(() => [virtualChapterObj], [virtualChapterObj]);

  const getVirtualManuscript = useCallback(
    () => virtualManuscript,
    [virtualManuscript]
  );

  const getVirtualSceneObj = useCallback(
    () => virtualSceneObj,
    [virtualSceneObj]
  );

  const updateCanvasInspectorMeta = useCallback(
    (_chapterIdx, _sceneIdx, patch) => {
      if (!patch || typeof patch !== "object") return;
      if (isSceneNodeSelected && selectedNode?.id) {
        const mappedPatch = { ...patch };
        if (Object.prototype.hasOwnProperty.call(mappedPatch, "synopsis")) {
          mappedPatch.summary = mappedPatch.synopsis;
          delete mappedPatch.synopsis;
        }
        onUpdateNodeData?.(selectedNode.id, mappedPatch);
      } else if (activePage?.id) {
        onUpdatePageMeta?.(activePage.id, patch);
      }
    },
    [isSceneNodeSelected, selectedNode?.id, activePage?.id, onUpdateNodeData, onUpdatePageMeta]
  );

  const handleSetCanvasNotes = useCallback(
    (nextNotes) => {
      if (isSceneNodeSelected && selectedNode?.id) {
        onUpdateNodeData?.(selectedNode.id, { notes: nextNotes });
      } else if (activePage?.id) {
        onUpdatePageMeta?.(activePage.id, { notes: nextNotes });
      }
    },
    [isSceneNodeSelected, selectedNode?.id, activePage?.id, onUpdateNodeData, onUpdatePageMeta]
  );

  const handleInsertPoseText = useCallback((text) => {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
  }, []);

  // Sync state when selectedNode changes; skip high-frequency drag frames to keep 100Hz+ drags smooth
  const selectedId = selectedNode?.id;
  const isDraggingNode = Boolean(selectedNode?.dragging);
  const rawPosX = Math.round(selectedNode?.position?.x || 0);
  const rawPosY = Math.round(selectedNode?.position?.y || 0);
  const rawWidth = Math.round(selectedNode?.data?.width || selectedNode?.width || 280);
  const rawHeight = Math.round(selectedNode?.data?.height || selectedNode?.height || 180);
  const rawRotation = Math.round(selectedNode?.data?.rotation || 0);
  const rawOpacity = Math.round((selectedNode?.data?.opacity ?? 1) * 100);
  const rawCornerRadius = Math.round(selectedNode?.data?.borderRadius || 0);

  useEffect(() => {
    setIsSharpMenuOpen(false);
  }, [selectedId]);

  useEffect(() => {
    if (!selectedId || isDraggingNode) return;
    setPosX(rawPosX);
    setPosY(rawPosY);
    setWidth(rawWidth);
    setHeight(rawHeight);
    setRotation(rawRotation);
    setOpacity(rawOpacity);
    setCornerRadius(rawCornerRadius);
  }, [selectedId, isDraggingNode, rawPosX, rawPosY, rawWidth, rawHeight, rawRotation, rawOpacity, rawCornerRadius]);

  if (!isOpen) return null;

  const handlePositionBlur = () => {
    if (!selectedNode || !onUpdateNode) return;
    onUpdateNode(selectedNode.id, {
      position: { x: Number(posX) || 0, y: Number(posY) || 0 },
    });
  };

  const handleDimensionBlur = () => {
    if (!selectedNode || !onUpdateNodeData) return;
    onUpdateNodeData(selectedNode.id, {
      width: Math.max(100, Number(width) || 100),
      height: Math.max(60, Number(height) || 60),
    });
  };

  const handleRotationBlur = () => {
    if (!selectedNode || !onUpdateNodeData) return;
    const raw = Number(rotation) || 0;
    const normalized = ((raw + 180) % 360 + 360) % 360 - 180;
    const finalAngle = normalized === -180 ? 180 : Math.round(normalized);
    setRotation(finalAngle);
    onUpdateNodeData(selectedNode.id, { rotation: finalAngle });
  };

  const handleOpacityChange = (val) => {
    setOpacity(val);
    if (selectedNode && onUpdateNodeData) {
      onUpdateNodeData(selectedNode.id, { opacity: val / 100 });
    }
  };

  const handleFillColorChange = (color) => {
    if (selectedNode && onUpdateNodeData) {
      onUpdateNodeData(selectedNode.id, { fillColor: color });
    }
  };

  return (
    <aside
      className={`w-72 shrink-0 border-l select-none flex flex-col h-full z-40 transition-colors ${
        isLight
          ? "bg-white border-slate-200 text-slate-800 shadow-xl"
          : "bg-[#1e1e1e] border-[#333333] text-gray-200 shadow-2xl"
      }`}
    >
      {/* Header */}
      <div className={`flex items-center justify-between gap-2 px-3.5 py-2.5 border-b ${isLight ? "border-slate-200" : "border-[#333333]"}`}>
        <div className="flex items-center gap-2 min-w-0">
          <Sliders size={14} className="text-sky-400 shrink-0" />
          <span className="text-xs font-bold uppercase tracking-wider truncate">
            {isSceneNodeSelected
              ? selectedNode.data?.title || "Scene Info"
              : selectedNode
              ? "Design Inspector"
              : selectedEdge
              ? "Relation Inspector"
              : activePage?.name || "Canvas Overview"}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {isSceneNodeSelected && (
            <div className={`flex items-center rounded-lg p-0.5 border text-[10px] font-bold ${
              isLight ? "bg-slate-100 border-slate-200" : "bg-[#141416] border-white/10"
            }`}>
              <button
                type="button"
                onClick={() => setSceneNodeInspectorMode("scene")}
                className={`px-1.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  sceneNodeInspectorMode === "scene"
                    ? "bg-sky-500 text-white"
                    : isLight
                    ? "text-slate-500 hover:text-slate-800"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Scene
              </button>
              <button
                type="button"
                onClick={() => setSceneNodeInspectorMode("design")}
                className={`px-1.5 py-0.5 rounded-md transition-colors cursor-pointer ${
                  sceneNodeInspectorMode === "design"
                    ? "bg-sky-500 text-white"
                    : isLight
                    ? "text-slate-500 hover:text-slate-800"
                    : "text-gray-400 hover:text-white"
                }`}
              >
                Design
              </button>
            </div>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className={`p-1 rounded transition-colors cursor-pointer ${isLight ? "text-slate-400 hover:text-slate-800 hover:bg-slate-100" : "text-gray-400 hover:text-white hover:bg-white/10"}`}
              title="ซ่อน Right Sidebar"
              aria-label="Toggle Right Sidebar"
            >
              <PanelRightClose size={14} />
            </button>
          )}
        </div>
      </div>

      {showWriterInspector ? (
        <div className="flex-1 flex flex-col min-h-0 bg-[#0a0a0a] text-gray-200">
          {/* Writer Toolkit Tabs Row */}
          <div className="h-9 shrink-0 flex items-center justify-center gap-1 px-2 border-b border-[#1a1a1a] bg-[#080808]">
            {CANVAS_WRITER_TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setOverviewTab(tab.key)}
                  className={`p-1.5 rounded transition-all cursor-pointer ${
                    overviewTab === tab.key
                      ? "bg-[#1a1a1a] text-white"
                      : "text-gray-600 hover:text-white"
                  }`}
                  title={tab.title}
                >
                  <Icon size={14} />
                </button>
              );
            })}
          </div>

          {/* Scope Indicator: Main Canvas Page vs Selected Scene Element */}
          <div className="shrink-0 px-3 py-1.5 border-b border-[#1a1a1a] bg-[#0d0d0d] flex items-center justify-between gap-2">
            <span className="text-[9px] font-bold uppercase tracking-wider text-gray-500">
              {isSceneNodeSelected ? "Scene Element" : "Main Canvas Page"}
            </span>
            <span className="text-[10px] font-semibold text-sky-400 truncate max-w-[155px]">
              {virtualSceneObj.title}
            </span>
          </div>

          {/* Tab Content */}
          <div className="flex-1 overflow-y-auto custom-scrollbar p-3 text-xs">
            {overviewTab === "scene" && (
              <SceneInfoTab
                key={inspectorContextKey}
                selectedScene={VIRTUAL_SELECTED_SCENE}
                getSelectedSceneObj={getVirtualSceneObj}
                getManuscript={getVirtualManuscript}
                updateSceneMetadata={updateCanvasInspectorMeta}
                content={virtualSceneObj.synopsis}
                docNotes={virtualSceneObj.notes}
                setDocNotes={handleSetCanvasNotes}
              />
            )}

            {overviewTab === "body" && (
              <SceneSupportTab
                atlasCat={resolvedAtlasCat}
                setAtlasCat={handleSetAtlasCat}
                dbAtlas={dbAtlas}
                insertText={handleInsertPoseText}
                setModals={setModals}
                onApplyPose={onAddPoseImage}
              />
            )}

            {overviewTab === "symbols" && (
              <SceneSymbolicBombsTab
                key={inspectorContextKey}
                selectedScene={VIRTUAL_SELECTED_SCENE}
                getSelectedSceneObj={getVirtualSceneObj}
                getManuscript={getVirtualManuscript}
                updateSceneMetadata={updateCanvasInspectorMeta}
              />
            )}

            {overviewTab === "arc" && (
              <SceneCharacterArcSection
                key={inspectorContextKey}
                selectedScene={VIRTUAL_SELECTED_SCENE}
                scene={virtualSceneObj}
                chapter={virtualChapterObj}
                updateSceneMetadata={updateCanvasInspectorMeta}
              />
            )}

            {overviewTab === "metrics" && (
              <SceneMetricsTab
                key={inspectorContextKey}
                selectedScene={VIRTUAL_SELECTED_SCENE}
                getSelectedSceneObj={getVirtualSceneObj}
                getManuscript={getVirtualManuscript}
                updateSceneMetadata={updateCanvasInspectorMeta}
                content={virtualSceneObj.synopsis}
              />
            )}
          </div>
        </div>
      ) : (
      <div className="flex-1 overflow-y-auto p-3 space-y-4 custom-scrollbar text-xs">
        {/* ================= CASE 1: NODE SELECTED ================= */}
        {selectedNode && (
          <>
            {/* Identity Bar */}
            <div className={`relative rounded-xl border flex items-stretch justify-between pl-0 py-0 pr-2.5 ${
              isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
            }`}>
              <div className="flex items-center gap-2 min-w-0 self-stretch">
                {(() => {
                  const currentSharpLevel = Math.min(5, Math.max(1, Number(selectedNode.data?.sharpLevel) || 1));
                  return (
                    <div className="relative shrink-0 flex self-stretch">
                      <button
                        type="button"
                        onClick={() => setIsSharpMenuOpen((prev) => !prev)}
                        className={`self-stretch flex items-center gap-1 px-2.5 rounded-l-xl border-r font-mono text-[11px] font-bold transition-colors cursor-pointer ${
                          isSharpMenuOpen
                            ? "bg-sky-500/20 border-sky-500/50 text-sky-400"
                            : isLight
                            ? "bg-sky-50 border-slate-200 text-sky-600 hover:bg-sky-100"
                            : "bg-sky-500/10 border-white/10 text-sky-400 hover:bg-sky-500/20"
                        }`}
                        title={`ระดับ Sharp: sharp${currentSharpLevel} (คลิกเพื่อเปลี่ยน)`}
                        aria-label="Select Sharp Level"
                      >
                        <span className="leading-none tracking-tighter">{"#".repeat(currentSharpLevel)}</span>
                        <ChevronDown size={11} className={`transition-transform ${isSharpMenuOpen ? "rotate-180" : ""}`} />
                      </button>

                      {isSharpMenuOpen && (
                        <div
                          className={`absolute left-0 top-full mt-0 w-36 p-0 rounded-b-xl rounded-tr-xl border shadow-xl z-50 overflow-hidden ${
                            isLight
                              ? "bg-white border-slate-200 text-slate-800"
                              : "bg-[#252526] border-[#3c3c3c] text-gray-200"
                          }`}
                        >
                          {[1, 2, 3, 4, 5].map((level) => {
                            const isActive = currentSharpLevel === level;
                            return (
                              <button
                                key={level}
                                type="button"
                                onClick={() => {
                                  onUpdateNodeData?.(selectedNode.id, { sharpLevel: level });
                                  setIsSharpMenuOpen(false);
                                }}
                                className={`w-full flex items-center justify-between px-2.5 py-1.5 text-[11px] transition-colors cursor-pointer ${
                                  isActive
                                    ? "bg-sky-500/20 text-sky-400 font-semibold"
                                    : isLight
                                    ? "hover:bg-slate-100 text-slate-700"
                                    : "hover:bg-white/10 text-gray-300"
                                }`}
                              >
                                <span className="font-mono font-bold tracking-tighter text-sky-400">
                                  {"#".repeat(level)}
                                </span>
                                <span className="font-mono text-[10px] opacity-80">
                                  sharp{level}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
                <div className="min-w-0 py-2">
                  <p className={`font-semibold truncate ${isLight ? "text-slate-800" : "text-gray-100"}`}>
                    {selectedNode.data?.label || selectedNode.data?.title || selectedNode.type}
                  </p>
                  <p className={`text-[10px] font-mono uppercase ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                    {selectedNode.type}
                  </p>
                </div>
              </div>

              {/* Lock & Visible Toggles */}
              <div className="flex items-center gap-1 self-center">
                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(selectedNode.id, { locked: !selectedNode.locked })
                  }
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    selectedNode.locked
                      ? "bg-amber-500/20 text-amber-500 border-amber-500/40"
                      : isLight
                      ? "text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 border-transparent"
                      : "text-gray-400 hover:text-white border-transparent"
                  }`}
                  title={selectedNode.locked ? "Unlock layer" : "Lock position"}
                >
                  {selectedNode.locked ? <Lock size={12} /> : <Unlock size={12} />}
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onUpdateNode(selectedNode.id, {
                      visible: selectedNode.visible === false ? true : false,
                    })
                  }
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    selectedNode.visible !== false
                      ? isLight
                        ? "text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 border-transparent"
                        : "text-gray-400 hover:text-white border-transparent"
                      : "bg-rose-500/20 text-rose-500 border-rose-500/40"
                  }`}
                  title={selectedNode.visible !== false ? "Hide layer" : "Show layer"}
                >
                  {selectedNode.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                </button>
              </div>
            </div>

            {/* 1. Layout (Dimensions: W & H) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-bold uppercase tracking-wider ${
                  isLight ? "text-slate-500" : "text-gray-400"
                }`}>
                  Layout
                </span>
                <span className={`text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>
                  Dimensions
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
                }`}>
                  <span className={`font-mono text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>W</span>
                  <input
                    type="number"
                    value={width}
                    onChange={(e) => setWidth(e.target.value)}
                    onBlur={handleDimensionBlur}
                    className={`w-full bg-transparent font-mono text-xs outline-none ${
                      isLight ? "text-slate-800" : "text-white"
                    }`}
                  />
                </div>
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
                }`}>
                  <span className={`font-mono text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>H</span>
                  <input
                    type="number"
                    value={height}
                    onChange={(e) => setHeight(e.target.value)}
                    onBlur={handleDimensionBlur}
                    className={`w-full bg-transparent font-mono text-xs outline-none ${
                      isLight ? "text-slate-800" : "text-white"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* 2. Appearance (Opacity & Corner Radius) */}
            <div className={`space-y-1.5 border-t pt-3 ${isLight ? "border-slate-200" : "border-white/10"}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${
                isLight ? "text-slate-500" : "text-gray-400"
              }`}>
                Appearance
              </span>
              <div className="grid grid-cols-2 gap-2">
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
                }`} title="Opacity">
                  <span className={`text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>Op</span>
                  <input
                    type="number"
                    min="10"
                    max="100"
                    value={opacity}
                    onChange={(e) => {
                      const val = Math.max(10, Math.min(100, Number(e.target.value) || 100));
                      handleOpacityChange(val);
                    }}
                    className={`w-full bg-transparent font-mono text-xs outline-none ${
                      isLight ? "text-slate-800" : "text-white"
                    }`}
                  />
                  <span className={`text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>%</span>
                </div>
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
                }`} title="Corner radius">
                  <span className={`text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>R</span>
                  <input
                    type="number"
                    min="0"
                    max="200"
                    value={cornerRadius}
                    onChange={(e) => {
                      const val = Math.max(0, Math.min(200, Number(e.target.value) || 0));
                      setCornerRadius(val);
                      onUpdateNodeData?.(selectedNode.id, { borderRadius: val });
                    }}
                    className={`w-full bg-transparent font-mono text-xs outline-none ${
                      isLight ? "text-slate-800" : "text-white"
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* 3. Fill (Single-row Figma-style bar) */}
            {(() => {
              const currentFill =
                selectedNode.data?.fillColor ||
                selectedNode.data?.color ||
                (isLight ? "#404040" : "#ffffff");
              const resolvedHex = /^#[0-9a-fA-F]{6}$/.test(currentFill)
                ? currentFill
                : isLight
                  ? "#404040"
                  : "#ffffff";
              const isHiddenFill = currentFill === "transparent";
              return (
                <div className={`space-y-1.5 border-t pt-3 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${
                    isLight ? "text-slate-500" : "text-gray-400"
                  }`}>
                    Fill
                  </span>
                  <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
                  }`}>
                    <input
                      type="color"
                      value={resolvedHex}
                      onChange={(e) => {
                        onUpdateNodeData?.(selectedNode.id, {
                          fillColor: e.target.value,
                          color: e.target.value,
                        });
                      }}
                      className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0 shrink-0"
                      title="เลือกสี Fill"
                    />
                    <span className={`flex-1 font-mono text-[11px] uppercase truncate ${
                      isLight ? "text-slate-800" : "text-gray-200"
                    }`}>
                      {isHiddenFill ? "NONE" : resolvedHex.replace("#", "")}
                    </span>
                    <span className={`font-mono text-[11px] ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                      {opacity}%
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        onUpdateNodeData?.(selectedNode.id, {
                          fillColor: isHiddenFill ? resolvedHex : "transparent",
                          color: isHiddenFill ? resolvedHex : "transparent",
                        });
                      }}
                      className={`p-1 rounded transition-colors cursor-pointer ${
                        isLight ? "text-slate-400 hover:text-slate-700" : "text-gray-400 hover:text-white"
                      }`}
                      title={isHiddenFill ? "แสดง Fill" : "ซ่อน Fill"}
                    >
                      {isHiddenFill ? <EyeOff size={12} /> : <Eye size={12} />}
                    </button>
                  </div>
                </div>
              );
            })()}

            {/* Typography Controls for Text Boxes & Notes */}
            {selectedNode.type === "textNode" && (
              <div className={`space-y-2 border-t pt-3 ${isLight ? "border-slate-200" : "border-white/10"}`}>
                <span className={`text-[10px] font-bold uppercase tracking-wider ${isLight ? "text-slate-500" : "text-gray-400"}`}>
                  Typography
                </span>
                <select
                  value={selectedNode.data?.fontFamily || ""}
                  onChange={(e) => onUpdateNodeData(selectedNode.id, { fontFamily: e.target.value })}
                  className={`w-full px-2.5 py-1.5 rounded-lg border text-xs outline-none ${
                    isLight
                      ? "bg-slate-50 border-slate-200 text-slate-800"
                      : "bg-[#252526] border-white/10 text-gray-100"
                  }`}
                  style={{ fontFamily: selectedNode.data?.fontFamily || "inherit" }}
                >
                  {WRITER_FONTS.map((font) => (
                    <option key={font.name} value={font.value} style={{ fontFamily: font.value || "inherit" }}>
                      {font.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <div className={`flex-1 flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                    isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/10"
                  }`}>
                    <span className="font-mono text-[10px] text-gray-500">PX</span>
                    <input
                      type="number"
                      min="8"
                      max="160"
                      value={resolveCanvasFontSizePx(selectedNode.data, selectedNode.data?.shape === "text" ? 18 : 14)}
                      onChange={(e) => {
                        const val = Math.max(8, Math.min(160, Number(e.target.value) || 14));
                        onUpdateNodeData(selectedNode.id, { fontSizePx: val });
                      }}
                      className={`w-full bg-transparent font-mono text-xs outline-none ${
                        isLight ? "text-slate-800" : "text-white"
                      }`}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const isBold =
                        selectedNode.data?.fontWeight === "bold" ||
                        Number(selectedNode.data?.fontWeight) >= 700;
                      onUpdateNodeData(selectedNode.id, { fontWeight: isBold ? "normal" : "bold" });
                    }}
                    className={`px-3 py-1 rounded-lg border text-xs font-bold cursor-pointer transition-colors ${
                      selectedNode.data?.fontWeight === "bold" || Number(selectedNode.data?.fontWeight) >= 700
                        ? "bg-sky-500 text-white border-sky-500"
                        : isLight
                        ? "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                        : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
                    }`}
                    title="ตัวหนา (Bold)"
                  >
                    B
                  </button>
                </div>
              </div>
            )}

            {/* 4. Position & Transform (Rotation + Mirror Horizontal/Vertical, with X/Y at bottom) */}
            <div className={`space-y-2 border-t pt-3 ${isLight ? "border-slate-200" : "border-white/10"}`}>
              <span className={`text-[10px] font-bold uppercase tracking-wider ${
                isLight ? "text-slate-500" : "text-gray-400"
              }`}>
                Position
              </span>

              {/* Rotation & Mirror Controls */}
              <div className="flex items-center gap-1.5">
                <div className={`flex-1 flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
                }`}>
                  <span className={`font-mono text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>R°</span>
                  <input
                    type="number"
                    value={rotation}
                    onChange={(e) => setRotation(e.target.value)}
                    onBlur={handleRotationBlur}
                    className={`w-full bg-transparent font-mono text-xs outline-none ${
                      isLight ? "text-slate-800" : "text-white"
                    }`}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const nextRot = ((Number(rotation) || 0) + 90) % 360;
                    setRotation(nextRot);
                    onUpdateNodeData(selectedNode.id, { rotation: nextRot });
                  }}
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    isLight
                      ? "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                      : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
                  }`}
                  title="หมุน +90°"
                >
                  <RotateCw size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateNodeData(selectedNode.id, { flipX: !selectedNode.data?.flipX })}
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    selectedNode.data?.flipX
                      ? "bg-sky-500/20 border-sky-500/40 text-sky-400"
                      : isLight
                        ? "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
                  }`}
                  title="กระจกเงาแนวนอน (Flip Horizontal)"
                >
                  <FlipHorizontal2 size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateNodeData(selectedNode.id, { flipY: !selectedNode.data?.flipY })}
                  className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${
                    selectedNode.data?.flipY
                      ? "bg-sky-500/20 border-sky-500/40 text-sky-400"
                      : isLight
                        ? "bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100"
                        : "bg-white/5 border-white/10 text-gray-300 hover:bg-white/10"
                  }`}
                  title="กระจกเงาแนวตั้ง (Flip Vertical)"
                >
                  <FlipVertical2 size={13} />
                </button>
              </div>

              {/* X / Y Coordinates at bottom */}
              <div className="grid grid-cols-2 gap-2">
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
                }`}>
                  <span className={`font-mono text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>X</span>
                  <input
                    type="number"
                    value={posX}
                    onChange={(e) => setPosX(e.target.value)}
                    onBlur={handlePositionBlur}
                    className={`w-full bg-transparent font-mono text-xs outline-none ${
                      isLight ? "text-slate-800" : "text-white"
                    }`}
                  />
                </div>
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${
                  isLight ? "bg-slate-50 border-slate-200" : "bg-white/5 border-white/5"
                }`}>
                  <span className={`font-mono text-[10px] ${isLight ? "text-slate-400" : "text-gray-500"}`}>Y</span>
                  <input
                    type="number"
                    value={posY}
                    onChange={(e) => setPosY(e.target.value)}
                    onBlur={handlePositionBlur}
                    className={`w-full bg-transparent font-mono text-xs outline-none ${
                      isLight ? "text-slate-800" : "text-white"
                    }`}
                  />
                </div>
              </div>
            </div>
          </>
        )}

        {/* ================= CASE 2: EDGE SELECTED ================= */}
        {!selectedNode && selectedEdge && (
          <div className="space-y-3">
            <div className="p-2.5 rounded-xl bg-white/5 border border-white/5 flex items-center gap-2">
              <Spline size={16} className="text-sky-400" />
              <div>
                <p className="font-semibold text-gray-100">
                  {selectedEdge.label || "Connector"}
                </p>
                <p className="text-[10px] text-gray-400">Connection Wire</p>
              </div>
            </div>

            {/* Label input */}
            <div className="space-y-1">
              <span className="text-[10px] font-bold uppercase text-gray-400">
                Relationship Label
              </span>
              <input
                type="text"
                value={selectedEdge.label || ""}
                onChange={(e) =>
                  onUpdateEdge(selectedEdge.id, { label: e.target.value })
                }
                placeholder="เช่น Lovers, Rivals, Secret..."
                className="w-full px-2.5 py-1.5 bg-white/5 rounded-lg border border-white/10 text-white outline-none focus:border-sky-400"
              />
            </div>

            {/* Relationship Presets */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-bold uppercase text-gray-400">
                Presets
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {Object.entries(RELATIONSHIP_PRESETS).slice(0, 6).map(([key, preset]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      onUpdateEdge(selectedEdge.id, {
                        label: preset.label,
                        data: {
                          relationshipStyle: key,
                          dashed: preset.dashed,
                        },
                      })
                    }
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-[11px] text-left truncate border border-transparent hover:border-white/10 transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Delete Edge */}
            <button
              type="button"
              onClick={() => onDeleteEdge?.(selectedEdge.id)}
              className="w-full py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 font-medium transition-colors"
            >
              Delete Relationship
            </button>
          </div>
        )}
      </div>
      )}

      {/* Bottom Quick Bar: Fit View */}
      {onFitView && (
        <div
          className={`shrink-0 px-3 py-2 border-t flex items-center justify-end gap-1.5 ${
            isLight ? "border-slate-200 bg-slate-50/70" : "border-[#333333] bg-[#1a1a1c]"
          }`}
        >
          <button
            type="button"
            onClick={onFitView}
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              isLight
                ? "text-slate-500 hover:text-slate-900 hover:bg-slate-200/70"
                : "text-gray-400 hover:text-white hover:bg-white/10"
            }`}
            title="Fit View"
            aria-label="Fit View"
          >
            <Maximize2 size={14} />
          </button>
        </div>
      )}
    </aside>
  );
};

const areInspectorPropsEqual = (prev, next) => {
  // While the same selected node is actively dragging, skip re-rendering the Inspector DOM at 100-144Hz
  if (
    prev.isOpen === next.isOpen &&
    prev.isLight === next.isLight &&
    prev.isMiniMapVisible === next.isMiniMapVisible &&
    prev.totalNodesCount === next.totalNodesCount &&
    prev.totalEdgesCount === next.totalEdgesCount &&
    prev.activePage === next.activePage &&
    prev.selectedEdge === next.selectedEdge &&
    prev.selectedNode?.id === next.selectedNode?.id &&
    next.selectedNode?.dragging === true
  ) {
    return true;
  }
  return (
    prev.selectedNode === next.selectedNode &&
    prev.selectedEdge === next.selectedEdge &&
    prev.activePage === next.activePage &&
    prev.totalNodesCount === next.totalNodesCount &&
    prev.totalEdgesCount === next.totalEdgesCount &&
    prev.isOpen === next.isOpen &&
    prev.isMiniMapVisible === next.isMiniMapVisible &&
    prev.isLight === next.isLight &&
    prev.onUpdateNode === next.onUpdateNode &&
    prev.onUpdateNodeData === next.onUpdateNodeData &&
    prev.onUpdateEdge === next.onUpdateEdge &&
    prev.onDeleteEdge === next.onDeleteEdge &&
    prev.onSaveAsTemplate === next.onSaveAsTemplate &&
    prev.onRenamePage === next.onRenamePage &&
    prev.onUpdatePageMeta === next.onUpdatePageMeta &&
    prev.onAddPoseImage === next.onAddPoseImage &&
    prev.onFitView === next.onFitView &&
    prev.onResetView === next.onResetView &&
    prev.onClose === next.onClose &&
    prev.onToggleMiniMap === next.onToggleMiniMap
  );
};

export default memo(CanvasDesignInspector, areInspectorPropsEqual);
