import React, { useState } from "react";
import { Activity, ChevronDown, ChevronRight } from "lucide-react";
import { SCENE_METRIC_DEFINITIONS } from "../../../utils/sceneMetadata";
import { buildTimelineMetricSeries } from "../../../utils/timelineMetrics";

const MAX_METRIC_VALUE = 5;
const CHART_HEIGHT = 156;
const TOP_PADDING = 14;
const BOTTOM_PADDING = 18;
const LEFT_PADDING = 32;
const RIGHT_PADDING = 28;
const SCENE_GAP = 104;

const TimelineMetricsRibbon = ({
  manuscript = [],
  selectedScene,
  onInspectMetricScene,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [visibleMetricKeys, setVisibleMetricKeys] = useState(
    SCENE_METRIC_DEFINITIONS.map((metric) => metric.key)
  );

  const { scenes, series } = buildTimelineMetricSeries(manuscript);
  const hasScenes = scenes.length > 0;
  const plotHeight = CHART_HEIGHT - TOP_PADDING - BOTTOM_PADDING;
  const chartWidth =
    scenes.length <= 1
      ? 760
      : Math.max(760, LEFT_PADDING + RIGHT_PADDING + (scenes.length - 1) * SCENE_GAP + 96);
  const chartEndX = Math.max(LEFT_PADDING, chartWidth - RIGHT_PADDING);
  const visibleSeries = series.filter((entry) =>
    visibleMetricKeys.includes(entry.key)
  );

  const getSceneX = (order) =>
    scenes.length <= 1 ? Math.round(chartWidth / 2) : LEFT_PADDING + order * SCENE_GAP;
  const getMetricY = (value) =>
    TOP_PADDING + ((MAX_METRIC_VALUE - value) / MAX_METRIC_VALUE) * plotHeight;

  const toggleMetricVisibility = (metricKey) => {
    setVisibleMetricKeys((current) =>
      current.includes(metricKey)
        ? current.filter((key) => key !== metricKey)
        : [...current, metricKey]
    );
  };

  return (
    <div className="border-b border-[#1a1a1a] bg-[linear-gradient(180deg,rgba(13,13,16,0.98),rgba(10,10,10,0.92))]">
      <button
        type="button"
        onClick={() => setIsExpanded((value) => !value)}
        className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors hover:bg-white/[0.03]"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-violet-500/20 bg-violet-500/10 text-violet-300">
            <Activity size={14} />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-[0.22em] text-violet-200">
                Metrics Ribbon
              </span>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-[8px] font-black uppercase tracking-[0.14em] text-gray-500">
                {scenes.length} scenes
              </span>
            </div>
            <p className="mt-1 text-[10px] text-gray-500">
              pulse by manuscript order, not by freeform card position
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 sm:flex">
            {SCENE_METRIC_DEFINITIONS.map((metric) => (
              <span
                key={metric.key}
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: visibleMetricKeys.includes(metric.key)
                    ? metric.color
                    : "#2a2a2a",
                }}
              />
            ))}
          </div>
          <span className="text-gray-500">
            {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
        </div>
      </button>

      {isExpanded && (
        <div className="space-y-4 px-4 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            {SCENE_METRIC_DEFINITIONS.map((metric) => {
              const isVisible = visibleMetricKeys.includes(metric.key);
              return (
                <button
                  key={metric.key}
                  type="button"
                  onClick={() => toggleMetricVisibility(metric.key)}
                  className="rounded-full border px-3 py-1.5 text-[9px] font-black uppercase tracking-[0.16em] transition-all"
                  style={{
                    borderColor: isVisible ? `${metric.color}66` : "rgba(255,255,255,0.08)",
                    background: isVisible
                      ? `linear-gradient(135deg, ${metric.color}35, rgba(8,8,10,0.9))`
                      : "rgba(8,8,10,0.5)",
                    color: isVisible ? "#f8fafc" : "#7c7c84",
                    boxShadow: isVisible ? `0 10px 24px ${metric.color}1f` : "none",
                  }}
                >
                  {metric.label}
                </button>
              );
            })}
          </div>

          {!hasScenes && (
            <div className="rounded-[1.4rem] border border-dashed border-white/10 bg-black/20 px-4 py-8 text-center">
              <p className="text-[10px] font-black uppercase tracking-[0.18em] text-gray-500">
                No scenes on timeline yet
              </p>
            </div>
          )}

          {hasScenes && (
            <div className="rounded-[1.5rem] border border-white/8 bg-black/25 p-3 shadow-[0_18px_40px_rgba(0,0,0,0.24)]">
              <div className="overflow-x-auto custom-scrollbar pb-1">
                <div style={{ width: chartWidth }}>
                  <svg
                    width={chartWidth}
                    height={CHART_HEIGHT}
                    className="block"
                    role="img"
                    aria-label="Scene metrics ribbon"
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
                            x={8}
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
                        .map((point) => `${getSceneX(point.order)},${getMetricY(point.value)}`)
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

                          {metric.points.map((point) => {
                            const isSelected =
                              selectedScene?.chapterIdx === point.chapterIdx &&
                              selectedScene?.sceneIdx === point.sceneIdx;

                            return (
                              <g key={point.id}>
                                {isSelected && (
                                  <circle
                                    cx={getSceneX(point.order)}
                                    cy={getMetricY(point.value)}
                                    r="7"
                                    fill="none"
                                    stroke="rgba(255,255,255,0.92)"
                                    strokeWidth="1.5"
                                  />
                                )}
                                <circle
                                  cx={getSceneX(point.order)}
                                  cy={getMetricY(point.value)}
                                  r={isSelected ? "4.2" : "3.4"}
                                  fill={metric.color}
                                  stroke="rgba(10,10,10,0.95)"
                                  strokeWidth="1.2"
                                  className="cursor-pointer transition-transform"
                                  onClick={() =>
                                    onInspectMetricScene?.(point.chapterIdx, point.sceneIdx)
                                  }
                                >
                                  <title>
                                    {`${point.chapterTitle} • ${point.sceneTitle} • ${metric.label} ${point.value}/5`}
                                  </title>
                                </circle>
                              </g>
                            );
                          })}
                        </g>
                      );
                    })}
                  </svg>

                  {visibleSeries.length === 0 && (
                    <div className="flex h-[7rem] items-center justify-center rounded-[1.2rem] border border-dashed border-white/10 bg-black/20">
                      <p className="text-[10px] font-black uppercase tracking-[0.16em] text-gray-500">
                        Select at least one metric to plot
                      </p>
                    </div>
                  )}

                  <div className="relative mt-3 h-12">
                    {scenes.map((scene) => {
                      const isSelected =
                        selectedScene?.chapterIdx === scene.chapterIdx &&
                        selectedScene?.sceneIdx === scene.sceneIdx;
                      const x = Math.min(
                        chartWidth - 42,
                        Math.max(42, getSceneX(scene.order))
                      );

                      return (
                        <button
                          key={`label-${scene.id}`}
                          type="button"
                          onClick={() =>
                            onInspectMetricScene?.(scene.chapterIdx, scene.sceneIdx)
                          }
                          className={`absolute -translate-x-1/2 rounded-xl border px-2 py-1 text-center transition-all ${
                            isSelected
                              ? "border-violet-400/40 bg-violet-500/15 text-violet-100 shadow-[0_10px_25px_rgba(139,92,246,0.16)]"
                              : "border-white/8 bg-black/30 text-gray-400 hover:border-white/14 hover:bg-white/[0.04] hover:text-gray-200"
                          }`}
                          style={{ left: x, width: 84 }}
                          title={`${scene.chapterTitle} • ${scene.sceneTitle}`}
                        >
                          <div className="text-[8px] font-black uppercase tracking-[0.14em]">
                            {`Ch${scene.chapterIdx + 1}.${scene.sceneIdx + 1}`}
                          </div>
                          <div className="truncate text-[9px] font-bold">
                            {scene.sceneTitle}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TimelineMetricsRibbon;
