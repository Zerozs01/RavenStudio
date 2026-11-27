import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeftRight,
  ArrowUpDown,
  Info,
  Maximize2,
  RotateCcw,
  Settings,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { isWorldTemplate } from "../../../utils/atlasWorldBuilder";
import { resolveVaultUrl } from "../../../utils/electronBridge";
import { startCanvasPointerDrag } from "../../canvas/workspace/canvasPointerDrag";

const PRIORITY_CATEGORIES = ["standing", "sitting", "laying_down"];

const formatCategoryLabel = (key) =>
  String(key || "")
    .replace(/_/g, " ")
    .trim()
    .toUpperCase();

const buildCategoryOptions = (atlasMap = {}) => {
  const keys = Object.keys(atlasMap || {}).filter((key) =>
    Array.isArray(atlasMap[key]) &&
    atlasMap[key].some((item) => !isWorldTemplate(item)),
  );
  const preferred = PRIORITY_CATEGORIES.filter((key) => keys.includes(key));
  const extra = keys
    .filter((key) => !PRIORITY_CATEGORIES.includes(key))
    .sort((a, b) => a.localeCompare(b));

  return [...preferred, ...extra].map((key) => ({
    key,
    label: formatCategoryLabel(key),
    count: Array.isArray(atlasMap[key])
      ? atlasMap[key].filter((item) => !isWorldTemplate(item)).length
      : 0,
  }));
};

const PREVIEW_ZOOM_MIN = 0.2;
const PREVIEW_ZOOM_MAX = 6;

const PosesTab = ({ atlasCat, setAtlasCat, dbAtlas, insertText, setModals, onApplyPose }) => {
  const previewPanelRef = useRef(null);
  const previewViewportRef = useRef(null);
  const [previewPoseId, setPreviewPoseId] = useState("");
  const [previewScale, setPreviewScale] = useState(1);
  const [previewFlip, setPreviewFlip] = useState({ h: false, v: false });
  const [previewPan, setPreviewPan] = useState({ x: 0, y: 0 });
  const [isDraggingPreview, setIsDraggingPreview] = useState(false);
  const [dragOrigin, setDragOrigin] = useState({ x: 0, y: 0 });
  const categoryOptions = useMemo(() => buildCategoryOptions(dbAtlas), [dbAtlas]);
  const fallbackCategory = categoryOptions.find((item) => item.count > 0)?.key || categoryOptions[0]?.key || "";
  const selectedCategory = categoryOptions.some((item) => item.key === atlasCat)
    ? atlasCat
    : fallbackCategory;
  const poses = Array.isArray(dbAtlas?.[selectedCategory])
    ? dbAtlas[selectedCategory].filter((item) => !isWorldTemplate(item))
    : [];

  useEffect(() => {
    if (!selectedCategory || selectedCategory === atlasCat) return;
    setAtlasCat(selectedCategory);
  }, [atlasCat, selectedCategory, setAtlasCat]);

  useEffect(() => {
    if (!poses.length) {
      setPreviewPoseId("");
      return;
    }

    setPreviewPoseId((previous) => {
      if (!previous) return previous;
      const hasCurrentPreview = poses.some(
        (pose) => String(pose.id || pose.name) === previous,
      );
      return hasCurrentPreview ? previous : "";
    });
  }, [poses, selectedCategory]);

  const previewPose = useMemo(() => {
    if (!previewPoseId) return null;
    return (
      poses.find((pose) => String(pose.id || pose.name) === previewPoseId) || null
    );
  }, [poses, previewPoseId]);

  useEffect(() => {
    setPreviewScale(1);
    setPreviewFlip({ h: false, v: false });
    setPreviewPan({ x: 0, y: 0 });
    setIsDraggingPreview(false);
  }, [previewPoseId]);

  useEffect(() => {
    const viewport = previewViewportRef.current;
    if (!viewport) return;

    const handleNativeWheel = (event) => {
      event.preventDefault();
      event.stopPropagation();

      if (!previewPose?.thumbnail) return;

      const delta = event.deltaY > 0 ? -0.12 : 0.12;
      setPreviewScale((previous) =>
        Math.min(PREVIEW_ZOOM_MAX, Math.max(PREVIEW_ZOOM_MIN, previous + delta)),
      );
    };

    viewport.addEventListener("wheel", handleNativeWheel, { passive: false });
    return () => {
      viewport.removeEventListener("wheel", handleNativeWheel);
    };
  }, [previewPoseId, previewPose?.thumbnail]);

  const openPreviewForPose = (poseId) => {
    setPreviewPoseId(poseId);
    requestAnimationFrame(() => {
      previewPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const resetPreviewViewport = () => {
    setPreviewScale(1);
    setPreviewFlip({ h: false, v: false });
    setPreviewPan({ x: 0, y: 0 });
  };

  const handlePreviewPointerDown = (event) => {
    if (!previewPose?.thumbnail) return;
    event.preventDefault();
    setIsDraggingPreview(true);
    setDragOrigin({
      x: event.clientX - previewPan.x,
      y: event.clientY - previewPan.y,
    });
    if (event.currentTarget.setPointerCapture) {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };

  const handlePreviewPointerMove = (event) => {
    if (!isDraggingPreview || !previewPose?.thumbnail) return;
    setPreviewPan({
      x: event.clientX - dragOrigin.x,
      y: event.clientY - dragOrigin.y,
    });
  };

  const handlePreviewPointerUp = (event) => {
    if (!isDraggingPreview) return;
    setIsDraggingPreview(false);
    if (event.currentTarget.releasePointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2 pr-1">
        <h4 className="text-[9px] font-black text-purple-500 uppercase tracking-widest">Poses</h4>
        <div className="flex items-center gap-1.5">
          <select
            value={selectedCategory}
            onChange={(e) => setAtlasCat(e.target.value)}
            className="rounded-md border border-violet-500/12 bg-[linear-gradient(180deg,rgba(20,20,26,0.96),rgba(11,11,14,0.98))] px-2 py-1 text-[8px] font-bold text-violet-100/90 outline-none transition-colors hover:border-violet-400/20 focus:border-violet-400/28 max-w-[9.5rem]"
          >
            {categoryOptions.map((category) => (
              <option key={category.key} value={category.key}>
                {category.label}
                {` (${category.count})`}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setModals?.({ active: "atlasManager", data: null })}
            className="rounded-md border border-violet-500/12 bg-[linear-gradient(180deg,rgba(20,20,26,0.96),rgba(11,11,14,0.98))] p-1.5 text-violet-200/80 transition-all hover:border-violet-400/22 hover:text-violet-100 hover:bg-violet-500/10"
            title="Atlas Studio"
          >
            <Settings size={12} />
          </button>
        </div>
      </div>

      {previewPose && (
        <div
          ref={previewPanelRef}
          className="rounded-xl border border-[#2a3040] bg-[linear-gradient(180deg,rgba(14,16,22,0.98),rgba(9,10,13,0.98))] p-2.5"
        >
          <div className="mb-2 flex items-start justify-between gap-2">
            <div className="min-w-0 flex items-center gap-1.5">
              <p className="truncate text-[11px] font-black text-white">
                {previewPose.name || "Untitled pose"}
              </p>
              <p className="truncate text-[9px] font-black uppercase tracking-[0.12em] text-violet-200/75">
                Target: {String(previewPose.target || "").trim() || "Not set"}
              </p>
            </div>

            <div className="flex items-center gap-1">
              <div className="inline-flex items-center rounded-md border border-[#3a4150] bg-[#0f1118]/90">
                <button
                  type="button"
                  onClick={() =>
                    setPreviewScale((previous) =>
                      Math.max(PREVIEW_ZOOM_MIN, previous - 0.1),
                    )
                  }
                  className="p-1 text-gray-300 transition-colors hover:text-cyan-200"
                  title="Zoom out"
                >
                  <ZoomOut size={11} />
                </button>
                <span className="min-w-[2.1rem] text-center text-[8px] font-black text-gray-400">
                  {Math.round(previewScale * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setPreviewScale((previous) =>
                      Math.min(PREVIEW_ZOOM_MAX, previous + 0.1),
                    )
                  }
                  className="p-1 text-gray-300 transition-colors hover:text-cyan-200"
                  title="Zoom in"
                >
                  <ZoomIn size={11} />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setPreviewFlip((previous) => ({ ...previous, h: !previous.h }))}
                className={`inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#3a4150] bg-[#0f1118]/90 transition-colors ${
                  previewFlip.h ? "text-cyan-200" : "text-gray-300 hover:text-cyan-200"
                }`}
                title="Flip left-right"
              >
                <ArrowLeftRight size={11} />
              </button>
              <button
                type="button"
                onClick={() => setPreviewFlip((previous) => ({ ...previous, v: !previous.v }))}
                className={`inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#3a4150] bg-[#0f1118]/90 transition-colors ${
                  previewFlip.v ? "text-cyan-200" : "text-gray-300 hover:text-cyan-200"
                }`}
                title="Flip top-bottom"
              >
                <ArrowUpDown size={11} />
              </button>
              <button
                type="button"
                onClick={resetPreviewViewport}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#3a4150] bg-[#0f1118]/90 text-gray-300 transition-colors hover:text-cyan-200"
                title="Reset view"
              >
                <RotateCcw size={11} />
              </button>
              <button
                type="button"
                onClick={() => setPreviewPoseId("")}
                className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#3a4150] bg-[#0f1118]/90 text-gray-300 transition-all hover:border-rose-400/50 hover:text-rose-200"
                title="Close preview"
              >
                <X size={11} />
              </button>
            </div>
          </div>

          <div
            ref={previewViewportRef}
            className={`relative flex h-[20rem] w-full items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#080a10] ${
              previewPose.thumbnail
                ? isDraggingPreview
                  ? "cursor-grabbing"
                  : "cursor-grab"
                : ""
            }`}
            style={{ touchAction: "none", overscrollBehavior: "contain" }}
            onPointerDown={handlePreviewPointerDown}
            onPointerMove={handlePreviewPointerMove}
            onPointerUp={handlePreviewPointerUp}
            onPointerLeave={handlePreviewPointerUp}
            onPointerCancel={handlePreviewPointerUp}
          >
            {previewPose.thumbnail ? (
              <div
                style={{
                  transform: `translate3d(${previewPan.x}px, ${previewPan.y}px, 0) scale(${previewScale}) scaleX(${previewFlip.h ? -1 : 1}) scaleY(${previewFlip.v ? -1 : 1})`,
                  transition: isDraggingPreview ? "none" : "transform 0.12s ease-out",
                }}
                className="flex h-full w-full items-center justify-center"
              >
                <img
                  src={resolveVaultUrl(previewPose.thumbnail)}
                  alt={previewPose.name || "Pose preview"}
                  className="max-h-[96%] max-w-[96%] select-none object-contain"
                  draggable={false}
                />
              </div>
            ) : (
              <span className="text-6xl">{previewPose.icon || "✨"}</span>
            )}
          </div>

          {String(previewPose.desc || "").trim() && (
            <p className="mt-2 line-clamp-2 text-[10px] leading-relaxed text-gray-300">
              {previewPose.desc}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2.5">
        {poses.map((pose) => {
          const poseKey = String(pose.id || pose.name);
          const targetLabel = String(pose.target || "").trim();
          const mechanics = String(pose.desc || "").trim();
          const isActivePreview = previewPoseId === poseKey;

          return (
            <div
              key={poseKey}
              onPointerDown={(e) => {
                if (!pose.thumbnail) return;
                startCanvasPointerDrag({
                  event: e,
                  type: "imageNode",
                  payload: {
                    src: pose.thumbnail,
                    name: pose.name || "Pose",
                  },
                  label: pose.name || "Pose",
                });
              }}
              className={`relative flex flex-col gap-2.5 rounded-xl border bg-[#151515] p-2.5 transition-all ${
                pose.thumbnail ? "cursor-grab active:cursor-grabbing" : ""
              } ${
                isActivePreview
                  ? "border-violet-400/45 shadow-[0_0_0_1px_rgba(167,139,250,0.25)]"
                  : "border-white/5 hover:border-purple-500/50 hover:bg-purple-900/20"
              }`}
            >
              <div className="relative">
                <div className="relative flex h-32 w-full items-center justify-center overflow-hidden rounded-lg border border-white/10 bg-[#0b0b0b]">
                  {pose.thumbnail ? (
                    <img
                      src={resolveVaultUrl(pose.thumbnail)}
                      alt={pose.name || "Pose thumbnail"}
                      draggable={false}
                      className="h-full w-full object-cover select-none"
                    />
                  ) : (
                    <span className="text-3xl">{pose.icon || "✨"}</span>
                  )}

                  {pose.thumbnail && (
                    <span className="absolute bottom-1 right-1.5 text-[11px] leading-none drop-shadow-[0_0_4px_rgba(0,0,0,1)]">
                      {pose.icon || "✨"}
                    </span>
                  )}
                </div>

                <div className="group/info absolute right-2 top-2 z-20">
                  <button
                    type="button"
                    className="inline-flex h-6 w-6 items-center justify-center rounded-md border border-[#3a4150] bg-[#0f1118]/90 text-gray-300 transition-all hover:border-violet-400/55 hover:text-violet-100"
                    aria-label="Pose details"
                  >
                    <Info size={11} />
                  </button>
                  <div
                    role="tooltip"
                    className="pointer-events-none absolute right-0 top-full z-30 mt-2 w-60 rounded-lg border border-[#2f3542] bg-[#0f1219] px-2.5 py-2 text-[9px] opacity-0 shadow-[0_12px_30px_rgba(0,0,0,0.35)] transition-opacity duration-150 group-hover/info:opacity-100"
                  >
                    <p className="text-[8px] font-black uppercase tracking-[0.16em] text-violet-300">
                      Target Area
                    </p>
                    <p className="mt-1 text-[9px] text-gray-300">
                      {targetLabel || "Not set"}
                    </p>
                    <p className="mt-2 text-[8px] font-black uppercase tracking-[0.16em] text-fuchsia-300">
                      Mechanics & Physics
                    </p>
                    <p className="mt-1 line-clamp-5 text-[9px] text-gray-300">
                      {mechanics || "No mechanics note yet"}
                    </p>
                  </div>
                </div>
              </div>

              <div className="min-w-0 flex items-center gap-1.5">
                <p className="truncate text-[12px] font-black text-white">
                  {pose.name || "Untitled pose"}
                </p>
                <p className="truncate text-[9px] font-black uppercase tracking-[0.12em] text-violet-200/70">
                  Target: {targetLabel || "Not set"}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => (onApplyPose ? onApplyPose(pose) : insertText?.(`[ท่า ${pose.name}]`))}
                  className="inline-flex flex-1 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/12 px-2 py-1.5 text-[9px] font-black uppercase tracking-[0.14em] text-violet-100 transition-all hover:border-violet-400/55 hover:bg-violet-500/22"
                >
                  Apply
                </button>
                <button
                  type="button"
                  onClick={() => openPreviewForPose(poseKey)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#394051] bg-[#10131b] px-2 py-1.5 text-[8px] font-black uppercase tracking-[0.14em] text-gray-300 transition-all hover:border-cyan-400/50 hover:text-cyan-200"
                  title="Open full-size preview"
                >
                  <Maximize2 size={10} />
                  View
                </button>
              </div>
            </div>
          );
        })}
        {poses.length === 0 && (
          <span className="col-span-2 py-3 text-center text-[9px] text-gray-600">No poses found</span>
        )}
      </div>
    </div>
  );
};

export default PosesTab;
