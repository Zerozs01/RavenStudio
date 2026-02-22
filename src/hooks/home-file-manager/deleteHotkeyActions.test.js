import { describe, expect, it, vi } from "vitest";
import {
  buildDeleteConfirmMessage,
  buildTrashPatch,
  handleHomeDeleteHotkey,
} from "./deleteHotkeyActions";

describe("deleteHotkeyActions", () => {
  it("builds delete confirm messages for both modes", () => {
    expect(
      buildDeleteConfirmMessage({ selectionCount: 3, isPermanentDelete: false })
    ).toBe("Move 3 items to Trash?");
    expect(
      buildDeleteConfirmMessage({ selectionCount: 2, isPermanentDelete: true })
    ).toBe("Permanently delete 2 items?");
  });

  it("builds trash patch preserving original parent id", () => {
    const patched = buildTrashPatch(
      {
        id: "doc-1",
        parentId: "chapter-1",
        title: "Doc",
      },
      "2026-02-14T00:00:00.000Z"
    );

    expect(patched).toEqual(
      expect.objectContaining({
        id: "doc-1",
        isTrashed: true,
        trashedAt: "2026-02-14T00:00:00.000Z",
        originalParentId: "chapter-1",
        parentId: "trash",
        updatedAt: "2026-02-14T00:00:00.000Z",
      })
    );
  });

  it("moves selected docs to trash and restores focus", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(true) // dialog:confirm
      .mockResolvedValueOnce(undefined); // window:focus
    const ipcRenderer = { invoke };
    const deleteVaultItem = vi.fn();
    const updateDocumentById = vi.fn(async (_id, updater) => {
      updater({ id: "doc-1", parentId: "folder-1" });
    });
    const setSelection = vi.fn();
    const loadVault = vi.fn().mockResolvedValue(undefined);

    const result = await handleHomeDeleteHotkey({
      selection: ["doc-1"],
      isPermanentDelete: false,
      ipcRenderer,
      deleteVaultItem,
      updateDocumentById,
      setSelection,
      loadVault,
      now: () => "2026-02-14T00:00:00.000Z",
    });

    expect(result).toBe(true);
    expect(invoke).toHaveBeenNthCalledWith(1, "dialog:confirm", {
      message: "Move 1 items to Trash?",
    });
    expect(updateDocumentById).toHaveBeenCalledWith(
      "doc-1",
      expect.any(Function)
    );
    expect(deleteVaultItem).not.toHaveBeenCalled();
    expect(setSelection).toHaveBeenCalledWith([]);
    expect(loadVault).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenLastCalledWith("window:focus");
  });

  it("permanently deletes selected docs when confirmed", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(true) // dialog:confirm
      .mockResolvedValueOnce(undefined); // window:focus
    const ipcRenderer = { invoke };
    const deleteVaultItem = vi.fn().mockResolvedValue(undefined);
    const updateDocumentById = vi.fn();
    const setSelection = vi.fn();
    const loadVault = vi.fn().mockResolvedValue(undefined);

    await handleHomeDeleteHotkey({
      selection: ["a", "b"],
      isPermanentDelete: true,
      ipcRenderer,
      deleteVaultItem,
      updateDocumentById,
      setSelection,
      loadVault,
    });

    expect(deleteVaultItem).toHaveBeenCalledWith("documents", "a");
    expect(deleteVaultItem).toHaveBeenCalledWith("documents", "b");
    expect(updateDocumentById).not.toHaveBeenCalled();
    expect(setSelection).toHaveBeenCalledWith([]);
    expect(loadVault).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenLastCalledWith("window:focus");
  });

  it("keeps selection when user cancels but still restores focus", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(false) // dialog:confirm
      .mockResolvedValueOnce(undefined); // window:focus
    const ipcRenderer = { invoke };
    const deleteVaultItem = vi.fn();
    const updateDocumentById = vi.fn();
    const setSelection = vi.fn();
    const loadVault = vi.fn();

    const result = await handleHomeDeleteHotkey({
      selection: ["doc-1"],
      isPermanentDelete: false,
      ipcRenderer,
      deleteVaultItem,
      updateDocumentById,
      setSelection,
      loadVault,
    });

    expect(result).toBe(false);
    expect(deleteVaultItem).not.toHaveBeenCalled();
    expect(updateDocumentById).not.toHaveBeenCalled();
    expect(setSelection).not.toHaveBeenCalled();
    expect(loadVault).not.toHaveBeenCalled();
    expect(invoke).toHaveBeenLastCalledWith("window:focus");
  });
});

