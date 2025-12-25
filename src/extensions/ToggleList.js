/** @format */

import { Node, mergeAttributes } from "@tiptap/core";

export const ToggleList = Node.create({
  name: "toggleList",
  group: "block",
  content: "toggleItem+",

  parseHTML() {
    return [{ tag: 'div[data-type="toggle-list"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    return [
      "div",
      mergeAttributes(HTMLAttributes, {
        "data-type": "toggle-list",
        class: "toggle-list",
      }),
      0,
    ];
  },
});

export const ToggleItem = Node.create({
  name: "toggleItem",
  group: "block",
  content: "paragraph block*",
  defining: true,

  addAttributes() {
    return {
      isOpen: {
        default: false,
        parseHTML: (element) => element.getAttribute("data-open") === "true",
        renderHTML: (attributes) => ({ "data-open": attributes.isOpen }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "details" }];
  },

  renderHTML({ HTMLAttributes, node }) {
    return [
      "details",
      mergeAttributes(HTMLAttributes, {
        class: "toggle-item",
        open: node.attrs.isOpen ? "open" : null,
      }),
      ["summary", { class: "toggle-summary" }, 0],
    ];
  },

  addCommands() {
    return {
      setToggleList:
        () =>
        ({ commands }) => {
          return commands.insertContent({
            type: "toggleList",
            content: [
              {
                type: "toggleItem",
                content: [{ type: "paragraph" }],
              },
            ],
          });
        },
    };
  },
});
