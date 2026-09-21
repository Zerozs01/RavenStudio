/** @format */

import { Node, mergeAttributes } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Fragment } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";

/**
 * Unwrap toggle structures from a Fragment.
 * When content is dragged from inside a toggle, the HTML serialization
 * may include toggle wrappers (toggleItem, toggleContent, toggleSummary).
 * This extracts the actual block content as plain paragraphs/blocks.
 */
function unwrapToggleContent(fragment, schema) {
  const blocks = [];
  fragment.forEach((node) => {
    if (node.type.name === "toggleItem") {
      // Extract summary text as a paragraph (child 0 = toggleSummary)
      if (node.childCount >= 1) {
        const summary = node.child(0); // toggleSummary
        if (summary.content.size > 0) {
          const para = schema.nodes.paragraph.create(null, summary.content);
          blocks.push(para);
        }
      }
      // Extract content children as flat blocks (child 1 = toggleContent)
      if (node.childCount >= 2) {
        const content = node.child(1); // toggleContent
        content.forEach((child) => {
          // Recursively unwrap nested toggles
          if (child.type.name === "toggleItem") {
            const innerBlocks = unwrapToggleContent(Fragment.from(child), schema);
            innerBlocks.forEach((b) => blocks.push(b));
          } else {
            blocks.push(child);
          }
        });
      }
    } else if (node.type.name === "toggleContent") {
      // Unwrap toggleContent wrapper
      node.forEach((child) => blocks.push(child));
    } else if (node.type.name === "toggleSummary") {
      // Convert summary to paragraph
      if (node.content.size > 0) {
        const para = schema.nodes.paragraph.create(null, node.content);
        blocks.push(para);
      }
    } else {
      blocks.push(node);
    }
  });
  return blocks;
}

/**
 * Check if a Fragment contains any toggle nodes that need unwrapping.
 */
function hasToggleNodes(fragment) {
  let found = false;
  fragment.forEach((node) => {
    if (
      node.type.name === "toggleItem" ||
      node.type.name === "toggleContent" ||
      node.type.name === "toggleSummary"
    ) {
      found = true;
    }
  });
  return found;
}

export const ToggleItem = Node.create({
  name: "toggleItem",
  group: "block",
  content: "toggleSummary toggleContent",
  defining: false, // Ensure content can be dragged out without the wrapper
  draggable: false, // Handled by arrow handle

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

  addProseMirrorPlugins() {
    const dropHandlerKey = new PluginKey("toggleDropHandler");

    return [
      new Plugin({
        key: dropHandlerKey,
        state: {
          init() {
            return { targetPos: null };
          },
          apply(tr, value) {
            const meta = tr.getMeta(dropHandlerKey);
            if (meta) return meta;
            if (value.targetPos !== null) {
              return { targetPos: tr.mapping.map(value.targetPos) };
            }
            return value;
          },
        },
        props: {
          decorations(state) {
            const pluginState = this.getState(state);
            if (pluginState && pluginState.targetPos !== null) {
              const node = state.doc.nodeAt(pluginState.targetPos);
              if (node && node.type.name === "toggleItem") {
                return DecorationSet.create(state.doc, [
                  Decoration.node(pluginState.targetPos, pluginState.targetPos + node.nodeSize, {
                    class: "toggle-drop-target",
                  }),
                ]);
              }
            }
            return DecorationSet.empty;
          },
          handleDOMEvents: {
            dragover: (view, event) => {
              const coords = { left: event.clientX, top: event.clientY };
              const posData = view.posAtCoords(coords);
              if (!posData) return false;

              const resolvedPos = view.state.doc.resolve(posData.pos);
              let toggleItemPos = null;
              let isClosed = false;

              for (let d = resolvedPos.depth; d > 0; d--) {
                const node = resolvedPos.node(d);
                if (node.type.name === "toggleItem") {
                  toggleItemPos = resolvedPos.before(d);
                  isClosed = !node.attrs.open;
                  break;
                }
              }

              const pluginState = dropHandlerKey.getState(view.state);

              if (toggleItemPos !== null) {
                if (pluginState.targetPos !== toggleItemPos) {
                  view.dispatch(view.state.tr.setMeta(dropHandlerKey, { targetPos: toggleItemPos }));

                  if (view._toggleDragTimer) clearTimeout(view._toggleDragTimer);
                  if (isClosed) {
                    view._toggleDragTimer = setTimeout(() => {
                      const node = view.state.doc.nodeAt(toggleItemPos);
                      if (node && node.type.name === "toggleItem" && !node.attrs.open) {
                        const tr = view.state.tr.setNodeMarkup(toggleItemPos, undefined, {
                          ...node.attrs,
                          open: true,
                        });
                        tr.setMeta(dropHandlerKey, { targetPos: toggleItemPos });
                        view.dispatch(tr);
                      }
                    }, 400);
                  }
                }
              } else if (pluginState.targetPos !== null) {
                view.dispatch(view.state.tr.setMeta(dropHandlerKey, { targetPos: null }));
                if (view._toggleDragTimer) clearTimeout(view._toggleDragTimer);
              }

              return false;
            },
            dragleave: (view, event) => {
              const editorContainer = view.dom.parentNode;
              if (!editorContainer || !editorContainer.contains(event.relatedTarget)) {
                const pluginState = dropHandlerKey.getState(view.state);
                if (pluginState.targetPos !== null) {
                  view.dispatch(view.state.tr.setMeta(dropHandlerKey, { targetPos: null }));
                }
                if (view._toggleDragTimer) clearTimeout(view._toggleDragTimer);
              }
              return false;
            },
            drop: (view) => {
              const pluginState = dropHandlerKey.getState(view.state);
              if (pluginState && pluginState.targetPos !== null) {
                view.dispatch(view.state.tr.setMeta(dropHandlerKey, { targetPos: null }));
              }
              if (view._toggleDragTimer) clearTimeout(view._toggleDragTimer);
              return false;
            },
            dragend: (view) => {
              const pluginState = dropHandlerKey.getState(view.state);
              if (pluginState && pluginState.targetPos !== null) {
                view.dispatch(view.state.tr.setMeta(dropHandlerKey, { targetPos: null }));
              }
              if (view._toggleDragTimer) clearTimeout(view._toggleDragTimer);
              return false;
            },
          },
          handleDrop(view, event, slice, moved) {
            const coords = { left: event.clientX, top: event.clientY };
            const posData = view.posAtCoords(coords);
            if (!posData) return false;

            const resolvedPos = view.state.doc.resolve(posData.pos);

            // Find the nearest toggleItem ancestor at any depth
            let toggleItemDepth = null;
            for (let d = resolvedPos.depth; d > 0; d--) {
              const node = resolvedPos.node(d);
              if (node.type.name === "toggleItem") {
                toggleItemDepth = d;
                break;
              }
            }

            // Bail out if not dropping over a toggle area at all
            if (toggleItemDepth === null) return false;

            const toggleItem = resolvedPos.node(toggleItemDepth);
            if (!toggleItem || toggleItem.type.name !== "toggleItem") return false;

            const { from, to } = view.state.selection;
            const toggleItemPos = resolvedPos.before(toggleItemDepth);

            // Prevent dropping an item into itself
            if (moved && posData.pos >= from && posData.pos <= to) {
              return false;
            }

            const parent = resolvedPos.parent;
            const isDropOnSummary = parent.type.name === "toggleSummary";
            const isClosed = !toggleItem.attrs.open;

            // Find the toggleContent node and its position
            if (toggleItem.childCount < 2) return false; // Guard: malformed toggle
            const summarySize = toggleItem.child(0).nodeSize;
            const toggleContentNode = toggleItem.child(1);
            const toggleContentStart = toggleItemPos + 1 + summarySize;

            // Check if the toggle content just has one empty paragraph placeholder
            const isEmptyPara =
              toggleContentNode &&
              toggleContentNode.childCount === 1 &&
              toggleContentNode.child(0).type.name === "paragraph" &&
              toggleContentNode.child(0).content.size === 0;

            // CASE 1: Drop on summary or on a closed toggle → insert at bottom
            if (isDropOnSummary || isClosed) {
              event.preventDefault();

              const topInsertPos = toggleContentStart + 1;
              const bottomInsertPos = toggleContentStart + toggleContentNode.nodeSize - 1;

              let tr = view.state.tr;
              if (moved) {
                tr.deleteSelection();
              }

              // Unwrap any toggle structures from the slice
              const contentToInsert = hasToggleNodes(slice.content)
                ? Fragment.from(unwrapToggleContent(slice.content, view.state.schema))
                : slice.content;

              if (isEmptyPara) {
                const mappedInsertPos = tr.mapping.map(topInsertPos);
                tr.replaceWith(mappedInsertPos, mappedInsertPos + 2, contentToInsert);
              } else {
                const mappedBottomPos = tr.mapping.map(bottomInsertPos);
                tr.insert(mappedBottomPos, contentToInsert);
              }

              const mappedToggleItemPos = tr.mapping.map(toggleItemPos);
              tr.setNodeMarkup(mappedToggleItemPos, undefined, {
                ...toggleItem.attrs,
                open: true,
              });

              view.dispatch(tr);
              return true;
            }

            // CASE 2: Drop inside the content area of an OPEN toggle
            // We handle this ourselves because ProseMirror's default drop
            // creates extra nesting inside custom node structures like toggleContent.
            let isInsideToggleContent = false;
            for (let d = resolvedPos.depth; d > 0; d--) {
              if (resolvedPos.node(d).type.name === "toggleContent") {
                isInsideToggleContent = true;
                break;
              }
            }

            if (isInsideToggleContent) {
              event.preventDefault();

              // Find the correct block boundary position inside toggleContent
              // We want to insert BETWEEN block nodes, at the nearest boundary
              let insertPos = posData.pos;

              // Walk up to find the direct child block of toggleContent
              for (let d = resolvedPos.depth; d > 0; d--) {
                if (resolvedPos.node(d).type.name === "toggleContent") {
                  if (d < resolvedPos.depth) {
                    const targetBlockPos = resolvedPos.before(d + 1);
                    let isTopHalf = false;
                    let targetDOM = view.nodeDOM(targetBlockPos);
                    if (!(targetDOM instanceof HTMLElement)) {
                      targetDOM = event.target?.closest?.('.ProseMirror > *, [data-type="toggle-content"] > *');
                    }
                    if (targetDOM instanceof HTMLElement) {
                      const rect = targetDOM.getBoundingClientRect();
                      isTopHalf = event.clientY < rect.top + rect.height / 2;
                    }
                    insertPos = isTopHalf ? targetBlockPos : resolvedPos.after(d + 1);
                  } else {
                    // We're directly inside toggleContent — use the position as-is
                    // (between child blocks)
                    insertPos = posData.pos;
                  }
                  break;
                }
              }

              let tr = view.state.tr;
              if (moved) {
                tr.deleteSelection();
              }

              // Unwrap any toggle structures from the slice
              const contentToInsert = hasToggleNodes(slice.content)
                ? Fragment.from(unwrapToggleContent(slice.content, view.state.schema))
                : slice.content;

              if (isEmptyPara) {
                const mappedInsertPos = tr.mapping.map(toggleContentStart + 1);
                tr.replaceWith(mappedInsertPos, mappedInsertPos + 2, contentToInsert);
              } else {
                const mappedInsertPos = tr.mapping.map(insertPos);
                tr.insert(mappedInsertPos, contentToInsert);
              }
              view.dispatch(tr);
              return true;
            }

            return false;
          },
        },
      }),
    ];
  },
});

export const ToggleSummary = Node.create({
  name: "toggleSummary",
  content: "inline*",
  defining: false,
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
  content: "block*",
  defining: false,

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
