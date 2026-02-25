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
      backgroundColor: {
        default: null,
        parseHTML: (element) => element.style.backgroundColor || null,
        renderHTML: (attributes) => {
          if (!attributes.backgroundColor) return {};
          return { style: `background-color: ${attributes.backgroundColor}` };
        },
      },
      borderColor: {
        default: null,
        parseHTML: (element) => element.style.borderColor || null,
        renderHTML: (attributes) => {
          if (!attributes.borderColor) return {};
          return { style: `border-color: ${attributes.borderColor}` };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-item"]' }];
  },

  renderHTML({ HTMLAttributes, node }) {
    const styles = [];
    if (node.attrs.backgroundColor) {
      styles.push(`background-color: ${node.attrs.backgroundColor}`);
    }
    if (node.attrs.borderColor) {
      styles.push(`border-color: ${node.attrs.borderColor}`);
    }

    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "toggle-item",
        class: `toggle-item ${node.attrs.open ? "is-open" : "is-closed"}`,
        style: styles.join("; "),
      }),
      0,
    ];
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.classList.add(
        "toggle-item",
        node.attrs.open ? "is-open" : "is-closed",
      );
      dom.setAttribute("data-type", "toggle-item");
      dom.setAttribute("data-open", node.attrs.open ? "true" : "false");

      // Apply background color
      if (node.attrs.backgroundColor) {
        dom.style.backgroundColor = node.attrs.backgroundColor;
      }
      if (node.attrs.borderColor) {
        dom.style.borderColor = node.attrs.borderColor;
      }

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
            updatedNode.attrs.open ? "true" : "false",
          );
          // Update background
          dom.style.backgroundColor = updatedNode.attrs.backgroundColor || "";
          dom.style.borderColor = updatedNode.attrs.borderColor || "";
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
      setToggleBackground:
        (bgColor, borderColor) =>
        ({ tr, state, dispatch }) => {
          const { selection } = state;
          const { $from } = selection;

          for (let d = $from.depth; d > 0; d--) {
            const node = $from.node(d);
            if (node.type.name === "toggleItem") {
              const pos = $from.before(d);
              if (dispatch) {
                tr.setNodeMarkup(pos, undefined, {
                  ...node.attrs,
                  backgroundColor: bgColor,
                  borderColor: borderColor,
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

  addAttributes() {
    return {
      level: {
        default: null,
        parseHTML: (element) => {
          const level = element.getAttribute("data-level");
          return level ? parseInt(level, 10) : null;
        },
        renderHTML: (attributes) => {
          if (!attributes.level) return {};
          return { "data-level": attributes.level };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-summary"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const classes = ["toggle-summary"];
    if (HTMLAttributes["data-level"]) {
      classes.push(`toggle-heading-${HTMLAttributes["data-level"]}`);
    }
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "toggle-summary",
        class: classes.join(" "),
      }),
      0,
    ];
  },

  addNodeView() {
    return ({ node, getPos, editor }) => {
      const dom = document.createElement("div");
      dom.classList.add("toggle-summary");
      dom.setAttribute("data-type", "toggle-summary");

      // Arrow indicator (also acts as drag handle)
      const arrow = document.createElement("span");
      arrow.classList.add("toggle-arrow");
      arrow.textContent = "▶";
      arrow.setAttribute("data-drag-handle", "true");
      arrow.setAttribute("draggable", "true");
      dom.appendChild(arrow);

      const contentDOM = document.createElement("span");
      contentDOM.classList.add("toggle-summary-text");
      if (node.attrs.level) {
        dom.classList.add(`toggle-heading-${node.attrs.level}`);
        dom.setAttribute("data-level", node.attrs.level);
        // Map level to native heading style elements visually via CSS
      }
      dom.appendChild(contentDOM);

      const handleToggle = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (typeof getPos === "function") {
          const summaryPos = getPos();
          const itemPos = summaryPos - 1;
          const itemNode = editor.state.doc.nodeAt(itemPos);
          if (itemNode && itemNode.type.name === "toggleItem") {
            const tr = editor.state.tr.setNodeMarkup(itemPos, undefined, {
              ...itemNode.attrs,
              open: !itemNode.attrs.open,
            });
            editor.view.dispatch(tr);
          }
        }
      };

      // Handle click on summary to toggle
      dom.addEventListener("click", (e) => {
        // Only toggle if clicking on arrow or empty space, not on text being edited
        if (e.target === arrow || e.target === dom) {
          handleToggle(e);
        }
      });

      // Handle arrow click specifically
      arrow.addEventListener("click", handleToggle);

      // Select the parent toggleItem on mousedown to enable dragging the whole block
      arrow.addEventListener("mousedown", (e) => {
        if (e.button === 0 && typeof getPos === "function") {
          const itemPos = getPos() - 1;
          editor.commands.setNodeSelection(itemPos);
        }
      });

      // Helper to get placeholder
      const getPlaceholder = (level) => {
        if (level === 1) return "Heading 1";
        if (level === 2) return "Heading 2";
        if (level === 3) return "Heading 3";
        return "Toggle";
      };

      // Initial empty state
      if (!node.textContent) {
        contentDOM.classList.add("is-empty");
        contentDOM.setAttribute(
          "data-placeholder",
          getPlaceholder(node.attrs.level),
        );
      }

      return {
        dom,
        contentDOM,
        update: (updatedNode) => {
          if (updatedNode.type.name !== "toggleSummary") return false;

          if (updatedNode.attrs.level) {
            dom.setAttribute("data-level", updatedNode.attrs.level);
            dom.className = `toggle-summary toggle-heading-${updatedNode.attrs.level}`;
          } else {
            dom.removeAttribute("data-level");
            dom.className = "toggle-summary";
          }

          if (!updatedNode.textContent) {
            contentDOM.classList.add("is-empty");
            contentDOM.setAttribute(
              "data-placeholder",
              getPlaceholder(updatedNode.attrs.level),
            );
          } else {
            contentDOM.classList.remove("is-empty");
            contentDOM.removeAttribute("data-placeholder");
          }

          return true;
        },
      };
    };
  },

  addKeyboardShortcuts() {
    return {
      Backspace: () => {
        const { state } = this.editor;
        const { selection } = state;
        const { $from, empty } = selection;

        if (!empty) return false;

        // If backspacing at the very start of an empty toggle summary
        if (
          $from.parent.type.name === "toggleSummary" &&
          $from.parentOffset === 0
        ) {
          const toggleItemDepth = $from.depth - 1;
          const toggleItem = $from.node(toggleItemDepth);

          if (toggleItem && toggleItem.type.name === "toggleItem") {
            const pos = $from.before(toggleItemDepth);
            const end = $from.after(toggleItemDepth);

            // If the summary is empty
            if ($from.parent.textContent === "") {
              // 1. Delete the entire empty toggle and insert a paragraph instead (Notion-like)
              this.editor
                .chain()
                .deleteRange({ from: pos, to: end })
                .insertContent({ type: "paragraph" })
                .run();
              return true;
            } else {
              // 2. Summary has text, but user hit backspace at the very beginning.
              // Convert the toggle into a normal text block (unwrap it).
              this.editor
                .chain()
                .deleteRange({ from: pos, to: end })
                .insertContent({
                  type: "paragraph",
                  content: $from.parent.content.toJSON(),
                })
                .run();
              return true;
            }
          }
        }
        return false;
      },
      Enter: () => {
        const { state } = this.editor;
        const { selection } = state;
        const { $from, empty } = selection;

        if (!empty) return false;

        if ($from.parent.type.name === "toggleSummary") {
          const toggleItemDepth = $from.depth - 1;
          const pos = $from.before(toggleItemDepth);
          const end = $from.after(toggleItemDepth);

          // If summary is completely empty and user hits enter, convert it to a normal paragraph
          if ($from.parent.textContent === "") {
            this.editor
              .chain()
              .deleteRange({ from: pos, to: end })
              .insertContent({ type: "paragraph" })
              .run();
            return true;
          }

          // If user hits enter at the very end of the summary text, create a NEW toggle of the same level below
          if ($from.parentOffset === $from.parent.content.size) {
            const level = $from.parent.attrs.level;
            this.editor
              .chain()
              .insertContentAt(end, {
                type: "toggleItem",
                attrs: { open: false },
                content: [
                  { type: "toggleSummary", attrs: { level } },
                  { type: "toggleContent", content: [{ type: "paragraph" }] },
                ],
              })
              // Node size is predictable: `end` is just outside the current item,
              // +1 steps into the new toggleItem, +2 steps into its toggleSummary for the cursor.
              .setTextSelection(end + 2)
              .scrollIntoView()
              .run();
            return true;
          }
        }
        return false;
      },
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
