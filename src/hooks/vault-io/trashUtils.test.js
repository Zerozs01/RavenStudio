import { describe, expect, it } from "vitest";
import { restoreTrashItemToManuscript } from "./trashUtils";

describe("restoreTrashItemToManuscript", () => {
  it("inserts a chapter at original index when possible", () => {
    const manuscript = [
      { id: "ch_1", title: "Chapter 1", scenes: [] },
      { id: "ch_2", title: "Chapter 2", scenes: [] },
    ];
    const trashItem = {
      type: "chapter",
      originalIndex: 1,
      data: { id: "ch_restored", title: "Restored", scenes: [] },
    };

    const result = restoreTrashItemToManuscript(manuscript, trashItem);

    expect(result).toHaveLength(3);
    expect(result[1].title).toBe("Restored");
  });

  it("restores a scene into its original chapter by title", () => {
    const manuscript = [{ id: "ch_1", title: "Chapter 1", scenes: [] }];
    const trashItem = {
      type: "scene",
      originalChapterTitle: "Chapter 1",
      data: { id: "sc_1", title: "Scene 1", content: "content" },
    };

    const result = restoreTrashItemToManuscript(manuscript, trashItem);

    expect(result[0].scenes).toHaveLength(1);
    expect(result[0].scenes[0].title).toBe("Scene 1");
  });

  it("creates a recovery chapter when restoring scene into empty manuscript", () => {
    const manuscript = [];
    const trashItem = {
      type: "scene",
      originalChapterTitle: "Missing Chapter",
      data: { id: "sc_1", title: "Recovered Scene", content: "content" },
    };

    const result = restoreTrashItemToManuscript(manuscript, trashItem);

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe("Restored Items");
    expect(result[0].scenes).toHaveLength(1);
    expect(result[0].scenes[0].title).toBe("Recovered Scene");
  });
});
