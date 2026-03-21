/**
 * usePinRelationship — Hook สำหรับ Pin ความสัมพันธ์ตัวละคร ณ Chapter
 *
 * เรียกจาก BinderChapterItem เมื่อ user กดปุ่ม 📌
 * เก็บ snapshot ของ relationships ของทุกตัวละครที่เกี่ยวข้องกับ project
 *
 * @format
 */

import { useCallback } from "react";
import { requireIpcRenderer } from "../utils/electronBridge";

const ipc = requireIpcRenderer();

/**
 * @param {Object} params
 * @param {string} params.projectId - Document/project ID
 * @param {Array} params.characters - All characters (from store or project)
 */
const usePinRelationship = ({ projectId, characters = [] }) => {
  /**
   * Pin current relationship state for all characters at a chapter
   * @param {number} chapterIdx - Chapter index
   * @param {string} chapterTitle - Chapter title for display
   */
  const pinRelationshipsAtChapter = useCallback(
    async (chapterIdx, chapterTitle) => {
      console.log(
        "[PinRels] Start pinning. proj:",
        projectId,
        "characters:",
        characters.length,
      );
      if (!ipc || !projectId) {
        console.warn("[PinRels] Missing ipc or projectId", {
          ipc: !!ipc,
          projectId,
        });
        return 0;
      }

      const activeChars = characters.filter((c) => !c.isTrashed);
      console.log("[PinRels] Active chars list:", activeChars.length);
      if (activeChars.length === 0) return 0;

      const chapterKey = `ch_${chapterIdx}`;
      let pinnedCount = 0;

      for (const char of activeChars) {
        // Parse current relationships
        let currentRels = [];
        if (
          typeof char.relationships === "string" &&
          char.relationships.trim().startsWith("[")
        ) {
          try {
            currentRels = JSON.parse(char.relationships);
          } catch (e) {
            currentRels = [];
          }
        } else if (Array.isArray(char.relationships)) {
          currentRels = char.relationships;
        }

        console.log(
          `[PinRels] Char ${char.name}, relationships parsed:`,
          currentRels.length,
        );

        // Skip characters with no relationships defined
        if (currentRels.length === 0) continue;

        // Check if a snapshot already exists for this chapter+character
        const existing = await ipc.invoke("db:relTimeline:list", {
          characterId: char.id,
          projectId,
        });

        const existingForChapter = (existing || []).find(
          (e) => e.chapter_key === chapterKey,
        );

        // Auto-generate diff note by comparing with previous snapshot
        let diffNote = "";
        if (existing && existing.length > 0) {
          const prevSnapshot = existingForChapter
            ? null // will overwrite, compare with entry before this one
            : existing[existing.length - 1];

          if (prevSnapshot && prevSnapshot.snapshot) {
            const prevRels = Array.isArray(prevSnapshot.snapshot)
              ? prevSnapshot.snapshot
              : [];
            diffNote = computeDiffNote(prevRels, currentRels);
          }
        }

        const entryId =
          existingForChapter?.id ||
          `rel_${char.id}_${chapterKey}_${Date.now()}`;

        await ipc.invoke("db:relTimeline:save", {
          id: entryId,
          data: {
            characterId: char.id,
            projectId,
            chapterKey,
            chapterTitle: chapterTitle || `Chapter ${chapterIdx + 1}`,
            snapshot: currentRels,
            diffNote: diffNote || null,
          },
        });

        pinnedCount++;
      }

      return pinnedCount;
    },
    [projectId, characters],
  );

  return { pinRelationshipsAtChapter };
};

/**
 * คำนวณ diff note สั้นๆ ระหว่าง 2 snapshots
 */
function computeDiffNote(prevRels, currentRels) {
  const prevMap = new Map(prevRels.map((r) => [r.target, r.type]));
  const currMap = new Map(currentRels.map((r) => [r.target, r.type]));

  const changes = [];

  // Check for new or changed relationships
  for (const [target, type] of currMap) {
    if (!prevMap.has(target)) {
      changes.push(`+${target}(${type})`);
    } else if (prevMap.get(target) !== type) {
      changes.push(`${target}: ${prevMap.get(target)}→${type}`);
    }
  }

  // Check for removed relationships
  for (const [target] of prevMap) {
    if (!currMap.has(target)) {
      changes.push(`-${target}`);
    }
  }

  if (changes.length === 0) return "";
  return changes.slice(0, 3).join(", ");
}

export default usePinRelationship;
