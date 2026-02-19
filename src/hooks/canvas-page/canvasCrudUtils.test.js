import { describe, expect, it } from "vitest";
import {
  buildRenamedCanvas,
  buildSettingsModalState,
  buildSettingsUpdatedCanvas,
  buildTaggedCanvas,
  canConfirmCanvasDelete,
  createDeleteConfirmModal,
  createEmptyContextMenu,
  createEmptyDeleteConfirmModal,
  formatCanvasSize,
  normalizeCanvasForSettings,
  resolveCanvasForDelete,
} from "./canvasCrudUtils";

describe("canvasCrudUtils", () => {
  it("creates default modal/context states", () => {
    expect(createEmptyContextMenu()).toEqual({
      visible: false,
      x: 0,
      y: 0,
      canvas: null,
    });
    expect(createEmptyDeleteConfirmModal()).toEqual({
      visible: false,
      canvas: null,
      confirmName: "",
    });
  });

  it("resolves canvas for delete and builds delete confirm state", () => {
    const canvases = [{ id: "a", name: "A" }, { id: "b", name: "B" }];
    const canvas = resolveCanvasForDelete({ canvases, canvasId: "b" });
    expect(canvas).toEqual({ id: "b", name: "B" });
    expect(createDeleteConfirmModal(canvas)).toEqual({
      visible: true,
      canvas: { id: "b", name: "B" },
      confirmName: "",
    });
    expect(resolveCanvasForDelete({ canvases, canvasId: "x" })).toBeNull();
  });

  it("requires exact name match to allow delete confirmation", () => {
    expect(canConfirmCanvasDelete({ canvas: { name: "Plot 01" }, confirmName: "Plot 01" })).toBe(
      true
    );
    expect(canConfirmCanvasDelete({ canvas: { name: "Plot 01" }, confirmName: "plot 01" })).toBe(
      false
    );
    expect(canConfirmCanvasDelete({ canvas: null, confirmName: "Plot 01" })).toBe(false);
  });

  it("formats canvas size in KB and MB", () => {
    expect(formatCanvasSize(1024)).toBe("1.00 KB");
    expect(formatCanvasSize(1024 * 1024 * 2)).toBe("2.00 MB");
  });

  it("normalizes settings canvas with createdAt fallback", () => {
    const normalized = normalizeCanvasForSettings({
      loadedCanvas: { id: "canvas-1", updatedAt: "2026-02-19T12:00:00.000Z" },
      fallbackCanvas: {
        id: "canvas-1",
        createdAt: "2026-02-18T10:00:00.000Z",
        updatedAt: "2026-02-19T12:00:00.000Z",
      },
      nowIso: "2026-02-19T12:30:00.000Z",
    });

    expect(normalized).toEqual({
      id: "canvas-1",
      updatedAt: "2026-02-19T12:00:00.000Z",
      createdAt: "2026-02-18T10:00:00.000Z",
    });
  });

  it("builds updated payloads for rename/tag/settings", () => {
    const base = { id: "canvas-1", name: "Old", tags: [], cover: "" };
    expect(
      buildRenamedCanvas({
        canvas: base,
        newName: "  New Name  ",
        nowIso: "2026-02-19T13:00:00.000Z",
      })
    ).toEqual({
      id: "canvas-1",
      name: "New Name",
      tags: [],
      cover: "",
      updatedAt: "2026-02-19T13:00:00.000Z",
    });
    expect(
      buildTaggedCanvas({
        canvas: base,
        tags: ["tag-1"],
        nowIso: "2026-02-19T13:00:00.000Z",
      })
    ).toEqual({
      id: "canvas-1",
      name: "Old",
      tags: ["tag-1"],
      cover: "",
      updatedAt: "2026-02-19T13:00:00.000Z",
    });
    expect(
      buildSettingsUpdatedCanvas({
        canvas: base,
        tempCover: "data:image/png;base64,abc",
        nowIso: "2026-02-19T13:00:00.000Z",
      })
    ).toEqual({
      id: "canvas-1",
      name: "Old",
      tags: [],
      cover: "data:image/png;base64,abc",
      updatedAt: "2026-02-19T13:00:00.000Z",
    });
  });

  it("builds settings modal payload with computed size", () => {
    const modal = buildSettingsModalState({
      id: "canvas-1",
      name: "Plot",
      nodes: [],
      edges: [],
      cover: "cover-url",
    });

    expect(modal.visible).toBe(true);
    expect(modal.canvas?.id).toBe("canvas-1");
    expect(modal.tempCover).toBe("cover-url");
    expect(modal.coverFile).toBeNull();
    expect(typeof modal.size).toBe("string");
  });
});
