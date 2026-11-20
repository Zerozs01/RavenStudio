/** @format */

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import useCanvasPersistence from "./useCanvasPersistence";

const mountHook = (props) => {
  let result;
  const HookHarness = () => {
    result = useCanvasPersistence(props);
    return null;
  };
  renderToStaticMarkup(React.createElement(HookHarness));
  return result;
};

describe("useCanvasPersistence (Canvas Save/Restore Paths)", () => {
  let onSave;
  let setHasUnsavedChanges;
  let setSaveStatus;
  let reactFlowInstance;
  let isInitialLoadRef;

  beforeEach(() => {
    onSave = vi.fn().mockResolvedValue(undefined);
    setHasUnsavedChanges = vi.fn();
    setSaveStatus = vi.fn();
    reactFlowInstance = {
      getViewport: vi.fn().mockReturnValue({ x: 10, y: 10, zoom: 1 }),
    };
    isInitialLoadRef = { current: false };
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it("handles explicit save correctly", async () => {
    const nodes = [{ id: "n1", position: { x: 0, y: 0 } }];
    const edges = [];
    const persistence = mountHook({
      canvasId: "c1",
      canvasName: "Test Canvas",
      projectId: "p1",
      nodes,
      edges,
      reactFlowInstance,
      onSave,
      hasUnsavedChanges: true,
      setHasUnsavedChanges,
      saveStatus: "idle",
      setSaveStatus,
      isInitialLoadRef,
    });

    await persistence.handleSave();

    expect(setSaveStatus).toHaveBeenCalledWith("saving");
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({
        id: "c1",
        name: "Test Canvas",
        projectId: "p1",
        viewport: { x: 10, y: 10, zoom: 1 },
      }),
    );
    // Verify nodes were processed (sanitized)
    const payload = onSave.mock.calls[0][0];
    expect(payload.nodes).toHaveLength(1);
    expect(payload.nodes[0].id).toBe("n1");
    // Some undefineds are fine, making sure data exists
    expect(payload.nodes[0]).toHaveProperty("data");

    expect(setHasUnsavedChanges).toHaveBeenCalledWith(false);
    expect(setSaveStatus).toHaveBeenCalledWith("saved");
  });

  it("does not save if reactFlowInstance is missing", async () => {
    const persistence = mountHook({
      canvasId: "c4",
      canvasName: "Missing Flow Canvas",
      projectId: null,
      nodes: [],
      edges: [],
      reactFlowInstance: null,
      onSave,
      hasUnsavedChanges: true,
      setHasUnsavedChanges,
      saveStatus: "idle",
      setSaveStatus,
      isInitialLoadRef,
    });

    await persistence.handleSave();
    vi.advanceTimersByTime(2000);

    expect(onSave).not.toHaveBeenCalled();
    expect(setHasUnsavedChanges).not.toHaveBeenCalled();
  });

  it("deduplicates concurrent saves for the same canvas payload", async () => {
    let resolveSave;
    onSave = vi.fn().mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveSave = resolve;
        })
    );

    const persistence = mountHook({
      canvasId: "c5",
      canvasName: "Deduped Canvas",
      projectId: "p1",
      nodes: [{ id: "n1", position: { x: 0, y: 0 } }],
      edges: [],
      reactFlowInstance,
      onSave,
      hasUnsavedChanges: true,
      setHasUnsavedChanges,
      saveStatus: "idle",
      setSaveStatus,
      isInitialLoadRef,
    });

    const firstSave = persistence.handleSave();
    const secondSave = persistence.handleSave();

    expect(onSave).toHaveBeenCalledTimes(1);

    resolveSave();
    await firstSave;
    await secondSave;
  });
});
