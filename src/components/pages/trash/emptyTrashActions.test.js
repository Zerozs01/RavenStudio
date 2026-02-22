import { describe, expect, it, vi } from "vitest";
import { performEmptyTrash } from "./emptyTrashActions";

describe("performEmptyTrash", () => {
  it("deletes globally trashed entities and clears per-project trash", async () => {
    const deleteVaultItem = vi.fn().mockResolvedValue(undefined);
    const getFullVaultItem = vi.fn(async (_category, id) =>
      id === "project-1"
        ? { id: "project-1", title: "Project 1", trash: [{ id: "x" }], content: "full" }
        : null
    );
    const saveVaultItem = vi.fn().mockResolvedValue(undefined);
    const setCurrentDoc = vi.fn();
    const loadVault = vi.fn().mockResolvedValue(undefined);

    const summary = await performEmptyTrash({
      dbDocuments: [
        { id: "doc-trash", isTrashed: true },
        { id: "project-1", isTrashed: false, trash: [{ id: "x" }] },
      ],
      dbIdeas: [{ id: "idea-trash", isTrashed: true }],
      dbTags: [{ id: "tag-trash", isTrashed: true }],
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      currentDoc: { id: "project-1" },
      setCurrentDoc,
      loadVault,
      now: () => "2026-02-14T00:00:00.000Z",
    });

    expect(deleteVaultItem).toHaveBeenCalledWith("documents", "doc-trash");
    expect(deleteVaultItem).toHaveBeenCalledWith("ideas", "idea-trash");
    expect(deleteVaultItem).toHaveBeenCalledWith("tags", "tag-trash");
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "project-1",
      expect.objectContaining({
        id: "project-1",
        trash: [],
        updatedAt: "2026-02-14T00:00:00.000Z",
      })
    );
    expect(setCurrentDoc).toHaveBeenCalledWith(
      expect.objectContaining({ id: "project-1", trash: [] })
    );
    expect(loadVault).toHaveBeenCalledTimes(1);
    expect(summary).toEqual({
      deletedDocuments: 1,
      deletedIdeas: 1,
      deletedTags: 1,
      clearedProjectTrash: 1,
    });
  });

  it("skips project clear when full payload is unavailable", async () => {
    const deleteVaultItem = vi.fn().mockResolvedValue(undefined);
    const getFullVaultItem = vi.fn().mockResolvedValue(null);
    const saveVaultItem = vi.fn();
    const setCurrentDoc = vi.fn();
    const loadVault = vi.fn().mockResolvedValue(undefined);

    const summary = await performEmptyTrash({
      dbDocuments: [{ id: "project-missing", isTrashed: false, trash: [{ id: "x" }] }],
      dbIdeas: [],
      dbTags: [],
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      currentDoc: { id: "project-missing" },
      setCurrentDoc,
      loadVault,
    });

    expect(saveVaultItem).not.toHaveBeenCalled();
    expect(setCurrentDoc).not.toHaveBeenCalled();
    expect(loadVault).toHaveBeenCalledTimes(1);
    expect(summary.clearedProjectTrash).toBe(0);
  });

  it("returns zero summary when dependencies are missing", async () => {
    const summary = await performEmptyTrash();

    expect(summary).toEqual({
      deletedDocuments: 0,
      deletedIdeas: 0,
      deletedTags: 0,
      clearedProjectTrash: 0,
    });
  });
});

