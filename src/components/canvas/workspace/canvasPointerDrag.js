export const CANVAS_POINTER_DROP_EVENT = "raven:canvas-pointer-drop";

const INTERACTIVE_CHILD_SELECTOR = "button, input, select, textarea, a";

const createDragGhost = (label) => {
  if (typeof document === "undefined") return null;
  const el = document.createElement("div");
  el.textContent = String(label || "Item");
  el.style.cssText = [
    "position: fixed",
    "left: 0",
    "top: 0",
    "z-index: 99999",
    "pointer-events: none",
    "padding: 6px 10px",
    "border-radius: 10px",
    "background: rgba(15, 23, 42, 0.92)",
    "color: #f8fafc",
    "border: 1px solid rgba(56, 189, 248, 0.55)",
    "box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4)",
    "font-size: 11px",
    "font-weight: 600",
    "max-width: 220px",
    "white-space: nowrap",
    "overflow: hidden",
    "text-overflow: ellipsis",
    "transform: translate3d(-9999px, -9999px, 0)",
  ].join("; ");
  document.body.appendChild(el);
  return el;
};

/**
 * Starts a PointerEvent-based drag from a sidebar/inspector card to the Canvas.
 * Uses PointerEvent.clientX/Y instead of HTML5 DragEvent to avoid multi-monitor
 * DPI/offset bugs in Windows WebView2.
 */
export const startCanvasPointerDrag = ({ event, type, payload, label }) => {
  if (typeof window === "undefined" || !event || event.button !== 0 || !type) {
    return;
  }
  if (event.target?.closest?.(INTERACTIVE_CHILD_SELECTOR)) {
    return;
  }

  const startX = event.clientX;
  const startY = event.clientY;
  let isDragging = false;
  let ghostEl = null;
  const prevCursor = document.body.style.cursor;
  const prevUserSelect = document.body.style.userSelect;

  const cleanup = () => {
    window.removeEventListener("pointermove", handlePointerMove);
    window.removeEventListener("pointerup", handlePointerUp);
    window.removeEventListener("pointercancel", handlePointerCancel);
    if (ghostEl) {
      ghostEl.remove();
      ghostEl = null;
    }
    if (isDragging) {
      document.body.style.cursor = prevCursor;
      document.body.style.userSelect = prevUserSelect;
    }
  };

  const handlePointerMove = (moveEvent) => {
    if (!isDragging) {
      const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
      if (dist < 6) return;
      isDragging = true;
      document.body.style.cursor = "grabbing";
      document.body.style.userSelect = "none";
      ghostEl = createDragGhost(label);
    }
    if (ghostEl) {
      ghostEl.style.transform = `translate3d(${moveEvent.clientX + 12}px, ${moveEvent.clientY + 12}px, 0)`;
    }
  };

  const suppressNextClick = () => {
    const blockClick = (clickEvent) => {
      clickEvent.preventDefault();
      clickEvent.stopPropagation();
    };
    window.addEventListener("click", blockClick, { capture: true, once: true });
    setTimeout(() => {
      window.removeEventListener("click", blockClick, { capture: true });
    }, 0);
  };

  const handlePointerUp = (upEvent) => {
    const dragged = isDragging;
    cleanup();
    if (!dragged) return;
    suppressNextClick();
    window.dispatchEvent(
      new CustomEvent(CANVAS_POINTER_DROP_EVENT, {
        detail: {
          type,
          payload,
          clientX: upEvent.clientX,
          clientY: upEvent.clientY,
        },
      })
    );
  };

  const handlePointerCancel = () => {
    const dragged = isDragging;
    cleanup();
    if (dragged) suppressNextClick();
  };

  window.addEventListener("pointermove", handlePointerMove);
  window.addEventListener("pointerup", handlePointerUp);
  window.addEventListener("pointercancel", handlePointerCancel);
};

/**
 * Resolves HTML5 DragEvent client coordinates against the canvas wrapper rect,
 * compensating for WebView2 multi-monitor (0,0) or mixed-DPI scaling artifacts.
 */
export const resolveSafeDropClientPosition = (
  event,
  wrapperEl,
  lastDragOverPos = null,
  dpr = typeof window !== "undefined" ? window.devicePixelRatio || 1 : 1
) => {
  let x = Number(event?.clientX) || 0;
  let y = Number(event?.clientY) || 0;

  if (x === 0 && y === 0 && lastDragOverPos) {
    x = lastDragOverPos.x;
    y = lastDragOverPos.y;
  }

  const rect = wrapperEl?.getBoundingClientRect?.();
  if (!rect || rect.width <= 0 || rect.height <= 0) {
    return { x, y };
  }

  const isInside = (px, py) =>
    px >= rect.left && px <= rect.right && py >= rect.top && py <= rect.bottom;

  if (isInside(x, y)) {
    return { x, y };
  }

  if (dpr > 1 && isInside(x / dpr, y / dpr)) {
    return { x: x / dpr, y: y / dpr };
  }

  if (lastDragOverPos && isInside(lastDragOverPos.x, lastDragOverPos.y)) {
    return { x: lastDragOverPos.x, y: lastDragOverPos.y };
  }

  return {
    x: rect.left + rect.width / 2,
    y: rect.top + rect.height / 2,
  };
};
