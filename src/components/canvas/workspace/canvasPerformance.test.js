import { describe, expect, it } from "vitest";
import {
  buildRelationshipTopologyKey,
  computeRelationshipChanges,
} from "./useCanvasRelationshipSync";
import {
  buildHistorySignature,
  hasDraggingNode,
} from "./useCanvasHistory";
import {
  shouldAcceptStrokePoint,
  simplifyStrokePoints,
  buildSmoothStrokePath,
} from "./strokeGeometry";
import { normalizeAngle, snapAngle } from "../CanvasNodeRotation";
import { reorderCanvasLayers, resolveFrameAutoReparent } from "./canvasLayerOrder";
import { syncNodesVisibility } from "./canvasSerialization";
import { WRITER_FONTS, resolveCanvasFontSizePx } from "../../../constants/writerFonts";
import { CANVAS_TOOLS, SHAPE_MENU_ITEMS } from "./CanvasBottomDock";
import { computeLineBoxGeometry } from "./CanvasShapeDragOverlay";
import { syncCanvasNodes } from "./useCanvasNodeSync";

describe("Canvas high-FPS optimization guards", () => {
  describe("useCanvasRelationshipSync topology key & Map diffing", () => {
    it("produces identical topology key when nodes move or selection changes", () => {
      const baseNodes = [
        { id: "n1", type: "characterNode", position: { x: 10, y: 20 }, selected: false, dragging: false, data: { refId: "c1" } },
        { id: "n2", type: "characterNode", position: { x: 200, y: 100 }, selected: false, dragging: false, data: { refId: "c2" } },
        { id: "n3", type: "textNode", position: { x: 50, y: 50 }, data: { text: "Note" } },
      ];
      const movedNodes = [
        { ...baseNodes[0], position: { x: 999, y: 888 }, selected: true, dragging: true },
        baseNodes[1],
        { ...baseNodes[2], position: { x: 400, y: 300 } },
      ];
      const edges = [
        { id: "e1", source: "n1", target: "n2", label: "Rivals", data: { colorKey: "red" } },
      ];

      expect(buildRelationshipTopologyKey(baseNodes, edges)).toBe(
        buildRelationshipTopologyKey(movedNodes, edges)
      );
    });

    it("detects relationship changes in O(N+E) accurately", () => {
      const characters = [
        { id: "c1", name: "Aria", relationships: "[]" },
        { id: "c2", name: "Kael", relationships: "[]" },
      ];
      const nodes = [
        { id: "n1", type: "characterNode", data: { refId: "c1" } },
        { id: "n2", type: "characterNode", data: { refId: "c2" } },
      ];
      const edges = [
        { id: "e1", source: "n1", target: "n2", label: "Allies", data: { colorKey: "teal", relationshipNote: "Act 1" } },
      ];

      const changes = computeRelationshipChanges(nodes, edges, characters);
      expect(changes).toHaveLength(2);
      expect(changes[0].newRelationships).toEqual([
        { target: "Kael", type: "Allies", note: "Act 1", color: "teal" },
      ]);
      expect(changes[1].newRelationships).toEqual([
        { target: "Aria", type: "Allies", note: "Act 1", color: "teal" },
      ]);
    });
  });

  describe("useCanvasHistory drag & selection filtering", () => {
    it("detects actively dragging nodes", () => {
      expect(hasDraggingNode([{ id: "a", dragging: false }, { id: "b", dragging: true }])).toBe(true);
      expect(hasDraggingNode([{ id: "a", dragging: false }])).toBe(false);
    });

    it("ignores selection toggles in history signature but captures position/data mutations", () => {
      const nodesA = [{ id: "n1", type: "textNode", position: { x: 100, y: 200 }, selected: false, data: { text: "Hi" } }];
      const nodesSelected = [{ ...nodesA[0], selected: true }];
      const nodesMoved = [{ ...nodesA[0], position: { x: 150, y: 200 } }];

      expect(buildHistorySignature(nodesA, [])).toBe(buildHistorySignature(nodesSelected, []));
      expect(buildHistorySignature(nodesA, [])).not.toBe(buildHistorySignature(nodesMoved, []));
    });

    it("captures Frame sharpLevel changes in history signature", () => {
      const frame1 = [{ id: "f1", type: "frameNode", position: { x: 0, y: 0 }, data: { label: "Act", sharpLevel: 1 } }];
      const frame3 = [{ ...frame1[0], data: { label: "Act", sharpLevel: 3 } }];

      expect(buildHistorySignature(frame1, [])).not.toBe(buildHistorySignature(frame3, []));
    });
  });

  describe("strokeGeometry high-polling-rate filtering & simplification", () => {
    it("rejects sub-threshold micro-jitter points", () => {
      expect(shouldAcceptStrokePoint({ x: 10, y: 10 }, { x: 11, y: 11 }, 4)).toBe(false);
      expect(shouldAcceptStrokePoint({ x: 10, y: 10 }, { x: 13, y: 10 }, 4)).toBe(true);
    });

    it("simplifies collinear 1000Hz stroke samples drastically while preserving endpoints", () => {
      const denseLine = Array.from({ length: 100 }, (_, i) => ({ x: i * 2, y: i * 1 }));
      const simplified = simplifyStrokePoints(denseLine, 1.25);

      expect(simplified.length).toBeLessThan(10);
      expect(simplified[0]).toEqual({ x: 0, y: 0 });
      expect(simplified[simplified.length - 1]).toEqual({ x: 198, y: 99 });
    });

    it("builds valid rounded SVG paths", () => {
      const d = buildSmoothStrokePath([
        { x: 0.123, y: 0.456 },
        { x: 10.789, y: 20.111 },
        { x: 30.222, y: 40.888 },
      ]);
      expect(d).toBe("M 0.1 0.5 Q 10.8 20.1, 30.2 40.9");
    });
  });

  describe("CanvasNodeRotation angle helpers", () => {
    it("normalizes and snaps angles cleanly", () => {
      expect(normalizeAngle(185)).toBe(-175);
      expect(snapAngle(89, false)).toBe(90);
      expect(snapAngle(23, true)).toBe(30);
    });
  });

  describe("canvasLayerOrder drag-to-reorder & reparenting", () => {
    it("reorders top-level layers and reassigns front-to-back zIndex strictly", () => {
      const nodes = [
        { id: "bottom", type: "textNode", position: { x: 0, y: 0 }, zIndex: 1 },
        { id: "middle", type: "textNode", position: { x: 20, y: 20 }, zIndex: 2 },
        { id: "top", type: "textNode", position: { x: 40, y: 40 }, zIndex: 3 },
      ];

      // Drag bottom above top (dropPosition = 'before')
      const reordered = reorderCanvasLayers(nodes, "bottom", "top", "before");
      const byId = Object.fromEntries(reordered.map((n) => [n.id, n]));

      expect(byId.bottom.zIndex).toBeGreaterThan(byId.top.zIndex);
      expect(byId.top.zIndex).toBeGreaterThan(byId.middle.zIndex);
    });

    it("reparents node inside a frame, converts coordinates, and places parent before child", () => {
      const nodes = [
        { id: "frame1", type: "frameNode", position: { x: 100, y: 200 }, zIndex: 1 },
        { id: "card1", type: "textNode", position: { x: 150, y: 260 }, zIndex: 5 },
      ];

      const nested = reorderCanvasLayers(nodes, "card1", "frame1", "inside");
      const frameIdx = nested.findIndex((n) => n.id === "frame1");
      const cardIdx = nested.findIndex((n) => n.id === "card1");
      const card = nested[cardIdx];

      expect(frameIdx).toBeLessThan(cardIdx);
      expect(card.parentId).toBe("frame1");
      expect(card.position).toEqual({ x: 50, y: 60 });
      expect(card.zIndex).toBeGreaterThan(nested[frameIdx].zIndex);

      // Drag child back out above frame1 -> restores absolute position and clears parentId
      const unnested = reorderCanvasLayers(nested, "card1", "frame1", "before");
      const restoredCard = unnested.find((n) => n.id === "card1");
      expect(restoredCard.parentId).toBeUndefined();
      expect(restoredCard.position).toEqual({ x: 150, y: 260 });
    });

    it("guards against dropping a frame into its own descendant", () => {
      const nodes = [
        { id: "frame1", type: "frameNode", position: { x: 0, y: 0 }, zIndex: 1 },
        { id: "child1", type: "textNode", parentId: "frame1", position: { x: 10, y: 10 }, zIndex: 2 },
      ];
      expect(reorderCanvasLayers(nodes, "frame1", "child1", "before")).toBe(nodes);
    });

    it("auto-groups element dropped inside Frame and auto-ungroups when dragged outside", () => {
      const nodes = [
        { id: "card1", type: "textNode", position: { x: 200, y: 200 }, width: 100, height: 80, zIndex: 5 },
        { id: "frame1", type: "frameNode", position: { x: 100, y: 100 }, zIndex: 1, data: { width: 400, height: 300 } },
      ];

      // Drop inside frame1 -> sets parentId, converts to relative coords, places frame before child, raises zIndex
      const grouped = resolveFrameAutoReparent(nodes, [nodes[0]]);
      const frameIdx = grouped.findIndex((n) => n.id === "frame1");
      const groupedCard = grouped.find((n) => n.id === "card1");
      const cardIdx = grouped.findIndex((n) => n.id === "card1");

      expect(groupedCard.parentId).toBe("frame1");
      expect(groupedCard.position).toEqual({ x: 100, y: 100 });
      expect(frameIdx).toBeLessThan(cardIdx);
      expect(groupedCard.zIndex).toBeGreaterThan(grouped[frameIdx].zIndex);

      // Drag card outside frame1 bounds -> clears parentId and restores absolute coordinates
      const draggedOut = { ...groupedCard, position: { x: 600, y: 600 } };
      const ungrouped = resolveFrameAutoReparent(grouped, [draggedOut]);
      const ungroupedCard = ungrouped.find((n) => n.id === "card1");

      expect(ungroupedCard.parentId).toBeUndefined();
      expect(ungroupedCard.position).toEqual({ x: 700, y: 700 });
    });

    it("keeps explicit Ctrl+G group children and co-dragged frame+child intact", () => {
      const nodes = [
        { id: "group1", type: "frameNode", position: { x: 100, y: 100 }, zIndex: 1, data: { isGroup: true, width: 300, height: 300 } },
        { id: "gChild", type: "textNode", parentId: "group1", position: { x: 500, y: 500 }, width: 100, height: 80, zIndex: 2 },
        { id: "frame1", type: "frameNode", position: { x: 100, y: 100 }, zIndex: 1, data: { width: 400, height: 300 } },
        { id: "fChild", type: "textNode", parentId: "frame1", position: { x: 50, y: 50 }, width: 100, height: 80, zIndex: 2 },
      ];

      // Explicit group child dragged outside does not auto-ungroup
      expect(resolveFrameAutoReparent(nodes, [nodes[1]])).toBe(nodes);
      // Co-dragging parent frame + child does not ungroup child
      expect(resolveFrameAutoReparent(nodes, [nodes[2], nodes[3]])).toBe(nodes);
    });

    it("auto-moves an entire Ctrl+G group in/out of a Frame and bumps descendant zIndex", () => {
      const nodes = [
        { id: "frame1", type: "frameNode", position: { x: 100, y: 100 }, zIndex: 5, data: { width: 500, height: 400 } },
        { id: "group1", type: "frameNode", position: { x: 200, y: 200 }, zIndex: 0, data: { isGroup: true, width: 200, height: 160 } },
        { id: "gChild", type: "textNode", parentId: "group1", position: { x: 20, y: 20 }, width: 100, height: 80, zIndex: 1 },
      ];

      // Drag group1 into frame1 -> group1 moves inside frame1 and gChild zIndex stays above group1
      const movedIn = resolveFrameAutoReparent(nodes, [nodes[1]]);
      const movedGroup = movedIn.find((n) => n.id === "group1");
      const movedChild = movedIn.find((n) => n.id === "gChild");

      expect(movedGroup.parentId).toBe("frame1");
      expect(movedGroup.position).toEqual({ x: 100, y: 100 });
      expect(movedGroup.zIndex).toBeGreaterThan(5);
      expect(movedChild.parentId).toBe("group1");
      expect(movedChild.zIndex).toBeGreaterThan(movedGroup.zIndex);

      // Drag group1 back outside frame1 -> ungroups group1 from frame1 while keeping gChild inside group1
      const draggedGroupOut = { ...movedGroup, position: { x: 800, y: 800 } };
      const movedOut = resolveFrameAutoReparent(movedIn, [draggedGroupOut]);
      const outGroup = movedOut.find((n) => n.id === "group1");
      const outChild = movedOut.find((n) => n.id === "gChild");

      expect(outGroup.parentId).toBeUndefined();
      expect(outGroup.position).toEqual({ x: 900, y: 900 });
      expect(outChild.parentId).toBe("group1");
    });

    it("syncs ReactFlow hidden state from node and ancestor visibility", () => {
      const nodes = [
        { id: "frame1", type: "frameNode", visible: false, data: {} },
        { id: "childVisible", type: "textNode", parentId: "frame1", visible: true, data: {} },
        { id: "childHidden", type: "textNode", parentId: "frame1", visible: false, data: {} },
      ];

      const synced = syncNodesVisibility(nodes);
      expect(synced.every((n) => n.hidden === true)).toBe(true);

      const unhidden = syncNodesVisibility([{ ...synced[0], visible: true }, synced[1], synced[2]]);
      expect(unhidden.find((n) => n.id === "frame1").hidden).toBe(false);
      expect(unhidden.find((n) => n.id === "childVisible").hidden).toBe(false);
      expect(unhidden.find((n) => n.id === "childHidden").hidden).toBe(true);
    });

    it("hides descendants when parent Frame is collapsed while keeping the Frame visible", () => {
      const nodes = [
        { id: "frame1", type: "frameNode", visible: true, data: { collapsed: true } },
        { id: "child1", type: "sceneNode", parentId: "frame1", visible: true, data: {} },
      ];

      const collapsed = syncNodesVisibility(nodes);
      expect(Boolean(collapsed.find((n) => n.id === "frame1").hidden)).toBe(false);
      expect(collapsed.find((n) => n.id === "child1").hidden).toBe(true);

      const expanded = syncNodesVisibility([{ ...collapsed[0], data: { collapsed: false } }, collapsed[1]]);
      expect(expanded.find((n) => n.id === "child1").hidden).toBe(false);
    });
  });

  describe("shared Writer fonts & canvas font size resolution", () => {
    it("exposes Writer Page fonts including Sarabun, Kanit, Mitr, Supermarket, Mahaniyom", () => {
      const names = WRITER_FONTS.map((f) => f.name);
      expect(names).toEqual(["Default", "Sarabun", "Kanit", "Mitr", "Supermarket", "Mahaniyom"]);
    });

    it("resolves numeric fontSizePx and falls back cleanly for legacy Tailwind fontSize classes", () => {
      expect(resolveCanvasFontSizePx({ fontSizePx: 24 })).toBe(24);
      expect(resolveCanvasFontSizePx({ fontSize: "text-xl" })).toBe(20);
      expect(resolveCanvasFontSizePx({}, 18)).toBe(18);
    });
  });

  describe("Figma-style Shape menu, Connector removal, and Group drag lock", () => {
    it("removes Connector (pen) from CANVAS_TOOLS and includes Rectangle-default Shape picker with Line & Ellipse", () => {
      expect(CANVAS_TOOLS.some((t) => t.id === "pen")).toBe(false);
      expect(CANVAS_TOOLS.some((t) => t.isShapePicker)).toBe(true);
      expect(SHAPE_MENU_ITEMS[0].id).toBe("shape_rect");
      expect(SHAPE_MENU_ITEMS.map((s) => s.id)).toContain("shape_line");
      expect(SHAPE_MENU_ITEMS.map((s) => s.id)).toContain("shape_arrow");
      expect(SHAPE_MENU_ITEMS.map((s) => s.id)).toContain("shape_circle");
    });

    it("computes directional line geometry accurately for horizontal and diagonal drags", () => {
      const geom = computeLineBoxGeometry({ x: 100, y: 200 }, { x: 300, y: 100 });
      expect(geom.width).toBe(200);
      expect(geom.height).toBe(100);
      // Bottom-left to top-right diagonal
      expect(geom.linePoints.x1).toBeLessThan(10);
      expect(geom.linePoints.y1).toBeGreaterThan(90);
      expect(geom.linePoints.x2).toBeGreaterThan(90);
      expect(geom.linePoints.y2).toBeLessThan(10);
    });

    it("locks unselected Group nodes from canvas drag/selection unless selected via sidebar", () => {
      const nodes = [
        {
          id: "group_1",
          type: "frameNode",
          selected: false,
          draggable: true,
          selectable: true,
          data: { isGroup: true, label: "Group 1" },
        },
        {
          id: "frame_1",
          type: "frameNode",
          selected: false,
          draggable: true,
          selectable: true,
          data: { isGroup: false, label: "Frame 1" },
        },
      ];

      const synced = syncCanvasNodes({
        nodes,
        characterMap: new Map(),
        placeMap: new Map(),
        sceneMap: new Map(),
        updateNodeData: () => {},
        onOpenProfile: () => {},
        onNavigateToScene: () => {},
        onOpenScenePicker: () => {},
      });

      const group = synced.find((n) => n.id === "group_1");
      const frame = synced.find((n) => n.id === "frame_1");
      expect(group.draggable).toBe(false);
      expect(group.selectable).toBe(false);
      expect(frame.draggable).toBe(true);
      expect(frame.selectable).toBe(true);
    });
  });
});
