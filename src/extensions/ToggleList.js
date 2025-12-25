/** @format */

import { Node, mergeAttributes } from "@tiptap/core";

// ToggleItem - Individual toggle with summary and content
export const ToggleItem = Node.create({
  name: "toggleItem",
  group: "block",
  content: "toggleSummary toggleContent",
  defining: true,
  draggable: true,

  addAttributes() {
    return {
      open: {
        default: true,
        parseHTML: (element) => element.getAttribute("data-open") !== "false",
        renderHTML: (attributes) => ({
          "data-open": attributes.open ? "true" : "false",
        }),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-item"]' }];
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "toggle-item",
        class: `toggle-item ${node.attrs.open ? "is-open" : "is-closed"}`,
      }),
      0,
    ];
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.classList.add(
        "toggle-item",
        node.attrs.open ? "is-open" : "is-closed"
      );
      dom.setAttribute("data-type", "toggle-item");
      dom.setAttribute("data-open", node.attrs.open ? "true" : "false");

      const contentDOM = document.createElement("div");
      contentDOM.classList.add("toggle-item-content");
      dom.appendChild(contentDOM);

      return {
        dom,
        contentDOM,
        update: (updatedNode) => {
          if (updatedNode.type.name !== "toggleItem") return false;
          dom.classList.toggle("is-open", updatedNode.attrs.open);
          dom.classList.toggle("is-closed", !updatedNode.attrs.open);
          dom.setAttribute(
            "data-open",
            updatedNode.attrs.open ? "true" : "false"
          );
          return true;
        },
      };
    };
  },

  addCommands() {
    return {
      toggleToggle:
        () =>
        ({ tr, state, dispatch }) => {
          const { selection } = state;
          const pos = selection.$from;

          // Find parent toggleItem
          for (let d = pos.depth; d > 0; d--) {
            const node = pos.node(d);
            if (node.type.name === "toggleItem") {
              const nodePos = pos.before(d);
              if (dispatch) {
                tr.setNodeMarkup(nodePos, undefined, {
                  ...node.attrs,
                  open: !node.attrs.open,
                });
                dispatch(tr);
              }
              return true;
            }
          }
          return false;
        },
    };
  },
});

// ToggleSummary - The clickable header part
export const ToggleSummary = Node.create({
  name: "toggleSummary",
  content: "inline*",
  defining: true,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-summary"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "toggle-summary",
        class: "toggle-summary",
      }),
      0,
    ];
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.classList.add("toggle-summary");
      dom.setAttribute("data-type", "toggle-summary");

      // Arrow indicator
      const arrow = document.createElement("span");
      arrow.classList.add("toggle-arrow");
      arrow.textContent = "▶";
      dom.appendChild(arrow);

      const contentDOM = document.createElement("span");
      contentDOM.classList.add("toggle-summary-text");
      dom.appendChild(contentDOM);

      // Handle click on summary to toggle
      dom.addEventListener("click", (e) => {
        // Only toggle if clicking on arrow or empty space, not on text being edited
        if (e.target === arrow || e.target === dom) {
          e.preventDefault();
          e.stopPropagation();
          editor.commands.toggleToggle();
        }
      });

      // Handle arrow click specifically
      arrow.addEventListener("click", (e) => {
        e.preventDefault();
        e.stopPropagation();
        editor.commands.toggleToggle();
      });

      return {
        dom,
        contentDOM,
      };
    };
  },
});

// ToggleContent - The collapsible content part
export const ToggleContent = Node.create({
  name: "toggleContent",
  content: "block+",
  defining: true,

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-content"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "toggle-content",
        class: "toggle-content",
      }),
      0,
    ];
  },
});
