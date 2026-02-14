import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useVaultTrashOps } from "./useVaultTrashOps";

const mountHook = (props) => {
  let result;
  const HookHarness = () => {
    result = useVaultTrashOps(props);
    return React.createElement("div");
  };
  renderToStaticMarkup(React.createElement(HookHarness));
  return result;
};

describe("useVaultTrashOps", () => {
  let getFullVaultItem;
  let saveVaultItem;
  let loadVault;
  let setCurrentDoc;

  beforeEach(() => {
    getFullVaultItem = vi.fn();
    saveVaultItem = vi.fn().mockResolvedValue(undefined);
    loadVault = vi.fn().mockResolvedValue(undefined);
    setCurrentDoc = vi.fn();
  });

  it("collects only active projects that contain trash items", () => {
    const ops = mountHook({
      currentDoc: null,
      setCurrentDoc,
      getFullVaultItem,
      saveVaultItem,
      loadVault,
    });

    const result = ops.getAllProjectsTrash([
      { id: "p1", title: "A", trash: [{ id: "t1" }], icon: "📁" },
      { id: "p2", title: "B", trash: [], icon: "📁" },
      { id: "p3", title: "C", trash: [{ id: "t2" }], isTrashed: true },
    ]);

    expect(result).toEqual([
      {
        projectId: "p1",
        projectTitle: "A",
        projectIcon: "📁",
        trashItems: [{ id: "t1" }],
      },
    ]);
  });

  it("deletes one trash item and syncs currentDoc when project matches", async () => {
    getFullVaultItem.mockResolvedValueOnce({
      id: "project-1",
      title: "Project 1",
      trash: [
        { id: "trash-a", type: "scene", data: { title: "A" } },
        { id: "trash-b", type: "scene", data: { title: "B" } },
      ],
    });

    const ops = mountHook({
      currentDoc: { id: "project-1" },
      setCurrentDoc,
      getFullVaultItem,
      saveVaultItem,
      loadVault,
    });

    const updatedDoc = await ops.deleteFromMainTrash("project-1", "trash-a");

    expect(getFullVaultItem).toHaveBeenCalledWith("documents", "project-1");
    expect(saveVaultItem).toHaveBeenCalledTimes(1);
    expect(saveVaultItem.mock.calls[0][0]).toBe("documents");
    expect(saveVaultItem.mock.calls[0][1]).toBe("project-1");
    expect(saveVaultItem.mock.calls[0][2].trash).toEqual([
      { id: "trash-b", type: "scene", data: { title: "B" } },
    ]);
    expect(setCurrentDoc).toHaveBeenCalledWith(updatedDoc);
    expect(loadVault).toHaveBeenCalledTimes(1);
  });

  it("clears all project trash in one operation", async () => {
    getFullVaultItem.mockResolvedValueOnce({
      id: "project-9",
      title: "Project 9",
      trash: [{ id: "trash-a" }],
      manuscript: [],
    });

    const ops = mountHook({
      currentDoc: null,
      setCurrentDoc,
      getFullVaultItem,
      saveVaultItem,
      loadVault,
    });

    const updatedDoc = await ops.deleteAllFromProject("project-9");

    expect(updatedDoc.trash).toEqual([]);
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "project-9",
      expect.objectContaining({ trash: [] })
    );
    expect(loadVault).toHaveBeenCalledTimes(1);
  });
});

