/**
 * ResizableImage Extension for TipTap
 * Google Docs-style resizable images with drag handles
 *
 * @format
 */

import Image from "@tiptap/extension-image";

export const ResizableImage = Image.extend({
  name: "resizableImage",

  addAttributes() {
    return {
      ...this.parent?.(),
      width: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("width") ||
          element.style.width?.replace("px", ""),
        renderHTML: (attributes) => {
          if (!attributes.width) return {};
          return { width: attributes.width };
        },
      },
      height: {
        default: null,
        parseHTML: (element) =>
          element.getAttribute("height") ||
          element.style.height?.replace("px", ""),
        renderHTML: (attributes) => {
          if (!attributes.height) return {};
          return { height: attributes.height };
        },
      },
      align: {
        default: "center",
        parseHTML: (element) => element.getAttribute("data-align") || "center",
        renderHTML: (attributes) => ({
          "data-align": attributes.align,
        }),
      },
    };
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      // Container
      const container = document.createElement("div");
      container.className = "resizable-image-container";
      container.style.cssText = `
        position: relative;
        display: inline-block;
        max-width: 100%;
        margin: 1rem auto;
        isolation: isolate;
        ${
          node.attrs.align === "left"
            ? "margin-right: auto; margin-left: 0;"
            : ""
        }
        ${
          node.attrs.align === "right"
            ? "margin-left: auto; margin-right: 0;"
            : ""
        }
        ${
          node.attrs.align === "center"
            ? "margin-left: auto; margin-right: auto;"
            : ""
        }
      `;

      // Image
      const img = document.createElement("img");
      img.src = node.attrs.src;
      img.alt = node.attrs.alt || "";
      img.title = node.attrs.title || "";
      img.style.cssText = `
        display: block;
        max-width: 100%;
        height: auto;
        border-radius: 0.75rem;
        border: 1px solid rgba(255, 255, 255, 0.1);
        box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
        cursor: pointer;
        transition: box-shadow 0.2s ease;
      `;

      if (node.attrs.width) {
        img.style.width = `${node.attrs.width}px`;
      }
      if (node.attrs.height) {
        img.style.height = `${node.attrs.height}px`;
      }

      container.appendChild(img);

      // Resize handles (shown on selection)
      const handles = ["se", "sw", "ne", "nw", "e", "w", "s", "n"];
      const handleElements = {};

      handles.forEach((pos) => {
        const handle = document.createElement("div");
        handle.className = `resize-handle resize-handle-${pos}`;
        handle.style.cssText = `
          position: absolute;
          width: 10px;
          height: 10px;
          background: #6366f1;
          border: 2px solid white;
          border-radius: 2px;
          opacity: 0;
          transition: opacity 0.15s ease;
          z-index: 10;
          ${pos.includes("n") ? "top: -5px;" : ""}
          ${pos.includes("s") ? "bottom: -5px;" : ""}
          ${pos.includes("e") ? "right: -5px;" : ""}
          ${pos.includes("w") ? "left: -5px;" : ""}
          ${
            pos === "n" || pos === "s"
              ? "left: 50%; transform: translateX(-50%);"
              : ""
          }
          ${
            pos === "e" || pos === "w"
              ? "top: 50%; transform: translateY(-50%);"
              : ""
          }
          ${pos === "se" || pos === "ne" ? "cursor: nesw-resize;" : ""}
          ${pos === "sw" || pos === "nw" ? "cursor: nwse-resize;" : ""}
          ${pos === "e" || pos === "w" ? "cursor: ew-resize;" : ""}
          ${pos === "n" || pos === "s" ? "cursor: ns-resize;" : ""}
        `;
        handleElements[pos] = handle;
        container.appendChild(handle);

        // Resize logic
        handle.addEventListener("mousedown", (e) => {
          e.preventDefault();
          e.stopPropagation();

          const startX = e.clientX;
          const startY = e.clientY;
          const startWidth = img.offsetWidth;
          const startHeight = img.offsetHeight;
          const aspectRatio = startWidth / startHeight;

          const onMouseMove = (moveEvent) => {
            let newWidth = startWidth;
            let newHeight = startHeight;

            if (pos.includes("e")) {
              newWidth = startWidth + (moveEvent.clientX - startX);
            } else if (pos.includes("w")) {
              newWidth = startWidth - (moveEvent.clientX - startX);
            }

            if (pos.includes("s")) {
              newHeight = startHeight + (moveEvent.clientY - startY);
            } else if (pos.includes("n")) {
              newHeight = startHeight - (moveEvent.clientY - startY);
            }

            // Maintain aspect ratio for corner handles
            if (pos.length === 2) {
              if (
                Math.abs(moveEvent.clientX - startX) >
                Math.abs(moveEvent.clientY - startY)
              ) {
                newHeight = newWidth / aspectRatio;
              } else {
                newWidth = newHeight * aspectRatio;
              }
            }

            // Minimum size
            newWidth = Math.max(50, newWidth);
            newHeight = Math.max(50, newHeight);

            img.style.width = `${newWidth}px`;
            img.style.height = `${newHeight}px`;
          };

          const onMouseUp = () => {
            document.removeEventListener("mousemove", onMouseMove);
            document.removeEventListener("mouseup", onMouseUp);

            // Save to document
            if (typeof getPos === "function") {
              const pos = getPos();
              editor
                .chain()
                .focus()
                .command(({ tr }) => {
                  tr.setNodeMarkup(pos, undefined, {
                    ...node.attrs,
                    width: parseInt(img.style.width),
                    height: parseInt(img.style.height),
                  });
                  return true;
                })
                .run();
            }
          };

          document.addEventListener("mousemove", onMouseMove);
          document.addEventListener("mouseup", onMouseUp);
        });
      });

      // Show handles on hover/select
      container.addEventListener("mouseenter", () => {
        Object.values(handleElements).forEach((h) => (h.style.opacity = "1"));
        img.style.boxShadow = "0 0 0 3px rgba(99, 102, 241, 0.5)";
      });
      container.addEventListener("mouseleave", () => {
        Object.values(handleElements).forEach((h) => (h.style.opacity = "0"));
        img.style.boxShadow = "0 4px 20px rgba(0, 0, 0, 0.3)";
      });

      return {
        dom: container,
        update: (updatedNode) => {
          if (updatedNode.type.name !== this.name) return false;
          img.src = updatedNode.attrs.src;
          if (updatedNode.attrs.width) {
            img.style.width = `${updatedNode.attrs.width}px`;
          }
          if (updatedNode.attrs.height) {
            img.style.height = `${updatedNode.attrs.height}px`;
          }
          return true;
        },
        destroy: () => {},
      };
    };
  },
});

export default ResizableImage;
