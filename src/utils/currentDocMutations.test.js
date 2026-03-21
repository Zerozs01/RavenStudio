import { describe, expect, it, vi } from "vitest";

const { saveItemMock } = vi.hoisted(() => ({
  saveItemMock: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock("./storageAdapter", () => ({
  saveItem: saveItemMock,
}));
import {
  buildUpdatedCurrentDoc,
  persistCurrentDocMutation,
  persistCurrentDocPatch,
} from "./currentDocMutations";

describe("currentDocMutations", () => {
  it("builds a touched document with preserved id", () => {
    const currentDoc = {
      id: "doc-1",
      title: "Before",
      updatedAt: "2026-01-01T00:00:00.000Z",
    };

    const updatedDoc = buildUpdatedCurrentDoc(currentDoc, { title: "After" });

    expect(updatedDoc).toEqual(
      expect.objectContaining({
        id: "doc-1",
        title: "After",
      }),
    );
    expect(updatedDoc.updatedAt).not.toBe(currentDoc.updatedAt);
  });

  it("persists structured mutation results and returns metadata", async () => {
    const currentDoc = { id: "doc-1", title: "Before", count: 1 };
    const setCurrentDoc = vi.fn();
    const saveDocument = vi.fn().mockResolvedValue({ success: true });

    const result = await persistCurrentDocMutation({
      currentDoc,
      setCurrentDoc,
      saveDocument,
      mutateDoc: (doc) => ({
        updatedDoc: { ...doc, count: doc.count + 1 },
        meta: { nextCount: doc.count + 1 },
      }),
    });

    expect(result.changed).toBe(true);
    expect(result.meta).toEqual({ nextCount: 2 });
    expect(setCurrentDoc).toHaveBeenCalledWith(
      expect.objectContaining({ id: "doc-1", count: 2 }),
    );
    expect(saveDocument).toHaveBeenCalledWith(
      "documents",
      "doc-1",
      expect.objectContaining({ id: "doc-1", count: 2 }),
    );
  });

  it("skips persistence when mutation explicitly reports no change", async () => {
    const currentDoc = { id: "doc-1", title: "Before" };
    const setCurrentDoc = vi.fn();
    const saveDocument = vi.fn();

    const result = await persistCurrentDocMutation({
      currentDoc,
      setCurrentDoc,
      saveDocument,
      mutateDoc: () => ({ changed: false }),
    });

    expect(result.changed).toBe(false);
    expect(setCurrentDoc).not.toHaveBeenCalled();
    expect(saveDocument).not.toHaveBeenCalled();
  });

  it("persists patch updates through the shorthand helper", async () => {
    const currentDoc = { id: "doc-1", title: "Before", flags: [] };
    const setCurrentDoc = vi.fn();
    const saveDocument = vi.fn().mockResolvedValue({ success: true });

    const updatedDoc = await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc,
      saveDocument,
      patchOrUpdater: (doc) => ({
        ...doc,
        flags: [...doc.flags, "writer"],
      }),
    });

    expect(updatedDoc).toEqual(
      expect.objectContaining({
        id: "doc-1",
        flags: ["writer"],
      }),
    );
    expect(setCurrentDoc).toHaveBeenCalledTimes(1);
    expect(saveDocument).toHaveBeenCalledTimes(1);
  });

  it("falls back to the default saveItem implementation when no custom saver is passed", async () => {
    saveItemMock.mockClear();

    const currentDoc = { id: "doc-1", title: "Before" };
    const setCurrentDoc = vi.fn();

    await persistCurrentDocPatch({
      currentDoc,
      setCurrentDoc,
      patchOrUpdater: { title: "After" },
    });

    expect(saveItemMock).toHaveBeenCalledWith(
      "documents",
      "doc-1",
      expect.objectContaining({ title: "After" }),
    );
  });
});
