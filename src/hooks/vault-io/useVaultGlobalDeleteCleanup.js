/** @format */

import { useCallback } from "react";
import { listItems } from "../../utils/storageAdapter";
import { requireIpcRenderer } from "../../utils/electronBridge";
import {
  removeImportedCharacterFromProjectDoc,
  removeImportedPlaceFromProjectDoc,
} from "../../utils/projectEntityCleanup";

export const useVaultGlobalDeleteCleanup = ({
  loadVault,
  deleteVaultItem,
  getFullVaultItem,
  saveVaultItem,
  setDbTags,
  setDbPlaces,
  setDbCharacters,
  setDbDocuments,
  deleteCharacterTimelineEntries,
}) => {
  const runOrphanTagCleanup = useCallback(async () => {
    const docs = await listItems("documents");
    const ideas = await listItems("ideas");
    let tags = await listItems("tags");

    let cleanedCount = 0;

    let hasOrphanSubTags = true;
    while (hasOrphanSubTags) {
      hasOrphanSubTags = false;
      const validTagIds = (tags || []).map((t) => t.id);

      for (const tag of tags || []) {
        if (tag.parentId && !validTagIds.includes(tag.parentId)) {
          await deleteVaultItem("tags", tag.id);
          tags = tags.filter((t) => t.id !== tag.id);
          cleanedCount += 1;
          hasOrphanSubTags = true;
          break;
        }
      }
    }

    const validTagIds = (tags || []).map((t) => t.id);
    for (const doc of docs || []) {
      if (doc.tags && doc.tags.length > 0) {
        const filteredTags = doc.tags.filter((tagId) =>
          validTagIds.includes(tagId),
        );
        if (filteredTags.length !== doc.tags.length) {
          const fullDoc = await getFullVaultItem("documents", doc.id);
          if (fullDoc) {
            const cleanedDoc = { ...fullDoc, tags: filteredTags };
            await saveVaultItem("documents", doc.id, cleanedDoc);
            cleanedCount += 1;
          }
        }
      }
    }

    for (const idea of ideas || []) {
      if (idea.tags && idea.tags.length > 0) {
        const filteredTags = idea.tags.filter((tagId) =>
          validTagIds.includes(tagId),
        );
        if (filteredTags.length !== idea.tags.length) {
          const fullIdea = await getFullVaultItem("ideas", idea.id);
          if (fullIdea) {
            const cleanedIdea = { ...fullIdea, tags: filteredTags };
            await saveVaultItem("ideas", idea.id, cleanedIdea);
            cleanedCount += 1;
          }
        }
      }
    }

    await loadVault();
    return cleanedCount;
  }, [deleteVaultItem, getFullVaultItem, loadVault, saveVaultItem]);

  const deleteGlobalItemWithCleanup = useCallback(
    async ({ target, documents = [], tags = [], notifyVaultChange } = {}) => {
      if (!target) return false;
      if (!target.id) {
        console.error(
          "[deleteGlobalItemWithCleanup] target has no id, aborting:",
          target,
        );
        return false;
      }

      const now = new Date().toISOString();
      const isTag = target._type === "tag";
      const isCanvas = target.type === "canvas";

      const cleanupImportedEntitiesFromDocuments = async (cleanupDoc) => {
        const documentList =
          Array.isArray(documents) && documents.length > 0
            ? documents
            : await listItems("documents", { force: true });

        for (const docMeta of documentList || []) {
          const fullDoc = await getFullVaultItem("documents", docMeta.id);
          if (!fullDoc?.id) continue;

          const cleanupResult = cleanupDoc(fullDoc);
          if (!cleanupResult?.changed) continue;

          const updatedDoc = {
            ...cleanupResult.updatedDoc,
            updatedAt: now,
          };

          await saveVaultItem("documents", fullDoc.id, updatedDoc);

          if (
            typeof deleteCharacterTimelineEntries === "function" &&
            Array.isArray(cleanupResult.removedCharacterIds) &&
            cleanupResult.removedCharacterIds.length > 0
          ) {
            await deleteCharacterTimelineEntries(cleanupResult.removedCharacterIds);
          }
        }
      };

      try {
        if (isTag) {
          const rootTagId = target.id;
          const tagsToDelete = new Set([rootTagId]);
          const queue = [rootTagId];

          // Collect descendants recursively to prevent orphan sub-tags.
          while (queue.length > 0) {
            const parentId = queue.shift();
            const childIds = (tags || [])
              .filter((tag) => tag.parentId === parentId)
              .map((tag) => tag.id);
            for (const childId of childIds) {
              if (!tagsToDelete.has(childId)) {
                tagsToDelete.add(childId);
                queue.push(childId);
              }
            }
          }

          const deletedTagIds = Array.from(tagsToDelete);
          for (const tagId of deletedTagIds) {
            await deleteVaultItem("tags", tagId);
          }

          // Remove deleted tags from all documents safely (read full doc before write).
          for (const docMeta of documents || []) {
            const docTags = Array.isArray(docMeta?.tags) ? docMeta.tags : [];
            if (!docTags.some((tagId) => tagsToDelete.has(tagId))) continue;

            const fullDoc = await getFullVaultItem("documents", docMeta.id);
            if (!fullDoc) continue;

            const updatedDoc = {
              ...fullDoc,
              tags: (fullDoc.tags || []).filter(
                (tagId) => !tagsToDelete.has(tagId),
              ),
              updatedAt: now,
            };
            await saveVaultItem("documents", docMeta.id, updatedDoc);
          }

          setDbTags((prev) => prev.filter((tag) => !tagsToDelete.has(tag.id)));
        } else if (isCanvas) {
          const trashedCanvas = {
            ...target,
            isTrashed: true,
            trashedAt: now,
            updatedAt: now,
          };
          await saveVaultItem("canvases", target.id, trashedCanvas);

          try {
            const ipcRenderer = requireIpcRenderer();
            await ipcRenderer.invoke("vault:clearCanvasAssetsFolder", { canvasId: target.id });
          } catch (err) {
            console.error("❌ Failed to clear canvas assets folder on canvas delete:", err);
          }
        } else if (target._type === "place") {
          const trashedPlace = {
            ...target,
            isTrashed: true,
            trashedAt: now,
            updatedAt: now,
          };
          await saveVaultItem("places", target.id, trashedPlace);
          await cleanupImportedEntitiesFromDocuments((doc) =>
            removeImportedPlaceFromProjectDoc(doc, target.id),
          );
          setDbPlaces((prev) =>
            prev.map((place) =>
              place.id === target.id ? trashedPlace : place,
            ),
          );
        } else if (target._type === "character") {
          const trashedCharacter = {
            ...target,
            isTrashed: true,
            trashedAt: now,
            updatedAt: now,
          };
          await saveVaultItem("characters", target.id, trashedCharacter);
          await cleanupImportedEntitiesFromDocuments((doc) =>
            removeImportedCharacterFromProjectDoc(doc, target.id),
          );
          setDbCharacters((prev) =>
            prev.map((char) =>
              char.id === target.id ? trashedCharacter : char,
            ),
          );
        } else {
          // Document soft-delete: load full doc first to avoid overwriting with metadata-only payload.
          const fullDoc = await getFullVaultItem("documents", target.id);
          const sourceDoc =
            fullDoc ||
            (documents || []).find((doc) => doc.id === target.id) ||
            target;
          if (!sourceDoc?.id) return false;

          const trashedDoc = {
            ...sourceDoc,
            isTrashed: true,
            trashedAt: now,
            originalParentId:
              sourceDoc.originalParentId !== undefined
                ? sourceDoc.originalParentId
                : (sourceDoc.parentId ?? null),
            updatedAt: now,
          };

          await saveVaultItem("documents", sourceDoc.id, trashedDoc);
          setDbDocuments((prev) =>
            prev.map((doc) =>
              doc.id === sourceDoc.id ? { ...doc, ...trashedDoc } : doc,
            ),
          );
        }

        await loadVault();
        if (typeof notifyVaultChange === "function") {
          notifyVaultChange();
        }
        return true;
      } catch (err) {
        console.error("Delete failed:", err);
        return false;
      }
    },
    [
      deleteVaultItem,
      getFullVaultItem,
      loadVault,
      saveVaultItem,
      setDbCharacters,
      setDbDocuments,
      setDbPlaces,
      setDbTags,
    ],
  );

  return {
    runOrphanTagCleanup,
    deleteGlobalItemWithCleanup,
  };
};

export default useVaultGlobalDeleteCleanup;
