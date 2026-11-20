/** @format */

import React from "react";
import { Palette, PaintBucket, Quote } from "lucide-react";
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

  // ตรวจสอบว่าบล็อกปัจจุบันอยู่ภายใต้ Quote (<blockquote>) หรือไม่
  const findParentQuoteNode = () => {
    const { state } = editor;
    const { selection } = state;
    const { $from } = selection;

    for (let d = $from.depth; d > 0; d--) {
      const node = $from.node(d);
      if (node.type.name === "blockquote") {
        return node;
      }
    }
    return null;
  };

  const parentQuoteNode = findParentQuoteNode();
  const isInQuoteArea = !!parentQuoteNode;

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

      // ถ้าเป็น Blockquote และบล็อกปัจจุบันไม่ใช่ heading/callout/toggle
      if (
        nodeType === "blockquote" &&
        $from.parent.type.name !== "heading"
      ) {
        editor.commands.setBlockquoteBackground(
          colorObj.bg === "transparent" ? null : colorObj.bg,
          colorObj.bg === "transparent" ? null : colorObj.border,
          colorObj.bg === "transparent" ? null : colorObj.text
        );
        onClose();
        return;
      }
    }

    // ถ้าไม่ใช่ special block (เช่น heading หรือ paragraph ภายใน quote/ภายนอก quote) - ใส่/ถอด highlight ให้ทั้ง block
    const blockStart = $from.start($from.depth);
    const blockEnd = $from.end($from.depth);

    if (colorObj.bg !== "transparent") {
      editor
        .chain()
        .focus()
        .setTextSelection({ from: blockStart, to: blockEnd })
        .setHighlight({ color: colorObj.bg })
        .run();
    } else {
      editor
        .chain()
        .focus()
        .setTextSelection({ from: blockStart, to: blockEnd })
        .unsetHighlight()
        .run();
    }

    onClose();
  };

  // เปลี่ยนสี Quote โดยตรงเมื่อเลือกจากเมนู Quote color
  const handleSetQuoteColor = (colorObj) => {
    editor.commands.setBlockquoteBackground(
      colorObj.bg === "transparent" ? null : colorObj.bg,
      colorObj.bg === "transparent" ? null : colorObj.border,
      colorObj.bg === "transparent" ? null : colorObj.text
    );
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
      ["callout", "toggleItem"].includes(blockInfo.node.type.name)
    ) {
      return blockInfo.node.attrs.backgroundColor || "transparent";
    }
    if (
      blockInfo &&
      blockInfo.node &&
      blockInfo.node.type.name === "blockquote" &&
      editor.state.selection.$from.parent.type.name !== "heading"
    ) {
      return blockInfo.node.attrs.backgroundColor || "transparent";
    }
    return editor.getAttributes("highlight").color || "transparent";
  };

  const activeBgColor = getActiveBgColor();
  const activeQuoteBg = parentQuoteNode?.attrs?.backgroundColor || "transparent";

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
            const isActive =
              c.bg === activeBgColor ||
              (c.bg === "#3c3c3c" &&
                activeBgColor === "rgba(49, 58, 72, 0.82)");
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

      {/* Quote Color Submenu - แสดงเฉพาะเมื่ออยู่ภายใต้ quote area เท่านั้น เพื่อไม่ให้รกเมนูปกติ */}
      {isInQuoteArea && (
        <MenuItem
          icon={<Quote size={14} />}
          label="Quote color"
          submenu="quoteColor"
          activeSubmenu={activeSubmenu}
          setActiveSubmenu={setActiveSubmenu}
        >
          <SubMenu>
            {BLOCK_BG_COLORS.map((c) => {
              const isActive =
                c.bg === activeQuoteBg ||
                (c.bg === "#3c3c3c" &&
                  activeQuoteBg === "rgba(49, 58, 72, 0.82)");
              return (
                <button
                  key={c.name}
                  onClick={() => handleSetQuoteColor(c)}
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
      )}
    </>
  );
};

export default AppearanceSection;
