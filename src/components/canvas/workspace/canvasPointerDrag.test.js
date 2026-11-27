/**
 * @vitest-environment jsdom
 */
import { describe, expect, it, vi } from 'vitest';
import {
  CANVAS_POINTER_DROP_EVENT,
  resolveSafeDropClientPosition,
  startCanvasPointerDrag,
} from './canvasPointerDrag';

describe('canvasPointerDrag', () => {
  it('dispatches pointer drop event with exact PointerEvent client coordinates', () => {
    const listener = vi.fn();
    window.addEventListener(CANVAS_POINTER_DROP_EVENT, listener);

    const card = document.createElement('div');
    document.body.appendChild(card);

    startCanvasPointerDrag({
      event: { button: 0, clientX: 100, clientY: 100, target: card },
      type: 'imageNode',
      payload: { src: 'vault://pose.png', name: 'Pose' },
      label: 'Pose',
    });

    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 420, clientY: 310 }));
    window.dispatchEvent(new MouseEvent('pointerup', { clientX: 420, clientY: 310 }));

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].detail).toEqual({
      type: 'imageNode',
      payload: { src: 'vault://pose.png', name: 'Pose' },
      clientX: 420,
      clientY: 310,
    });

    window.removeEventListener(CANVAS_POINTER_DROP_EVENT, listener);
    card.remove();
  });

  it('recovers from WebView2 multi-monitor (0,0) and DPI-scaled drop coordinates', () => {
    const wrapper = {
      getBoundingClientRect: () => ({ left: 200, top: 50, right: 1000, bottom: 750, width: 800, height: 700 }),
    };

    expect(
      resolveSafeDropClientPosition({ clientX: 0, clientY: 0 }, wrapper, { x: 520, y: 340 }, 1.5)
    ).toEqual({ x: 520, y: 340 });

    expect(
      resolveSafeDropClientPosition({ clientX: 900, clientY: 450 }, wrapper, null, 1.5)
    ).toEqual({ x: 900, y: 450 });

    // Physical-pixel DragEvent coords (1350, 600) on 1.5x scaled secondary monitor -> (900, 400)
    expect(
      resolveSafeDropClientPosition({ clientX: 1350, clientY: 600 }, wrapper, null, 1.5)
    ).toEqual({ x: 900, y: 400 });

    // Out-of-bounds fallback to wrapper center
    expect(
      resolveSafeDropClientPosition({ clientX: 5000, clientY: 5000 }, wrapper, null, 1)
    ).toEqual({ x: 600, y: 400 });
  });
});
