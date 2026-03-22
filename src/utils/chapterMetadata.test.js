import { describe, expect, it } from "vitest";
import {
  createDefaultChapterMetadata,
  mergeChapterMetadata,
  normalizeChapterRating,
} from "./chapterMetadata";

describe("chapterMetadata", () => {
  it("creates a default chapter rating", () => {
    expect(createDefaultChapterMetadata()).toEqual({
      chapterRating: 0,
    });
  });

  it("normalizes chapter ratings to the 0-10 range", () => {
    expect(normalizeChapterRating(undefined)).toBe(0);
    expect(normalizeChapterRating(-4)).toBe(0);
    expect(normalizeChapterRating(7.8)).toBe(7);
    expect(normalizeChapterRating(99)).toBe(10);
  });

  it("merges chapter rating updates safely", () => {
    expect(
      mergeChapterMetadata(
        { title: "Architecture", chapterRating: 3 },
        { chapterRating: 9 },
      ),
    ).toEqual({
      title: "Architecture",
      chapterRating: 9,
    });
  });
});
