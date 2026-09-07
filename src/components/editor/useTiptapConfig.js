/**
 * useTiptapConfig — Editor extensions + slash command suggestion config
 *
 * Extracted from TiptapEditor.jsx (Phase D5) to isolate
 * the Tiptap extension wiring from the component UI.
 *
 * @format
 */

import { useCallback } from "react";
import { ReactRenderer, mergeAttributes } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import TextAlign from "@tiptap/extension-text-align";
import Paragraph from "@tiptap/extension-paragraph";
import { TextStyle } from "@tiptap/extension-text-style";
import { Color } from "@tiptap/extension-color";
import FontFamily from "@tiptap/extension-font-family";
import Highlight from "@tiptap/extension-highlight";
import Placeholder from "@tiptap/extension-placeholder";
import Dropcursor from "@tiptap/extension-dropcursor";
import { ResizableImage } from "../../extensions/ResizableImage";
import GlobalDragHandle from "../../extensions/GlobalDragHandle";
import { FontSize } from "../../extensions/FontSize";
import { Callout } from "../../extensions/Callout";
import { CustomBlockquote } from "../../extensions/CustomBlockquote";
import {
  ToggleItem,
  ToggleSummary,
  ToggleContent,
} from "../../extensions/ToggleList";
import {
  SlashCommands,
  slashCommandItems,
} from "../../extensions/SlashCommands";
import SlashCommandList from "../SlashCommandList";
import CharacterMentionList from "./CharacterMentionList";
import Mention from "@tiptap/extension-mention";
import SearchAndReplace from "@sereneinserenade/tiptap-search-and-replace";
import tippy from "tippy.js";
import { SomaticCuePrompt } from "../../extensions/SomaticCuePrompt";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableHeader } from "@tiptap/extension-table-header";
import { TableCell } from "@tiptap/extension-table-cell";

/**
 * Returns the slash command suggestion config object for Tiptap.
 * Wrapped in useCallback to keep a stable reference.
 */
export function useSlashCommandSuggestion() {
  return useCallback(
    () => ({
      items: ({ query }) => {
        const q = query.toLowerCase().trim();
        if (!q) return slashCommandItems.slice(0, 10);

        return slashCommandItems
          .filter((item) => {
            const title = item.title.toLowerCase();
            const aliases = item.aliases || [];

            if (title.includes(q) || title.startsWith(q)) return true;

            for (const alias of aliases) {
              if (
                alias.toLowerCase().includes(q) ||
                alias.toLowerCase().startsWith(q)
              )
                return true;
            }

            const qNoSpace = q.replace(/\s+/g, "");
            if (title.replace(/\s+/g, "").includes(qNoSpace)) return true;

            return false;
          })
          .slice(0, 10);
      },
      render: () => {
        let component;
        let popup;

        return {
          onStart: (props) => {
            component = new ReactRenderer(SlashCommandList, {
              props,
              editor: props.editor,
            });

            if (!props.clientRect) return;

            popup = tippy("body", {
              getReferenceClientRect: props.clientRect,
              appendTo: () => document.body,
              content: component.element,
              showOnCreate: true,
              interactive: true,
              trigger: "manual",
              placement: "bottom-start",
              theme: "dark",
            });
          },
          onUpdate(props) {
            component?.updateProps(props);
            if (!props.clientRect) return;
            popup?.[0]?.setProps({
              getReferenceClientRect: props.clientRect,
            });
          },
          onKeyDown(props) {
            if (props.event.key === "Escape") {
              popup?.[0]?.hide();
              return true;
            }
            return component?.ref?.onKeyDown(props);
          },
          onExit() {
            popup?.[0]?.destroy();
            component?.destroy();
          },
        };
      },
    }),
    [],
  );
}

/**
 * Returns the character mention suggestion config object for Tiptap.
 * @param {Array} characters - The characters available in the current document
 */
export function useCharacterMentionSuggestion(characters = []) {
  return useCallback(
    () => ({
      char: "@",
      items: ({ query }) => {
        const q = query.toLowerCase().trim();
        const activeChars = characters.filter((c) => !c.isTrashed);

        if (!q) return activeChars.slice(0, 10);

        return activeChars
          .filter((item) => item.name.toLowerCase().includes(q))
          .slice(0, 10);
      },
      render: () => {
        let component;
        let popup;

        return {
          onStart: (props) => {
            component = new ReactRenderer(CharacterMentionList, {
              props,
              editor: props.editor,
            });

            if (!props.clientRect) return;

            popup = tippy("body", {
              getReferenceClientRect: props.clientRect,
              appendTo: () => document.body,
              content: component.element,
              showOnCreate: true,
              interactive: true,
              trigger: "manual",
              placement: "bottom-start",
              theme: "dark",
            });
          },
          onUpdate(props) {
            component?.updateProps(props);
            if (!props.clientRect) return;
            popup?.[0]?.setProps({
              getReferenceClientRect: props.clientRect,
            });
          },
          onKeyDown(props) {
            if (props.event.key === "Escape") {
              popup?.[0]?.hide();
              return true;
            }
            return component?.ref?.onKeyDown(props);
          },
          onExit() {
            popup?.[0]?.destroy();
            component?.destroy();
          },
        };
      },
    }),
    [characters],
  );
}

/**
 * Builds the Tiptap extensions array.
 * @param {object} options
 * @param {Function} options.getSuggestionConfig — from useSlashCommandSuggestion()
 * @param {Function} options.getCharacterMentionConfig — from useCharacterMentionSuggestion()
 * @returns {import('@tiptap/core').Extension[]}
 */
export function buildEditorExtensions({
  getSuggestionConfig,
  getCharacterMentionConfig,
}) {
  return [
    StarterKit.configure({
      heading: { levels: [1, 2, 3] },
      blockquote: false,
      dropcursor: false,
      paragraph: false, // Use our custom paragraph below
    }),
    Paragraph.extend({
      renderHTML({ HTMLAttributes }) {
        return ["p", mergeAttributes(HTMLAttributes, { "data-type": "paragraph" }), 0];
      },
    }),
    CustomBlockquote,
    TextAlign.configure({
      types: ["heading", "paragraph"],
    }),
    TextStyle,
    FontSize,
    FontFamily,
    Color,
    Highlight.configure({ multicolor: true }),
    Callout,
    ResizableImage.configure({
      inline: false,
      allowBase64: false,
    }),
    Dropcursor.configure({
      color: "#6366f1",
      width: 3,
    }),
    GlobalDragHandle.configure({
      dragHandleWidth: 20,
      scrollTreshold: 100,
      nested: true, // Crucial for nested block dragging
      customNodes: ["paragraph", "callout", "info", "warning", "success", "error", "table"],
    }),
    Table.configure({
      resizable: true,
      HTMLAttributes: {
        class: "raven-table",
      },
    }),
    TableRow,
    TableHeader,
    TableCell,
    Placeholder.configure({
      placeholder: ({ node }) => {
        if (node.type.name === "toggleSummary") {
          switch (node.attrs.level) {
            case 1:
              return "Heading 1";
            case 2:
              return "Heading 2";
            case 3:
              return "Heading 3";
            default:
              return "Toggle";
          }
        }
        return "พิมพ์ / เพื่อเรียกใช้คำสั่ง...";
      },
      includeChildren: true,
      showOnlyWhenEditable: false,
      showOnlyCurrent: false, // Prevents placeholder from hiding just because it lost focus
    }),
    ToggleItem,
    ToggleSummary,
    ToggleContent,
    SlashCommands.configure({
      suggestion: getSuggestionConfig(),
    }),
    Mention.configure({
      HTMLAttributes: {
        class:
          "mention-node px-1.5 py-0.5 rounded-md font-bold text-[#FF8705] bg-[#FF8705]/10 border border-[#FF8705]/30 shadow cursor-pointer",
      },
      suggestion: getCharacterMentionConfig
        ? getCharacterMentionConfig()
        : undefined,
    }),
    SearchAndReplace.configure({
      searchResultClass: "bg-[#92AEFF]/40 text-[#111] rounded px-0.5",
      caseSensitive: false,
      disableRegex: false,
    }),
    SomaticCuePrompt,
  ];
}

/**
 * Generates the prose class string based on editor modes.
 */
export function getEditorProseClass(isIncognito, isRawMode) {
  return `prose prose-invert max-w-none focus:outline-none min-h-[400px] transition-all duration-500 leading-relaxed ${isIncognito ? "blur-3xl opacity-5 select-none grayscale" : "opacity-100"} ${isRawMode ? "prose-red" : "prose-indigo"}`;
}
