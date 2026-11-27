import React, { memo, useMemo } from "react";
import { useViewport } from "reactflow";
import { buildSmoothStrokePath } from "./strokeGeometry";

/**
 * DrawingSvgLayer - Renders freehand drawing strokes dynamically
 * inside the React Flow workspace container.
 * Scaled and translated exactly with React Flow transform.
 *
 * Performance Optimized:
 * - Paths (d string) are precomputed and cached with useMemo([strokes])
 * - Viewport panning/zooming uses GPU-accelerated translate3d transform on <g>
 * - Returns null when strokes are empty
 */
const DrawingSvgLayerContent = memo(({ strokes }) => {
  const { x, y, zoom } = useViewport();

  const renderedPaths = useMemo(() => {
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

      const d = buildSmoothStrokePath(points);
      if (!d) return null;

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
      <g
        style={{
          transform: `translate3d(${x}px, ${y}px, 0) scale(${zoom})`,
          transformOrigin: "0 0",
          willChange: "transform",
        }}
      >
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

export const DrawingSvgLayer = memo(({ strokes = [] }) => {
  if (!Array.isArray(strokes) || strokes.length === 0) return null;
  return <DrawingSvgLayerContent strokes={strokes} />;
});

export default DrawingSvgLayer;
