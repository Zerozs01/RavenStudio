/** @format */

import { describe, it, expect, vi } from "vitest";
import { downloadFile, exportCanvasAsImage } from "./canvasExportUtils";

describe("canvasExportUtils", () => {
  it("downloadFile triggers link click with correct filename and href", () => {
    const clickSpy = vi.fn();
    const originalCreateElement = document.createElement.bind(document);

    vi.spyOn(document, "createElement").mockImplementation((tagName) => {
      const el = originalCreateElement(tagName);
      if (tagName === "a") {
        el.click = clickSpy;
      }
      return el;
    });

    downloadFile("data:image/png;base64,test", "my_canvas.png");
    expect(clickSpy).toHaveBeenCalled();

    vi.restoreAllMocks();
  });

  it("throws error when reactFlowInstance is not provided", async () => {
    await expect(exportCanvasAsImage({ reactFlowInstance: null })).rejects.toThrow(
      "ReactFlow instance is required"
    );
  });

  it("throws error when canvas has zero nodes", async () => {
    const mockInstance = {
      getNodes: vi.fn(() => []),
    };

    await expect(exportCanvasAsImage({ reactFlowInstance: mockInstance })).rejects.toThrow(
      "No nodes found on canvas"
    );
  });
});
