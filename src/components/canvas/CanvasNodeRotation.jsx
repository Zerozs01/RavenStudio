import React, { memo, useRef, useState, useCallback, useEffect } from "react";

const ROTATE_CURSOR_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none"><path d="M18.5 9.5A7 7 0 0 0 6.2 6.8M5.5 14.5A7 7 0 0 0 17.8 17.2" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round"/><path d="M5 4v4h4M19 20v-4h-4" stroke="#0f172a" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M18.5 9.5A7 7 0 0 0 6.2 6.8M5.5 14.5A7 7 0 0 0 17.8 17.2" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round"/><path d="M5 4v4h4M19 20v-4h-4" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
);

const ROTATE_CURSOR = `url("data:image/svg+xml,${ROTATE_CURSOR_SVG}") 12 12, grab`;

export const normalizeAngle = (deg) => {
  let angle = ((deg + 180) % 360 + 360) % 360 - 180;
  if (angle === -180) angle = 180;
  return angle;
};

export const snapAngle = (rawDeg, shiftKey) => {
  const normalized = normalizeAngle(rawDeg);
  if (shiftKey) {
    return normalizeAngle(Math.round(normalized / 15) * 15);
  }
  const cardinals = [0, 90, -90, 180, -180];
  for (const target of cardinals) {
    if (Math.abs(normalized - target) <= 2) {
      return target === -180 ? 180 : target;
    }
  }
  return Math.round(normalized);
};

const CORNER_ZONES = [
  { key: "tl", className: "-top-5 -left-5" },
  { key: "tr", className: "-top-5 -right-5" },
  { key: "bl", className: "-bottom-5 -left-5" },
  { key: "br", className: "-bottom-5 -right-5" },
];

/**
 * Figma/Canva-style outer corner rotation hit zones for selected canvas nodes.
 * Uses rAF + direct DOM transform preview while dragging and commits to React state once on pointerup.
 */
const CanvasNodeRotation = ({
  isVisible = false,
  rotation = 0,
  onRotate,
}) => {
  const overlayRef = useRef(null);
  const badgeRef = useRef(null);
  const dragStateRef = useRef(null);
  const rafRef = useRef(null);
  const pendingAngleRef = useRef(null);
  const [isRotating, setIsRotating] = useState(false);

  const handlePointerDown = useCallback(
    (e) => {
      if (e.button !== 0 || !overlayRef.current || !onRotate) return;
      e.preventDefault();
      e.stopPropagation();

      const rect = overlayRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      const startPointerAngle =
        Math.atan2(e.clientY - centerY, e.clientX - centerX) * (180 / Math.PI);
      const startRotation = Number(rotation) || 0;

      dragStateRef.current = {
        centerX,
        centerY,
        startPointerAngle,
        startRotation,
        lastAngle: Math.round(startRotation),
      };
      pendingAngleRef.current = Math.round(startRotation);
      setIsRotating(true);
    },
    [rotation, onRotate]
  );

  useEffect(() => {
    if (!isRotating) return undefined;

    const flushPreview = () => {
      rafRef.current = null;
      const angle = pendingAngleRef.current;
      if (angle === null) return;
      const targetEl = overlayRef.current?.parentElement;
      if (targetEl) {
        targetEl.style.transform = angle ? `rotate(${angle}deg)` : "";
      }
      if (badgeRef.current) {
        badgeRef.current.textContent = `${angle}°`;
      }
    };

    const handlePointerMove = (e) => {
      const state = dragStateRef.current;
      if (!state) return;

      const currentPointerAngle =
        Math.atan2(e.clientY - state.centerY, e.clientX - state.centerX) * (180 / Math.PI);
      const nextAngle = snapAngle(
        state.startRotation + (currentPointerAngle - state.startPointerAngle),
        e.shiftKey
      );
      if (nextAngle === state.lastAngle) return;

      state.lastAngle = nextAngle;
      pendingAngleRef.current = nextAngle;
      if (rafRef.current === null) {
        rafRef.current = requestAnimationFrame(flushPreview);
      }
    };

    const handlePointerUp = () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      const state = dragStateRef.current;
      const finalAngle = state?.lastAngle;
      dragStateRef.current = null;
      pendingAngleRef.current = null;
      setIsRotating(false);

      if (typeof finalAngle === "number" && onRotate) {
        onRotate(finalAngle);
      }
    };

    window.addEventListener("pointermove", handlePointerMove);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
    };
  }, [isRotating, onRotate]);

  if (!isVisible) return null;

  return (
    <div ref={overlayRef} className="absolute inset-0 pointer-events-none">
      {CORNER_ZONES.map((corner) => (
        <div
          key={corner.key}
          onPointerDown={handlePointerDown}
          style={{ cursor: ROTATE_CURSOR }}
          className={`absolute ${corner.className} w-6 h-6 pointer-events-auto z-[36] nodrag nopan nowheel`}
          title="ลากเพื่อหมุน (กด Shift เพื่อล็อกทีละ 15°)"
        />
      ))}

      {isRotating && (
        <div
          ref={badgeRef}
          className="absolute -top-8 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-full bg-sky-600/95 border border-sky-400/40 text-[10px] font-mono font-medium text-white shadow-md pointer-events-none z-50 whitespace-nowrap"
        >
          {Math.round(Number(rotation) || 0)}°
        </div>
      )}
    </div>
  );
};

export default memo(CanvasNodeRotation);
