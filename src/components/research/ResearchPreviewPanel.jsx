import React from "react";
import FilePreviewPane from "./FilePreviewPane";

const ResearchPreviewPanel = ({
  selectedItem,
  pinnedItems,
  panelWidth,
  setPanelWidth,
  compareSplit,
  setCompareSplit,
  setPreviewPanelOpen,
  setPinnedItems,
  handlePinItem,
  handleUpdateRating,
  openPropertiesPopup,
  setTagEditorModal,
  handleOpenLink,
  dbTags,
}) => {
  if (!selectedItem && pinnedItems.length === 0) return null;

  const isComparing =
    pinnedItems.length === 2 ||
    (pinnedItems.length === 1 && selectedItem && selectedItem.id !== pinnedItems[0].id);

  const effectiveWidth = isComparing
    ? Math.max(panelWidth, Math.min(window.innerWidth * 0.65, 900))
    : panelWidth;

  const itemsToDisplay =
    pinnedItems.length === 2
      ? pinnedItems
      : pinnedItems.length === 1 && selectedItem && selectedItem.id !== pinnedItems[0].id
        ? [selectedItem, pinnedItems[0]]
        : pinnedItems.length > 0
          ? [pinnedItems[0]]
          : selectedItem
            ? [selectedItem]
            : [];

  const comparingItems = itemsToDisplay.length === 2;

  return (
    <div
      className="border-l border-white/10 bg-[#0a0a0a] flex flex-col relative"
      style={{
        width: effectiveWidth,
        minWidth: isComparing ? 600 : 320,
        maxWidth: "90%",
        transition: "width 0.2s ease-out",
      }}
    >
      <div
        className="absolute left-0 top-0 bottom-0 w-1.5 -ml-1 cursor-col-resize hover:bg-violet-500/50 z-[100] transition-colors"
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const startX = e.clientX;
          const startWidth = panelWidth;
          const onMouseMove = (moveEvent) => {
            requestAnimationFrame(() => {
              const newWidth = startWidth + (startX - moveEvent.clientX);
              setPanelWidth(Math.max(320, Math.min(window.innerWidth - 300, newWidth)));
            });
          };
          const onMouseUp = () => {
            document.removeEventListener("mousemove", onMouseMove);
            document.removeEventListener("mouseup", onMouseUp);
          };
          document.addEventListener("mousemove", onMouseMove);
          document.addEventListener("mouseup", onMouseUp);
        }}
      />

      <div className="flex-1 flex overflow-hidden relative" onMouseMove={(e) => e.preventDefault()}>
        {itemsToDisplay.map((item, idx) => (
          <div
            key={item.id}
            className="h-full flex flex-col transition-[flex-basis]"
            style={{
              flexBasis: comparingItems ? (idx === 0 ? `${compareSplit}%` : `${100 - compareSplit}%`) : "100%",
            }}
          >
            <FilePreviewPane
              item={item}
              isPinned={pinnedItems.some((p) => p.id === item.id)}
              onPin={handlePinItem}
              onUnpin={(it) => setPinnedItems((prev) => prev.filter((p) => p.id !== it.id))}
              onClose={(it) => {
                if (pinnedItems.some((p) => p.id === it.id)) {
                  setPinnedItems((prev) => prev.filter((p) => p.id !== it.id));
                } else {
                  setPreviewPanelOpen(false);
                }
              }}
              onRate={handleUpdateRating}
              onOpenProperties={openPropertiesPopup}
              onOpenTags={(it) => setTagEditorModal({ visible: true, file: it, tags: it.tags || [] })}
              onOpenLink={handleOpenLink}
              dbTags={dbTags}
            />
          </div>
        ))}

        {isComparing && (
          <div
            className="absolute top-0 bottom-0 w-1.5 bg-violet-500/20 hover:bg-violet-500 cursor-col-resize z-30 transition-colors"
            style={{ left: `calc(${compareSplit}% - 3px)` }}
            onMouseDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const panelRect = e.currentTarget.parentElement.getBoundingClientRect();
              const onMouseMove = (moveEvent) => {
                requestAnimationFrame(() => {
                  const relativeX = moveEvent.clientX - panelRect.left;
                  const percentage = Math.min(90, Math.max(10, (relativeX / panelRect.width) * 100));
                  setCompareSplit(percentage);
                });
              };
              const onMouseUp = () => {
                document.removeEventListener("mousemove", onMouseMove);
                document.removeEventListener("mouseup", onMouseUp);
              };
              document.addEventListener("mousemove", onMouseMove);
              document.addEventListener("mouseup", onMouseUp);
            }}
          />
        )}
      </div>
    </div>
  );
};

export default ResearchPreviewPanel;
