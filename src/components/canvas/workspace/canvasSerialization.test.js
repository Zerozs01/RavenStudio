import { describe, expect, it } from "vitest";
import {
  CURRENT_SCHEMA_VERSION,
  createCanvasNodeId,
  createDefaultPage,
  migrateCanvasToV2,
  sanitizeCanvasNode,
} from "./canvasSerialization";

describe("canvasSerialization Schema v2 & Migration", () => {
  it("migrates legacy v1 flat canvas data to Schema v2 with pages[]", () => {
    const legacyCanvas = {
      id: "canvas_legacy_101",
      name: "Kingdom Chronicles",
      projectId: "proj_99",
      nodes: [
        {
          id: "node_char_1",
          type: "characterNode",
          position: { x: 100, y: 150 },
          data: { label: "Lord Raven", updateNodeData: () => {} },
        },
      ],
      edges: [
        {
          id: "edge_1",
          source: "node_char_1",
          target: "node_char_2",
        },
      ],
      viewport: { x: 50, y: 80, zoom: 0.9 },
      meta: { strokes: [{ id: "stroke_1", points: [] }] },
    };

    const migrated = migrateCanvasToV2(legacyCanvas);

    expect(migrated).toBeTruthy();
    expect(migrated.version).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.activePageId).toBe("page_main");
    expect(migrated.pages).toHaveLength(1);

    const firstPage = migrated.pages[0];
    expect(firstPage.id).toBe("page_main");
    expect(firstPage.viewport).toEqual({ x: 50, y: 80, zoom: 0.9 });
    expect(firstPage.nodes).toHaveLength(1);
    expect(firstPage.nodes[0].id).toBe("node_char_1");
    expect(firstPage.nodes[0].data.label).toBe("Lord Raven");
    expect(firstPage.nodes[0].data.updateNodeData).toBeUndefined(); // non-serializable stripped
    expect(firstPage.nodes[0].zIndex).toBe(1);
    expect(firstPage.nodes[0].parentId).toBeNull();
    expect(firstPage.edges).toHaveLength(1);
  });

  it("preserves existing Schema v2 structure without overwriting", () => {
    const v2Canvas = {
      version: CURRENT_SCHEMA_VERSION,
      id: "canvas_v2_101",
      name: "Multi-Page Epic",
      projectId: "proj_99",
      activePageId: "page_02",
      pages: [
        createDefaultPage("page_01", "Page 1: Map"),
        createDefaultPage("page_02", "Page 2: Factions"),
      ],
    };

    const migrated = migrateCanvasToV2(v2Canvas);
    expect(migrated.version).toBe(CURRENT_SCHEMA_VERSION);
    expect(migrated.activePageId).toBe("page_02");
    expect(migrated.pages).toHaveLength(2);
    expect(migrated.pages[1].name).toBe("Page 2: Factions");
  });

  it("correctly sanitizes and enforces hierarchy properties on nodes", () => {
    const rawNode = {
      id: "node_child_1",
      type: "characterNode",
      parentId: "frame_factions",
      zIndex: 15,
      locked: true,
      visible: true,
      data: {
        label: "Assassin",
        onOpenProfile: () => {},
      },
    };

    const sanitized = sanitizeCanvasNode(rawNode);
    expect(sanitized.parentId).toBe("frame_factions");
    expect(sanitized.zIndex).toBe(15);
    expect(sanitized.locked).toBe(true);
    expect(sanitized.visible).toBe(true);
    expect(sanitized.data.onOpenProfile).toBeUndefined();
  });
});
