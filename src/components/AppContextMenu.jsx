import React, { useEffect, useState } from "react";
import ActionSection from "./app-context-menu/ActionSection";
import AppearanceSection from "./app-context-menu/AppearanceSection";
import EmptyAreaActions from "./app-context-menu/EmptyAreaActions";
import ProjectLabelSection from "./app-context-menu/ProjectLabelSection";
import ProjectStatusSection from "./app-context-menu/ProjectStatusSection";
import ProjectTagsSection from "./app-context-menu/ProjectTagsSection";
import TagColorSection from "./app-context-menu/TagColorSection";
import { useUIStore, useDocumentStore, useVaultStore } from "../stores";

const AppContextMenu = ({
  updateDocumentById,
}) => {
  const {
    contextMenu,
    hideContextMenu,
    setModals,
    updateContextMenuTarget,
  } = useUIStore();

  const { currentPath, setCurrentPath } = useDocumentStore();
  const { dbTags, saveToVault } = useVaultStore();

  const [iconSubmenuOpen, setIconSubmenuOpen] = useState(false);

  useEffect(() => {
    if (!contextMenu.visible) {
      setIconSubmenuOpen(false);
    }
  }, [contextMenu.visible]);

  if (!contextMenu.visible) return null;

  const target = contextMenu.target;
  const isTagTarget = target?._type === "tag";
  const isEmptyAreaTarget = target?._type === "empty_area";
  const isProjectTarget = !target?._type;

  const menuLeft = Math.min(contextMenu.x, window.innerWidth - 280);
  const menuTop = Math.min(contextMenu.y, window.innerHeight - 520);

  const updateProjectMetadata = async (patch) => {
    if (!target?.id) return;
    await updateDocumentById(target.id, {
      ...patch,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleTagColorChange = async (color) => {
    const newTags = [...dbTags];
    const idx = newTags.findIndex((tag) => tag.id === target?.id);
    if (idx !== -1) {
      newTags[idx] = {
        ...newTags[idx],
        color,
        updatedAt: new Date().toISOString(),
      };
      await saveToVault("tags", newTags[idx]);
    }
    hideContextMenu();
  };

  return (
    <>
      <div
        className="fixed z-[200] animate-in zoom-in-95 duration-150"
        style={{ left: menuLeft, top: menuTop }}
        onClick={() => hideContextMenu()}
      >
        <div
          className="bg-[#111] border border-white/10 rounded-2xl shadow-2xl overflow-hidden min-w-[240px] max-h-[500px] overflow-y-auto custom-scrollbar"
          onClick={(e) => e.stopPropagation()}
        >
          {isEmptyAreaTarget ? (
            <EmptyAreaActions
              onNewFolder={() => {
                setModals({ active: "newFolder", data: null });
                hideContextMenu();
              }}
              onNewDocument={() => {
                setModals({ active: "newDocument", data: null });
                hideContextMenu();
              }}
            />
          ) : (
            <>
              <div className="p-3 border-b border-white/5 flex items-center gap-2">
                <span className="text-lg">{target?.icon || (isTagTarget ? "#" : "📁")}</span>
                <span className="text-xs font-black text-white truncate">{target?.title}</span>
              </div>

              {isProjectTarget && (
                <AppearanceSection
                  target={target}
                  iconSubmenuOpen={iconSubmenuOpen}
                  setIconSubmenuOpen={setIconSubmenuOpen}
                  onSelectIcon={async (emoji) => {
                    await updateProjectMetadata({ icon: emoji });
                    hideContextMenu();
                  }}
                  onSelectGlowColor={async (color) => {
                    await updateProjectMetadata({ folderColor: color });
                    hideContextMenu();
                  }}
                />
              )}

              {isTagTarget && <TagColorSection target={target} onSelectTagColor={handleTagColorChange} />}

              {isProjectTarget && (
                <ProjectLabelSection
                  onSelectLabel={async (label) => {
                    await updateProjectMetadata({ label });
                    hideContextMenu();
                  }}
                />
              )}

              {isProjectTarget && (
                <ProjectStatusSection
                  target={target}
                  onSelectStatus={async (status) => {
                    await updateProjectMetadata({ status });
                    hideContextMenu();
                  }}
                />
              )}

              {isProjectTarget && (
                <ProjectTagsSection
                  target={target}
                  dbTags={dbTags}
                  onToggleTag={async (tagId, isApplied) => {
                    const currentTags = target?.tags || [];
                    const newTags = isApplied
                      ? currentTags.filter((value) => value !== tagId)
                      : [...currentTags, tagId];

                    if (target?.id) {
                      await updateProjectMetadata({ tags: newTags });
                    }
                    updateContextMenuTarget({ tags: newTags });
                  }}
                />
              )}

              <ActionSection
                target={target}
                onCreateSubfolder={() => {
                  setCurrentPath([...currentPath, { id: target.id, title: target.title }]);
                  setModals({ active: "newFolder", data: null });
                  hideContextMenu();
                }}
                onCreateSubTag={() => {
                  setModals({ active: "newTag", data: { parentId: target.id } });
                  hideContextMenu();
                }}
                onRenameItem={() => {
                  setModals({ active: "renameItem", data: target });
                  hideContextMenu();
                }}
                onRenameTag={() => {
                  setModals({ active: "renameTag", data: target });
                  hideContextMenu();
                }}
                onDelete={() => {
                  setModals({ active: "deleteItem", data: target });
                  hideContextMenu();
                }}
              />
            </>
          )}
        </div>
      </div>

      <div className="fixed inset-0 z-[150]" onClick={() => hideContextMenu()} />
    </>
  );
};

export default AppContextMenu;
