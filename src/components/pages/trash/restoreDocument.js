/**
 * restoreDocument — Smart restore logic for trashed documents
 *
 * Extracted from TrashPage.jsx (Phase D6).
 * Handles: manuscript chapters/scenes → project reinsertion,
 *          standalone docs → parent folder restoration.
 *
 * @format
 */

import { showAlert } from "../../../utils/dialogs";
import { debugLog } from "../../../utils/debug";

/**
 * @param {object} opts
 * @param {object} opts.doc — trashed document to restore
 * @param {object[]} opts.dbDocuments — all documents
 * @param {object|null} opts.currentDoc — currently open document
 * @param {Function} opts.setCurrentDoc
 * @param {Function} opts.saveVaultItem
 * @param {Function} opts.deleteVaultItem
 * @param {Function} opts.loadVault
 */
export async function restoreDocument({
  doc,
  dbDocuments,
  currentDoc,
  setCurrentDoc,
  saveVaultItem,
  deleteVaultItem,
  loadVault,
}) {
  // --- Smart Restore for manuscript chapter/scene ---
  if (
    (doc.type === "manuscript-chapter" || doc.type === "manuscript-scene") &&
    doc.sourceProjectId
  ) {
    const project = dbDocuments.find(
      (d) => d.id === doc.sourceProjectId && !d.isTrashed,
    );

    debugLog("Smart Restore Debug:", {
      docType: doc.type,
      sourceProjectId: doc.sourceProjectId,
      projectFound: !!project,
      projectTitle: project?.title,
    });

    if (project) {
      try {
        let manuscript = [];
        try {
          manuscript = JSON.parse(project.content || "[]");
        } catch (e) {
          console.error("Parse error:", e);
        }

        if (doc.type === "manuscript-chapter") {
          const chapterData = JSON.parse(doc.content);
          manuscript.push(chapterData);
        } else if (doc.type === "manuscript-scene") {
          let chapterIdx = -1;
          if (
            doc.sourceChapterIdx !== undefined &&
            manuscript[doc.sourceChapterIdx]
          ) {
            chapterIdx = doc.sourceChapterIdx;
          } else {
            chapterIdx = manuscript.findIndex(
              (c) => c.title === doc.sourceChapterTitle,
            );
          }

          if (chapterIdx !== -1) {
            const sceneData = {
              id: crypto.randomUUID(),
              title: doc.title.replace("[Scene] ", ""),
              content: doc.content,
              synopsis: doc.synopsis || "",
              status: doc.status || "draft",
              label: doc.label || "none",
            };
            manuscript[chapterIdx].scenes.push(sceneData);
          } else {
            // Create recovery chapter
            manuscript.push({
              id: crypto.randomUUID(),
              title: `Restored Scenes - ${doc.sourceChapterTitle || "Unknown"}`,
              scenes: [
                {
                  id: crypto.randomUUID(),
                  title: doc.title.replace("[Scene] ", ""),
                  content: doc.content,
                  status: doc.status,
                  label: doc.label,
                },
              ],
            });
          }
        }

        // Save Project & Delete Trash
        const updatedProject = {
          ...project,
          content: JSON.stringify(manuscript),
          updatedAt: new Date().toISOString(),
        };
        await saveVaultItem("documents", project.id, updatedProject);
        await deleteVaultItem("documents", doc.id);

        // Update currentDoc if viewing the same project
        if (currentDoc?.id === project.id) {
          setCurrentDoc(updatedProject);
        }

        loadVault();
        await showAlert({
          title: "Restore Complete",
          message: `Restored to project: ${project.title}`,
          type: "info",
        });
        return;
      } catch (err) {
        console.error("Smart Restore Failed:", err);
        await showAlert({
          title: "Smart Restore Failed",
          message: err.message,
          type: "error",
        });
      }
    } else {
      await showAlert({
        title: "Original Project Not Found",
        message: `Original project "${doc.sourceProjectTitle}" not found or was deleted. Will restore as standalone document.`,
        type: "warning",
      });
    }
  }

  // --- Default Restore (standalone document) ---
  const restoreParentId =
    doc.originalParentId !== undefined ? doc.originalParentId : doc.parentId;
  const parentExists = restoreParentId
    ? dbDocuments.find((d) => d.id === restoreParentId && !d.isTrashed)
    : true;

  const restored = {
    ...doc,
    type:
      doc.type === "manuscript-chapter" || doc.type === "manuscript-scene"
        ? "document"
        : doc.type,
    isTrashed: false,
    trashedAt: null,
    parentId: parentExists ? restoreParentId : null,
  };
  delete restored.sourceProjectId;
  delete restored.sourceProjectTitle;
  delete restored.sourceChapterIdx;
  delete restored.originalParentId;

  await saveVaultItem("documents", doc.id, restored);
  loadVault();
  if (!parentExists && restoreParentId) {
    await showAlert({
      title: "Folder Not Found",
      message: "Original folder not found. Restored to Home (Root).",
      type: "warning",
    });
  }
}
