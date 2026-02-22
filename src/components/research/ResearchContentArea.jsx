import React, { useMemo } from "react";
import ResearchContentEmptyState from "./content-area/ResearchContentEmptyState";
import ResearchGridItem from "./content-area/ResearchGridItem";
import ResearchListItem from "./content-area/ResearchListItem";

const ResearchContentArea = ({
  isLoading,
  filteredContent,
  viewMode,
  selectedIds,
  clipboard,
  ghostPreview,
  dbTags,
  singleClickNav,
  onClearSelectedItem,
  onImportAssets,
  onDragStart,
  onDragOver,
  onExternalDragOver,
  onFolderDragEnterForGhost,
  onFolderDragLeaveForGhost,
  onExternalDropOnFolder,
  onDropOnFolder,
  onContextMenu,
  onItemClick,
  onEnterFolder,
  onOpenLink,
  onOpenPreview,
  onDeleteItem,
}) => {
  const tagById = useMemo(() => {
    const entries = (dbTags || []).map((tag) => [tag.id, tag]);
    return new Map(entries);
  }, [dbTags]);

  return (
    <div className="flex-1 px-4 py-2 overflow-y-auto transition-all" onClick={onClearSelectedItem}>
      {!isLoading && filteredContent.length === 0 && (
        <ResearchContentEmptyState onImportAssets={onImportAssets} />
      )}

      {viewMode === "grid" ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {filteredContent.map((item, index) => {
            const isCut = clipboard.action === "cut" && clipboard.items.includes(item.id);
            const itemIsSelected = selectedIds.has(item.id);

            return (
              <ResearchGridItem
                key={item.id}
                item={item}
                index={index}
                isCut={isCut}
                itemIsSelected={itemIsSelected}
                ghostPreview={ghostPreview}
                singleClickNav={singleClickNav}
                tagById={tagById}
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onExternalDragOver={onExternalDragOver}
                onFolderDragEnterForGhost={onFolderDragEnterForGhost}
                onFolderDragLeaveForGhost={onFolderDragLeaveForGhost}
                onExternalDropOnFolder={onExternalDropOnFolder}
                onDropOnFolder={onDropOnFolder}
                onContextMenu={onContextMenu}
                onItemClick={onItemClick}
                onEnterFolder={onEnterFolder}
                onOpenLink={onOpenLink}
                onOpenPreview={onOpenPreview}
                onDeleteItem={onDeleteItem}
              />
            );
          })}
        </div>
      ) : (
        <div className="flex flex-col gap-1">
          {filteredContent.map((item, index) => {
            const itemIsSelected = selectedIds.has(item.id);
            return (
              <ResearchListItem
                key={item.id}
                item={item}
                index={index}
                itemIsSelected={itemIsSelected}
                ghostPreview={ghostPreview}
                singleClickNav={singleClickNav}
                onDragStart={onDragStart}
                onDragOver={onDragOver}
                onExternalDragOver={onExternalDragOver}
                onFolderDragEnterForGhost={onFolderDragEnterForGhost}
                onFolderDragLeaveForGhost={onFolderDragLeaveForGhost}
                onExternalDropOnFolder={onExternalDropOnFolder}
                onDropOnFolder={onDropOnFolder}
                onContextMenu={onContextMenu}
                onItemClick={onItemClick}
                onEnterFolder={onEnterFolder}
                onOpenPreview={onOpenPreview}
                onDeleteItem={onDeleteItem}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ResearchContentArea;
