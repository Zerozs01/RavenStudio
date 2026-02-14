/**
 * HomePage Component
 * Phase 4: Component Splitting - Copy-Paste from App.jsx (Lines 1267-1825)
 * 
 * ⚠️ DO NOT MODIFY UX/UI - This is a direct extraction from App.jsx
 */

import React, { useMemo } from "react";
import { 
    Home, ChevronRight, LayoutGrid, Layers, FilePlus, FolderPlus, List, Filter
} from "lucide-react";
import { useVisibleDocs } from "../../hooks/useVisibleDocs";
import useHomeFilters from "../../hooks/useHomeFilters";
import { useDocumentStore, useSettingsStore, useUIStore, useVaultStore } from "../../stores";
import HomeFilterPanel from "./home/HomeFilterPanel";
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
                {/* Banner Area */}
                <div className="relative h-48 mb-8 rounded-[2.5rem] overflow-hidden bg-gradient-to-br from-indigo-900/30 via-purple-900/20 to-black border border-white/5 shadow-2xl group">
                  <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1519681393784-d120267933ba?w=1200')] bg-cover bg-center opacity-30 group-hover:opacity-40 transition-opacity"></div>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/50 to-transparent"></div>
                  <div className="absolute bottom-6 left-8 z-10">
                    <h1 className="text-5xl font-black italic text-white tracking-tighter mb-2">{currentDoc?.title || 'RavenStudio'}</h1>
                    <span className="text-sm text-gray-400 uppercase tracking-widest font-bold">Local Private Workspace</span>
                  </div>
                  <button 
                    onClick={() => setModals({active: 'changeCover', data: null})}
                    className="absolute top-4 right-4 px-4 py-2 bg-black/50 text-white/70 text-[10px] uppercase font-black rounded-full border border-white/10 opacity-0 group-hover:opacity-100 transition-all hover:bg-white hover:text-black"
                  >
                    Change Cover
                  </button>
                </div>

                {/* Breadcrumbs - Compact */}
                <div className="flex items-center gap-2 mb-2 text-sm">
                  <div
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-indigo-400'); }}
                    onDragLeave={(e) => { e.currentTarget.classList.remove('text-indigo-400'); }}
                    onDrop={async (e) => {
                         e.preventDefault();
                         e.currentTarget.classList.remove('text-indigo-400');
                         const draggedIds = getDraggedDocumentIds(e);
                         if (draggedIds.length === 0) return;
                         // Move to Root (null parent)
                         await moveDocumentsToParent(draggedIds, null);
                    }}
                  >
                    <button 
                        onClick={() => { setCurrentPath([]); setSelection([]); }}
                        className={`flex items-center gap-1 font-black uppercase tracking-wider transition-colors ${currentPath.length === 0 ? 'text-white' : 'text-gray-500 hover:text-white'}`}
                    >
                        <Home size={14}/> Home
                    </button>
                  </div>
                  {currentPath.map((folder, index) => (
                    <React.Fragment key={folder.id}>
                      <ChevronRight size={12} className="text-gray-700"/>
                      <div
                        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-indigo-400'); }}
                        onDragLeave={(e) => { e.currentTarget.classList.remove('text-indigo-400'); }}
                        onDrop={async (e) => {
                             e.preventDefault();
                             e.currentTarget.classList.remove('text-indigo-400');
                             const draggedIds = getDraggedDocumentIds(e);
                             if (draggedIds.length === 0) return;
                             // Move to this folder ID
                             const targetId = folder.id;
                             await moveDocumentsToParent(draggedIds, targetId, { excludeId: targetId });
                        }}
                      >
                        <button 
                            onClick={() => { setCurrentPath(currentPath.slice(0, index + 1)); setSelection([]); }}
                            className={`font-black uppercase tracking-wider transition-colors ${index === currentPath.length - 1 ? 'text-white' : 'text-gray-500 hover:text-white'}`}
                        >
                            {folder.title}
                        </button>
                      </div>
                    </React.Fragment>
                  ))}
                </div>

                {/* Documents Grid */}
                <div 
                    className="mb-8 min-h-[50vh]"
                    onContextMenu={(e) => {
                        e.preventDefault();
                        showContextMenu(e.clientX, e.clientY, { _type: 'empty_area' });
                    }}
                >
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em]">
                      {currentPath.length > 0 ? currentPath[currentPath.length-1].title : 'All Documents'} ({visibleDocs.length})
                    </h3>
                    <div className="flex items-center gap-2">
                       {/* Quick Add Icons */}
                       <div className="flex gap-1">
                         <button 
                           onClick={() => setModals({active: 'newDocument', data: null})}
                           className="p-2 text-indigo-400 hover:text-white hover:bg-indigo-600 rounded-lg transition-all"
                           title="New Document"
                         >
                           <FilePlus size={16}/>
                         </button>
                         <button 
                           onClick={() => setModals({active: 'newFolder', data: null})}
                           className="p-2 text-amber-400 hover:text-white hover:bg-amber-600 rounded-lg transition-all"
                           title="New Folder"
                         >
                           <FolderPlus size={16}/>
                         </button>
                       </div>

                       <div className="relative">
                         <button
                           onClick={() => setFilterPanelOpen((prev) => !prev)}
                           className={`px-3 py-2 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all flex items-center gap-2 ${
                             filterPanelOpen || hasActiveFilters
                               ? "bg-indigo-600/20 border-indigo-500 text-indigo-400"
                               : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10"
                           }`}
                           title="Filter Documents"
                         >
                           <Filter size={14} /> Filter
                           {hasActiveFilters && <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />}
                         </button>

                         <HomeFilterPanel
                           filterPanelOpen={filterPanelOpen}
                           setFilterPanelOpen={setFilterPanelOpen}
                           currentFilters={currentFilters}
                           setCurrentFilters={setCurrentFilters}
                         />
                       </div>
                       
                       <div className="w-px h-5 bg-white/10"></div>
                       
                       {/* View Toggles */}
                       <div className="flex gap-1 bg-[#0a0a0a] p-1 rounded-xl border border-white/5">
                      <button 
                        onClick={() => setHomeViewMode('grid')} 
                        className={`p-2 rounded-lg transition-colors ${homeViewMode === 'grid' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
                        title="Grid View"
                      >
                        <LayoutGrid size={14}/>
                      </button>
                      <button 
                        onClick={() => setHomeViewMode('corkboard')} 
                        className={`p-2 rounded-lg transition-colors ${homeViewMode === 'corkboard' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
                        title="Corkboard View"
                      >
                        <Layers size={14}/>
                      </button>
                      <button 
                        onClick={() => setHomeViewMode('list')} 
                        className={`p-2 rounded-lg transition-colors ${homeViewMode === 'list' ? 'bg-[#1a1a1a] text-white' : 'text-gray-600 hover:text-white'}`}
                        title="Outliner View"
                      >
                        <List size={14}/>
                      </button>
                    </div>
                  </div>
                </div>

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
