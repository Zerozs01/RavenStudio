/** @format */

import { Extension } from "@tiptap/core";

export const CustomClasses = Extension.create({
  name: "customClasses",

  addOptions() {
    return {
      types: ["heading", "paragraph"],
    };
  },

  addGlobalAttributes() {
    return [
      {
        types: this.options.types,
        attributes: {
          class: {
            default: null,
            parseHTML: (element) => element.getAttribute("class"),
            renderHTML: (attributes) => {
              if (!attributes.class) {
                return {};
              }

              return {
                class: attributes.class,
              };
            },
          },
        },
      },
    ];
  },
});
