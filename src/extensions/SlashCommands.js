/** @format */

import { Extension } from "@tiptap/core";
import Suggestion from "@tiptap/suggestion";
import { debugLog } from "../utils/debug";

export const SlashCommands = Extension.create({
  name: "slashCommands",

  addOptions() {
    return {
      suggestion: {
        char: "/",
        allowSpaces: true, // Allow spaces in query for commands like "/turn heading"
        command: ({ editor, range, props }) => {
          props.command({ editor, range });
        },
      },
    };
  },

  addProseMirrorPlugins() {
    return [
      Suggestion({
        editor: this.editor,
        ...this.options.suggestion,
      }),
    ];
  },
});

// Slash Command Items
export const slashCommandItems = [
  {
    title: "Heading 1",
    description: "หัวข้อใหญ่",
    icon: "H1",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setNode("heading", { level: 1 })
        .run();
    },
  },
  {
    title: "Heading 2",
    description: "หัวข้อรอง",
    icon: "H2",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setNode("heading", { level: 2 })
        .run();
    },
  },
  {
    title: "Heading 3",
    description: "หัวข้อย่อย",
    icon: "H3",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setNode("heading", { level: 3 })
        .run();
    },
  },
  {
    title: "Bullet List",
    description: "รายการแบบจุด",
    icon: "•",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run();
    },
  },
  {
    title: "Numbered List",
    description: "รายการแบบตัวเลข",
    icon: "1.",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run();
    },
  },
  {
    title: "Quote",
    description: "ข้อความอ้างอิง",
    icon: '"',
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBlockquote().run();
    },
  },
  {
    title: "Code Block",
    description: "บล็อกโค้ด",
    icon: "</>",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    },
  },
  {
    title: "Divider",
    description: "เส้นแบ่ง",
    icon: "—",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setHorizontalRule().run();
    },
  },
  {
    title: "Bold",
    description: "ตัวหนา",
    icon: "B",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBold().run();
    },
  },
  {
    title: "Italic",
    description: "ตัวเอียง",
    icon: "I",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleItalic().run();
    },
  },
  {
    title: "Highlight",
    description: "ไฮไลท์สีเหลือง",
    icon: "🖍",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .toggleHighlight({ color: "#fef08a" })
        .run();
    },
  },
  {
    title: "Callout",
    description: "กล่องข้อความสำคัญ 💡",
    icon: "💡",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "callout",
          attrs: { type: "info" },
          content: [{ type: "paragraph" }],
        })
        .run();
    },
  },
  {
    title: "Warning Callout",
    description: "กล่องเตือน ⚠️",
    icon: "⚠️",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "callout",
          attrs: { type: "warning" },
          content: [{ type: "paragraph" }],
        })
        .run();
    },
  },
  {
    title: "Success Callout",
    description: "กล่องสำเร็จ ✅",
    icon: "✅",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "callout",
          attrs: { type: "success" },
          content: [{ type: "paragraph" }],
        })
        .run();
    },
  },
  {
    title: "Error Callout",
    description: "กล่องข้อผิดพลาด ❌",
    icon: "❌",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "callout",
          attrs: { type: "error" },
          content: [{ type: "paragraph" }],
        })
        .run();
    },
  },
  {
    title: "Toggle",
    description: "รายการแบบพับได้",
    icon: "▶",
    aliases: ["toggle", "collapsible", "dropdown"],
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "toggleItem",
          attrs: { open: true },
          content: [
            {
              type: "toggleSummary",
              content: [{ type: "text", text: "Click to toggle" }],
            },
            {
              type: "toggleContent",
              content: [
                {
                  type: "paragraph",
                  content: [{ type: "text", text: "Hidden content here..." }],
                },
              ],
            },
          ],
        })
        .run();
    },
  },
  {
    title: "Page",
    description: "สร้างหน้าย่อย (Sub-page)",
    icon: "📄",
    aliases: ["page", "subpage"],
    isPage: true,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      window.dispatchEvent(
        new CustomEvent("raven:create-subpage", {
          detail: { cursorPos: editor.state.selection.anchor },
        })
      );
    },
  },
  // --- TURN COMMANDS (Convert block type) ---
  {
    title: "turn h1",
    description: "เปลี่ยนเป็น Heading 1",
    icon: "H1",
    aliases: ["turn heading 1", "turn h1", "h1"],
    category: "turn",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setNode("heading", { level: 1 })
        .run();
    },
  },
  {
    title: "turn h2",
    description: "เปลี่ยนเป็น Heading 2",
    icon: "H2",
    aliases: ["turn heading 2", "turn h2", "h2"],
    category: "turn",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setNode("heading", { level: 2 })
        .run();
    },
  },
  {
    title: "turn h3",
    description: "เปลี่ยนเป็น Heading 3",
    icon: "H3",
    aliases: ["turn heading 3", "turn h3", "h3"],
    category: "turn",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .setNode("heading", { level: 3 })
        .run();
    },
  },
  {
    title: "turn text",
    description: "เปลี่ยนเป็นข้อความปกติ",
    icon: "¶",
    aliases: ["turn paragraph", "turn text", "turn p", "paragraph"],
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setParagraph().run();
    },
  },
  {
    title: "turn bullet",
    description: "เปลี่ยนเป็นรายการแบบจุด",
    icon: "•",
    aliases: ["turn bullet", "turn list", "bullet list"],
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run();
    },
  },
  {
    title: "turn number",
    description: "เปลี่ยนเป็นรายการแบบตัวเลข",
    icon: "1.",
    aliases: ["turn numbered", "turn number", "numbered list", "ordered list"],
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run();
    },
  },
  {
    title: "turn quote",
    description: "เปลี่ยนเป็นข้อความอ้างอิง",
    icon: '"',
    aliases: ["turn quote", "turn blockquote", "quote"],
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBlockquote().run();
    },
  },
  {
    title: "turn code",
    description: "เปลี่ยนเป็นบล็อกโค้ด",
    icon: "</>",
    aliases: ["turn code", "turn codeblock", "code block"],
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    },
  },
  // --- SCENARIO GACHA COMMANDS ---
  {
    title: "Scenario Gacha",
    description: "🎲 สุ่มพล็อตเรื่องฝึกฝน (Role/Mood/Condition/Setting)",
    icon: "🎰",
    aliases: ["gacha", "random", "plot", "scenario", "สุ่ม"],
    category: "gacha",
    command: ({ editor, range }) => {
      // Dynamic import to avoid circular dependency
      import("../utils/ScenarioGenerator.js").then(
        ({ generateScenarioBlock }) => {
          const content = generateScenarioBlock();
          editor
            .chain()
            .focus()
            .deleteRange(range)
            .insertContent(content)
            .run();
        }
      );
    },
  },
  {
    title: "Quick Gacha",
    description: "⚡ สุ่มด่วน (เฉพาะ Role + Mood)",
    icon: "⚡",
    aliases: ["quick", "fast", "simple", "ด่วน"],
    category: "gacha",
    command: ({ editor, range }) => {
      import("../utils/ScenarioGenerator.js").then(
        ({ generateQuickScenario }) => {
          const content = generateQuickScenario();
          editor
            .chain()
            .focus()
            .deleteRange(range)
            .insertContent(content)
            .run();
        }
      );
    },
  },
  // --- IMAGE FROM RESEARCH ---
  {
    title: "Image",
    description: "🖼️ แทรกรูปภาพจาก Research",
    icon: "🖼️",
    aliases: ["image", "img", "picture", "photo", "research", "รูป", "ภาพ"],
    category: "media",
    command: ({ editor, range }) => {
      // Delete the slash command text first
      editor.chain().focus().deleteRange(range).run();

      // Dispatch event to open Research Browser Modal
      // Store editor reference for later insertion
      window.dispatchEvent(
        new CustomEvent("raven:open-research-browser", {
          detail: {
            editorId: editor.options.element?.id || "main-editor",
            insertCallback: (imageUrl) => {
              if (imageUrl && editor) {
                editor.chain().focus().setImage({ src: imageUrl }).run();
                debugLog("📸 Inserted image from Research:", imageUrl);
              }
            },
          },
        })
      );
    },
  },
];
