import { describe, expect, it, vi } from "vitest";
import {
  DRAG_MULTI_DOC_MIME,
  appendFolderToPath,
  buildDragDocumentIds,
  moveDocumentsToParent,
  parseDraggedDocumentIds,
  toggleSelectionById,
  setActiveDragDocIds,
  clearActiveDragDocIds,
} from "./homeDocumentActions";

describe("homeDocumentActions", () => {
  it("parses multi-document drag payload when available", () => {
    const dataTransfer = {
      getData: vi.fn((mime) =>
        mime === DRAG_MULTI_DOC_MIME ? JSON.stringify(["doc-1", "doc-2"]) : ""
      ),
    };

    expect(parseDraggedDocumentIds(dataTransfer)).toEqual(["doc-1", "doc-2"]);
  });

  it("falls back to single-document payload when multi payload is invalid", () => {
    const dataTransfer = {
      getData: vi.fn((mime) => {
        if (mime === DRAG_MULTI_DOC_MIME) return "{not-json";
        if (mime === "application/raven-doc") return "doc-single";
        return "";
      }),
    };

    expect(parseDraggedDocumentIds(dataTransfer)).toEqual(["doc-single"]);
  });

  it("falls back to text/plain or activeDragDocIds when custom mime types are unavailable", () => {
    const dataTransfer = {
      getData: vi.fn((mime) => {
        if (mime === "text/plain") {
          return JSON.stringify({ type: "raven-doc", ids: ["doc-plain-1"] });
        }
        return "";
      }),
    };

    expect(parseDraggedDocumentIds(dataTransfer)).toEqual(["doc-plain-1"]);

    // Test in-memory fallback
    const emptyDataTransfer = { getData: vi.fn(() => "") };
    setActiveDragDocIds(["doc-active-1", "doc-active-2"]);
    expect(parseDraggedDocumentIds(emptyDataTransfer)).toEqual(["doc-active-1", "doc-active-2"]);
    clearActiveDragDocIds({ immediate: true });
    expect(parseDraggedDocumentIds(emptyDataTransfer)).toEqual([]);
  });

  it("builds unique drag document ids from current selection", () => {
    expect(buildDragDocumentIds({ selection: ["a", "b", "a"], draggedId: "b" })).toEqual([
      "a",
      "b",
    ]);
    expect(buildDragDocumentIds({ selection: ["a", "b"], draggedId: "c" })).toEqual(["c"]);
  });

  it("toggles doc id in selection", () => {
    expect(toggleSelectionById(["a", "b"], "c")).toEqual(["a", "b", "c"]);
    expect(toggleSelectionById(["a", "b"], "a")).toEqual(["b"]);
  });

  it("appends folder to current path", () => {
    expect(
      appendFolderToPath([{ id: "root", title: "Root" }], { id: "folder-1", title: "Chapter 1" })
    ).toEqual([
      { id: "root", title: "Root" },
      { id: "folder-1", title: "Chapter 1" },
    ]);
  });

  it("moves docs to target parent and skips unchanged or excluded ids", async () => {
    const updateDocumentById = vi.fn().mockResolvedValue(undefined);
    const dbDocuments = [
      { id: "doc-1", parentId: "folder-a" },
      { id: "doc-2", parentId: "folder-b" },
      { id: "doc-3", parentId: null },
    ];

    const updatedCount = await moveDocumentsToParent({
      draggedIds: ["doc-1", "doc-2", "doc-2", "missing"],
      targetParentId: "folder-z",
      excludeId: "doc-1",
      dbDocuments,
      updateDocumentById,
      now: () => "2026-02-19T00:00:00.000Z",
    });

    expect(updatedCount).toBe(1);
    expect(updateDocumentById).toHaveBeenCalledTimes(1);
    expect(updateDocumentById).toHaveBeenCalledWith("doc-2", {
      parentId: "folder-z",
      updatedAt: "2026-02-19T00:00:00.000Z",
    });
  });

  it("skips self-drops and descendant drops that would create hidden cycles", async () => {
    const updateDocumentById = vi.fn().mockResolvedValue(undefined);
    const dbDocuments = [
      { id: "folder-a", type: "folder", parentId: null },
      { id: "folder-b", type: "folder", parentId: "folder-a" },
      { id: "folder-c", type: "folder", parentId: "folder-b" },
      { id: "doc-1", type: "document", parentId: "folder-a" },
    ];

    const updatedCount = await moveDocumentsToParent({
      draggedIds: ["folder-a", "doc-1"],
      targetParentId: "folder-c",
      dbDocuments,
      updateDocumentById,
      now: () => "2026-03-22T00:00:00.000Z",
    });

    expect(updatedCount).toBe(1);
    expect(updateDocumentById).toHaveBeenCalledTimes(1);
    expect(updateDocumentById).toHaveBeenCalledWith("doc-1", {
      parentId: "folder-c",
      updatedAt: "2026-03-22T00:00:00.000Z",
    });
  });

  it("treats dropping into the same parent as a no-op", async () => {
    const updateDocumentById = vi.fn().mockResolvedValue(undefined);

    const updatedCount = await moveDocumentsToParent({
      draggedIds: ["doc-1"],
      targetParentId: "folder-a",
      dbDocuments: [{ id: "doc-1", parentId: "folder-a" }],
      updateDocumentById,
    });

    expect(updatedCount).toBe(0);
    expect(updateDocumentById).not.toHaveBeenCalled();
  });
});
