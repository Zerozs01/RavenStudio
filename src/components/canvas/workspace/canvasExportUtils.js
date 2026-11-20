/** @format */

import { toPng, toJpeg, toSvg } from "html-to-image";
import { getNodesBounds, getViewportForBounds } from "reactflow";

/**
 * Download a data URL or blob as a file in the browser / webview
 */
export const downloadFile = (dataUrl, filename) => {
  const link = document.createElement("a");
  link.download = filename;
  link.href = dataUrl;
  link.click();
};

/**
 * Export canvas elements as a high-resolution raster or vector image
 *
 * @param {Object} options
 * @param {Object} options.reactFlowInstance - The current ReactFlow instance
 * @param {'png' | 'jpeg' | 'svg'} [options.format='png'] - Output image format
 * @param {string} [options.canvasName='Raven_Canvas'] - File basename
 * @param {boolean} [options.isLight=false] - Whether light or dark background
 * @param {number} [options.pixelRatio=2] - Resolution scaling (default 2x for Retina quality)
 */
export const exportCanvasAsImage = async ({
  reactFlowInstance,
  format = "png",
  canvasName = "Raven_Canvas",
  isLight = false,
  pixelRatio = 2,
}) => {
  if (!reactFlowInstance) {
    throw new Error("ReactFlow instance is required for image export");
  }

  const nodes = reactFlowInstance.getNodes();
  if (!nodes || nodes.length === 0) {
    throw new Error("No nodes found on canvas to export");
  }

  const viewportEl = document.querySelector(".react-flow__viewport");
  if (!viewportEl) {
    throw new Error("ReactFlow viewport element not found");
  }

  // Calculate tight bounding box covering all nodes
  const bounds = getNodesBounds(nodes);
  const padding = 60;
  const imageWidth = Math.max(bounds.width + padding * 2, 400);
  const imageHeight = Math.max(bounds.height + padding * 2, 300);

  const { x, y, zoom } = getViewportForBounds(
    bounds,
    imageWidth,
    imageHeight,
    0.5,
    2.0,
    padding
  );

  const backgroundColor = isLight ? "#cbd5e1" : "#0a0a0a";
  const filter = (node) => {
    // Exclude minimap, controls, and floating menus from exported image
    if (node?.classList) {
      if (
        node.classList.contains("react-flow__panel") ||
        node.classList.contains("react-flow__controls") ||
        node.classList.contains("react-flow__minimap") ||
        node.classList.contains("nodrag")
      ) {
        return false;
      }
    }
    return true;
  };

  const imageOptions = {
    backgroundColor,
    width: imageWidth,
    height: imageHeight,
    style: {
      width: `${imageWidth}px`,
      height: `${imageHeight}px`,
      transform: `translate(${x}px, ${y}px) scale(${zoom})`,
    },
    pixelRatio,
    filter,
  };

  let dataUrl = null;
  if (format === "svg") {
    dataUrl = await toSvg(viewportEl, imageOptions);
  } else if (format === "jpeg") {
    dataUrl = await toJpeg(viewportEl, { ...imageOptions, quality: 0.95 });
  } else {
    dataUrl = await toPng(viewportEl, imageOptions);
  }

  const cleanBasename = canvasName.replace(/[^a-zA-Z0-9_\-\u0E00-\u0E7F]/g, "_");
  const filename = `${cleanBasename}_export.${format}`;

  downloadFile(dataUrl, filename);
  return { success: true, filename, dataUrl };
};
