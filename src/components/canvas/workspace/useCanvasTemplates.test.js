import { describe, it, expect, vi } from "vitest";
import { BUILTIN_TEMPLATES } from "./useCanvasTemplates";

describe("useCanvasTemplates", () => {
  it("provides built-in worldbuilding templates with valid structure", () => {
    expect(BUILTIN_TEMPLATES.length).toBeGreaterThanOrEqual(3);

    const threeActTemplate = BUILTIN_TEMPLATES.find((t) => t.id === "builtin_3_act");
    expect(threeActTemplate).toBeDefined();

    const elements = threeActTemplate.createElements({ x: 100, y: 100 });
    expect(elements.nodes.length).toBe(4); // 1 frame + 3 scenes

    const frame = elements.nodes.find((n) => n.type === "frameNode");
    expect(frame).toBeDefined();
    expect(frame.position).toEqual({ x: 100, y: 100 });

    const scenes = elements.nodes.filter((n) => n.type === "sceneNode");
    expect(scenes.length).toBe(3);
    scenes.forEach((scene) => {
      expect(scene.parentId).toBe(frame.id);
      expect(scene.extent).toBe("parent");
    });

    expect(elements.edges.length).toBe(2);
  });

  it("character conflict template creates two characters linked by an edge", () => {
    const conflictTmpl = BUILTIN_TEMPLATES.find((t) => t.id === "builtin_character_matrix");
    expect(conflictTmpl).toBeDefined();

    const elements = conflictTmpl.createElements({ x: 50, y: 50 });
    const chars = elements.nodes.filter((n) => n.type === "characterNode");
    expect(chars.length).toBe(2);
    expect(elements.edges.length).toBe(1);
    expect(elements.edges[0].source).toBe(chars[0].id);
    expect(elements.edges[0].target).toBe(chars[1].id);
  });
});
