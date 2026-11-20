import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useResearchFilters } from "./useResearchFilters";

describe("useResearchFilters", () => {
  it("sorts items without throwing when link or malformed items lack a name", () => {
    const currentContent = [
      { id: "1", type: "link", title: "Zebra Reference", url: "https://example.com/z" },
      { id: "2", type: "file", name: "alpha.png" },
      { id: "3", type: "link", url: "https://example.com/middle-page" },
      { id: "4", type: "file" },
      { id: "5", type: "folder", name: "Folder B" },
    ];

    const { result } = renderHook(() =>
      useResearchFilters({ currentContent, dbTags: [] })
    );

    expect(result.current.filteredContent.map((item) => item.id)).toEqual([
      "5",
      "4",
      "2",
      "3",
      "1",
    ]);

    act(() => {
      result.current.setCurrentFilters((prev) => ({
        ...prev,
        sortBy: "name_desc",
      }));
    });

    expect(result.current.filteredContent.map((item) => item.id)).toEqual([
      "5",
      "1",
      "3",
      "2",
      "4",
    ]);
  });

  it("handles fileTypes filter safely when items lack a name", () => {
    const currentContent = [
      { id: "1", type: "link", title: "Article", url: "https://example.com/a" },
      { id: "2", type: "file", name: "reference.png" },
      { id: "3", type: "file", name: "notes.md" },
    ];

    const { result } = renderHook(() =>
      useResearchFilters({ currentContent, dbTags: [] })
    );

    act(() => {
      result.current.setCurrentFilters((prev) => ({
        ...prev,
        fileTypes: ["png"],
      }));
    });

    expect(result.current.filteredContent.map((item) => item.id)).toEqual(["2"]);
  });

  it("filters by included/excluded tags and sorts by newest/oldest", () => {
    const dbTags = [
      { id: "tag-1", title: "Character" },
      { id: "tag-2", title: "Draft" },
    ];
    const currentContent = [
      { id: "1", type: "file", name: "a.png", tags: ["tag-1"], mtime: "2026-01-01T00:00:00Z" },
      { id: "2", type: "file", name: "b.png", tags: ["tag-1", "tag-2"], mtime: "2026-03-01T00:00:00Z" },
      { id: "3", type: "file", name: "c.png", tags: ["tag-1"], mtime: "2026-02-01T00:00:00Z" },
      { id: "4", type: "folder", name: "Folder" },
    ];

    const { result } = renderHook(() =>
      useResearchFilters({ currentContent, dbTags })
    );

    act(() => {
      result.current.setCurrentFilters((prev) => ({
        ...prev,
        includedTags: ["character"],
        excludedTags: ["Draft"],
        sortBy: "newest",
      }));
    });

    expect(result.current.filteredContent.map((item) => item.id)).toEqual([
      "4",
      "3",
      "1",
    ]);
  });
});
