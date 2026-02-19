/**
 * TagsPage Component
 * Phase 4: Component Splitting - Copy-Paste from App.jsx (Lines 1828-2030)
 * 
 * ⚠️ DO NOT MODIFY UX/UI - This is a direct extraction from App.jsx
 */

import React from 'react';
import { Hash, ChevronRight, Plus, Network } from 'lucide-react';
import { requireIpcRenderer } from '../../utils/electronBridge';

const ipcRenderer = requireIpcRenderer();

const flattenResearchItems = (items = [], parentPath = []) => {
    const flattened = [];
    items.forEach((item) => {
        if (!item || !item.id) return;
        const tags = Array.isArray(item.tags) ? item.tags : [];
        const entry = {
            id: item.id,
            title: item.displayName || item.name || item.originalName || item.id,
            itemType: item.type === 'folder' ? 'research_folder' : 'research_file',
            tags,
            parentPath,
        };
        flattened.push(entry);

        if (item.type === 'folder' && Array.isArray(item.children) && item.children.length > 0) {
            flattened.push(
                ...flattenResearchItems(item.children, [
                    ...parentPath,
                    { id: item.id, name: item.name || item.displayName || item.id },
                ])
            );
        }
    });
    return flattened;
};

const TagsPage = ({
    dbTags,
    setDbTags,
    dbDocuments,
    dbCanvases,
    tagPath,
    setTagPath,
    settings,
    saveToVault,
    loadVault,
    setModals,
    setActiveTab,
    setCurrentPath,
    openDocument,
    showContextMenu
}) => {
    const [researchItems, setResearchItems] = React.useState([]);

    const activeTagId = tagPath[tagPath.length - 1]?.id;

    const loadResearchItems = React.useCallback(async () => {
        try {
            const result = await ipcRenderer.invoke('vault:list', { category: 'research' });
            setResearchItems(flattenResearchItems(result || []));
        } catch (error) {
            console.error('Failed to load research tagged index:', error);
            setResearchItems([]);
        }
    }, []);

    React.useEffect(() => {
        loadResearchItems();

        const handleRefresh = () => {
            void loadResearchItems();
        };
        window.addEventListener('raven:refresh-vault', handleRefresh);
        return () => window.removeEventListener('raven:refresh-vault', handleRefresh);
    }, [loadResearchItems]);

    const taggedDocuments = React.useMemo(
        () =>
            activeTagId
                ? dbDocuments.filter((d) => (d.tags || []).includes(activeTagId))
                : [],
        [activeTagId, dbDocuments]
    );

    const taggedCanvases = React.useMemo(
        () =>
            activeTagId
                ? (dbCanvases || []).filter(
                      (canvas) =>
                          (canvas.tags || []).includes(activeTagId) &&
                          canvas.isTrashed !== true &&
                          canvas.parentId !== 'trash'
                  )
                : [],
        [activeTagId, dbCanvases]
    );

    const taggedResearchItems = React.useMemo(
        () =>
            activeTagId
                ? researchItems.filter((item) => item.tags.includes(activeTagId))
                : [],
        [activeTagId, researchItems]
    );

    const taggedItems = React.useMemo(() => {
        return [
            ...taggedDocuments.map((doc) => ({
                id: `doc:${doc.id}`,
                sourceId: doc.id,
                title: doc.title,
                subType: doc.type,
                icon: doc.icon || (doc.type === 'folder' ? '📁' : '📄'),
                itemType: 'document',
                payload: doc,
            })),
            ...taggedCanvases.map((canvas) => ({
                id: `canvas:${canvas.id}`,
                sourceId: canvas.id,
                title: canvas.name || 'Untitled Canvas',
                subType: 'canvas',
                icon: '🕸️',
                itemType: 'canvas',
                payload: canvas,
            })),
            ...taggedResearchItems.map((item) => ({
                id: `research:${item.id}`,
                sourceId: item.id,
                title: item.title,
                subType: item.itemType === 'research_folder' ? 'research folder' : 'research file',
                icon: item.itemType === 'research_folder' ? '📚' : '🧪',
                itemType: item.itemType,
                payload: item,
            })),
        ];
    }, [taggedCanvases, taggedDocuments, taggedResearchItems]);

    const openTaggedItem = (item) => {
        if (!item) return;

        if (item.itemType === 'document') {
            const doc = item.payload;
            if (doc.type === 'folder') {
                setActiveTab('home');
                setTimeout(() => {
                    setCurrentPath([{ id: doc.id, title: doc.title }]);
                }, 50);
                return;
            }
            openDocument(doc);
            return;
        }

        if (item.itemType === 'canvas') {
            setActiveTab('canvas');
            setTimeout(() => {
                window.dispatchEvent(
                    new CustomEvent('raven:open-canvas', {
                        detail: { canvasId: item.sourceId },
                    })
                );
            }, 50);
            return;
        }

        if (item.itemType === 'research_file' || item.itemType === 'research_folder') {
            setActiveTab('research');
            localStorage.setItem(
                'raven-research-navigate',
                JSON.stringify({
                    path: item.payload.parentPath || [],
                    highlightId: item.sourceId,
                    timestamp: Date.now(),
                })
            );
        }
    };

    return (
              <div className="max-w-6xl mx-auto animate-in fade-in duration-500 py-8 px-4">
                {/* Breadcrumbs */}
                <div className="flex items-center gap-2 mb-6 text-sm">
                  <div 
                    onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-purple-400'); }}
                    onDragLeave={(e) => { e.currentTarget.classList.remove('text-purple-400'); }}
                    onDrop={async (e) => {
                         e.preventDefault();
                         e.currentTarget.classList.remove('text-purple-400');
                         const draggedId = e.dataTransfer.getData("application/raven-tag");
                         if (!draggedId) return;
                         const newTags = [...dbTags];
                         const idx = newTags.findIndex(t => t.id === draggedId);
                         if (idx !== -1 && newTags[idx].parentId !== null) {
                             newTags[idx] = { ...newTags[idx], parentId: null, updatedAt: new Date().toISOString() };
                             await saveToVault('tags', newTags[idx]);
                             setDbTags(newTags);
                             loadVault();
                         }
                    }}
                  >
                    <button 
                        onClick={() => setTagPath([])}
                        className={`flex items-center gap-1 font-black uppercase tracking-wider transition-colors ${tagPath.length === 0 ? 'text-white' : 'text-gray-500 hover:text-white'}`}
                    >
                        <Hash size={14}/> Tags
                    </button>
                  </div>
                  {tagPath.map((tag, index) => (
                    <React.Fragment key={tag.id}>
                      <ChevronRight size={12} className="text-gray-700"/>
                      <div
                        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-purple-400'); }}
                        onDragLeave={(e) => { e.currentTarget.classList.remove('text-purple-400'); }}
                        onDrop={async (e) => {
                             e.preventDefault();
                             e.currentTarget.classList.remove('text-purple-400');
                             const draggedId = e.dataTransfer.getData("application/raven-tag");
                             if (!draggedId) return;
                             const targetId = tag.id;
                             const newTags = [...dbTags];
                             const idx = newTags.findIndex(t => t.id === draggedId);
                             if (idx !== -1 && newTags[idx].parentId !== targetId && draggedId !== targetId) {
                                 newTags[idx] = { ...newTags[idx], parentId: targetId, updatedAt: new Date().toISOString() };
                                 await saveToVault('tags', newTags[idx]);
                                 setDbTags(newTags);
                                 loadVault();
                             }
                        }}
                      >
                        <button 
                            onClick={() => setTagPath(tagPath.slice(0, index + 1))}
                            className={`font-black uppercase tracking-wider transition-colors ${index === tagPath.length - 1 ? 'text-white' : 'text-gray-500 hover:text-white'}`}
                        >
                            {tag.title}
                        </button>
                      </div>
                    </React.Fragment>
                  ))}
                </div>

                {/* Section Title */}
                <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em] mb-6">
                  Tags ({dbTags.filter(t => tagPath.length === 0 ? !t.parentId : t.parentId === tagPath[tagPath.length - 1]?.id).length})
                </h3>

                {/* Tags Grid */}
                <div className="grid grid-cols-4 gap-4">
                  {dbTags
                    .filter(t => tagPath.length === 0 ? !t.parentId : t.parentId === tagPath[tagPath.length - 1]?.id)
                    .map(tag => {
                      const childCount = dbTags.filter(t => t.parentId === tag.id).length;
                      return (
                        <div 
                          key={tag.id}
                          draggable
                          onDragStart={(e) => {
                              e.dataTransfer.setData("application/raven-tag", tag.id);
                              e.dataTransfer.effectAllowed = "move";
                          }}
                          onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-purple-500', 'bg-purple-900/20'); }}
                          onDragLeave={(e) => { e.currentTarget.classList.remove('border-purple-500', 'bg-purple-900/20'); }}
                          onDrop={async (e) => {
                              e.preventDefault();
                              e.currentTarget.classList.remove('border-purple-500', 'bg-purple-900/20');
                              const draggedId = e.dataTransfer.getData("application/raven-tag");
                              if (!draggedId || draggedId === tag.id) return;
                              const newTags = [...dbTags];
                              const idx = newTags.findIndex(t => t.id === draggedId);
                              if (idx !== -1) {
                                   newTags[idx] = { ...newTags[idx], parentId: tag.id, updatedAt: new Date().toISOString() };
                                   await saveToVault('tags', newTags[idx]);
                                   setDbTags(newTags);
                                   loadVault();
                              }
                          }}
                          onClick={() => {
                              if (settings.singleClickNav) {
                                  setTagPath([...tagPath, { id: tag.id, title: tag.title }]);
                              }
                          }}
                          onDoubleClick={() => {
                            if (!settings.singleClickNav) {
                                setTagPath([...tagPath, { id: tag.id, title: tag.title }]);
                            }
                          }}
                          onContextMenu={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              showContextMenu(e.clientX, e.clientY, { ...tag, _type: 'tag' });
                          }}
                          className="p-4 bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl cursor-pointer transition-all hover:border-purple-500/50"
                          style={{ borderLeftColor: tag.color || '#3b3b3b', borderLeftWidth: '4px' }}
                        >
                          <div className="flex items-center gap-3 mb-3">
                            <div 
                              className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-black"
                              style={{ backgroundColor: tag.color || '#6366f1' }}
                            >
                              #
                            </div>
                            <h4 className="text-sm font-black text-white truncate">{tag.title}</h4>
                          </div>
                          
                          {/* Child Tags Preview */}
                          <div className="space-y-1">
                            {dbTags.filter(t => t.parentId === tag.id).slice(0, 4).map(child => (
                              <div key={child.id} className="flex items-center gap-2 px-2 py-1 bg-[#111] rounded text-xs text-gray-400 hover:bg-white/5 transition-colors">
                                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: child.color || '#6366f1' }}></span>
                                {child.title}
                              </div>
                            ))}
                            {childCount > 4 && (
                              <div className="text-[10px] text-gray-600 px-2">+{childCount - 4} more</div>
                            )}
                          </div>
                          
                          {/* Add New Tag Button */}
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              setModals({ active: 'newTag', data: { parentId: tag.id } });
                            }}
                            className="w-full mt-3 py-1.5 text-[10px] text-gray-600 hover:text-white hover:bg-white/5 rounded transition-colors"
                          >
                            + New Tag
                          </button>
                        </div>
                      );
                    })}
                  
                  {/* Create New Group Card */}
                  <button
                    onClick={() => setModals({ active: 'newTag', data: { parentId: tagPath.length > 0 ? tagPath[tagPath.length - 1].id : null } })}
                    className="p-8 border-2 border-dashed border-[#222] rounded-2xl flex flex-col items-center justify-center gap-3 text-gray-600 hover:border-purple-500/50 hover:text-purple-400 transition-all"
                  >
                    <Plus size={24}/>
                    <span className="text-xs font-black uppercase tracking-wider">Create New {tagPath.length > 0 ? 'Tag' : 'Group'}</span>
                  </button>
                </div>

                {/* Visual Separator */}
                {tagPath.length > 0 && <div className="w-full h-px bg-white/5 my-8"></div>}

                {/* Tagged Documents Grid */}
                {tagPath.length > 0 && (
                  <div>
                    <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em] mb-6">
                       Tagged Items ({taggedItems.length})
                    </h3>
                    
                    <div className="grid grid-cols-4 gap-4">
                        {taggedItems.map(item => (
                           <div 
                               key={item.id} 
                               className="p-4 bg-[#0d0d0d] border border-white/5 rounded-2xl flex items-center gap-3 cursor-pointer hover:border-indigo-500/50 transition-all opacity-80 hover:opacity-100"
                               onClick={() => openTaggedItem(item)}
                           >
                               <span className="text-xl">
                                   {item.icon}
                               </span>
                               <div className="min-w-0">
                                   <h4 className="text-xs font-bold text-white truncate">{item.title}</h4>
                                   <p className="text-[9px] text-gray-600 uppercase font-mono flex items-center gap-1">
                                       {item.itemType === 'canvas' && <Network size={9} />}
                                       {item.subType}
                                   </p>
                               </div>
                           </div>
                        ))}
                        {taggedItems.length === 0 && (
                            <div className="col-span-4 text-center text-gray-600 py-4 italic text-xs">No items tagged with this tag</div>
                        )}
                    </div>
                  </div>
                )}
              </div>
    );
};

export default TagsPage;
