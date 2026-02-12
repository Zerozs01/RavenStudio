/**
 * useResizablePanel
 *
 * Generic mouse-drag resize helper for horizontal/vertical panels.
 */

import { useCallback, useEffect, useRef, useState } from "react";

export const useResizablePanel = ({
  axis = "x",
  min = 0,
  max = Number.POSITIVE_INFINITY,
  size,
  onResize,
  cursor,
}) => {
  const startRef = useRef(null);
  const [isResizing, setIsResizing] = useState(false);

  const onMouseDown = useCallback(
    (event) => {
      if (event.button !== 0) return;
      event.preventDefault();

      const startCoord = axis === "x" ? event.clientX : event.clientY;
      startRef.current = { startCoord, startSize: size };
      setIsResizing(true);

      document.body.style.cursor = cursor || (axis === "x" ? "col-resize" : "ns-resize");
      document.body.style.userSelect = "none";
    },
    [axis, size, cursor]
  );

  useEffect(() => {
    if (!isResizing) return undefined;

    const handleMouseMove = (event) => {
      if (!startRef.current) return;

      const currentCoord = axis === "x" ? event.clientX : event.clientY;
      const delta = startRef.current.startCoord - currentCoord;
      const nextSize = Math.min(max, Math.max(min, startRef.current.startSize + delta));
      onResize(nextSize);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      startRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };

    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);

    return () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    };
  }, [axis, isResizing, min, max, onResize]);

  return { isResizing, onMouseDown };
};
