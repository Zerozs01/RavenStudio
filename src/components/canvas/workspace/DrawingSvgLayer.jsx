import React from "react";
import { useViewport } from "reactflow";

/**
 * DrawingSvgLayer - Renders freehand drawing strokes dynamically
 * inside the React Flow workspace container.
 * Scaled and translated exactly with React Flow transform.
 */
export const DrawingSvgLayer = ({ strokes = [] }) => {
  const { x, y, zoom } = useViewport();

  return (
    <svg
      className="absolute inset-0 pointer-events-none"
      style={{
        width: "100%",
        height: "100%",
        transform: `translate(${x}px, ${y}px) scale(${zoom})`,
        transformOrigin: "0 0",
        zIndex: 3, // beneath nodes but above grid background
      }}
    >
      {strokes.map((stroke) => {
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
          let i;
          for (i = 1; i < points.length - 2; i++) {
            const xc = (points[i].x + points[i + 1].x) / 2;
            const yc = (points[i].y + points[i + 1].y) / 2;
            d += ` Q ${points[i].x} ${points[i].y}, ${xc} ${yc}`;
          }
          d += ` Q ${points[i].x} ${points[i].y}, ${points[i + 1].x} ${points[i + 1].y}`;
        }

        return (
          <path
            key={stroke.id}
            d={d}
            stroke={stroke.color}
            strokeWidth={stroke.toolType === "highlighter" ? stroke.thickness : stroke.thickness}
            strokeLinecap="round"
            strokeLinejoin="round"
            fill="none"
            opacity={stroke.toolType === "highlighter" ? 0.35 : 1.0}
          />
        );
      })}
    </svg>
  );
};

export default DrawingSvgLayer;
