/**
 * HomePage Component
 * Phase 4: Component Splitting - Copy-Paste from App.jsx (Lines 1267-1825)
 * 
 * ⚠️ DO NOT MODIFY UX/UI - This is a direct extraction from App.jsx
 */

import React, { useMemo } from "react";
import { useVisibleDocs } from "../../hooks/useVisibleDocs";
import useHomeFilters from "../../hooks/useHomeFilters";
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

    const DRAG_MULTI_DOC_MIME = "application/raven-doc-ids";

    const moveDocumentsToParent = async (draggedIds, targetParentId, { excludeId } = {}) => {
        const normalizedTargetParentId = targetParentId ?? null;
        const uniqueIds = [...new Set((draggedIds || []).filter(Boolean))]
            .filter((id) => id !== excludeId);

        for (const draggedId of uniqueIds) {
            const draggedDoc = dbDocuments.find((doc) => doc.id === draggedId);
            if (!draggedDoc) continue;

            const fromParentId = draggedDoc.parentId ?? null;
            if (fromParentId === normalizedTargetParentId) continue;

            await updateDocumentById(draggedId, {
                parentId: normalizedTargetParentId,
                updatedAt: new Date().toISOString(),
            });
        }
    };

    const getDraggedDocumentIds = (e) => {
        const rawMultiIds = e.dataTransfer.getData(DRAG_MULTI_DOC_MIME);
        if (rawMultiIds) {
            try {
                const parsed = JSON.parse(rawMultiIds);
                if (Array.isArray(parsed)) {
                    const ids = parsed.filter((id) => typeof id === "string" && id.length > 0);
                    if (ids.length > 0) return ids;
                }
            } catch {
                // Fallback to single-id payload below.
            }
        }

        const singleId = e.dataTransfer.getData("application/raven-doc");
        return singleId ? [singleId] : [];
    };

    const setDocumentDragPayload = (e, draggedId) => {
        const draggedIds = selection.includes(draggedId) ? selection : [draggedId];
        const uniqueIds = [...new Set(draggedIds)];

        e.dataTransfer.setData("application/raven-doc", draggedId);
        e.dataTransfer.setData(DRAG_MULTI_DOC_MIME, JSON.stringify(uniqueIds));
        e.dataTransfer.effectAllowed = "move";

        if (!selection.includes(draggedId)) {
            setSelection([draggedId]);
        }
    };

    const toggleDocumentSelection = (docId) => {
        setSelection((prev) =>
            prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
        );
    };

    const openFolder = (doc, { clearSelectionAfter = false } = {}) => {
        setCurrentPath([...currentPath, { id: doc.id, title: doc.title }]);
        if (clearSelectionAfter) {
            setSelection([]);
        }
    };

    return (
              <div className="max-w-5xl mx-auto pb-40 animate-in fade-in duration-500">
                <HomeBanner
                  title={currentDoc?.title || "RavenStudio"}
                  onChangeCover={() => setModals({ active: "changeCover", data: null })}
                />

                <HomeBreadcrumbs
                  currentPath={currentPath}
                  setCurrentPath={setCurrentPath}
                  setSelection={setSelection}
                  getDraggedDocumentIds={getDraggedDocumentIds}
                  moveDocumentsToParent={moveDocumentsToParent}
                />

                {/* Documents Grid */}
                <div 
                    className="mb-8 min-h-[50vh]"
                    onContextMenu={(e) => {
                        e.preventDefault();
                        showContextMenu(e.clientX, e.clientY, { _type: 'empty_area' });
                    }}
                >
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
                  />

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
                  toggleDocumentSelection={toggleDocumentSelection}
                  openFolder={openFolder}
                  openDocument={openDocument}
                  setSelection={setSelection}
                  folderChildCountById={folderChildCountById}
                  tagById={tagById}
                />
                </div>
              </div>
    );
};

export default HomePage;
