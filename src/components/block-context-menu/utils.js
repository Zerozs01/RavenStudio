/** @format */

/**
 * หา special block parent (callout, toggleItem, blockquote)
 * @param {object} editor - Tiptap editor instance
 * @returns {object|null} ข้อมูลตำแหน่งและ node ของ block
 */
export const findSpecialBlockPos = (editor) => {
  if (!editor) return null;
  const { state } = editor;
  const { selection } = state;
  const { $from } = selection;

  // หา special block
  for (let d = $from.depth; d > 0; d--) {
    const node = $from.node(d);
    const nodeType = node.type.name;

    if (["callout", "toggleItem", "blockquote"].includes(nodeType)) {
      try {
        return {
          node,
          pos: $from.before(d),
          end: $from.after(d),
          depth: d,
        };
      } catch (e) {
        // fallback if before/after fails
        continue;
      }
    }
  }

  // ไม่ใช่ special block - ใช้ current block
  const safeDepth = Math.max(1, $from.depth);

  try {
    return {
      node: $from.node(safeDepth),
      pos: $from.before(safeDepth),
      end: $from.after(safeDepth),
      depth: safeDepth,
    };
  } catch (e) {
    // Fallback to start/end of block
    return {
      node: $from.parent,
      pos: $from.start(),
      end: $from.end(),
      depth: $from.depth,
    };
  }
};
