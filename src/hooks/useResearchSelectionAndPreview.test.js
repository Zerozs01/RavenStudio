import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useResearchSelectionDnD } from "./useResearchSelectionDnD";
import { useResearchPreviewState } from "./useResearchPreviewState";

describe("useResearchSelectionDnD", () => {
  it("supports shift/ctrl selection and keeps handleItemClick stable across selection changes", () => {
    const filteredContent = [
      { id: "a", type: "file", name: "a.png" },
      { id: "b", type: "file", name: "b.png" },
      { id: "c", type: "file", name: "c.png" },
    ];

    const { result } = renderHook(() =>
      useResearchSelectionDnD({
        ipcRenderer: { invoke: vi.fn() },
        filteredContent,
        currentContent: filteredContent,
        currentPath: [],
        loadFiles: vi.fn(),
        notifyVaultChange: vi.fn(),
      })
    );

    const initialHandleItemClick = result.current.handleItemClick;
    const stopPropagation = vi.fn();

    act(() => {
      result.current.handleItemClick({ stopPropagation }, filteredContent[0], 0);
    });
    expect(Array.from(result.current.selectedIds)).toEqual(["a"]);
    expect(result.current.handleItemClick).toBe(initialHandleItemClick);

    act(() => {
      result.current.handleItemClick(
        { stopPropagation, shiftKey: true },
        filteredContent[2],
        2
      );
    });
    expect(Array.from(result.current.selectedIds)).toEqual(["a", "b", "c"]);
    expect(result.current.handleItemClick).toBe(initialHandleItemClick);

    act(() => {
      result.current.handleItemClick(
        { stopPropagation, ctrlKey: true },
        filteredContent[1],
        1
      );
    });
    expect(Array.from(result.current.selectedIds)).toEqual(["a", "c"]);
  });
});

describe("useResearchPreviewState", () => {
  it("preserves pinnedItems array reference when files update without changing pinned items", () => {
    const itemA = { id: "a", type: "file", name: "a.png" };
    const itemB = { id: "b", type: "file", name: "b.png" };

    const { result, rerender } = renderHook(
      ({ files }) =>
        useResearchPreviewState({
          ipcRenderer: { invoke: vi.fn() },
          files,
          setFiles: vi.fn(),
          selectedId: null,
          filteredContent: files,
          loadFiles: vi.fn(),
          notifyVaultChange: vi.fn(),
        }),
      { initialProps: { files: [itemA, itemB] } }
    );

    act(() => {
      result.current.handlePinItem(itemA);
    });
    const pinnedRef = result.current.pinnedItems;

    rerender({ files: [itemA, { ...itemB, rating: 5 }] });

    expect(result.current.pinnedItems).toBe(pinnedRef);
  });
});
