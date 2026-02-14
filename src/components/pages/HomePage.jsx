/**
 * HomePage Component
 * Phase 4: Component Splitting - Copy-Paste from App.jsx (Lines 1267-1825)
 * 
 * ⚠️ DO NOT MODIFY UX/UI - This is a direct extraction from App.jsx
 */

import React, { useMemo } from "react";
import { 
    Home, ChevronRight, FileText, LayoutGrid, Layers, FilePlus, FolderPlus, List, Filter
} from "lucide-react";
import { useVisibleDocs } from "../../hooks/useVisibleDocs";
import useHomeFilters from "../../hooks/useHomeFilters";
import { useDocumentStore, useSettingsStore, useUIStore, useVaultStore } from "../../stores";
import HomeFilterPanel from "./home/HomeFilterPanel";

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

                {visibleDocs.length === 0 ? (
                  <div className="border-2 border-dashed border-[#222] rounded-[2rem] p-16 text-center shadow-inner hover:border-indigo-900/30 transition-colors"
                       onDragOver={(e) => e.preventDefault()}
                       onContextMenu={(e) => {
                         e.preventDefault();
                         showContextMenu(e.clientX, e.clientY, { _type: 'empty_area' });
                       }}
                       onDrop={async (e) => {
                         e.preventDefault();
                         const draggedIds = getDraggedDocumentIds(e);
                           if (draggedIds.length === 0) return;
                           const currentId = currentPath.length > 0 ? currentPath[currentPath.length - 1].id : null;
                           await moveDocumentsToParent(draggedIds, currentId);
                         }}
                    >
                      <FileText size={48} className="mx-auto text-gray-800 mb-4"/>
                      <p className="text-gray-600 text-sm mb-6">Folder นี้ว่างเปล่า</p>
                    </div>
                  ) : homeViewMode === 'grid' ? (
                    /* --- GRID VIEW --- */
                    <div 
                        className="grid gap-4 transition-all duration-200"
                        style={{ gridTemplateColumns: `repeat(${gridScale}, minmax(0, 1fr))` }}
                        onWheel={(e) => {
                            if (e.ctrlKey) {
                                e.preventDefault();
                                if (e.deltaY < 0) {
                                    setGridScale(prev => Math.max(2, prev - 1));
                                } else {
                                    setGridScale(prev => Math.min(6, prev + 1));
                                }
                            }
                        }}
                    >
                      {visibleDocs.map(doc => {
                        const isCut = clipboard.op === 'cut' && clipboard.items.includes(doc.id);
                        return (
                        <div 
                          key={doc.id}
                          draggable
                          onDragStart={(e) => {
                              setDocumentDragPayload(e, doc.id);
                          }}
                          onDragOver={(e) => {
                              if (doc.type === 'folder') {
                                  e.preventDefault(); 
                                  e.currentTarget.classList.add('border-indigo-500', 'bg-indigo-900/20');
                              }
                          }}
                          onDragLeave={(e) => {
                              if (doc.type === 'folder') {
                                  e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-900/20');
                              }
                          }}
                          onDrop={async (e) => {
                              e.preventDefault();
                              e.currentTarget.classList.remove('border-indigo-500', 'bg-indigo-900/20');
                              const draggedIds = getDraggedDocumentIds(e);
                              if (draggedIds.length === 0) return;
                              
                              if (doc.type === 'folder') {
                                  await moveDocumentsToParent(draggedIds, doc.id, { excludeId: doc.id });
                              }
                          }}
                          onClick={(e) => {
                              if (e.ctrlKey) {
                                  toggleDocumentSelection(doc.id);
                              } else if (settings.singleClickNav) {
                                  if (doc.type === 'folder') {
                                      openFolder(doc, { clearSelectionAfter: true });
                                  } else {
                                      openDocument(doc);
                                  }
                              } else {
                                  setSelection([doc.id]);
                              }
                          }}
                          onDoubleClick={() => {
                              if (!settings.singleClickNav) {
                                  if (doc.type === 'folder') {
                                      openFolder(doc, { clearSelectionAfter: true });
                                  } else {
                                      openDocument(doc);
                                  }
                              }
                          }}
                          onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              showContextMenu(e.clientX, e.clientY, doc);
                          }}
                          className={`bg-[#0d0d0d] border rounded-2xl relative group cursor-pointer transition-all shadow-lg hover:shadow-indigo-900/10 flex flex-col h-auto min-h-[120px] overflow-hidden
                            ${selection.includes(doc.id) ? 'border-indigo-500 ring-1 ring-indigo-500/50 bg-[#15151b]' : 'border-[#1a1a1a] hover:border-indigo-500/50'}
                            ${isCut ? 'opacity-40 grayscale border-dashed border-gray-600' : ''}
                          `}
                        >
                          {/* Label Color Bar - Top */}
                          <div className={`h-1 w-full ${
                            doc.label === 'red' ? 'bg-red-500' : 
                            doc.label === 'yellow' ? 'bg-yellow-500' : 
                            doc.label === 'green' ? 'bg-green-500' : 
                            doc.label === 'blue' ? 'bg-blue-500' : 
                            doc.label === 'purple' ? 'bg-purple-500' : 
                            'bg-transparent'
                          }`}></div>
                          
                          {/* Content Area */}
                          <div className="flex-1 flex flex-col items-center justify-center p-4">
                            <span className="text-3xl mb-2 drop-shadow-lg" style={doc.folderColor ? {filter: `drop-shadow(0 0 8px ${doc.folderColor})`} : {}}>{doc.icon || (doc.type === 'folder' ? '📁' : '📄')}</span>
                            <h4 className="text-xs font-black text-white truncate w-full text-center px-2 pointer-events-none">{doc.title}</h4>
                            {doc.type === 'folder' && (
                              <span className="text-[8px] font-mono text-gray-600 uppercase pointer-events-none mt-1">{folderChildCountById.get(doc.id) || 0} items</span>
                            )}
                            
                            {/* Status Badge */}
                            {doc.status && (
                              <span className={`mt-2 px-2 py-0.5 rounded text-[8px] font-bold uppercase ${
                                doc.status === 'done' ? 'bg-green-900/30 text-green-400' :
                                doc.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                                doc.status === 'revised_draft' ? 'bg-blue-900/30 text-blue-400' :
                                doc.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                                'bg-gray-800 text-gray-500'
                              }`}>
                                {doc.status.replace('_', ' ')}
                              </span>
                            )}
                          </div>
                          
                          {/* Tags Footer */}
                          {(() => {
                            const validTags = (doc.tags || []).filter(tagId => tagById.has(tagId));
                            if (validTags.length === 0) return null;
                            return (
                              <div className="mt-2 mb-3 pt-2 border-t border-white/5 flex flex-wrap gap-1 justify-center pointer-events-none">
                                {validTags.slice(0, 2).map(tagId => {
                                  const tag = tagById.get(tagId);
                                  return (
                                    <span 
                                      key={tagId}
                                      className="px-1.5 py-0.5 rounded text-[7px] font-bold truncate max-w-[70px] border"
                                      style={{ 
                                        backgroundColor: (tag?.color || '#666') + '15', 
                                        color: tag?.color || '#888',
                                        borderColor: (tag?.color || '#666') + '30'
                                      }}
                                    >
                                      {tag?.title || '?'}
                                    </span>
                                  );
                                })}
                                {validTags.length > 2 && (
                                  <span className="text-[7px] text-gray-600 self-center">+{validTags.length - 2}</span>
                                )}
                              </div>
                            );
                          })()}
                        </div>
                      )})}
                    </div>
                  ) : homeViewMode === 'corkboard' ? (
                    /* --- CORKBOARD VIEW (Cards with Synopsis) --- */
                    <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {visibleDocs.map(doc => {
                        const isCut = clipboard.op === 'cut' && clipboard.items.includes(doc.id);
                        const wordCount = doc.content?.split(/\s+/).filter(Boolean).length || 0;
                        return (
                          <div 
                            key={doc.id}
                            draggable
                            onDragStart={(e) => {
                                setDocumentDragPayload(e, doc.id);
                            }}
                            onClick={(e) => {
                                if (settings.singleClickNav && !e.ctrlKey) {
                                    if (doc.type === 'folder') {
                                        openFolder(doc);
                                    } else {
                                        openDocument(doc);
                                    }
                                } else if (e.ctrlKey) {
                                    toggleDocumentSelection(doc.id);
                                } else {
                                    setSelection([doc.id]);
                                }
                            }}
                            onDoubleClick={() => {
                                if (!settings.singleClickNav) {
                                    if (doc.type === 'folder') {
                                        openFolder(doc);
                                    } else {
                                        openDocument(doc);
                                    }
                                }
                            }}
                            onContextMenu={(e) => {
                                e.preventDefault();
                                showContextMenu(e.clientX, e.clientY, doc);
                            }}
                            className={`bg-[#1a1a1a] border rounded-xl overflow-hidden cursor-pointer group transition-all hover:shadow-lg hover:shadow-indigo-900/10
                              ${selection.includes(doc.id) ? 'border-indigo-500 ring-1 ring-indigo-500/50' : 'border-white/5 hover:border-indigo-500/50'}
                              ${isCut ? 'opacity-40 grayscale' : ''}
                            `}
                          >
                            {/* Label Color Bar */}
                            <div className={`h-1.5 w-full ${
                              doc.label === 'red' ? 'bg-red-500' : 
                              doc.label === 'yellow' ? 'bg-yellow-500' : 
                              doc.label === 'green' ? 'bg-green-500' : 
                              doc.label === 'blue' ? 'bg-blue-500' : 
                              doc.label === 'purple' ? 'bg-purple-500' : 
                              'bg-gray-700'
                            }`}></div>
                            
                            {/* Card Content */}
                            <div className="p-4">
                              {/* Title */}
                              <h4 className="text-sm font-bold text-white mb-2 group-hover:text-indigo-300 transition-colors line-clamp-1 flex items-center gap-2">
                                <span className="text-lg">{doc.icon || (doc.type === 'folder' ? '📁' : '📄')}</span>
                                {doc.title}
                              </h4>
                              
                              {/* Synopsis Preview */}
                              <p className="text-[10px] text-gray-500 leading-relaxed line-clamp-4 mb-3 min-h-[3.5em]">
                                {doc.synopsis || doc.content?.replace(/<[^>]*>/g, '').substring(0, 150) || 'No content yet...'}
                              </p>
                              
                              {/* Footer Meta */}
                              <div className="flex items-center justify-between pt-2 border-t border-white/5">
                                <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                                  doc.status === 'done' ? 'bg-green-900/30 text-green-400' :
                                  doc.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                                  doc.status === 'revised_draft' ? 'bg-blue-900/30 text-blue-400' :
                                  doc.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                                  'bg-gray-800 text-gray-500'
                                }`}>
                                  {doc.status?.replace('_', ' ')?.toUpperCase() || 'TODO'}
                                </span>
                                <span className="text-[9px] text-gray-600 font-mono">
                                  {wordCount} words
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    /* --- OUTLINER VIEW (Scrivener-style Table) --- */
                    <div className="bg-[#0a0a0a] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                      {/* Table Header */}
                      <div className="sticky top-0 z-10 bg-[#0d0d0d] border-b border-[#1a1a1a] grid grid-cols-12 gap-2 px-4 py-2.5 text-[9px] font-black text-gray-500 uppercase tracking-wider">
                        <div className="col-span-4">Title & Synopsis</div>
                        <div className="col-span-1">Label</div>
                        <div className="col-span-2">Status</div>
                        <div className="col-span-2">Section Type</div>
                        <div className="col-span-1 text-right">Target</div>
                        <div className="col-span-2 text-right">Progress</div>
                      </div>
                      
                      {/* Table Body */}
                      <div className="divide-y divide-[#1a1a1a]">
                        {visibleDocs.map(doc => {
                          const isCut = clipboard.op === 'cut' && clipboard.items.includes(doc.id);
                          const wordCount = doc.content?.split(/\s+/).filter(Boolean).length || 0;
                          const targetWords = doc.targetWords || 1000;
                          const progress = Math.min(100, Math.round((wordCount / targetWords) * 100));
                          
                          return (
                            <div 
                              key={doc.id}
                              draggable
                              onDragStart={(e) => {
                                  setDocumentDragPayload(e, doc.id);
                              }}
                              onDragOver={(e) => {
                                  if (doc.type === 'folder') {
                                      e.preventDefault(); 
                                      e.currentTarget.classList.add('bg-indigo-900/20');
                                  }
                              }}
                              onDragLeave={(e) => {
                                  if (doc.type === 'folder') {
                                      e.currentTarget.classList.remove('bg-indigo-900/20');
                                  }
                              }}
                              onDrop={async (e) => {
                                  if (doc.type === 'folder') {
                                      e.preventDefault();
                                      e.currentTarget.classList.remove('bg-indigo-900/20');
                                      const draggedIds = getDraggedDocumentIds(e);
                                      if (draggedIds.length === 0) return;
                                      await moveDocumentsToParent(draggedIds, doc.id, { excludeId: doc.id });
                                  }
                              }}
                              onClick={(e) => {
                                  if (settings.singleClickNav && !e.ctrlKey && !e.shiftKey) {
                                      if (doc.type === 'folder') {
                                          openFolder(doc, { clearSelectionAfter: true });
                                      } else {
                                          openDocument(doc);
                                      }
                                      return;
                                  }
                                  if (e.ctrlKey) {
                                      toggleDocumentSelection(doc.id);
                                  } else {
                                      setSelection([doc.id]);
                                  }
                              }}
                              onDoubleClick={() => {
                                  if (!settings.singleClickNav) {
                                      if (doc.type === 'folder') {
                                          openFolder(doc, { clearSelectionAfter: true });
                                      } else {
                                          openDocument(doc);
                                      }
                                  }
                              }}
                              onContextMenu={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  showContextMenu(e.clientX, e.clientY, doc);
                              }}
                              className={`grid grid-cols-12 gap-2 px-4 py-3 cursor-pointer transition-colors
                                ${selection.includes(doc.id) ? 'bg-indigo-900/20' : 'hover:bg-white/5'}
                                ${doc.type === 'folder' ? 'bg-amber-950/5' : ''}
                                ${isCut ? 'opacity-40 grayscale' : ''}
                              `}
                            >
                              {/* Title & Synopsis */}
                              <div className="col-span-4 flex items-start gap-2">
                                <span className="text-lg mt-0.5" style={doc.folderColor ? {filter: `drop-shadow(0 0 6px ${doc.folderColor})`} : {}}>
                                  {doc.icon || (doc.type === 'folder' ? '📁' : '📄')}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-[11px] font-bold text-white truncate">{doc.title}</p>
                                  <p className="text-[9px] text-gray-600 truncate">{doc.synopsis || doc.description || 'No synopsis'}</p>
                                </div>
                              </div>
                              
                              {/* Label */}
                              <div className="col-span-1 flex items-center">
                                <div className={`w-3 h-3 rounded-full ${
                                  doc.label === 'red' ? 'bg-red-500' :
                                  doc.label === 'yellow' ? 'bg-yellow-500' :
                                  doc.label === 'green' ? 'bg-green-500' :
                                  doc.label === 'blue' ? 'bg-blue-500' :
                                  doc.label === 'purple' ? 'bg-purple-500' :
                                  'bg-gray-700 border border-gray-600'
                                }`}></div>
                              </div>
                              
                              {/* Status */}
                              <div className="col-span-2 flex items-center">
                                <span className={`text-[8px] font-bold px-2 py-0.5 rounded-full ${
                                  doc.status === 'done' ? 'bg-green-900/30 text-green-400' :
                                  doc.status === 'final_draft' ? 'bg-emerald-900/30 text-emerald-400' :
                                  doc.status === 'revised_draft' ? 'bg-blue-900/30 text-blue-400' :
                                  doc.status === 'first_draft' ? 'bg-yellow-900/30 text-yellow-400' :
                                  doc.status === 'in_progress' ? 'bg-purple-900/30 text-purple-400' :
                                  'bg-gray-800 text-gray-500'
                                }`}>
                                  {doc.status?.replace('_', ' ')?.toUpperCase() || 'TODO'}
                                </span>
                              </div>
                              
                              {/* Section Type */}
                              <div className="col-span-2 flex items-center">
                                <span className="text-[9px] text-gray-500">
                                  {doc.type === 'folder' ? 'Chapter Header' : 'Scene'}
                                </span>
                              </div>
                              
                              {/* Target */}
                              <div className="col-span-1 flex items-center justify-end">
                                <span className="text-[9px] text-gray-600 font-mono">{targetWords}</span>
                              </div>
                              
                              {/* Progress */}
                              <div className="col-span-2 flex items-center gap-2">
                                <div className="flex-1 h-1.5 bg-[#1a1a1a] rounded-full overflow-hidden">
                                  <div 
                                    className={`h-full rounded-full transition-all ${
                                      progress >= 100 ? 'bg-green-500' :
                                      progress >= 75 ? 'bg-blue-500' :
                                      progress >= 50 ? 'bg-yellow-500' :
                                      'bg-gray-600'
                                    }`}
                                    style={{ width: `${progress}%` }}
                                  ></div>
                                </div>
                                <span className="text-[9px] text-gray-500 font-mono w-10 text-right">
                                  {wordCount}
                                </span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
    );
};

export default HomePage;
