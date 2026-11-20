import { describe, expect, it, vi } from "vitest";
import {
  buildCanvasSavePayload,
  createCanvasSaveFingerprint,
} from "./canvasPersistenceUtils";

describe("canvasPersistenceUtils", () => {
  it("builds a normalized canvas save payload from flow state", () => {
    const reactFlowInstance = {
      getViewport: vi.fn().mockReturnValue({ x: 12, y: 24, zoom: 0.8 }),
    };

    const payload = buildCanvasSavePayload({
      canvasId: "canvas-1",
      canvasName: "Plot Net",
      projectId: "doc-1",
      nodes: [{ id: "node-1", type: "textNode", position: { x: 0, y: 0 } }],
      edges: [{ id: "edge-1", source: "node-1", target: "node-2" }],
      reactFlowInstance,
    });

    expect(payload).toMatchObject({
      id: "canvas-1",
      name: "Plot Net",
      projectId: "doc-1",
      viewport: { x: 12, y: 24, zoom: 0.8 },
    });
    expect(payload?.nodes[0]).toHaveProperty("data");
    expect(payload?.updatedAt).toBeTruthy();
  });

  it("creates identical fingerprints for equivalent save payloads", () => {
    const basePayload = {
      id: "canvas-1",
      name: "Plot Net",
      projectId: "doc-1",
      nodes: [{ id: "node-1", data: {}, position: { x: 0, y: 0 } }],
      edges: [{ id: "edge-1", source: "node-1", target: "node-2" }],
      viewport: { x: 12, y: 24, zoom: 0.8 },
      updatedAt: "2026-03-22T00:00:00.000Z",
    };

    const sameButRestamped = {
      ...basePayload,
      updatedAt: "2026-03-22T00:10:00.000Z",
    };
    const changedPayload = {
      ...basePayload,
      viewport: { x: 18, y: 24, zoom: 0.8 },
    };

    expect(createCanvasSaveFingerprint(basePayload)).toBe(
      createCanvasSaveFingerprint(sameButRestamped)
    );
    expect(createCanvasSaveFingerprint(basePayload)).not.toBe(
      createCanvasSaveFingerprint(changedPayload)
    );
  });
});
