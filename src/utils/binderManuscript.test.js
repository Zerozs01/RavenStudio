import { describe, expect, it } from "vitest";
import { moveSceneInManuscript } from "./binderManuscript";

describe("binderManuscript", () => {
  it("treats dragging a scene back into the same chapter slot as a true no-op", () => {
    const manuscript = [
      {
        id: "chapter-a",
        title: "A",
        scenes: [{ id: "scene-1", title: "Scene 1" }],
      },
    ];

    const result = moveSceneInManuscript(manuscript, {
      fromChapterIdx: 0,
      fromSceneIdx: 0,
      toChapterIdx: 0,
      toSceneIdx: 1,
    });

    expect(result.changed).toBe(false);
    expect(result.manuscript).toEqual(manuscript);
    expect(result.manuscript[0].scenes).toHaveLength(1);
    expect(result.manuscript[0].scenes[0].id).toBe("scene-1");
  });

  it("reorders scenes inside the same chapter when the target is different", () => {
    const manuscript = [
      {
        id: "chapter-a",
        title: "A",
        scenes: [
          { id: "scene-1", title: "Scene 1" },
          { id: "scene-2", title: "Scene 2" },
          { id: "scene-3", title: "Scene 3" },
        ],
      },
    ];

    const result = moveSceneInManuscript(manuscript, {
      fromChapterIdx: 0,
      fromSceneIdx: 0,
      toChapterIdx: 0,
      toSceneIdx: 3,
    });

    expect(result.changed).toBe(true);
    expect(result.manuscript[0].scenes.map((scene) => scene.id)).toEqual([
      "scene-2",
      "scene-3",
      "scene-1",
    ]);
    expect(manuscript[0].scenes.map((scene) => scene.id)).toEqual([
      "scene-1",
      "scene-2",
      "scene-3",
    ]);
  });

  it("moves scenes across chapters immutably", () => {
    const manuscript = [
      {
        id: "chapter-a",
        title: "A",
        scenes: [{ id: "scene-1", title: "Scene 1" }],
      },
      {
        id: "chapter-b",
        title: "B",
        scenes: [{ id: "scene-2", title: "Scene 2" }],
      },
    ];

    const result = moveSceneInManuscript(manuscript, {
      fromChapterIdx: 0,
      fromSceneIdx: 0,
      toChapterIdx: 1,
      toSceneIdx: 1,
    });

    expect(result.changed).toBe(true);
    expect(result.manuscript[0].scenes).toEqual([]);
    expect(result.manuscript[1].scenes.map((scene) => scene.id)).toEqual([
      "scene-2",
      "scene-1",
    ]);
    expect(manuscript[0].scenes.map((scene) => scene.id)).toEqual(["scene-1"]);
  });
});
