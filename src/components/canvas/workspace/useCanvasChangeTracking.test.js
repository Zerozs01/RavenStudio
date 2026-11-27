import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import useCanvasChangeTracking, {
  shouldTrackEdgeChange,
  shouldTrackNodeChange,
} from "./useCanvasChangeTracking";

const mountHook = (props) => {
  let result;
  const Harness = () => {
    result = useCanvasChangeTracking(props);
    return React.createElement("div");
  };
  renderToStaticMarkup(React.createElement(Harness));
  return result;
};

describe("useCanvasChangeTracking", () => {
  it("marks unsaved changes and updates node data after initial load", () => {
    const setNodes = vi.fn();
    const setHasUnsavedChanges = vi.fn();
    const isInitialLoadRef = { current: false };

    const tracking = mountHook({
      setNodes,
      setHasUnsavedChanges,
      isInitialLoadRef,
      onNodesChange: vi.fn(),
      onEdgesChange: vi.fn(),
    });

    tracking.updateNodeData("node-1", { label: "Updated" });

    expect(setNodes).toHaveBeenCalledTimes(1);
    const nodesUpdater = setNodes.mock.calls[0][0];
    const nextNodes = nodesUpdater([
      { id: "node-1", data: { label: "Old", other: "keep" } },
      { id: "node-2", data: { label: "Other" } },
    ]);
    expect(nextNodes).toEqual([
      { id: "node-1", data: { label: "Updated", other: "keep" } },
      { id: "node-2", data: { label: "Other" } },
    ]);
    expect(setHasUnsavedChanges).toHaveBeenCalledWith(true);
  });

  it("does not mark unsaved changes during guarded initial load", () => {
    const setNodes = vi.fn();
    const setHasUnsavedChanges = vi.fn();
    const isInitialLoadRef = { current: true };

    const tracking = mountHook({
      setNodes,
      setHasUnsavedChanges,
      isInitialLoadRef,
      onNodesChange: vi.fn(),
      onEdgesChange: vi.fn(),
    });

    tracking.markAsChanged();
    tracking.updateNodeData("node-1", { label: "Ignore dirty flag" });

    expect(setNodes).toHaveBeenCalledTimes(1);
    expect(setHasUnsavedChanges).not.toHaveBeenCalled();
  });

  it("tracks node/edge change events that mutate canvas structure", () => {
    const setNodes = vi.fn();
    const setHasUnsavedChanges = vi.fn();
    const onNodesChange = vi.fn();
    const onEdgesChange = vi.fn();
    const isInitialLoadRef = { current: false };

    const tracking = mountHook({
      setNodes,
      setHasUnsavedChanges,
      isInitialLoadRef,
      onNodesChange,
      onEdgesChange,
    });

    tracking.onNodesChangeTracked([{ type: "dimensions", id: "node-1" }]);
    tracking.onEdgesChangeTracked([{ type: "remove", id: "edge-1" }]);

    expect(onNodesChange).toHaveBeenCalledTimes(1);
    expect(onEdgesChange).toHaveBeenCalledTimes(1);
    expect(setHasUnsavedChanges).toHaveBeenCalledTimes(2);
  });

  it("ignores non-mutating node selection changes", () => {
    expect(shouldTrackNodeChange({ type: "select" })).toBe(false);
    expect(shouldTrackNodeChange({ type: "position" })).toBe(true);
    expect(shouldTrackEdgeChange({ type: "select" })).toBe(false);
    expect(shouldTrackEdgeChange({ type: "add" })).toBe(true);
  });

  it("syncs node.style width/height when updateNodeData updates dimensions", () => {
    const setNodes = vi.fn();
    const setHasUnsavedChanges = vi.fn();
    const isInitialLoadRef = { current: false };

    const tracking = mountHook({
      setNodes,
      setHasUnsavedChanges,
      isInitialLoadRef,
      onNodesChange: vi.fn(),
      onEdgesChange: vi.fn(),
    });

    tracking.updateNodeData("img-1", { width: 320, height: 240 });

    const nodesUpdater = setNodes.mock.calls[0][0];
    const nextNodes = nodesUpdater([
      { id: "img-1", style: { width: 200, height: 200 }, data: { src: "vault://a.png" } },
    ]);
    expect(nextNodes).toEqual([
      {
        id: "img-1",
        style: { width: 320, height: 240 },
        data: { src: "vault://a.png", width: 320, height: 240 },
      },
    ]);
  });
});
