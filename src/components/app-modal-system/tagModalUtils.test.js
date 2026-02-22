/** @format */

import { describe, expect, it } from "vitest";
import {
  applyRenamedTagToList,
  resolveRenamedTagPayload,
  isDescendantTag,
  canDropTag,
} from "./tagModalUtils";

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
      [
        { id: "tag-1", title: "Old" },
        { id: "tag-2", title: "Two" },
      ],
      { id: "tag-1", title: "New" },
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

  describe("Cycle Prevention (isDescendantTag & canDropTag)", () => {
    const mockTags = [
      { id: "A", title: "Tag A", parentId: null },
      { id: "B", title: "Tag B", parentId: "A" },
      { id: "C", title: "Tag C", parentId: "B" },
      { id: "D", title: "Tag D", parentId: null },
      { id: "E", title: "Tag E", parentId: "D" },
    ];

    it("correctly identifies descendants", () => {
      expect(isDescendantTag("A", "C", mockTags)).toBe(true); // C -> B -> A
      expect(isDescendantTag("A", "B", mockTags)).toBe(true); // B -> A
      expect(isDescendantTag("B", "C", mockTags)).toBe(true); // C -> B

      expect(isDescendantTag("B", "A", mockTags)).toBe(false); // Parent is not descendant
      expect(isDescendantTag("A", "D", mockTags)).toBe(false); // Different trees
      expect(isDescendantTag("A", "A", mockTags)).toBe(true); // Self is considered descendant to prevent drop
    });

    it("prevents dropping on self or descendants (cycle prevention)", () => {
      // Valid drops
      expect(canDropTag("C", "D", mockTags)).toBe(true); // C can move to D
      expect(canDropTag("A", "D", mockTags)).toBe(true); // A can move to D

      // Invalid drops
      expect(canDropTag("A", "A", mockTags)).toBe(false); // Cannot drop on self
      expect(canDropTag("A", "C", mockTags)).toBe(false); // C is descendant of A (prevents A -> B -> C -> A)
      expect(canDropTag("B", "C", mockTags)).toBe(false); // C is descendant of B
    });

    it("handles corrupted infinite loops safely", () => {
      const corruptedTags = [
        { id: "X", title: "Tag X", parentId: "Z" },
        { id: "Y", title: "Tag Y", parentId: "X" },
        { id: "Z", title: "Tag Z", parentId: "Y" }, // Cycle: Z -> Y -> X -> Z
      ];
      // Should not infinite loop and should return boolean
      expect(isDescendantTag("W", "Z", corruptedTags)).toBe(false);
      expect(isDescendantTag("X", "Z", corruptedTags)).toBe(true);
    });
  });
});
