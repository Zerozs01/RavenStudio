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

// Helper for Turn Toggle commands
const turnIntoToggle = (editor, range, level = null) => {
  // If we are ALREADY inside a toggle summary, just update the level!
  // This prevents creating nested toggles that break the UI.
  if (editor.isActive("toggleSummary")) {
    editor
      .chain()
      .focus()
      .deleteRange(range)
      .updateAttributes("toggleSummary", { level })
      .run();
    return;
  }

  const { $from } = editor.state.selection;
  const blockPos = $from.before($from.depth);
  const blockEnd = $from.after($from.depth);

  // Extract text avoiding slash command text
  const textBefore = editor.state.doc.textBetween($from.start($from.depth), range.from, " ");
  const textAfter = editor.state.doc.textBetween(range.to, $from.end($from.depth), " ");
  const title = (textBefore + textAfter).trim();

  // Create empty content if no text, otherwise insert text node
  const summaryContent = title ? [{ type: "text", text: title }] : [];

  editor
    .chain()
    .focus()
    .insertContentAt(
      { from: blockPos, to: blockEnd },
      {
        type: "toggleItem",
        attrs: { open: false },
        content: [
          {
            type: "toggleSummary",
            attrs: { level: level },
            content: summaryContent,
          },
          {
            type: "toggleContent",
            content: [{ type: "paragraph" }],
          },
        ],
      }
    )
    .run();
};

// Helper for converting blocks out of toggle
const setStandardBlock = (editor, range, nodeType, attrs = {}) => {
  editor.chain().focus().deleteRange(range).run();

  if (editor.isActive("toggleSummary")) {
    const { state } = editor;
    const { $from } = state.selection;

    let toggleItemDepth = -1;
    for (let i = $from.depth; i > 0; i--) {
      if ($from.node(i).type.name === "toggleItem") {
        toggleItemDepth = i;
        break;
      }
    }

    if (toggleItemDepth !== -1) {
      const toggleItem = $from.node(toggleItemDepth);
      const pos = $from.before(toggleItemDepth);
      const end = $from.after(toggleItemDepth);

      let contentBlocks = [];
      const summaryContent =
        toggleItem.childCount > 0 &&
        toggleItem.child(0).type.name === "toggleSummary"
          ? toggleItem.child(0).content.toJSON() || []
          : [];

      if (
        toggleItem.childCount > 1 &&
        toggleItem.child(1).type.name === "toggleContent"
      ) {
        toggleItem.child(1).forEach((contentBlock) => {
          contentBlocks.push(contentBlock.toJSON());
        });
      }

      const pBlock = {
        type: "paragraph",
        content: summaryContent,
      };

      editor
        .chain()
        .focus()
        .deleteRange({ from: pos, to: end })
        .insertContentAt(pos, [pBlock, ...contentBlocks])
        .setTextSelection(pos + 1)
        .run();
    }
  }

  const chain = editor.chain().focus();
  if (nodeType === "paragraph") {
    chain.setParagraph().run();
  } else if (nodeType === "bulletList") {
    chain.toggleBulletList().run();
  } else if (nodeType === "orderedList") {
    chain.toggleOrderedList().run();
  } else if (nodeType === "blockquote") {
    chain.toggleBlockquote().run();
  } else if (nodeType === "codeBlock") {
    chain.toggleCodeBlock().run();
  } else {
    chain.setNode(nodeType, attrs).run();
  }
};

// Slash Command Items
export const slashCommandItems = [
  {
    title: "Heading 1",
    description: "หัวข้อใหญ่",
    icon: "H1",
    isActive: (editor) => editor.isActive("heading", { level: 1 }),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "heading", { level: 1 }),
  },
  {
    title: "Heading 2",
    description: "หัวข้อรอง",
    icon: "H2",
    isActive: (editor) => editor.isActive("heading", { level: 2 }),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "heading", { level: 2 }),
  },
  {
    title: "Heading 3",
    description: "หัวข้อย่อย",
    icon: "H3",
    isActive: (editor) => editor.isActive("heading", { level: 3 }),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "heading", { level: 3 }),
  },
  {
    title: "Bullet List",
    description: "รายการแบบจุด",
    icon: "•",
    isActive: (editor) => editor.isActive("bulletList"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "bulletList"),
  },
  {
    title: "Numbered List",
    description: "รายการแบบตัวเลข",
    icon: "1.",
    isActive: (editor) => editor.isActive("orderedList"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "orderedList"),
  },
  {
    title: "Quote",
    description: "ข้อความอ้างอิง",
    icon: '"',
    isActive: (editor) => editor.isActive("blockquote"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "blockquote"),
  },
  {
    title: "Code Block",
    description: "บล็อกโค้ด",
    icon: "</>",
    isActive: (editor) => editor.isActive("codeBlock"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "codeBlock"),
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
    aliases: ["toggle", "tog", "collapsible", "dropdown"],
    isActive: (editor) =>
      editor.isActive("toggleSummary") &&
      !editor.getAttributes("toggleSummary").level,
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "toggleItem",
          attrs: { open: false },
          content: [
            {
              type: "toggleSummary",
            },
            {
              type: "toggleContent",
              content: [
                {
                  type: "paragraph",
                },
              ],
            },
          ],
        })
        .run();
    },
  },
  {
    title: "Toggle Heading 1",
    description: "หัวข้อใหญ่แบบพับได้",
    icon: "H1",
    aliases: ["toggle h1", "tog h1", "th1"],
    isActive: (editor) =>
      editor.isActive("toggleSummary") &&
      editor.getAttributes("toggleSummary").level === 1,
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "toggleItem",
          attrs: { open: false },
          content: [
            { type: "toggleSummary", attrs: { level: 1 } },
            { type: "toggleContent", content: [{ type: "paragraph" }] },
          ],
        })
        .run();
    },
  },
  {
    title: "Toggle Heading 2",
    description: "หัวข้อรองแบบพับได้",
    icon: "H2",
    aliases: ["toggle h2", "tog h2", "th2"],
    isActive: (editor) =>
      editor.isActive("toggleSummary") &&
      editor.getAttributes("toggleSummary").level === 2,
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "toggleItem",
          attrs: { open: false },
          content: [
            { type: "toggleSummary", attrs: { level: 2 } },
            { type: "toggleContent", content: [{ type: "paragraph" }] },
          ],
        })
        .run();
    },
  },
  {
    title: "Toggle Heading 3",
    description: "หัวข้อย่อยแบบพับได้",
    icon: "H3",
    aliases: ["toggle h3", "tog h3", "th3"],
    isActive: (editor) =>
      editor.isActive("toggleSummary") &&
      editor.getAttributes("toggleSummary").level === 3,
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertContent({
          type: "toggleItem",
          attrs: { open: false },
          content: [
            { type: "toggleSummary", attrs: { level: 3 } },
            { type: "toggleContent", content: [{ type: "paragraph" }] },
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
        }),
      );
    },
  },
  {
    title: "Database",
    description: "สร้างตารางฐานข้อมูล Custom (Status, Color, URL)",
    icon: "🗂️",
    aliases: ["database", "table", "db"],
    isPage: true,
    command: ({ editor, range }) => {
      editor.chain().focus().deleteRange(range).run();
      window.dispatchEvent(
        new CustomEvent("raven:create-database", {
          detail: { cursorPos: editor.state.selection.anchor },
        }),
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
    isActive: (editor) => editor.isActive("heading", { level: 1 }),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "heading", { level: 1 }),
  },
  {
    title: "turn h2",
    description: "เปลี่ยนเป็น Heading 2",
    icon: "H2",
    aliases: ["turn heading 2", "turn h2", "h2"],
    category: "turn",
    isActive: (editor) => editor.isActive("heading", { level: 2 }),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "heading", { level: 2 }),
  },
  {
    title: "turn h3",
    description: "เปลี่ยนเป็น Heading 3",
    icon: "H3",
    aliases: ["turn heading 3", "turn h3", "h3"],
    category: "turn",
    isActive: (editor) => editor.isActive("heading", { level: 3 }),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "heading", { level: 3 }),
  },
  {
    title: "turn text",
    description: "เปลี่ยนเป็นข้อความปกติ",
    icon: "¶",
    aliases: ["turn paragraph", "turn text", "turn p", "paragraph"],
    category: "turn",
    isActive: (editor) =>
      editor.isActive("paragraph") && !editor.isActive("toggleSummary"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "paragraph"),
  },
  {
    title: "turn bullet",
    description: "เปลี่ยนเป็นรายการแบบจุด",
    icon: "•",
    aliases: ["turn bullet", "turn list", "bullet list"],
    category: "turn",
    isActive: (editor) => editor.isActive("bulletList"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "bulletList"),
  },
  {
    title: "turn number",
    description: "เปลี่ยนเป็นรายการแบบตัวเลข",
    icon: "1.",
    aliases: ["turn numbered", "turn number", "numbered list", "ordered list"],
    category: "turn",
    isActive: (editor) => editor.isActive("orderedList"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "orderedList"),
  },
  {
    title: "turn quote",
    description: "เปลี่ยนเป็นข้อความอ้างอิง",
    icon: '"',
    aliases: ["turn quote", "turn blockquote", "quote"],
    category: "turn",
    isActive: (editor) => editor.isActive("blockquote"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "blockquote"),
  },
  {
    title: "turn code",
    description: "เปลี่ยนเป็นบล็อกโค้ด",
    icon: "</>",
    aliases: ["turn code", "turn codeblock", "code block"],
    category: "turn",
    isActive: (editor) => editor.isActive("codeBlock"),
    command: ({ editor, range }) =>
      setStandardBlock(editor, range, "codeBlock"),
  },
  {
    title: "turn toggle",
    description: "เปลี่ยนเป็นรายการแบบพับได้",
    icon: "▶",
    aliases: ["turn toggle", "turn tog", "turn collapsible"],
    category: "turn",
    isActive: (editor) =>
      editor.isActive("toggleSummary") &&
      !editor.getAttributes("toggleSummary").level,
    command: ({ editor, range }) => {
      turnIntoToggle(editor, range, null);
    },
  },
  {
    title: "turn toggle h1",
    description: "เปลี่ยนเป็นหัวข้อใหญ่พับได้",
    icon: "H1",
    aliases: ["turn toggle h1", "turn tog h1", "turn th1"],
    category: "turn",
    isActive: (editor) =>
      editor.isActive("toggleSummary") &&
      editor.getAttributes("toggleSummary").level === 1,
    command: ({ editor, range }) => {
      turnIntoToggle(editor, range, 1);
    },
  },
  {
    title: "turn toggle h2",
    description: "เปลี่ยนเป็นหัวข้อรองพับได้",
    icon: "H2",
    aliases: ["turn toggle h2", "turn tog h2", "turn th2"],
    category: "turn",
    isActive: (editor) =>
      editor.isActive("toggleSummary") &&
      editor.getAttributes("toggleSummary").level === 2,
    command: ({ editor, range }) => {
      turnIntoToggle(editor, range, 2);
    },
  },
  {
    title: "turn toggle h3",
    description: "เปลี่ยนเป็นหัวข้อย่อยพับได้",
    icon: "H3",
    aliases: ["turn toggle h3", "turn tog h3", "turn th3"],
    category: "turn",
    isActive: (editor) =>
      editor.isActive("toggleSummary") &&
      editor.getAttributes("toggleSummary").level === 3,
    command: ({ editor, range }) => {
      turnIntoToggle(editor, range, 3);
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
        },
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
        },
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
        }),
      );
    },
  },
  // --- TABLE COMMAND ---
  {
    title: "Table",
    description: "📊 แทรกตาราง 3x3",
    icon: "📊",
    aliases: ["table", "grid", "matrix", "ตาราง"],
    category: "insert",
    command: ({ editor, range }) => {
      editor
        .chain()
        .focus()
        .deleteRange(range)
        .insertTable({ rows: 3, cols: 3, withHeaderRow: true })
        .run();
    },
  },
];
