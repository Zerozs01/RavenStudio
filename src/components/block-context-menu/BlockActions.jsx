/** @format */

import React from "react";
import { Copy, Trash2 } from "lucide-react";
import { MenuItem } from "./shared";
import { findSpecialBlockPos } from "./utils";

const BlockActions = ({ editor, onClose }) => {
  if (!editor) return null;

  const handleDuplicate = () => {
    try {
      const { state } = editor;
      const blockInfo = findSpecialBlockPos(editor);

      if (blockInfo) {
        const slice = state.doc.slice(blockInfo.pos, blockInfo.end);
        editor
          .chain()
          .focus()
          .insertContentAt(blockInfo.end, slice.content.toJSON())
          .run();
      }
    } catch (e) {
      console.warn("Duplicate failed:", e);
    }
    onClose();
  };

  const handleDelete = () => {
    try {
      const blockInfo = findSpecialBlockPos(editor);
      if (blockInfo) {
        editor
          .chain()
          .focus()
          .deleteRange({ from: blockInfo.pos, to: blockInfo.end })
          .run();
      }
    } catch (e) {
      console.warn("Delete failed:", e);
      // Fallback: delete current selection
      editor.chain().focus().deleteSelection().run();
    }
    onClose();
  };

  return (
    <>
      {/* Duplicate */}
      <MenuItem
        icon={<Copy size={14} />}
        label="Duplicate"
        onClick={handleDuplicate}
      />

      {/* Delete */}
      <MenuItem
        icon={<Trash2 size={14} className="text-red-400" />}
        label={<span className="text-red-400">Delete</span>}
        onClick={handleDelete}
      />
    </>
  );
};

export default BlockActions;
