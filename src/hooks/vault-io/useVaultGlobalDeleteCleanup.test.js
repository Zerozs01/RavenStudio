import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const { listItemsMock } = vi.hoisted(() => ({
  listItemsMock: vi.fn(),
}));

vi.mock("../../utils/storageAdapter", () => ({
  listItems: listItemsMock,
}));

import { useVaultGlobalDeleteCleanup } from "./useVaultGlobalDeleteCleanup";

const mountHook = (props) => {
  let result;
  const HookHarness = () => {
    result = useVaultGlobalDeleteCleanup(props);
    return React.createElement("div");
  };
  renderToStaticMarkup(React.createElement(HookHarness));
  return result;
};

describe("useVaultGlobalDeleteCleanup", () => {
  let loadVault;
  let deleteVaultItem;
  let getFullVaultItem;
  let saveVaultItem;
  let setDbTags;
  let setDbPlaces;
  let setDbCharacters;
  let setDbDocuments;
  let deleteCharacterTimelineEntries;

  beforeEach(() => {
    listItemsMock.mockReset();
    loadVault = vi.fn().mockResolvedValue(undefined);
    deleteVaultItem = vi.fn().mockResolvedValue(undefined);
    getFullVaultItem = vi.fn();
    saveVaultItem = vi.fn().mockResolvedValue(undefined);
    setDbTags = vi.fn();
    setDbPlaces = vi.fn();
    setDbCharacters = vi.fn();
    setDbDocuments = vi.fn();
    deleteCharacterTimelineEntries = vi.fn().mockResolvedValue(undefined);
  });

  it("removes orphan tags and cleans doc/idea tag references", async () => {
    listItemsMock
      .mockResolvedValueOnce([
        { id: "doc-1", tags: ["tag-root", "tag-orphan"] },
      ])
      .mockResolvedValueOnce([
        { id: "idea-1", tags: ["tag-orphan"] },
      ])
      .mockResolvedValueOnce([
        { id: "tag-root" },
        { id: "tag-orphan", parentId: "missing-parent" },
      ]);

    getFullVaultItem.mockImplementation(async (category, id) => {
      if (category === "documents" && id === "doc-1") {
        return { id: "doc-1", tags: ["tag-root", "tag-orphan"] };
      }
      if (category === "ideas" && id === "idea-1") {
        return { id: "idea-1", tags: ["tag-orphan"] };
      }
      return null;
    });

    const hook = mountHook({
      loadVault,
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      setDbTags,
      setDbPlaces,
      setDbCharacters,
      setDbDocuments,
      deleteCharacterTimelineEntries,
    });

    const cleanedCount = await hook.runOrphanTagCleanup();

    expect(cleanedCount).toBe(3);
    expect(deleteVaultItem).toHaveBeenCalledWith("tags", "tag-orphan");
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "doc-1",
      expect.objectContaining({ tags: ["tag-root"] })
    );
    expect(saveVaultItem).toHaveBeenCalledWith(
      "ideas",
      "idea-1",
      expect.objectContaining({ tags: [] })
    );
    expect(loadVault).toHaveBeenCalledTimes(1);
  });

  it("deletes tag tree and strips deleted tags from linked documents", async () => {
    const documents = [
      { id: "doc-1", tags: ["t-root", "t-child"] },
      { id: "doc-2", tags: ["other"] },
    ];
    const tags = [
      { id: "t-root", parentId: null },
      { id: "t-child", parentId: "t-root" },
      { id: "other", parentId: null },
    ];
    getFullVaultItem.mockResolvedValueOnce({
      id: "doc-1",
      tags: ["t-root", "t-child"],
      title: "Doc",
    });

    const notifyVaultChange = vi.fn();
    const hook = mountHook({
      loadVault,
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      setDbTags,
      setDbPlaces,
      setDbCharacters,
      setDbDocuments,
      deleteCharacterTimelineEntries,
    });

    const ok = await hook.deleteGlobalItemWithCleanup({
      target: { id: "t-root", _type: "tag" },
      documents,
      tags,
      notifyVaultChange,
    });

    expect(ok).toBe(true);
    expect(deleteVaultItem).toHaveBeenCalledWith("tags", "t-root");
    expect(deleteVaultItem).toHaveBeenCalledWith("tags", "t-child");
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "doc-1",
      expect.objectContaining({ tags: [] })
    );
    expect(setDbTags).toHaveBeenCalledTimes(1);
    const tagUpdater = setDbTags.mock.calls[0][0];
    expect(tagUpdater(tags)).toEqual([{ id: "other", parentId: null }]);
    expect(loadVault).toHaveBeenCalledTimes(1);
    expect(notifyVaultChange).toHaveBeenCalledTimes(1);
  });

  it("handles cyclic tag relationships without duplicate deletion", async () => {
    const documents = [{ id: "doc-c", tags: ["t-root", "t-child"] }];
    const tags = [
      { id: "t-root", parentId: "t-child" },
      { id: "t-child", parentId: "t-root" },
    ];
    getFullVaultItem.mockResolvedValueOnce({
      id: "doc-c",
      tags: ["t-root", "t-child"],
      title: "Cycle Doc",
    });

    const hook = mountHook({
      loadVault,
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      setDbTags,
      setDbPlaces,
      setDbCharacters,
      setDbDocuments,
      deleteCharacterTimelineEntries,
    });

    const ok = await hook.deleteGlobalItemWithCleanup({
      target: { id: "t-root", _type: "tag" },
      documents,
      tags,
    });

    expect(ok).toBe(true);
    expect(deleteVaultItem).toHaveBeenCalledWith("tags", "t-root");
    expect(deleteVaultItem).toHaveBeenCalledWith("tags", "t-child");
    expect(deleteVaultItem).toHaveBeenCalledTimes(2);
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "doc-c",
      expect.objectContaining({ tags: [] })
    );
  });

  it("soft deletes document target using full document payload", async () => {
    getFullVaultItem.mockResolvedValueOnce({
      id: "doc-z",
      title: "Full",
      parentId: "folder-1",
      content: "body",
    });
    const notifyVaultChange = vi.fn();

    const hook = mountHook({
      loadVault,
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      setDbTags,
      setDbPlaces,
      setDbCharacters,
      setDbDocuments,
      deleteCharacterTimelineEntries,
    });

    const ok = await hook.deleteGlobalItemWithCleanup({
      target: { id: "doc-z", type: "document" },
      documents: [{ id: "doc-z", title: "Meta only" }],
      tags: [],
      notifyVaultChange,
    });

    expect(ok).toBe(true);
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "doc-z",
      expect.objectContaining({
        id: "doc-z",
        title: "Full",
        isTrashed: true,
        originalParentId: "folder-1",
      })
    );
    expect(setDbDocuments).toHaveBeenCalledTimes(1);
    const docsUpdater = setDbDocuments.mock.calls[0][0];
    const nextDocs = docsUpdater([{ id: "doc-z", title: "Before", parentId: "folder-1" }]);
    expect(nextDocs[0]).toEqual(
      expect.objectContaining({
        id: "doc-z",
        title: "Full",
        isTrashed: true,
        originalParentId: "folder-1",
      })
    );
  });

  it("soft deletes global characters and removes imported project copies", async () => {
    const documents = [{ id: "doc-1" }, { id: "doc-2" }];
    getFullVaultItem.mockImplementation(async (category, id) => {
      if (category !== "documents") return null;
      if (id === "doc-1") {
        return {
          id: "doc-1",
          characters: [
            { id: "proj-char-1", sourceGlobalId: "global-char-1", name: "Crow" },
            { id: "proj-char-2", exportedGlobalId: "global-char-1", name: "Fox" },
          ],
          manuscript: [{ id: "ch-1", characters: ["proj-char-1", "proj-char-2"] }],
        };
      }
      if (id === "doc-2") {
        return {
          id: "doc-2",
          characters: [{ id: "proj-char-3", sourceGlobalId: "other-char", name: "Owl" }],
          manuscript: [{ id: "ch-2", characters: ["proj-char-3"] }],
        };
      }
      return null;
    });

    const hook = mountHook({
      loadVault,
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      setDbTags,
      setDbPlaces,
      setDbCharacters,
      setDbDocuments,
      deleteCharacterTimelineEntries,
    });

    const ok = await hook.deleteGlobalItemWithCleanup({
      target: { id: "global-char-1", _type: "character", name: "Crow" },
      documents,
      tags: [],
    });

    expect(ok).toBe(true);
    expect(saveVaultItem).toHaveBeenCalledWith(
      "characters",
      "global-char-1",
      expect.objectContaining({
        id: "global-char-1",
        isTrashed: true,
      })
    );
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "doc-1",
      expect.objectContaining({
        characters: [{ id: "proj-char-2", exportedGlobalId: "global-char-1", name: "Fox" }],
        manuscript: [{ id: "ch-1", characters: ["proj-char-2"] }],
      })
    );
    expect(deleteCharacterTimelineEntries).toHaveBeenCalledWith(["proj-char-1"]);
    expect(setDbCharacters).toHaveBeenCalledTimes(1);
    expect(saveVaultItem).not.toHaveBeenCalledWith(
      "documents",
      "doc-2",
      expect.anything()
    );
  });

  it("soft deletes global places and removes imported project copies", async () => {
    const documents = [{ id: "doc-1" }];
    getFullVaultItem.mockImplementation(async (category, id) => {
      if (category !== "documents" || id !== "doc-1") return null;
      return {
        id: "doc-1",
        places: [
          { id: "proj-place-1", sourceGlobalId: "global-place-1", name: "Tower" },
          { id: "proj-place-2", exportedGlobalId: "global-place-1", name: "Gate" },
        ],
      };
    });

    const hook = mountHook({
      loadVault,
      deleteVaultItem,
      getFullVaultItem,
      saveVaultItem,
      setDbTags,
      setDbPlaces,
      setDbCharacters,
      setDbDocuments,
      deleteCharacterTimelineEntries,
    });

    const ok = await hook.deleteGlobalItemWithCleanup({
      target: { id: "global-place-1", _type: "place", name: "Tower" },
      documents,
      tags: [],
    });

    expect(ok).toBe(true);
    expect(saveVaultItem).toHaveBeenCalledWith(
      "places",
      "global-place-1",
      expect.objectContaining({
        id: "global-place-1",
        isTrashed: true,
      })
    );
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "doc-1",
      expect.objectContaining({
        places: [{ id: "proj-place-2", exportedGlobalId: "global-place-1", name: "Gate" }],
      })
    );
    expect(setDbPlaces).toHaveBeenCalledTimes(1);
  });
});
