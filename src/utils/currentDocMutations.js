import { saveItem } from "./storageAdapter";

const normalizeMutationResult = (mutationResult) => {
  if (mutationResult == null) return null;

  if (
    typeof mutationResult === "object" &&
    !Array.isArray(mutationResult) &&
    ("updatedDoc" in mutationResult || "changed" in mutationResult)
  ) {
    return mutationResult;
  }

  return { updatedDoc: mutationResult };
};

export const buildUpdatedCurrentDoc = (currentDoc, patchOrUpdater) => {
  if (!currentDoc) return null;

  const nextDoc =
    typeof patchOrUpdater === "function"
      ? patchOrUpdater(currentDoc)
      : { ...currentDoc, ...(patchOrUpdater || {}) };

  if (!nextDoc) return null;

  return {
    ...nextDoc,
    id: nextDoc.id || currentDoc.id,
    updatedAt: new Date().toISOString(),
  };
};

export const persistCurrentDocMutation = async ({
  currentDoc,
  setCurrentDoc,
  mutateDoc,
  saveDocument = saveItem,
}) => {
  if (
    !currentDoc?.id ||
    typeof setCurrentDoc !== "function" ||
    typeof mutateDoc !== "function"
  ) {
    return { changed: false, updatedDoc: currentDoc };
  }

  const mutationResult = normalizeMutationResult(mutateDoc(currentDoc));
  if (!mutationResult?.updatedDoc || mutationResult.changed === false) {
    return {
      changed: false,
      updatedDoc: currentDoc,
      ...(mutationResult || {}),
    };
  }

  const updatedDoc = buildUpdatedCurrentDoc(
    currentDoc,
    mutationResult.updatedDoc,
  );

  if (!updatedDoc) {
    return {
      changed: false,
      updatedDoc: currentDoc,
      ...mutationResult,
    };
  }

  setCurrentDoc(updatedDoc);
  await saveDocument("documents", currentDoc.id, updatedDoc);

  return {
    ...mutationResult,
    updatedDoc,
    changed: true,
  };
};

export const persistCurrentDocPatch = async ({
  currentDoc,
  setCurrentDoc,
  patchOrUpdater,
  saveDocument = saveItem,
}) => {
  const result = await persistCurrentDocMutation({
    currentDoc,
    setCurrentDoc,
    saveDocument,
    mutateDoc: (doc) => ({
      updatedDoc:
        typeof patchOrUpdater === "function"
          ? patchOrUpdater(doc)
          : { ...doc, ...(patchOrUpdater || {}) },
    }),
  });

  return result.updatedDoc || null;
};

