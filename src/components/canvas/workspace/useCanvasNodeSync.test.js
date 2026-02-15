import { describe, expect, it, vi } from "vitest";
import { buildSceneMap, syncCanvasNodes } from "./useCanvasNodeSync";

describe("useCanvasNodeSync helpers", () => {
  it("returns original nodes reference when nothing changed", () => {
    const updateNodeData = vi.fn();
    const onOpenProfile = vi.fn();
    const onNavigateToScene = vi.fn();
    const onOpenScenePicker = vi.fn();

    const nodes = [
      {
        id: "node-1",
        type: "characterNode",
        data: {
          refId: "char-1",
          label: "Crow",
          avatar: "crow.png",
          role: "Lead",
          isOrphan: false,
          updateNodeData,
          onOpenProfile,
        },
      },
      {
        id: "node-2",
        type: "sceneNode",
        data: {
          refId: "scene-1",
          title: "Opening",
          status: "draft",
          isOrphan: false,
          updateNodeData,
          onNavigateToScene,
          onOpenScenePicker,
        },
      },
    ];

    const sceneMap = buildSceneMap([
      {
        projectTitle: "Project",
        chapters: [{ scenes: [{ id: "scene-1", title: "Opening", status: "draft" }] }],
      },
    ]);

    const synced = syncCanvasNodes({
      nodes,
      characterMap: new Map([
        ["char-1", { id: "char-1", name: "Crow", avatar: "crow.png", role: "Lead" }],
      ]),
      placeMap: new Map(),
      sceneMap,
      updateNodeData,
      onOpenProfile,
      onNavigateToScene,
      onOpenScenePicker,
    });

    expect(synced).toBe(nodes);
    expect(synced[0]).toBe(nodes[0]);
    expect(synced[1]).toBe(nodes[1]);
  });

  it("marks orphan labels once and avoids duplicate deleted suffix", () => {
    const updateNodeData = vi.fn();
    const onOpenProfile = vi.fn();

    const initialNodes = [
      {
        id: "node-1",
        type: "characterNode",
        data: {
          refId: "missing-character",
          label: "Boss",
        },
      },
    ];

    const firstPass = syncCanvasNodes({
      nodes: initialNodes,
      characterMap: new Map(),
      placeMap: new Map(),
      sceneMap: new Map(),
      updateNodeData,
      onOpenProfile,
      onNavigateToScene: vi.fn(),
      onOpenScenePicker: vi.fn(),
    });

    expect(firstPass).not.toBe(initialNodes);
    expect(firstPass[0].data.label).toBe("Boss (Deleted)");
    expect(firstPass[0].data.isOrphan).toBe(true);
    expect(firstPass[0].data.status).toBe("unknown");

    const secondPass = syncCanvasNodes({
      nodes: firstPass,
      characterMap: new Map(),
      placeMap: new Map(),
      sceneMap: new Map(),
      updateNodeData,
      onOpenProfile,
      onNavigateToScene: vi.fn(),
      onOpenScenePicker: vi.fn(),
    });

    expect(secondPass[0].data.label).toBe("Boss (Deleted)");
  });

  it("updates scene node with live scene metadata and stable handlers", () => {
    const updateNodeData = vi.fn();
    const onNavigateToScene = vi.fn();
    const onOpenScenePicker = vi.fn();

    const nodes = [
      {
        id: "node-1",
        type: "sceneNode",
        data: {
          refId: "scene-42",
          title: "Old title",
          status: "todo",
        },
      },
    ];

    const sceneMap = buildSceneMap([
      {
        projectTitle: "Project",
        chapters: [{ scenes: [{ id: "scene-42", title: "New title", status: "in_progress" }] }],
      },
    ]);

    const synced = syncCanvasNodes({
      nodes,
      characterMap: new Map(),
      placeMap: new Map(),
      sceneMap,
      updateNodeData,
      onOpenProfile: vi.fn(),
      onNavigateToScene,
      onOpenScenePicker,
    });

    expect(synced).not.toBe(nodes);
    expect(synced[0].data.title).toBe("New title");
    expect(synced[0].data.status).toBe("in_progress");
    expect(synced[0].data.isOrphan).toBe(false);
    expect(synced[0].data.onNavigateToScene).toBe(onNavigateToScene);
    expect(synced[0].data.onOpenScenePicker).toBe(onOpenScenePicker);
  });
});

