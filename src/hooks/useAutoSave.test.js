import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";

const { mockSaveItem, mockIpcInvoke } = vi.hoisted(() => {
  const invoke = vi.fn().mockResolvedValue({ success: true });
  if (typeof window !== "undefined") {
    window.__TAURI_INTERNALS__ = { invoke };
  }
  return {
    mockSaveItem: vi.fn().mockResolvedValue(true),
    mockIpcInvoke: invoke,
  };
});

vi.mock("../utils/storageAdapter", () => ({
  saveItem: mockSaveItem,
  loadItem: vi.fn(),
  listItems: vi.fn(),
  deleteItem: vi.fn(),
  getFullItem: vi.fn(),
}));

import { useAutoSave } from "./useAutoSave";
import { useManualDocumentSave } from "./useManualDocumentSave";
import { useDocumentStore } from "../stores";

describe("useAutoSave & useManualDocumentSave Invariants", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockSaveItem.mockClear();
    mockSaveItem.mockResolvedValue(true);
    mockIpcInvoke.mockClear();
    useDocumentStore.setState({
      currentDoc: {
        id: "doc_1",
        title: "Test Book",
        manuscript: [
          {
            id: "ch_1",
            title: "Chapter 1",
            scenes: [{ id: "sc_1", title: "Scene 1", content: "Initial" }],
          },
        ],
      },
      content: "Initial",
      hasUnsavedChanges: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("debounces rapid edits into a single saveItem call", async () => {
    const setHasUnsavedChanges = vi.fn();
    const { rerender } = renderHook(
      ({ content }) =>
        useAutoSave({
          content,
          selectedScene: { chapterIdx: 0, sceneIdx: 0 },
          setHasUnsavedChanges,
          ipcRenderer: { invoke: mockIpcInvoke },
          debounceMs: 500,
        }),
      { initialProps: { content: "A" } }
    );

    rerender({ content: "AB" });
    rerender({ content: "ABC" });

    expect(mockSaveItem).not.toHaveBeenCalled();

    await act(async () => {
      vi.advanceTimersByTime(550);
    });

    expect(mockSaveItem).toHaveBeenCalledTimes(1);
    expect(setHasUnsavedChanges).toHaveBeenLastCalledWith(false);
  });

  it("flushPendingSave cancels pending timer and saves immediately", async () => {
    const setHasUnsavedChanges = vi.fn();
    const { result } = renderHook(() =>
      useAutoSave({
        content: "Updated content",
        selectedScene: { chapterIdx: 0, sceneIdx: 0 },
        setHasUnsavedChanges,
        ipcRenderer: { invoke: mockIpcInvoke },
        debounceMs: 5000,
      })
    );

    await act(async () => {
      await result.current.flushPendingSave();
    });

    expect(mockSaveItem).toHaveBeenCalledTimes(1);
    expect(setHasUnsavedChanges).toHaveBeenLastCalledWith(false);
  });

  it("useManualDocumentSave saves scene content and sets success status", async () => {
    const updateDocumentById = vi.fn().mockResolvedValue(true);
    const setLastSavedContent = vi.fn();
    const setHasUnsavedChanges = vi.fn();

    const { result } = renderHook(() =>
      useManualDocumentSave({
        selectedScene: { chapterIdx: 0, sceneIdx: 0 },
        content: "Manual save text",
        updateDocumentById,
        setLastSavedContent,
        setHasUnsavedChanges,
      })
    );

    await act(async () => {
      await result.current.saveCurrentDoc();
    });

    expect(updateDocumentById).toHaveBeenCalledTimes(1);
    expect(setLastSavedContent).toHaveBeenCalledWith("Manual save text");
    expect(setHasUnsavedChanges).toHaveBeenCalledWith(false);
    expect(result.current.saveStatus).toBe("success");
  });
});
