import React, { memo, useMemo } from "react";
import { useViewport } from "reactflow";

/**
 * DrawingSvgLayer - Renders freehand drawing strokes dynamically
 * inside the React Flow workspace container.
 * Scaled and translated exactly with React Flow transform.
 *
 * Performance Optimized:
 * - Paths (d string) are precomputed and cached with useMemo([strokes])
 * - Viewport panning/zooming only updates the transform matrix without recalculating path math
 * - Returns null when strokes are empty
 */
export const DrawingSvgLayer = memo(({ strokes = [] }) => {
  const { x, y, zoom } = useViewport();

  const renderedPaths = useMemo(() => {
    if (!Array.isArray(strokes) || strokes.length === 0) return [];

    return strokes.map((stroke) => {
      let points = [];
      try {
        points = typeof stroke.pathData === "string" 
          ? JSON.parse(stroke.pathData) 
          : stroke.pathData;
      } catch (e) {
        console.error("Failed to parse stroke path data:", e);
      }

      if (!points || points.length === 0) return null;

      // Construct smooth SVG path using midpoint quadratic curves
      let d = "";
      if (points.length === 1) {
        d = `M ${points[0].x} ${points[0].y} L ${points[0].x} ${points[0].y}`;
      } else if (points.length === 2) {
        d = `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
      } else {
        d = `M ${points[0].x} ${points[0].y}`;
        for (let i = 1; i < points.length - 2; i++) {
          const xc = (points[i].x + points[i + 1].x) / 2;
          const yc = (points[i].y + points[i + 1].y) / 2;
          d += ` Q ${points[i].x} ${points[i].y}, ${xc} ${yc}`;
        }
        d += ` Q ${points[points.length - 2].x} ${points[points.length - 2].y}, ${points[points.length - 1].x} ${points[points.length - 1].y}`;
      }

      return {
        id: stroke.id,
        d,
        color: stroke.color,
        thickness: stroke.thickness,
        isHighlighter: stroke.toolType === "highlighter",
      };
    }).filter(Boolean);
  }, [strokes]);

  if (renderedPaths.length === 0) return null;

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-[3]">
      <g transform={`translate(${x}, ${y}) scale(${zoom})`}>
        {renderedPaths.map((item) => (
          <path
            key={item.id}
            d={item.d}
            stroke={item.color}
            strokeWidth={item.thickness}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={item.isHighlighter ? 0.35 : 1.0}
          />
        ))}
      </g>
    </svg>
  );
});

export default DrawingSvgLayer;
