import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useResearchStructureActions } from "./useResearchStructureActions";

describe("useResearchStructureActions", () => {
  it("opens Yes/No folder delete target without deleting immediately, then deletes on confirm", async () => {
    const ipcRenderer = {
      invoke: vi.fn().mockResolvedValue({ success: true }),
    };
    const loadFiles = vi.fn();
    const notifyVaultChange = vi.fn();
    const setCurrentPath = vi.fn();
    const setContextMenu = vi.fn();

    const { result } = renderHook(() =>
      useResearchStructureActions({
        ipcRenderer,
        currentPath: [],
        setCurrentPath,
        loadFiles,
        notifyVaultChange,
        setContextMenu,
      })
    );

    const folderItem = { id: "folder-1", name: "Worldbuilding", type: "folder" };

    await act(async () => {
      await result.current.handleDelete({ stopPropagation: vi.fn() }, folderItem);
    });

    expect(ipcRenderer.invoke).not.toHaveBeenCalled();
    expect(result.current.deleteFolderTarget).toEqual(folderItem);

    await act(async () => {
      await result.current.confirmDeleteFolder();
    });

    expect(ipcRenderer.invoke).toHaveBeenCalledWith("vault:moveToTrash", {
      itemPath: "folder-1",
    });
    expect(loadFiles).toHaveBeenCalledTimes(1);
    expect(notifyVaultChange).toHaveBeenCalledTimes(1);
    expect(result.current.deleteFolderTarget).toBeNull();
  });

  it("cancels folder delete cleanly when No is chosen", async () => {
    const ipcRenderer = { invoke: vi.fn() };
    const { result } = renderHook(() =>
      useResearchStructureActions({
        ipcRenderer,
        currentPath: [],
        setCurrentPath: vi.fn(),
        loadFiles: vi.fn(),
        notifyVaultChange: vi.fn(),
        setContextMenu: vi.fn(),
      })
    );

    await act(async () => {
      await result.current.handleDelete(null, {
        id: "folder-2",
        name: "Characters",
        type: "folder",
      });
    });

    expect(result.current.deleteFolderTarget?.id).toBe("folder-2");

    act(() => {
      result.current.cancelDeleteFolder();
    });

    expect(result.current.deleteFolderTarget).toBeNull();
    expect(ipcRenderer.invoke).not.toHaveBeenCalled();
  });

  it("keeps enterFolder and handleDelete callback references stable across currentPath changes", () => {
    const ipcRenderer = { invoke: vi.fn() };
    const setCurrentPath = vi.fn();
    const loadFiles = vi.fn();
    const notifyVaultChange = vi.fn();
    const setContextMenu = vi.fn();

    const { result, rerender } = renderHook(
      ({ currentPath }) =>
        useResearchStructureActions({
          ipcRenderer,
          currentPath,
          setCurrentPath,
          loadFiles,
          notifyVaultChange,
          setContextMenu,
        }),
      { initialProps: { currentPath: [] } }
    );

    const initialEnterFolder = result.current.enterFolder;
    const initialHandleDelete = result.current.handleDelete;

    rerender({ currentPath: [{ id: "folder-1", name: "Worldbuilding" }] });

    expect(result.current.enterFolder).toBe(initialEnterFolder);
    expect(result.current.handleDelete).toBe(initialHandleDelete);
  });
});
