import { describe, expect, it } from "vitest";
import { applyRenamedTagToList, resolveRenamedTagPayload } from "./tagModalUtils";

describe("tagModalUtils", () => {
  it("resolves renamed payload from db snapshot and trims title", () => {
    const payload = resolveRenamedTagPayload({
      dbTags: [{ id: "tag-1", title: "Old", color: "#ff0000" }],
      updatedTag: { id: "tag-1", title: "  New Name  " },
      nowIso: "2026-02-19T12:00:00.000Z",
    });

    expect(payload).toEqual({
      id: "tag-1",
      title: "New Name",
      color: "#ff0000",
      updatedAt: "2026-02-19T12:00:00.000Z",
    });
  });

  it("applies renamed tag to existing list and appends when missing", () => {
    const updated = applyRenamedTagToList(
      [{ id: "tag-1", title: "Old" }, { id: "tag-2", title: "Two" }],
      { id: "tag-1", title: "New" }
    );
    expect(updated).toEqual([
      { id: "tag-1", title: "New" },
      { id: "tag-2", title: "Two" },
    ]);

    const appended = applyRenamedTagToList([{ id: "tag-2", title: "Two" }], {
      id: "tag-3",
      title: "Three",
    });
    expect(appended).toEqual([
      { id: "tag-2", title: "Two" },
      { id: "tag-3", title: "Three" },
    ]);
  });
});
