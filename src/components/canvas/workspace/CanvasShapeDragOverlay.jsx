import React, { memo, useRef, useCallback, useEffect } from "react";

const isLineLikeTool = (tool) => tool === "shape_line" || tool === "shape_arrow";

/**
 * Computes normalized 0..100 endpoints inside the node bounding box
 * so horizontal, vertical, and diagonal lines/arrows preserve exact drag direction.
 */
export const computeLineBoxGeometry = (flowStart, flowEnd) => {
  const minX = Math.min(flowStart.x, flowEnd.x);
  const minY = Math.min(flowStart.y, flowEnd.y);
  const rawW = Math.abs(flowEnd.x - flowStart.x);
  const rawH = Math.abs(flowEnd.y - flowStart.y);

  const width = Math.max(28, Math.round(rawW));
  const height = Math.max(28, Math.round(rawH));

  const padX = Math.max(0, (width - rawW) / 2);
  const padY = Math.max(0, (height - rawH) / 2);

  const originX = minX - padX;
  const originY = minY - padY;

  const toPct = (val, size) =>
    Math.max(4, Math.min(96, Math.round(((val / size) * 100) * 10) / 10));

  return {
    position: { x: Math.round(originX), y: Math.round(originY) },
    width,
    height,
    linePoints: {
      x1: toPct(flowStart.x - originX, width),
      y1: toPct(flowStart.y - originY, height),
      x2: toPct(flowEnd.x - originX, width),
      y2: toPct(flowEnd.y - originY, height),
    },
  };
};

/**
 * Isolated drag-to-create shape overlay.
 * Updates the preview marquee or live line directly via DOM refs inside rAF so dragging at 100-240Hz
 * triggers zero React re-renders across CanvasWorkspace.
 */
const CanvasShapeDragOverlay = ({
  activeTool,
  reactFlowInstance,
  addTextNode,
  addFrameNode,
  addTimelineNode,
  addMetricsRibbonNode,
  setActiveTool,
}) => {
  const overlayRef = useRef(null);
  const boxRef = useRef(null);
  const labelRef = useRef(null);
  const lineSvgRef = useRef(null);
  const linePreviewRef = useRef(null);
  const isDraggingRef = useRef(false);
  const startRef = useRef(null);
  const latestPosRef = useRef(null);
  const rafRef = useRef(null);

  const cancelFrame = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => cancelFrame, [cancelFrame]);

  const flushPreview = useCallback(() => {
    rafRef.current = null;
    const overlay = overlayRef.current;
    const start = startRef.current;
    const current = latestPosRef.current;
    if (!overlay || !start || !current) return;

    const rect = overlay.getBoundingClientRect();
    const x1 = start.clientX - rect.left;
    const y1 = start.clientY - rect.top;
    const x2 = current.clientX - rect.left;
    const y2 = current.clientY - rect.top;

    if (isLineLikeTool(activeTool)) {
      if (boxRef.current) boxRef.current.style.display = "none";
      if (lineSvgRef.current && linePreviewRef.current) {
        lineSvgRef.current.style.display = "block";
        linePreviewRef.current.setAttribute("x1", String(x1));
        linePreviewRef.current.setAttribute("y1", String(y1));
        linePreviewRef.current.setAttribute("x2", String(x2));
        linePreviewRef.current.setAttribute("y2", String(y2));
      }
      return;
    }

    if (lineSvgRef.current) lineSvgRef.current.style.display = "none";
    const box = boxRef.current;
    if (!box) return;

    const left = Math.min(x1, x2);
    const top = Math.min(y1, y2);
    const width = Math.abs(x2 - x1);
    const height = Math.abs(y2 - y1);

    box.style.display = "block";
    box.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    box.style.width = `${width}px`;
    box.style.height = `${height}px`;

    if (labelRef.current) {
      labelRef.current.textContent = `${Math.round(width)} × ${Math.round(height)}`;
    }
  }, [activeTool]);

  const handlePointerDown = useCallback(
    (e) => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      e.currentTarget.setPointerCapture?.(e.pointerId);
      isDraggingRef.current = true;
      startRef.current = { clientX: e.clientX, clientY: e.clientY };
      latestPosRef.current = { clientX: e.clientX, clientY: e.clientY };
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(flushPreview);
      }
    },
    [flushPreview]
  );

  const handlePointerMove = useCallback(
    (e) => {
      if (!isDraggingRef.current || !startRef.current) return;
      latestPosRef.current = { clientX: e.clientX, clientY: e.clientY };
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(flushPreview);
      }
    },
    [flushPreview]
  );

  const handlePointerUp = useCallback(
    (e) => {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
      cancelFrame();
      if (boxRef.current) {
        boxRef.current.style.display = "none";
      }
      if (lineSvgRef.current) {
        lineSvgRef.current.style.display = "none";
      }

      if (!isDraggingRef.current || !startRef.current || !reactFlowInstance) {
        isDraggingRef.current = false;
        startRef.current = null;
        latestPosRef.current = null;
        return;
      }

      const startX = startRef.current.clientX;
      const startY = startRef.current.clientY;
      const endX = e.clientX;
      const endY = e.clientY;
      const dragDistance = Math.hypot(endX - startX, endY - startY);

      if (dragDistance < 8) {
        const position = reactFlowInstance.screenToFlowPosition({ x: startX, y: startY });
        if (activeTool === "shape_rect") {
          addTextNode(position, { text: "", label: "Rectangle", color: "auto", shape: "square" });
        } else if (activeTool === "shape_circle") {
          addTextNode(position, { text: "", label: "Circle", color: "auto", shape: "circle" });
        } else if (activeTool === "shape_line") {
          addTextNode(position, {
            text: "",
            label: "Line",
            color: "#94a3b8",
            shape: "line",
            width: 180,
            height: 32,
            linePoints: { x1: 4, y1: 50, x2: 96, y2: 50 },
          });
        } else if (activeTool === "shape_arrow") {
          addTextNode(position, {
            text: "",
            label: "Arrow",
            color: "#38bdf8",
            shape: "arrow",
            width: 180,
            height: 36,
            linePoints: { x1: 4, y1: 50, x2: 94, y2: 50 },
          });
        } else if (activeTool === "shape_triangle") {
          addTextNode(position, { text: "", label: "Polygon", color: "auto", shape: "triangle" });
        } else if (activeTool === "shape_hexagon") {
          addTextNode(position, { text: "", label: "Hexagon", color: "auto", shape: "hexagon" });
        } else if (activeTool === "frame") {
          addFrameNode(position);
        } else if (activeTool === "timeline") {
          addTimelineNode?.(position);
        } else if (activeTool === "metrics_ribbon") {
          addMetricsRibbonNode?.(position);
        } else if (activeTool === "text") {
          addTextNode(position, { text: "", label: "Text", color: "transparent", shape: "text", fontFamily: "Sarabun", fontSizePx: 18 });
        } else if (activeTool === "note") {
          addTextNode(position, { color: "#CFB580", text: "", label: "Sticky Note", shape: "note" });
        }
      } else if (isLineLikeTool(activeTool)) {
        const flowStart = reactFlowInstance.screenToFlowPosition({ x: startX, y: startY });
        const flowEnd = reactFlowInstance.screenToFlowPosition({ x: endX, y: endY });
        const geom = computeLineBoxGeometry(flowStart, flowEnd);

        addTextNode(geom.position, {
          text: "",
          label: activeTool === "shape_arrow" ? "Arrow" : "Line",
          color: activeTool === "shape_arrow" ? "#38bdf8" : "#94a3b8",
          shape: activeTool === "shape_arrow" ? "arrow" : "line",
          width: geom.width,
          height: geom.height,
          linePoints: geom.linePoints,
        });
      } else {
        const flowTopLeft = reactFlowInstance.screenToFlowPosition({
          x: Math.min(startX, endX),
          y: Math.min(startY, endY),
        });
        const flowBottomRight = reactFlowInstance.screenToFlowPosition({
          x: Math.max(startX, endX),
          y: Math.max(startY, endY),
        });

        const flowWidth = Math.max(80, Math.round(flowBottomRight.x - flowTopLeft.x));
        const flowHeight = Math.max(60, Math.round(flowBottomRight.y - flowTopLeft.y));

        if (activeTool === "shape_rect") {
          addTextNode(flowTopLeft, {
            text: "",
            label: "Rectangle",
            color: "auto",
            shape: "square",
            width: flowWidth,
            height: flowHeight,
          });
        } else if (activeTool === "shape_circle") {
          addTextNode(flowTopLeft, {
            text: "",
            label: "Circle",
            color: "auto",
            shape: "circle",
            width: flowWidth,
            height: flowHeight,
          });
        } else if (activeTool === "shape_triangle") {
          addTextNode(flowTopLeft, {
            text: "",
            label: "Polygon",
            color: "auto",
            shape: "triangle",
            width: flowWidth,
            height: flowHeight,
          });
        } else if (activeTool === "shape_hexagon") {
          addTextNode(flowTopLeft, {
            text: "",
            label: "Hexagon",
            color: "#864E3E",
            shape: "hexagon",
            width: flowWidth,
            height: flowHeight,
          });
        } else if (activeTool === "frame") {
          addFrameNode(flowTopLeft, {
            width: Math.max(200, flowWidth),
            height: Math.max(150, flowHeight),
          });
        } else if (activeTool === "timeline") {
          addTimelineNode?.(flowTopLeft, {
            width: Math.max(360, flowWidth),
            height: Math.max(200, flowHeight),
          });
        } else if (activeTool === "metrics_ribbon") {
          addMetricsRibbonNode?.(flowTopLeft, {
            width: Math.max(420, flowWidth),
            height: Math.max(230, flowHeight),
          });
        } else if (activeTool === "text") {
          addTextNode(flowTopLeft, {
            text: "",
            label: "Text",
            color: "transparent",
            shape: "text",
            fontFamily: "Sarabun",
            fontSizePx: 18,
            width: flowWidth,
            height: flowHeight,
          });
        } else if (activeTool === "note") {
          addTextNode(flowTopLeft, {
            color: "#CFB580",
            text: "",
            label: "Sticky Note",
            shape: "note",
            width: flowWidth,
            height: flowHeight,
          });
        }
      }

      isDraggingRef.current = false;
      startRef.current = null;
      latestPosRef.current = null;
      setActiveTool("select");
    },
    [activeTool, reactFlowInstance, addTextNode, addFrameNode, addTimelineNode, addMetricsRibbonNode, setActiveTool, cancelFrame]
  );

  return (
    <div
      ref={overlayRef}
      className="absolute inset-0 z-30 cursor-crosshair select-none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div
        ref={boxRef}
        style={{ display: "none", left: 0, top: 0, willChange: "transform, width, height" }}
        className="absolute border-2 border-dashed border-sky-400 bg-sky-400/10 pointer-events-none rounded-sm"
      >
        <div
          ref={labelRef}
          className="absolute -bottom-6 left-1/2 -translate-x-1/2 bg-black/80 text-white text-[10px] font-mono px-1.5 py-0.5 rounded shadow whitespace-nowrap"
        />
      </div>

      <svg
        ref={lineSvgRef}
        style={{ display: "none" }}
        className="absolute inset-0 w-full h-full pointer-events-none overflow-visible"
      >
        <line
          ref={linePreviewRef}
          x1="0"
          y1="0"
          x2="0"
          y2="0"
          stroke="#38bdf8"
          strokeWidth="2.5"
          strokeDasharray="5 4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
};

export default memo(CanvasShapeDragOverlay);
