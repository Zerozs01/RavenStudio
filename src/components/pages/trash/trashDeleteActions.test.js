import { describe, expect, it, vi } from "vitest";
import { confirmTrashAction } from "./trashDeleteActions";

describe("confirmTrashAction", () => {
  it("runs action and optionally restores focus when confirmed", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(true) // dialog:confirm
      .mockResolvedValueOnce(undefined); // window:focus
    const ipcRenderer = { invoke };
    const onConfirm = vi.fn().mockResolvedValue(undefined);

    const ok = await confirmTrashAction({
      ipcRenderer,
      message: "Permanently delete this item?",
      onConfirm,
      focusAfterConfirm: true,
    });

    expect(ok).toBe(true);
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(invoke).toHaveBeenNthCalledWith(1, "dialog:confirm", {
      message: "Permanently delete this item?",
    });
    expect(invoke).toHaveBeenNthCalledWith(2, "window:focus");
  });

  it("skips action when confirmation is cancelled", async () => {
    const invoke = vi.fn().mockResolvedValueOnce(false);
    const ipcRenderer = { invoke };
    const onConfirm = vi.fn();

    const ok = await confirmTrashAction({
      ipcRenderer,
      message: "Permanently delete this tag?",
      onConfirm,
      focusAfterConfirm: true,
    });

    expect(ok).toBe(false);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("returns false for invalid input", async () => {
    expect(await confirmTrashAction()).toBe(false);
    expect(
      await confirmTrashAction({
        ipcRenderer: { invoke: vi.fn() },
        message: "",
        onConfirm: vi.fn(),
      })
    ).toBe(false);
  });

  it("restores focus even when delete action throws", async () => {
    const invoke = vi
      .fn()
      .mockResolvedValueOnce(true) // dialog:confirm
      .mockResolvedValueOnce(undefined); // window:focus
    const ipcRenderer = { invoke };
    const onConfirm = vi.fn().mockRejectedValue(new Error("delete failed"));

    await expect(
      confirmTrashAction({
        ipcRenderer,
        message: "Permanently delete this document?",
        onConfirm,
        focusAfterConfirm: true,
      })
    ).rejects.toThrow("delete failed");

    expect(invoke).toHaveBeenNthCalledWith(2, "window:focus");
  });
});
