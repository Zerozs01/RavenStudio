import React, { useEffect, useMemo, useRef, useState } from "react";
import ResearchContentEmptyState from "./content-area/ResearchContentEmptyState";
import ResearchGridItem from "./content-area/ResearchGridItem";
import ResearchListItem from "./content-area/ResearchListItem";

const INITIAL_RENDER_BATCH = 120;
const RENDER_BATCH_STEP = 120;

const ResearchContentArea = ({
  isLoading,
  filteredContent,
  resetKey,
  selectedId,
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
  const containerRef = useRef(null);
  const sentinelRef = useRef(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_RENDER_BATCH);

  const tagById = useMemo(() => {
    const entries = (dbTags || []).map((tag) => [tag.id, tag]);
    return new Map(entries);
  }, [dbTags]);

  useEffect(() => {
    setVisibleCount(INITIAL_RENDER_BATCH);
  }, [resetKey]);

  useEffect(() => {
    if (!selectedId) return;
    const selectedIndex = filteredContent.findIndex((item) => item.id === selectedId);
    if (selectedIndex >= visibleCount) {
      setVisibleCount(selectedIndex + 1);
    }
  }, [filteredContent, selectedId, visibleCount]);

  useEffect(() => {
    if (filteredContent.length <= visibleCount) return undefined;
    const root = containerRef.current;
    const sentinel = sentinelRef.current;
    if (!root || !sentinel || typeof IntersectionObserver === "undefined") {
      setVisibleCount(filteredContent.length);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) =>
            Math.min(prev + RENDER_BATCH_STEP, filteredContent.length)
          );
        }
      },
      { root, rootMargin: "300px" }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [filteredContent.length, visibleCount]);

  const visibleContent = useMemo(
    () =>
      filteredContent.length > visibleCount
        ? filteredContent.slice(0, visibleCount)
        : filteredContent,
    [filteredContent, visibleCount]
  );

  return (
    <div
      ref={containerRef}
      className="flex-1 px-4 py-2 overflow-y-auto transition-all"
      onClick={onClearSelectedItem}
    >
      {!isLoading && filteredContent.length === 0 && (
        <ResearchContentEmptyState onImportAssets={onImportAssets} />
      )}

      {viewMode === "grid" ? (
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {visibleContent.map((item, index) => {
            const isCut = clipboard.action === "cut" && clipboard.items.includes(item.id);
            const itemIsSelected = selectedIds.has(item.id);

            return (
              <ResearchGridItem
                key={item.id ?? `${item.type || "item"}-${item.path || item.name || index}-${index}`}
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
          {visibleContent.map((item, index) => {
            const itemIsSelected = selectedIds.has(item.id);
            return (
              <ResearchListItem
                key={item.id ?? `${item.type || "item"}-${item.path || item.name || index}-${index}`}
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

      {filteredContent.length > visibleCount && (
        <div ref={sentinelRef} className="h-8 w-full" aria-hidden="true" />
      )}
    </div>
  );
};

export default React.memo(ResearchContentArea);
