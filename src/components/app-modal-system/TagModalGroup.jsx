import React from "react";
import { RenameTagModal, IdeaFormModal } from "../TagInput";
import { NewTagModal } from "../ui";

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
          const newTags = [...dbTags];
          const idx = newTags.findIndex((tag) => tag.id === updatedTag.id);
          if (idx !== -1) {
            newTags[idx] = {
              ...newTags[idx],
              title: updatedTag.title,
              updatedAt: new Date().toISOString(),
            };
            await saveToVault("tags", newTags[idx]);
          }
        }}
      />
    );
  }

  return null;
};

export default TagModalGroup;
