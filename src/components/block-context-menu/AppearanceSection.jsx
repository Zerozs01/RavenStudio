/** @format */

import React from "react";
import { Palette, PaintBucket } from "lucide-react";
import { MenuItem, SubMenu } from "./shared";
import { BLOCK_BG_COLORS, TEXT_COLORS } from "./constants";
import { findSpecialBlockPos } from "./utils";

const AppearanceSection = ({
  editor,
  activeSubmenu,
  setActiveSubmenu,
  onClose,
}) => {
  if (!editor) return null;

  // เปลี่ยนสี Block (Callout, Quote, Toggle)
  const handleSetBlockBgColor = (colorObj) => {
    const { state } = editor;
    const { selection } = state;
    const { $from } = selection;

    // หา parent node ที่เป็น special block
    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      const nodeType = node.type.name;

      // ถ้าเป็น Callout - ใช้ setCalloutBackground command
      if (nodeType === "callout") {
        editor.commands.setCalloutBackground(
          colorObj.bg === "transparent" ? null : colorObj.bg,
          colorObj.bg === "transparent" ? null : colorObj.border
        );
        onClose();
        return;
      }

      // ถ้าเป็น Toggle - ใช้ setToggleBackground command
      if (nodeType === "toggleItem") {
        editor.commands.setToggleBackground(
          colorObj.bg === "transparent" ? null : colorObj.bg,
          colorObj.bg === "transparent" ? null : colorObj.border
        );
        onClose();
        return;
      }

      // ถ้าเป็น Blockquote - ใช้ setBlockquoteBackground command
      if (nodeType === "blockquote") {
        editor.commands.setBlockquoteBackground(
          colorObj.bg === "transparent" ? null : colorObj.bg,
          colorObj.bg === "transparent" ? null : colorObj.border,
          colorObj.bg === "transparent" ? null : colorObj.text
        );
        onClose();
        return;
      }
    }

    // ถ้าไม่ใช่ special block - ใส่ highlight ให้ทั้ง block
    if (colorObj.bg !== "transparent") {
      const blockStart = $from.start($from.depth);
      const blockEnd = $from.end($from.depth);

      editor
        .chain()
        .focus()
        .setTextSelection({ from: blockStart, to: blockEnd })
        .setHighlight({ color: colorObj.bg })
        .run();
    }

    onClose();
  };

  const handleSetTextColor = (color) => {
    editor.chain().focus().setColor(color).run();
    onClose();
  };

  const getActiveBgColor = () => {
    const blockInfo = findSpecialBlockPos(editor);
    if (
      blockInfo &&
      blockInfo.node &&
      ["callout", "toggleItem", "blockquote"].includes(
        blockInfo.node.type.name
      )
    ) {
      return blockInfo.node.attrs.backgroundColor || "transparent";
    }
    return editor.getAttributes("highlight").color || "transparent";
  };

  const activeBgColor = getActiveBgColor();

  return (
    <>
      {/* Text Color Submenu */}
      <MenuItem
        icon={<Palette size={14} />}
        label="Text color"
        submenu="textColor"
        activeSubmenu={activeSubmenu}
        setActiveSubmenu={setActiveSubmenu}
      >
        <SubMenu>
          {TEXT_COLORS.map((c) => {
            const isActive =
              c.name === "Default"
                ? !editor.getAttributes("textStyle").color
                : editor.getAttributes("textStyle").color === c.color;
            return (
              <button
                key={c.name}
                onClick={() => handleSetTextColor(c.color)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors rounded-lg group ${
                  isActive
                    ? "bg-indigo-600/20 text-white"
                    : "text-gray-200 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-5 h-5 rounded flex items-center justify-center font-bold"
                    style={{ color: c.color }}
                  >
                    A
                  </span>
                  <span>{c.name}</span>
                </div>
                {isActive && (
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
            );
          })}
        </SubMenu>
      </MenuItem>

      {/* Block Background Submenu */}
      <MenuItem
        icon={<PaintBucket size={14} />}
        label="Background"
        submenu="bgColor"
        activeSubmenu={activeSubmenu}
        setActiveSubmenu={setActiveSubmenu}
      >
        <SubMenu>
          {BLOCK_BG_COLORS.map((c) => {
            const isActive = c.bg === activeBgColor;
            return (
              <button
                key={c.name}
                onClick={() => handleSetBlockBgColor(c)}
                className={`w-full flex items-center justify-between gap-3 px-3 py-2 text-sm transition-colors rounded-lg group ${
                  isActive
                    ? "bg-indigo-600/20 text-white"
                    : "text-gray-200 hover:bg-white/10"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="w-5 h-5 rounded border"
                    style={{
                      backgroundColor: c.bg === "transparent" ? "#333" : c.bg,
                      borderColor: c.border,
                    }}
                  />
                  <span>{c.name}</span>
                </div>
                {isActive && (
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
            );
          })}
        </SubMenu>
      </MenuItem>
    </>
  );
};

export default AppearanceSection;
