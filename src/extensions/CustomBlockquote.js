/** @format */

import { Node, mergeAttributes } from "@tiptap/core";

// Custom Blockquote with background color support (Notion-style)
export const CustomBlockquote = Node.create({
  name: "blockquote",

  group: "block",
  content: "block+",
  defining: true,
  draggable: true,

  addAttributes() {
    return {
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
        parseHTML: (element) => element.style.borderLeftColor || null,
        renderHTML: (attributes) => {
          if (!attributes.borderColor) return {};
          return { style: `border-left-color: ${attributes.borderColor}` };
        },
      },
    };
  },

  parseHTML() {
    return [{ tag: "blockquote" }];
  },

  renderHTML({ HTMLAttributes, node }) {
    const styles = [];
    if (node.attrs.backgroundColor) {
      styles.push(`background-color: ${node.attrs.backgroundColor}`);
    }
    if (node.attrs.borderColor) {
      styles.push(`border-left-color: ${node.attrs.borderColor}`);
    }

    return [
      "blockquote",
      mergeAttributes(HTMLAttributes, {
        class: "quote-block",
        style: styles.join("; "),
      }),
      0,
    ];
  },

  addCommands() {
    return {
      setBlockquote:
        () =>
        ({ commands }) => {
          return commands.wrapIn(this.name);
        },
      toggleBlockquote:
        () =>
        ({ commands }) => {
          return commands.toggleWrap(this.name);
        },
      unsetBlockquote:
        () =>
        ({ commands }) => {
          return commands.lift(this.name);
        },
      setBlockquoteBackground:
        (bgColor, borderColor) =>
        ({ tr, state, dispatch }) => {
          const { selection } = state;
          const { $from } = selection;

          for (let d = $from.depth; d > 0; d--) {
            const node = $from.node(d);
            if (node.type.name === "blockquote") {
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

  addKeyboardShortcuts() {
    return {
      "Mod-Shift-b": () => this.editor.commands.toggleBlockquote(),
    };
  },
});
