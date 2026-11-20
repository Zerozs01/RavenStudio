/** @format */

import React from "react";
import {
  Type,
  Heading1,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  ChevronRight,
} from "lucide-react";
import { MenuItem, SubMenu } from "./shared";
import { findSpecialBlockPos } from "./utils";

const TurnIntoSection = ({
  editor,
  activeSubmenu,
  setActiveSubmenu,
  onClose,
}) => {
  if (!editor) return null;

  const handleTurnInto = (type, attrs = {}) => {
    const blockInfo = findSpecialBlockPos(editor);
    if (
      blockInfo &&
      blockInfo.node &&
      blockInfo.node.type.name === "toggleItem"
    ) {
      let contentBlocks = [];
      const summaryContent =
        blockInfo.node.childCount > 0 &&
        blockInfo.node.child(0).type.name === "toggleSummary"
          ? blockInfo.node.child(0).content.toJSON() || []
          : [];
      if (
        blockInfo.node.childCount > 1 &&
        blockInfo.node.child(1).type.name === "toggleContent"
      ) {
        blockInfo.node.child(1).forEach((child) => {
          contentBlocks.push(child.toJSON());
        });
      }
      editor
        .chain()
        .deleteRange({ from: blockInfo.pos, to: blockInfo.end })
        .insertContentAt(blockInfo.pos, [
          { type: "paragraph", content: summaryContent },
          ...contentBlocks,
        ])
        .setTextSelection(blockInfo.pos + 1)
        .run();
    }

    // Perform exact turn action
    const chain = editor.chain().focus();
    if (type === "bulletList") chain.toggleBulletList().run();
    else if (type === "orderedList") chain.toggleOrderedList().run();
    else if (type === "blockquote") chain.toggleBlockquote().run();
    else if (type === "codeBlock") chain.toggleCodeBlock().run();
    else if (type === "paragraph") chain.setParagraph().run();
    else if (type === "toggle") {
      let summaryContent = [];
      const title =
        blockInfo && blockInfo.node ? blockInfo.node.textContent : "";
      if (title.trim()) {
        summaryContent = [{ type: "text", text: title.trim() }];
      }

      editor
        .chain()
        .focus()
        .deleteRange({ from: blockInfo.pos, to: blockInfo.end })
        .insertContent({
          type: "toggleItem",
          attrs: { open: false },
          content: [
            {
              type: "toggleSummary",
              attrs: { level: attrs.level || null },
              content: summaryContent,
            },
            { type: "toggleContent", content: [{ type: "paragraph" }] },
          ],
        })
        .run();
    } else chain.setNode(type, attrs).run();

    onClose();
  };

  const turnIntoOptions = [
    {
      name: "Text",
      icon: <Type size={14} />,
      action: () => handleTurnInto("paragraph"),
      isActive:
        editor.isActive("paragraph") && !editor.isActive("toggleSummary"),
    },
    {
      name: "Heading 1",
      icon: <Heading1 size={14} />,
      action: () => handleTurnInto("heading", { level: 1 }),
      isActive: editor.isActive("heading", { level: 1 }),
    },
    {
      name: "Heading 2",
      icon: <Heading2 size={14} />,
      action: () => handleTurnInto("heading", { level: 2 }),
      isActive: editor.isActive("heading", { level: 2 }),
    },
    {
      name: "Heading 3",
      icon: <Heading3 size={14} />,
      action: () => handleTurnInto("heading", { level: 3 }),
      isActive: editor.isActive("heading", { level: 3 }),
    },
    {
      name: "Bullet List",
      icon: <List size={14} />,
      action: () => handleTurnInto("bulletList"),
      isActive: editor.isActive("bulletList"),
    },
    {
      name: "Numbered List",
      icon: <ListOrdered size={14} />,
      action: () => handleTurnInto("orderedList"),
      isActive: editor.isActive("orderedList"),
    },
    {
      name: "Quote",
      icon: <Quote size={14} />,
      action: () => handleTurnInto("blockquote"),
      isActive: editor.isActive("blockquote"),
    },
    {
      name: "Code Block",
      icon: <Code size={14} />,
      action: () => handleTurnInto("codeBlock"),
      isActive: editor.isActive("codeBlock"),
    },
    {
      name: "Toggle list",
      icon: <ChevronRight size={14} />,
      action: () => handleTurnInto("toggle"),
      isActive:
        editor.isActive("toggleSummary") &&
        !editor.getAttributes("toggleSummary").level,
    },
    {
      name: "Toggle heading 1",
      icon: (
        <div className="flex items-center">
          <ChevronRight size={12} className="mr-0.5" />
          <Heading1 size={14} />
        </div>
      ),
      action: () => handleTurnInto("toggle", { level: 1 }),
      isActive:
        editor.isActive("toggleSummary") &&
        editor.getAttributes("toggleSummary").level === 1,
    },
    {
      name: "Toggle heading 2",
      icon: (
        <div className="flex items-center">
          <ChevronRight size={12} className="mr-0.5" />
          <Heading2 size={14} />
        </div>
      ),
      action: () => handleTurnInto("toggle", { level: 2 }),
      isActive:
        editor.isActive("toggleSummary") &&
        editor.getAttributes("toggleSummary").level === 2,
    },
    {
      name: "Toggle heading 3",
      icon: (
        <div className="flex items-center">
          <ChevronRight size={12} className="mr-0.5" />
          <Heading3 size={14} />
        </div>
      ),
      action: () => handleTurnInto("toggle", { level: 3 }),
      isActive:
        editor.isActive("toggleSummary") &&
        editor.getAttributes("toggleSummary").level === 3,
    },
  ];

  return (
    <MenuItem
      icon={<Type size={14} />}
      label="Turn into"
      submenu="turnInto"
      activeSubmenu={activeSubmenu}
      setActiveSubmenu={setActiveSubmenu}
    >
      <SubMenu>
        {turnIntoOptions.map((opt) => (
          <button
            key={opt.name}
            onClick={() => {
              opt.action();
              onClose();
            }}
            className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors rounded-lg group ${
              opt.isActive
                ? "bg-indigo-600/20 text-white"
                : "text-gray-200 hover:bg-white/10"
            }`}
          >
            <div className="flex items-center gap-3">
              <span className="w-5 flex items-center justify-center text-gray-400 shrink-0">
                {opt.icon}
              </span>
              <span className="whitespace-nowrap">{opt.name}</span>
            </div>
            {opt.isActive && (
              <div className="text-gray-500 group-hover:text-indigo-400 shrink-0 flex items-center justify-center pl-2">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
              </div>
            )}
          </button>
        ))}
      </SubMenu>
    </MenuItem>
  );
};

export default TurnIntoSection;
