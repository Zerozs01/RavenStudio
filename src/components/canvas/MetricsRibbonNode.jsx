import React, { memo, useState, useRef, useCallback, useMemo } from "react";
import { Activity, Layers, Film } from "lucide-react";
import { useStore } from "reactflow";
import CanvasNodeResizer from "./CanvasNodeResizer";
import CanvasDirectionalHandles from "./CanvasDirectionalHandles";
import {
  SCENE_METRIC_DEFINITIONS,
  normalizeSceneMetrics,
} from "../../utils/sceneMetadata";

const MAX_METRIC_VALUE = 5;
const TOP_PADDING = 14;
const BOTTOM_PADDING = 18;
const LEFT_PADDING = 28;
const RIGHT_PADDING = 24;
const SCENE_GAP = 104;

const buildTargetSignature = (nodes) => {
  let sig = "";
  for (let i = 0; i < nodes.length; i += 1) {
    const n = nodes[i];
    if (
      n.type === "timelineNode" ||
      n.type === "frameNode" ||
      n.type === "sceneNode"
    ) {
      const m = n.data?.metrics;
      const mSig = m
        ? `${m.tension || 0},${m.infoPressure || 0},${m.timePressure || 0},${m.physicalPressure || 0},${m.emotionBeat || 0}`
        : "";
      sig += `${n.id}:${n.type}:${n.parentId || ""}:${Math.round(n.position?.x || 0)}:${n.data?.label || n.data?.title || ""}:${mSig}|`;
    }
  }
  return sig;
};

/**
 * MetricsRibbonNode: Canvas element that previews the Scene Metrics Ribbon chart
 * for either a Group/Frame/Timeline of scenes or a single SceneNode.
 */
const MetricsRibbonNode = ({ id, data, selected }) => {
  const containerRef = useRef(null);
  const [visibleMetricKeys, setVisibleMetricKeys] = useState(() =>
    SCENE_METRIC_DEFINITIONS.map((m) => m.key)
  );

  // Subscribe to relevant nodes in ReactFlow store with structural signature to avoid 144Hz re-renders
  const sigCacheRef = useRef({ sig: "", list: [] });
  const relevantNodes = useStore((s) => {
    const arr = Array.from(s.nodeInternals.values());
    const sig = buildTargetSignature(arr);
    if (sig === sigCacheRef.current.sig) {
      return sigCacheRef.current.list;
    }
    const filtered = arr.filter(
      (n) =>
        n.type === "timelineNode" ||
        n.type === "frameNode" ||
        n.type === "sceneNode"
    );
    sigCacheRef.current = { sig, list: filtered };
    return filtered;
  });

  const width = data?.width || 620;
  const height = data?.height || 280;
  const isLocked = Boolean(data?.locked);
  const sourceId = data?.sourceId || "";

  const targetOptions = useMemo(() => {
    const groups = relevantNodes.filter(
      (n) => n.type === "timelineNode" || n.type === "frameNode"
    );
    const scenes = relevantNodes.filter((n) => n.type === "sceneNode");
    return { groups, scenes };
  }, [relevantNodes]);

  const effectiveSourceId = useMemo(() => {
    if (sourceId && relevantNodes.some((n) => n.id === sourceId)) {
      return sourceId;
    }
    if (targetOptions.groups.length > 0) {
      return targetOptions.groups[0].id;
    }
    if (targetOptions.scenes.length > 0) {
      return targetOptions.scenes[0].id;
    }
    return "";
  }, [sourceId, relevantNodes, targetOptions]);

  const previewScenes = useMemo(() => {
    if (!effectiveSourceId) return [];
    const targetNode = relevantNodes.find((n) => n.id === effectiveSourceId);
    if (!targetNode) return [];

    if (targetNode.type === "sceneNode") {
      return [
        {
          id: targetNode.id,
          order: 0,
          title: targetNode.data?.title || "Untitled Scene",
          metrics: normalizeSceneMetrics(targetNode.data?.metrics),
        },
      ];
    }

    // Collect descendant sceneNodes inside this Timeline / Frame / Group
    const childMap = new Map();
    relevantNodes.forEach((n) => {
      if (n.parentId) {
        if (!childMap.has(n.parentId)) childMap.set(n.parentId, []);
        childMap.get(n.parentId).push(n);
      }
    });

    const collected = [];
    const queue = [targetNode.id];
    const visited = new Set([targetNode.id]);
    while (queue.length > 0) {
      const currId = queue.shift();
      const children = childMap.get(currId) || [];
      children.forEach((child) => {
        if (visited.has(child.id)) return;
        visited.add(child.id);
        if (child.type === "sceneNode") {
          collected.push(child);
        } else {
          queue.push(child.id);
        }
      });
    }

    // Sort left-to-right by X position to match timeline visual order
    collected.sort((a, b) => (a.position?.x || 0) - (b.position?.x || 0));

    return collected.map((sceneNode, index) => ({
      id: sceneNode.id,
      order: index,
      title: sceneNode.data?.title || `Scene ${index + 1}`,
      metrics: normalizeSceneMetrics(sceneNode.data?.metrics),
    }));
  }, [effectiveSourceId, relevantNodes]);

  const series = useMemo(
    () =>
      SCENE_METRIC_DEFINITIONS.map((def) => ({
        ...def,
        points: previewScenes.map((scene) => ({
          id: `${def.key}-${scene.id}`,
          sceneId: scene.id,
          sceneTitle: scene.title,
          order: scene.order,
          value: scene.metrics[def.key],
        })),
      })),
    [previewScenes]
  );

  const visibleSeries = useMemo(
    () => series.filter((entry) => visibleMetricKeys.includes(entry.key)),
    [series, visibleMetricKeys]
  );

  const toggleMetricVisibility = (metricKey) => {
    setVisibleMetricKeys((current) =>
      current.includes(metricKey)
        ? current.filter((k) => k !== metricKey)
        : [...current, metricKey]
    );
  };

  const handleResizeLive = useCallback((_, { width: nextW, height: nextH }) => {
    if (containerRef.current) {
      containerRef.current.style.width = `${Math.round(nextW)}px`;
      containerRef.current.style.height = `${Math.round(nextH)}px`;
    }
  }, []);

  const handleResizeCommit = useCallback(
    (_, { width: nextW, height: nextH }) => {
      data?.updateNodeData?.(id, {
        width: Math.round(nextW),
        height: Math.round(nextH),
      });
    },
    [data, id]
  );

  const chartHeight = Math.max(110, height - 128);
  const plotHeight = chartHeight - TOP_PADDING - BOTTOM_PADDING;
  const innerWidth = Math.max(320, width - 36);
  const chartWidth =
    previewScenes.length <= 1
      ? innerWidth
      : Math.max(
          innerWidth,
          LEFT_PADDING + RIGHT_PADDING + (previewScenes.length - 1) * SCENE_GAP + 80
        );
  const chartEndX = Math.max(LEFT_PADDING, chartWidth - RIGHT_PADDING);

  const getSceneX = (order) =>
    previewScenes.length <= 1
      ? Math.round(chartWidth / 2)
      : LEFT_PADDING + order * SCENE_GAP;
  const getMetricY = (value) =>
    TOP_PADDING + ((MAX_METRIC_VALUE - value) / MAX_METRIC_VALUE) * plotHeight;

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl border bg-[#0d0d10]/95 text-gray-100 shadow-xl transition-colors select-none flex flex-col overflow-hidden ${
        selected
          ? "border-violet-400 ring-2 ring-violet-500/40"
          : "border-white/12 hover:border-violet-400/60"
      }`}
      style={{ width: `${width}px`, height: `${height}px` }}
    >
      <CanvasNodeResizer
        isVisible={selected && !isLocked}
        minWidth={420}
        minHeight={230}
        onResize={handleResizeLive}
        onResizeEnd={handleResizeCommit}
      />
      <CanvasDirectionalHandles
        targetClassName="!w-3 !h-3 !bg-violet-400 !border-2 !border-[#0d0d10]"
        sourceClassName="!w-3 !h-3 !bg-violet-400 !border-2 !border-[#0d0d10]"
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/10 bg-black/40 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-violet-500/30 bg-violet-500/15 text-violet-300 shrink-0">
            <Activity size={13} />
          </div>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-violet-200 truncate">
            Metrics Ribbon
          </span>
          <span className="rounded-full border border-white/10 px-2 py-0.5 text-[9px] font-bold uppercase text-gray-400 shrink-0">
            {previewScenes.length} {previewScenes.length === 1 ? "scene" : "scenes"}
          </span>
        </div>

        {/* Source Target Selector (Group/Timeline or Single Scene) */}
        <div
          className="flex items-center gap-1.5 nodrag nopan"
          onMouseDown={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {effectiveSourceId &&
          targetOptions.groups.some((g) => g.id === effectiveSourceId) ? (
            <Layers size={12} className="text-violet-400 shrink-0" />
          ) : (
            <Film size={12} className="text-amber-400 shrink-0" />
          )}
          <select
            value={effectiveSourceId}
            onChange={(e) =>
              data?.updateNodeData?.(id, { sourceId: e.target.value })
            }
            className="bg-[#16161a] border border-white/15 rounded-lg px-2 py-1 text-[10px] font-medium text-gray-200 outline-none focus:border-violet-400 max-w-[190px] cursor-pointer"
            title="เลือก Timeline / Group หรือ Scene ที่ต้องการ Preview"
          >
            {targetOptions.groups.length === 0 && targetOptions.scenes.length === 0 && (
              <option value="">No source available</option>
            )}
            {targetOptions.groups.length > 0 && (
              <optgroup label="Timelines & Groups">
                {targetOptions.groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.data?.label || (g.type === "timelineNode" ? "Timeline" : "Frame")}
                  </option>
                ))}
              </optgroup>
            )}
            {targetOptions.scenes.length > 0 && (
              <optgroup label="Single Scenes">
                {targetOptions.scenes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.data?.title || "Untitled Scene"}
                  </option>
                ))}
              </optgroup>
            )}
          </select>
        </div>
      </div>

      {/* Metric Filter Pills */}
      <div
        className="flex flex-wrap items-center gap-1.5 px-3.5 pt-2.5 pb-1.5 shrink-0 nodrag nopan"
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {SCENE_METRIC_DEFINITIONS.map((metric) => {
          const isVisible = visibleMetricKeys.includes(metric.key);
          return (
            <button
              key={metric.key}
              type="button"
              onClick={() => toggleMetricVisibility(metric.key)}
              className="rounded-full border px-2.5 py-1 text-[8px] font-black uppercase tracking-[0.14em] transition-all cursor-pointer"
              style={{
                borderColor: isVisible
                  ? `${metric.color}66`
                  : "rgba(255,255,255,0.08)",
                background: isVisible
                  ? `linear-gradient(135deg, ${metric.color}35, rgba(8,8,10,0.9))`
                  : "rgba(8,8,10,0.5)",
                color: isVisible ? "#f8fafc" : "#7c7c84",
              }}
            >
              {metric.label}
            </button>
          );
        })}
      </div>

      {/* Chart Area */}
      <div
        className="flex-1 min-h-0 px-3.5 pb-3 pt-1 overflow-x-auto custom-scrollbar nodrag nowheel"
        onMouseDown={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        {previewScenes.length === 0 ? (
          <div className="h-full flex items-center justify-center rounded-xl border border-dashed border-white/10 bg-black/25 text-[10px] font-bold uppercase tracking-wider text-gray-500">
            No scenes in selected target
          </div>
        ) : (
          <div
            className="rounded-xl border border-white/10 bg-black/30 p-2"
            style={{ width: chartWidth }}
          >
            <svg
              width={chartWidth}
              height={chartHeight}
              className="block"
              role="img"
              aria-label="Canvas scene metrics ribbon"
            >
              {[0, 1, 2, 3, 4, 5].map((value) => {
                const y = getMetricY(value);
                return (
                  <g key={`grid-${value}`}>
                    <line
                      x1={LEFT_PADDING}
                      x2={chartEndX}
                      y1={y}
                      y2={y}
                      stroke="rgba(255,255,255,0.07)"
                      strokeDasharray="4 6"
                    />
                    <text
                      x={6}
                      y={y + 3}
                      fill="rgba(255,255,255,0.35)"
                      fontSize="9"
                      fontWeight="700"
                    >
                      {value}
                    </text>
                  </g>
                );
              })}

              {visibleSeries.map((metric) => {
                const polylinePoints = metric.points
                  .map((p) => `${getSceneX(p.order)},${getMetricY(p.value)}`)
                  .join(" ");

                return (
                  <g key={metric.key}>
                    {metric.points.length > 1 && (
                      <polyline
                        fill="none"
                        stroke={metric.color}
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        opacity="0.9"
                        points={polylinePoints}
                      />
                    )}
                    {metric.points.map((point) => (
                      <circle
                        key={point.id}
                        cx={getSceneX(point.order)}
                        cy={getMetricY(point.value)}
                        r="3.8"
                        fill={metric.color}
                        stroke="rgba(10,10,10,0.95)"
                        strokeWidth="1.2"
                      >
                        <title>{`${point.sceneTitle} • ${metric.label} ${point.value}/5`}</title>
                      </circle>
                    ))}
                  </g>
                );
              })}
            </svg>

            {/* Scene Labels */}
            <div className="relative mt-1.5 h-7">
              {previewScenes.map((scene) => {
                const x = Math.min(
                  chartWidth - 42,
                  Math.max(42, getSceneX(scene.order))
                );
                return (
                  <div
                    key={`lbl-${scene.id}`}
                    className="absolute -translate-x-1/2 rounded-lg border border-white/10 bg-black/40 px-2 py-0.5 text-center"
                    style={{ left: x, width: 84 }}
                    title={scene.title}
                  >
                    <div className="truncate text-[9px] font-bold text-gray-200">
                      {scene.title}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

MetricsRibbonNode.displayName = "MetricsRibbonNode";

export default memo(MetricsRibbonNode);
