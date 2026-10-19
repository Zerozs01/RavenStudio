/**
 * HomePage Component
 * Phase 4: Component Splitting - Copy-Paste from App.jsx (Lines 1267-1825)
 * 
 * ⚠️ DO NOT MODIFY UX/UI - This is a direct extraction from App.jsx
 */

import React, { useCallback, useMemo } from "react";
import { useVisibleDocs } from "../../hooks/useVisibleDocs";
import useHomeFilters from "../../hooks/useHomeFilters";
import {
    DRAG_MULTI_DOC_MIME,
    appendFolderToPath,
    buildDragDocumentIds,
    moveDocumentsToParent as moveHomeDocumentsToParent,
    parseDraggedDocumentIds,
    toggleSelectionById,
    setActiveDragDocIds,
    clearActiveDragDocIds,
} from "../../hooks/home-file-manager/homeDocumentActions";
import { useDocumentStore, useSettingsStore, useUIStore, useVaultStore } from "../../stores";
import HomeBanner from "./home/HomeBanner";
import HomeBreadcrumbs from "./home/HomeBreadcrumbs";
import HomeToolbar from "./home/HomeToolbar";
import HomeDocumentViews from "./home/HomeDocumentViews";

const HomePage = ({
    dbDocuments: dbDocumentsProp,
    dbTags: dbTagsProp,
    currentDoc: currentDocProp,
    currentPath: currentPathProp,
    setCurrentPath: setCurrentPathProp,
    selection: selectionProp,
    setSelection: setSelectionProp,
    clipboard: clipboardProp,
    settings: settingsProp,
    homeViewMode: homeViewModeProp,
    setHomeViewMode: setHomeViewModeProp,
    gridScale: gridScaleProp,
    setGridScale: setGridScaleProp,
    setModals: setModalsProp,
    showContextMenu: showContextMenuProp,
    getVisibleDocs: getVisibleDocsProp,
    openDocument,
    updateDocumentById,
}) => {
    const dbDocumentsStore = useVaultStore((state) => state.dbDocuments);
    const dbTagsStore = useVaultStore((state) => state.dbTags);
    const currentDocStore = useDocumentStore((state) => state.currentDoc);
    const currentPathStore = useDocumentStore((state) => state.currentPath);
    const setCurrentPathStore = useDocumentStore((state) => state.setCurrentPath);
    const selectionStore = useDocumentStore((state) => state.selection);
    const setSelectionStore = useDocumentStore((state) => state.setSelection);
    const clipboardStore = useDocumentStore((state) => state.clipboard);
    const homeViewModeStore = useUIStore((state) => state.homeViewMode);
    const setHomeViewModeStore = useUIStore((state) => state.setHomeViewMode);
    const gridScaleStore = useUIStore((state) => state.gridScale);
    const setGridScaleStore = useUIStore((state) => state.setGridScale);
    const setModalsStore = useUIStore((state) => state.setModals);
    const showContextMenuStore = useUIStore((state) => state.showContextMenu);
    const singleClickNav = useSettingsStore((state) => state.singleClickNav);
    const homeBannerCover = useSettingsStore((state) => state.homeBannerCover);
    const homeBannerMaskOpacity = useSettingsStore((state) => state.homeBannerMaskOpacity);
    const homeBannerPosition = useSettingsStore((state) => state.homeBannerPosition);
    const getVisibleDocsStore = useVisibleDocs();

    const dbDocuments = dbDocumentsProp ?? dbDocumentsStore;
    const dbTags = dbTagsProp ?? dbTagsStore;
    const currentDoc = currentDocProp ?? currentDocStore;
    const currentPath = currentPathProp ?? currentPathStore;
    const setCurrentPath = setCurrentPathProp ?? setCurrentPathStore;
    const selection = selectionProp ?? selectionStore;
    const setSelection = setSelectionProp ?? setSelectionStore;
    const clipboard = clipboardProp ?? clipboardStore;
    const settings = settingsProp ?? { singleClickNav };
    const homeViewMode = homeViewModeProp ?? homeViewModeStore;
    const setHomeViewMode = setHomeViewModeProp ?? setHomeViewModeStore;
    const gridScale = gridScaleProp ?? gridScaleStore;
    const setGridScale = setGridScaleProp ?? setGridScaleStore;
    const setModals = setModalsProp ?? setModalsStore;
    const showContextMenu = showContextMenuProp ?? showContextMenuStore;
    const getVisibleDocs = getVisibleDocsProp ?? getVisibleDocsStore;
    const rawVisibleDocs = useMemo(() => getVisibleDocs(), [getVisibleDocs]);
    const {
        filterPanelOpen,
        setFilterPanelOpen,
        currentFilters,
        setCurrentFilters,
        visibleDocs,
        hasActiveFilters,
    } = useHomeFilters(rawVisibleDocs);
    const folderChildCountById = useMemo(() => {
        const countByParentId = new Map();
        for (const doc of dbDocuments) {
            const parentId = doc.parentId ?? null;
            countByParentId.set(parentId, (countByParentId.get(parentId) || 0) + 1);
        }
        return countByParentId;
    }, [dbDocuments]);
    const tagById = useMemo(() => {
        return new Map(dbTags.map((tag) => [tag.id, tag]));
    }, [dbTags]);

    const moveDocumentsToParent = useCallback(
        async (draggedIds, targetParentId, { excludeId } = {}) => {
            const count = await moveHomeDocumentsToParent({
                draggedIds,
                targetParentId,
                excludeId,
                dbDocuments,
                updateDocumentById,
            });
            if (count > 0) {
                try {
                    await useVaultStore.getState().reloadCategory("documents");
                } catch {
                    // ignore if store reload fails
                }
            }
            return count;
        },
        [dbDocuments, updateDocumentById]
    );

    const getDraggedDocumentIds = useCallback((e) => parseDraggedDocumentIds(e?.dataTransfer), []);

    const setDocumentDragPayload = useCallback((e, draggedId) => {
        const uniqueIds = buildDragDocumentIds({ selection, draggedId });

        try {
            e.dataTransfer.setData("application/raven-doc", draggedId);
            e.dataTransfer.setData(DRAG_MULTI_DOC_MIME, JSON.stringify(uniqueIds));
            e.dataTransfer.setData("text/plain", JSON.stringify({ type: "raven-doc", ids: uniqueIds, singleId: draggedId }));
        } catch {
            // ignore if dataTransfer.setData fails
        }
        e.dataTransfer.effectAllowed = "copyMove";
        setActiveDragDocIds(uniqueIds);
    }, [selection]);

    const clearDocumentDragPayload = useCallback(() => {
        clearActiveDragDocIds();
    }, []);

    const toggleDocumentSelection = useCallback((docId) => {
        setSelection((prev) =>
            toggleSelectionById(prev, docId)
        );
    }, [setSelection]);

    const openFolder = useCallback((doc, { clearSelectionAfter = false } = {}) => {
        setCurrentPath(appendFolderToPath(currentPath, doc));
        if (clearSelectionAfter) {
            setSelection([]);
        }
    }, [currentPath, setCurrentPath, setSelection]);

    return (
              <div className="w-full pb-36 animate-in fade-in duration-500">
                <HomeBanner
                  coverImage={homeBannerCover}
                  maskOpacity={homeBannerMaskOpacity}
                  position={homeBannerPosition}
                  onChangeCover={() => setModals({ active: "changeCover", data: null })}
                />

                <div className="px-6 pt-2">
                  <div className="mb-2 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <HomeBreadcrumbs
                        currentPath={currentPath}
                        setCurrentPath={setCurrentPath}
                        setSelection={setSelection}
                        getDraggedDocumentIds={getDraggedDocumentIds}
                        moveDocumentsToParent={moveDocumentsToParent}
                      />
                      <span className="text-[10px] font-black text-gray-500 uppercase tracking-[0.24em] shrink-0 mt-0.5">
                        ({visibleDocs.length})
                      </span>
                    </div>
                    <HomeToolbar
                      currentPath={currentPath}
                      visibleCount={visibleDocs.length}
                      setModals={setModals}
                      filterPanelOpen={filterPanelOpen}
                      setFilterPanelOpen={setFilterPanelOpen}
                      currentFilters={currentFilters}
                      setCurrentFilters={setCurrentFilters}
                      hasActiveFilters={hasActiveFilters}
                      homeViewMode={homeViewMode}
                      setHomeViewMode={setHomeViewMode}
                      hideTitle
                    />
                  </div>

                  {/* Documents Grid */}
                  <div 
                      className="mb-8 min-h-[50vh]"
                      onContextMenu={(e) => {
                          e.preventDefault();
                          showContextMenu(e.clientX, e.clientY, { _type: 'empty_area' });
                      }}
                  >

                    <HomeDocumentViews
                      visibleDocs={visibleDocs}
                      homeViewMode={homeViewMode}
                      gridScale={gridScale}
                      setGridScale={setGridScale}
                      clipboard={clipboard}
                      selection={selection}
                      settings={settings}
                      currentPath={currentPath}
                      showContextMenu={showContextMenu}
                      getDraggedDocumentIds={getDraggedDocumentIds}
                      moveDocumentsToParent={moveDocumentsToParent}
                      setDocumentDragPayload={setDocumentDragPayload}
                      clearDocumentDragPayload={clearDocumentDragPayload}
                      toggleDocumentSelection={toggleDocumentSelection}
                      openFolder={openFolder}
                      openDocument={openDocument}
                      setSelection={setSelection}
                      folderChildCountById={folderChildCountById}
                      tagById={tagById}
                    />
                  </div>
                </div>
              </div>
    );
};

export default HomePage;
