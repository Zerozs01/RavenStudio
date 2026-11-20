/**
 * HomePage Component
 * Phase 4: Component Splitting - Copy-Paste from App.jsx (Lines 1267-1825)
 * 
 * ⚠️ DO NOT MODIFY UX/UI - This is a direct extraction from App.jsx
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Filter } from "lucide-react";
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
import HomeFilterPanel from "./home/HomeFilterPanel";
import HomeToolbar from "./home/HomeToolbar";
import HomeDocumentViews from "./home/HomeDocumentViews";

const getPathKey = (path = []) => (path || []).map((f) => f.id).join("/");

const buildInitialPathHistory = (path = []) => {
    const normalized = Array.isArray(path) ? path : [];
    const history = [[]];
    for (let i = 0; i < normalized.length; i += 1) {
        history.push(normalized.slice(0, i + 1));
    }
    return { history, index: history.length - 1 };
};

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

    // File-explorer / Chrome-style Back/Forward navigation history
    const [navState, setNavState] = useState(() => buildInitialPathHistory(currentPath));
    const isHistoryNavRef = useRef(false);

    useEffect(() => {
        const normalizedPath = currentPath || [];
        if (isHistoryNavRef.current) {
            isHistoryNavRef.current = false;
            return;
        }
        setNavState((prev) => {
            const currentSnapshot = prev.history[prev.index] || [];
            if (getPathKey(currentSnapshot) === getPathKey(normalizedPath)) return prev;
            const nextHistory = [...prev.history.slice(0, prev.index + 1), normalizedPath];
            return { history: nextHistory, index: nextHistory.length - 1 };
        });
    }, [currentPath]);

    const canGoBack = navState.index > 0;
    const canGoForward = navState.index < navState.history.length - 1;

    const handleGoBack = useCallback(() => {
        if (!canGoBack) return;
        const nextIndex = navState.index - 1;
        isHistoryNavRef.current = true;
        setNavState((prev) => ({ ...prev, index: nextIndex }));
        setCurrentPath(navState.history[nextIndex] || []);
        setSelection([]);
    }, [canGoBack, navState, setCurrentPath, setSelection]);

    const handleGoForward = useCallback(() => {
        if (!canGoForward) return;
        const nextIndex = navState.index + 1;
        isHistoryNavRef.current = true;
        setNavState((prev) => ({ ...prev, index: nextIndex }));
        setCurrentPath(navState.history[nextIndex] || []);
        setSelection([]);
    }, [canGoForward, navState, setCurrentPath, setSelection]);

    const filterAction = (
      <div className="relative">
        <button
          type="button"
          onClick={() => setFilterPanelOpen((prev) => !prev)}
          className={`px-2.5 py-1.5 text-[11px] font-medium rounded-full border backdrop-blur-md transition-all flex items-center gap-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.5)] ${
            filterPanelOpen || hasActiveFilters
              ? "bg-indigo-600/40 border-indigo-400/70 text-indigo-200"
              : "bg-black/65 border-white/15 text-gray-300 hover:text-white hover:bg-black/80"
          }`}
          title="Filter Documents"
        >
          <Filter size={13} />
          {hasActiveFilters && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400 animate-pulse" />}
        </button>

        <HomeFilterPanel
          filterPanelOpen={filterPanelOpen}
          setFilterPanelOpen={setFilterPanelOpen}
          currentFilters={currentFilters}
          setCurrentFilters={setCurrentFilters}
        />
      </div>
    );

    return (
      <div className="w-full min-h-full pb-36 bg-[#202124] animate-in fade-in duration-500">
                <HomeBanner
                  coverImage={homeBannerCover}
                  maskOpacity={homeBannerMaskOpacity}
                  position={homeBannerPosition}
                  onChangeCover={() => setModals({ active: "changeCover", data: null })}
                  rightAction={filterAction}
                >
                  <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/65 backdrop-blur-md border border-white/15 shadow-[0_8px_30px_rgba(0,0,0,0.6)]">
                    <button
                      type="button"
                      onClick={handleGoBack}
                      disabled={!canGoBack}
                      className={`p-1 rounded-full transition-colors ${
                        canGoBack
                          ? "text-white hover:bg-white/15 cursor-pointer"
                          : "text-white/25 cursor-default"
                      }`}
                      title="Back"
                      aria-label="Back"
                    >
                      <ChevronLeft size={13} />
                    </button>

                    <div className="h-3 w-[1px] bg-white/15 shrink-0" />

                    <HomeBreadcrumbs
                      currentPath={currentPath}
                      setCurrentPath={setCurrentPath}
                      setSelection={setSelection}
                      getDraggedDocumentIds={getDraggedDocumentIds}
                      moveDocumentsToParent={moveDocumentsToParent}
                    />
                    <span className="text-[10px] font-medium text-gray-400 tracking-wide shrink-0">
                      ({visibleDocs.length})
                    </span>

                    <div className="h-3 w-[1px] bg-white/15 shrink-0" />

                    <button
                      type="button"
                      onClick={handleGoForward}
                      disabled={!canGoForward}
                      className={`p-1 rounded-full transition-colors ${
                        canGoForward
                          ? "text-white hover:bg-white/15 cursor-pointer"
                          : "text-white/25 cursor-default"
                      }`}
                      title="Forward"
                      aria-label="Forward"
                    >
                      <ChevronRight size={13} />
                    </button>
                  </div>
                </HomeBanner>

                <div className="px-6 pt-1">
                  <div className="mb-1.5 flex items-center justify-end gap-2">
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
