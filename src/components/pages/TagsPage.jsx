/**
 * TagsPage Component
 * 
 * v11.x Phase D7: Decomposed — TagCard extracted.
 * - tags/TagCard.jsx — individual tag card with DnD + context menu
 * 
 * @format
 */

import React from 'react';
import { Hash, ChevronRight, Plus, Network } from 'lucide-react';
import { useShallow } from 'zustand/react/shallow';
import { useVaultStore, useDocumentStore, useUIStore, useSettingsStore } from '../../stores';
import { requireIpcRenderer } from '../../utils/electronBridge';
import TagCard from './tags/TagCard';
import MediaPreviewModal from '../MediaPreviewModal';

const ipcRenderer = requireIpcRenderer();

const IMAGE_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
const isImageFile = (filename) => {
    if (!filename) return false;
    const lower = String(filename).toLowerCase();
    return IMAGE_EXTENSIONS.some(ext => lower.endsWith(ext));
};

const flattenResearchItems = (items = [], parentPath = []) => {
    const flattened = [];
    items.forEach((item) => {
        if (!item || !item.id) return;
        const tags = Array.isArray(item.tags) ? item.tags : [];
        flattened.push({
            ...item,
            id: item.id,
            title: item.displayName || item.name || item.originalName || item.id,
            itemType: item.type === 'folder' ? 'research_folder' : 'research_file',
            tags,
            parentPath,
        });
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

const TagsPage = (props) => {
    const storeVault = useVaultStore(
        useShallow((state) => ({
            dbTags: state.dbTags,
            setDbTags: state.setDbTags,
            dbDocuments: state.dbDocuments,
            dbCanvases: state.dbCanvases,
        }))
    );
    const storeDoc = useDocumentStore(
        useShallow((state) => ({
            tagPath: state.tagPath,
            setTagPath: state.setTagPath,
            setCurrentPath: state.setCurrentPath,
        }))
    );
    const storeUI = useUIStore(
        useShallow((state) => ({
            setModals: state.setModals,
            setActiveTab: state.setActiveTab,
            showContextMenu: state.showContextMenu,
        }))
    );
    const storeSettings = useSettingsStore(
        useShallow((state) => ({
            singleClickNav: state.singleClickNav,
        }))
    );

    const dbTags = props.dbTags ?? storeVault.dbTags;
    const setDbTags = props.setDbTags ?? storeVault.setDbTags;
    const dbDocuments = props.dbDocuments ?? storeVault.dbDocuments;
    const dbCanvases = props.dbCanvases ?? storeVault.dbCanvases;
    const tagPath = props.tagPath ?? storeDoc.tagPath ?? [];
    const setTagPath = props.setTagPath ?? storeDoc.setTagPath;
    const setCurrentPath = props.setCurrentPath ?? storeDoc.setCurrentPath;
    const setModals = props.setModals ?? storeUI.setModals;
    const setActiveTab = props.setActiveTab ?? storeUI.setActiveTab;
    const showContextMenu = props.showContextMenu ?? storeUI.showContextMenu;
    const settings = props.settings ?? storeSettings;
    const { saveToVault, loadVault, openDocument } = props;

    const [researchItems, setResearchItems] = React.useState([]);
    const [previewItem, setPreviewItem] = React.useState(null);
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
        const handleRefresh = () => { void loadResearchItems(); };
        window.addEventListener('raven:refresh-vault', handleRefresh);
        return () => window.removeEventListener('raven:refresh-vault', handleRefresh);
    }, [loadResearchItems]);

    // Derived tagged items
    const taggedItems = React.useMemo(() => {
        if (!activeTagId) return [];
        const docs = dbDocuments.filter(d => (d.tags || []).includes(activeTagId))
            .map(doc => ({ id: `doc:${doc.id}`, sourceId: doc.id, title: doc.title, subType: doc.type, icon: doc.icon || (doc.type === 'folder' ? '📁' : '📄'), itemType: 'document', payload: doc }));
        const canvases = (dbCanvases || []).filter(c => (c.tags || []).includes(activeTagId) && c.isTrashed !== true && c.parentId !== 'trash')
            .map(c => ({ id: `canvas:${c.id}`, sourceId: c.id, title: c.name || 'Untitled Canvas', subType: 'canvas', icon: '🕸️', itemType: 'canvas', payload: c }));
        const research = researchItems.filter(item => item.tags.includes(activeTagId))
            .map(item => ({ id: `research:${item.id}`, sourceId: item.id, title: item.title, subType: item.itemType === 'research_folder' ? 'research folder' : 'research file', icon: item.itemType === 'research_folder' ? '📚' : '🧪', itemType: item.itemType, payload: item }));
        return [...docs, ...canvases, ...research];
    }, [activeTagId, dbDocuments, dbCanvases, researchItems]);

    const openTaggedItem = (item) => {
        if (!item) return;
        if (item.itemType === 'document') {
            const doc = item.payload;
            if (doc.type === 'folder') {
                setActiveTab('home');
                setTimeout(() => { setCurrentPath([{ id: doc.id, title: doc.title }]); }, 50);
                return;
            }
            openDocument(doc);
            return;
        }
        if (item.itemType === 'canvas') {
            setActiveTab('canvas');
            setTimeout(() => { window.dispatchEvent(new CustomEvent('raven:open-canvas', { detail: { canvasId: item.sourceId } })); }, 50);
            return;
        }
        if (item.itemType === 'research_file' || item.itemType === 'research_folder') {
            const isImage = item.itemType === 'research_file' && isImageFile(item.payload.path || item.payload.url || item.payload.name || item.payload.originalName);
            if (isImage) {
                setPreviewItem(item.payload);
                return;
            }
            setActiveTab('research');
            localStorage.setItem('raven-research-navigate', JSON.stringify({ path: item.payload.parentPath || [], highlightId: item.sourceId, timestamp: Date.now() }));
            window.dispatchEvent(new CustomEvent('raven:research-navigate'));
        }
    };

    // Tag DnD handler for breadcrumbs
    const handleBreadcrumbDrop = async (e, targetParentId) => {
        e.preventDefault();
        e.currentTarget.classList.remove('text-purple-400');
        const draggedId = e.dataTransfer.getData('application/raven-tag');
        if (!draggedId) return;
        const newTags = [...dbTags];
        const idx = newTags.findIndex(t => t.id === draggedId);
        if (idx !== -1 && newTags[idx].parentId !== targetParentId && draggedId !== targetParentId) {
            newTags[idx] = { ...newTags[idx], parentId: targetParentId, updatedAt: new Date().toISOString() };
            await saveToVault('tags', newTags[idx]);
            setDbTags(newTags);
            loadVault();
        }
    };

    const currentParentId = tagPath.length > 0 ? tagPath[tagPath.length - 1].id : null;
    const currentTags = dbTags.filter(t => tagPath.length === 0 ? !t.parentId : t.parentId === currentParentId);

    return (
      <div className="w-full h-full flex flex-col overflow-y-auto custom-scrollbar font-sans pb-40 animate-in fade-in duration-300">
        {/* Full-width Top Header Toolbar */}
        <div className="w-full border-b border-[#212638] bg-gradient-to-r from-[#141824] via-[#0f121d] to-[#0a0c13] px-6 py-4 shadow-xl sticky top-0 z-20 backdrop-blur-md flex items-center justify-between pr-36 electron-drag">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/10 text-purple-400 shadow-[0_0_15px_rgba(168,85,247,0.2)]">
              <Hash size={18} />
            </div>
            <div>
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-black italic uppercase tracking-wider bg-gradient-to-r from-white via-purple-100 to-purple-300 bg-clip-text text-transparent">
                  Tags Directory
                </h3>
                <span className="text-[10px] font-mono font-bold bg-[#141824] px-2.5 py-0.5 rounded-full text-purple-300 border border-[#232a3d]">
                  {dbTags.length} Tags
                </span>
              </div>
              <p className="text-[11px] text-gray-400 font-medium">
                ระบบป้ายกำกับข้อมูลและโครงสร้างหมวดหมู่แบบเครือข่าย
              </p>
            </div>
          </div>
        </div>

        {/* Content Body Container */}
        <div className="w-full px-6 py-6 space-y-6 flex-1">

                {/* Breadcrumbs */}
                <div className="flex items-center gap-2 mb-6 text-sm">
                  {tagPath.length > 0 && (
                    <div 
                      onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-purple-400'); }}
                      onDragLeave={(e) => { e.currentTarget.classList.remove('text-purple-400'); }}
                      onDrop={(e) => handleBreadcrumbDrop(e, null)}
                    >
                      <button 
                          onClick={() => setTagPath([])}
                          className="flex items-center gap-1 font-black uppercase tracking-wider transition-colors text-gray-500 hover:text-white"
                      >
                          <Hash size={14}/> Tags
                      </button>
                    </div>
                  )}
                  {tagPath.map((tag, index) => (
                    <React.Fragment key={tag.id}>
                      <ChevronRight size={12} className="text-gray-700"/>
                      <div
                        onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('text-purple-400'); }}
                        onDragLeave={(e) => { e.currentTarget.classList.remove('text-purple-400'); }}
                        onDrop={(e) => handleBreadcrumbDrop(e, tag.id)}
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
                {tagPath.length > 0 && (
                  <h3 className="text-xs font-black text-gray-500 uppercase tracking-[0.3em] mb-6">
                    Items inside {tagPath[tagPath.length - 1].title} ({currentTags.length})
                  </h3>
                )}

                {/* Tags Grid */}
                <div className="grid grid-cols-4 gap-4">
                  {currentTags.map(tag => (
                    <TagCard
                      key={tag.id}
                      tag={tag}
                      childTags={dbTags.filter(t => t.parentId === tag.id)}
                      tagPath={tagPath}
                      settings={settings}
                      dbTags={dbTags}
                      setDbTags={setDbTags}
                      setTagPath={setTagPath}
                      saveToVault={saveToVault}
                      loadVault={loadVault}
                      setModals={setModals}
                      showContextMenu={showContextMenu}
                    />
                  ))}
                
                  {/* Create New Group Card */}
                  <button
                    onClick={() => setModals({ active: 'newTag', data: { parentId: currentParentId } })}
                    className="p-8 border-2 border-dashed border-[#222] rounded-2xl flex flex-col items-center justify-center gap-3 text-gray-600 hover:border-purple-500/50 hover:text-purple-400 transition-all"
                  >
                    <Plus size={24}/>
                    <span className="text-xs font-black uppercase tracking-wider">Create New {tagPath.length > 0 ? 'Tag' : 'Group'}</span>
                  </button>
                </div>

                {/* Visual Separator */}
                {tagPath.length > 0 && <div className="w-full h-px bg-white/5 my-8"></div>}

                {/* Tagged Items Grid */}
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
                               {/* Thumbnail or Icon */}
                               {item.itemType === 'research_file' && isImageFile(item.payload.path || item.payload.url || item.payload.name || item.payload.originalName) ? (
                                   <div className="w-10 h-10 rounded overflow-hidden flex-shrink-0 bg-black/50 border border-white/10 flex items-center justify-center">
                                     <img src={item.payload.path || item.payload.url} alt={item.title} className="w-full h-full object-cover" />
                                   </div>
                               ) : (
                                   <span className="text-xl w-10 h-10 flex items-center justify-center flex-shrink-0">{item.icon}</span>
                               )}
                               
                               {/* Text details */}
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

                {/* Media Preview Overlay */}
                {previewItem && (
                    <MediaPreviewModal 
                      item={previewItem} 
                      onClose={() => setPreviewItem(null)} 
                      onGoToSource={() => {
                        setPreviewItem(null);
                        setActiveTab('research');
                        localStorage.setItem('raven-research-navigate', JSON.stringify({ path: previewItem.parentPath || [], highlightId: previewItem.sourceId || previewItem.id, timestamp: Date.now() }));
                        window.dispatchEvent(new CustomEvent('raven:research-navigate'));
                      }}
                    />
                )}
              </div>
            </div>
    );
};

export default TagsPage;
