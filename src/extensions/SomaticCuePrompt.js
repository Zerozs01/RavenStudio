import { Extension } from "@tiptap/core";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import {
  analyzeSomaticCueText,
  createSomaticTellPattern,
} from "../utils/somaticCuePrompt";

const somaticCuePromptKey = new PluginKey("somaticCuePrompt");

const buildParagraphDecorations = (node, nodePos) => {
  if (node.type.name !== "paragraph") return [];

  const analysis = analyzeSomaticCueText(node.textContent || "");
  if (!analysis.hasPrompt) return [];

  const decorations = [];

  node.descendants((child, pos) => {
    if (!child.isText || !child.text) return;

    const pattern = createSomaticTellPattern();
    for (const match of child.text.matchAll(pattern)) {
      const value = String(match[0] || "").trim();
      if (!value) continue;

      const from = nodePos + 1 + pos + Number(match.index || 0);
      const to = from + value.length;

      decorations.push(
        Decoration.inline(from, to, {
          class: "somatic-cue-flag",
          "data-somatic-word": value,
        }),
      );
    }
  });

  return decorations;
};

export const SomaticCuePrompt = Extension.create({
  name: "somaticCuePrompt",

  addProseMirrorPlugins() {
    return [
      new Plugin({
        key: somaticCuePromptKey,
        props: {
          decorations(state) {
            const decorations = [];

            state.doc.descendants((node, pos) => {
              decorations.push(...buildParagraphDecorations(node, pos));
            });

            return DecorationSet.create(state.doc, decorations);
          },
        },
      }),
    ];
  },
});
