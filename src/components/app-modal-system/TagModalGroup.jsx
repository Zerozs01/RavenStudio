import React from "react";
import { RenameTagModal, IdeaFormModal } from "../TagInput";
import { NewTagModal } from "../ui";
import { applyRenamedTagToList, resolveRenamedTagPayload } from "./tagModalUtils";

const TagModalGroup = ({
  modals,
  closeModals,
  saveToVault,
  setDbTags,
  dbTags,
}) => {
  if (modals.active === "addIdea" || modals.active === "editIdea") {
    return (
      <IdeaFormModal
        idea={modals.data}
        allTags={dbTags}
        onClose={closeModals}
        onCreateTag={async (tagData) => {
          const newTag = {
            id: "tag_" + Date.now(),
            ...tagData,
            createdAt: new Date().toISOString(),
          };
          await saveToVault("tags", newTag);
          setDbTags([...dbTags, newTag]);
          return newTag;
        }}
        onSubmit={async (data) => {
          await saveToVault("ideas", data);
          closeModals();
        }}
      />
    );
  }

  if (modals.active === "newTag") {
    return (
      <NewTagModal
        parentId={modals.data?.parentId}
        onClose={closeModals}
        onSubmit={async (data) => {
          const tag = {
            id: "tag_" + Date.now(),
            ...data,
            parentId: modals.data?.parentId || null,
            createdAt: new Date().toISOString(),
          };
          await saveToVault("tags", tag);
          closeModals();
        }}
      />
    );
  }

  if (modals.active === "renameTag" && modals.data) {
    return (
      <RenameTagModal
        tag={modals.data}
        onClose={closeModals}
        onSubmit={async (updatedTag) => {
          const renamedTag = resolveRenamedTagPayload({
            dbTags,
            updatedTag,
            nowIso: new Date().toISOString(),
          });
          await saveToVault("tags", renamedTag);
          setDbTags((prev) => applyRenamedTagToList(prev, renamedTag));
          closeModals();
        }}
      />
    );
  }

  return null;
};

export default TagModalGroup;
