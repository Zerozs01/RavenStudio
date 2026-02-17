import { describe, expect, it } from "vitest";
import {
  createCanvasBenchmarkFixture,
  DEFAULT_CANVAS_BENCHMARK_SCENARIO,
} from "./canvasBenchmarkScenario";

describe("canvasBenchmarkScenario", () => {
  it("creates deterministic graph with default benchmark counts", () => {
    const fixture = createCanvasBenchmarkFixture();

    expect(fixture.nodes).toHaveLength(DEFAULT_CANVAS_BENCHMARK_SCENARIO.nodeCount);
    expect(fixture.edges).toHaveLength(DEFAULT_CANVAS_BENCHMARK_SCENARIO.edgeCount);
    expect(fixture.viewport).toEqual({ x: 0, y: 0, zoom: 0.7 });
    expect(fixture.meta.kind).toBe("canvas_benchmark");
  });

  it("ensures all edges point to existing nodes without self-loop", () => {
    const fixture = createCanvasBenchmarkFixture({
      nodeCount: 80,
      edgeCount: 140,
      columns: 10,
      xSpacing: 240,
      ySpacing: 180,
    });
    const nodeIdSet = new Set(fixture.nodes.map((node) => node.id));

    fixture.edges.forEach((edge) => {
      expect(nodeIdSet.has(edge.source)).toBe(true);
      expect(nodeIdSet.has(edge.target)).toBe(true);
      expect(edge.source).not.toBe(edge.target);
    });
  });

  it("normalizes invalid scenario values to safe minimums", () => {
    const fixture = createCanvasBenchmarkFixture({
      nodeCount: 0,
      edgeCount: 0,
      columns: 0,
      xSpacing: 0,
      ySpacing: 0,
    });

    expect(fixture.nodes.length).toBeGreaterThanOrEqual(4);
    expect(fixture.edges.length).toBeGreaterThanOrEqual(fixture.nodes.length - 1);
    expect(fixture.meta.columns).toBeGreaterThanOrEqual(4);
  });
});
