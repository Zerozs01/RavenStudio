/** @format */

import { Extension } from "@tiptap/core";
import Suggestion from "@tiptap/suggestion";

export const SlashCommands = Extension.create({
  name: "slashCommands",

  addOptions() {
    return {
      suggestion: {
        char: "/",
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
    title: "Toggle List",
    description: "รายการแบบพับได้",
    icon: "▶",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent(
          `<details><summary>Toggle title</summary><p>Hidden content...</p></details>`
        )
        .run();
    },
  },
  {
    title: "Page",
    description: "สร้างหน้าย่อย (Sub-page)",
    icon: "📄",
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
    title: "Turn into Heading 1",
    description: "เปลี่ยนเป็นหัวข้อใหญ่",
    icon: "↩H1",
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
    title: "Turn into Heading 2",
    description: "เปลี่ยนเป็นหัวข้อรอง",
    icon: "↩H2",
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
    title: "Turn into Heading 3",
    description: "เปลี่ยนเป็นหัวข้อย่อย",
    icon: "↩H3",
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
    title: "Turn into Paragraph",
    description: "เปลี่ยนเป็นข้อความปกติ",
    icon: "↩¶",
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).setParagraph().run();
    },
  },
  {
    title: "Turn into Bullet List",
    description: "เปลี่ยนเป็นรายการแบบจุด",
    icon: "↩•",
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBulletList().run();
    },
  },
  {
    title: "Turn into Numbered List",
    description: "เปลี่ยนเป็นรายการแบบตัวเลข",
    icon: "↩1.",
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleOrderedList().run();
    },
  },
  {
    title: "Turn into Quote",
    description: "เปลี่ยนเป็นข้อความอ้างอิง",
    icon: '↩"',
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleBlockquote().run();
    },
  },
  {
    title: "Turn into Code Block",
    description: "เปลี่ยนเป็นบล็อกโค้ด",
    icon: "↩</>",
    category: "turn",
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).toggleCodeBlock().run();
    },
  },
];
