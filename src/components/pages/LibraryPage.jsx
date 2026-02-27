/**
 * LibraryPage.jsx
 * Knowledge Archive - Library Documents Management
 * Extracted from App.jsx for better maintainability
 */

import React from 'react';
import { Edit3, Eye, Plus, Trash2, X } from 'lucide-react';
import { requireIpcRenderer } from '../../utils/electronBridge';

const ipcRenderer = requireIpcRenderer();

const LibraryPage = ({
  dbLibrary,
  setModals,
  deleteVaultItem,
  loadVault,
  saveVaultItem,
}) => {
  const [activeDoc, setActiveDoc] = React.useState(null);
  const [isEditMode, setIsEditMode] = React.useState(false);
  const [draft, setDraft] = React.useState({ title: '', desc: '', tags: '' });

  const openDetailModal = (entry, { edit = false } = {}) => {
    if (!entry) return;
    setActiveDoc(entry);
    setIsEditMode(edit);
    setDraft({
      title: entry.title || '',
      desc: entry.desc || '',
      tags: Array.isArray(entry.tags) ? entry.tags.join(', ') : '',
    });
  };

  const closeDetailModal = () => {
    setActiveDoc(null);
    setIsEditMode(false);
    setDraft({ title: '', desc: '', tags: '' });
  };

  const handleSaveDetail = async () => {
    if (!activeDoc?.id || typeof saveVaultItem !== 'function') return;

    const tags = String(draft.tags || '')
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);

    const updated = {
      ...activeDoc,
      title: draft.title.trim() || activeDoc.title || 'Untitled',
      desc: draft.desc || '',
      tags,
      updatedAt: new Date().toISOString(),
    };

    try {
      await saveVaultItem('archive', activeDoc.id, updated);
      if (typeof loadVault === 'function') await loadVault();
      closeDetailModal();
    } catch (error) {
      console.error('Failed to save archive entry:', error);
    }
  };

  const handleDeleteArchive = async (entry) => {
    if (!entry?.id || typeof deleteVaultItem !== 'function') return;
    const docTitle = entry.title || 'this archive entry';

    let confirmed = false;
    try {
      if (ipcRenderer) {
        confirmed = await ipcRenderer.invoke('dialog:confirm', {
          message: `Delete archive item "${docTitle}"?`,
        });
      } else if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
        confirmed = window.confirm(`Delete archive item "${docTitle}"?`);
      }
    } catch (error) {
      console.error('Failed to confirm archive delete:', error);
      confirmed = false;
    }

    if (!confirmed) return;

    try {
      await deleteVaultItem('archive', entry.id);
      if (typeof loadVault === 'function') await loadVault();
    } catch (error) {
      console.error('Failed to delete archive entry:', error);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in pb-40">
      {/* Header */}
      <div className="flex justify-between items-center border-l-4 border-[#FFBFF8] pl-6">
        <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Knowledge Archive</h3>
        <button 
          onClick={() => setModals({active: 'addDoc', data: null})} 
          className="bg-[#FFBFF8] text-[#111] hover:brightness-110 px-5 py-2.5 rounded-xl font-black text-[10px]"
        >
          <Plus size={16} className="inline mr-2"/> ADD DOC
        </button>
      </div>
      
      {/* Empty State */}
      {dbLibrary.length === 0 ? (
        <div className="text-center py-20 border-2 border-dashed border-[#1a1a1a] rounded-3xl">
          <div className="text-6xl mb-6">📚</div>
          <p className="text-lg font-black text-gray-600 uppercase tracking-widest">ยังไม่มีเอกสาร</p>
          <p className="text-xs text-gray-700 mt-2">กดปุ่ม "ADD DOC" เพื่อเพิ่มเอกสารใหม่</p>
        </div>
      ) : (
        /* Library Grid */
        <div className="grid grid-cols-2 gap-8">
          {dbLibrary.map(lib => (
            <LibraryCard
              key={lib.id}
              lib={lib}
              onView={() => openDetailModal(lib)}
              onEdit={() => openDetailModal(lib, { edit: true })}
              onDelete={() => handleDeleteArchive(lib)}
            />
          ))}
        </div>
      )}

      {activeDoc && (
        <div className="fixed inset-0 z-[210] bg-black/80 backdrop-blur-sm flex items-center justify-center p-6">
          <div className="w-full max-w-2xl bg-[#0d0d0d] border border-white/10 rounded-3xl shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-white/5">
              <h4 className="text-white font-black uppercase tracking-wider text-sm">
                {isEditMode ? 'Edit Archive Entry' : 'Archive Details'}
              </h4>
              <button
                onClick={closeDetailModal}
                className="text-gray-500 hover:text-white transition-colors"
                title="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block mb-2">
                  Title
                </label>
                {isEditMode ? (
                  <input
                    value={draft.title}
                    onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-purple-500"
                  />
                ) : (
                  <p className="text-white font-bold">{activeDoc.title || 'Untitled'}</p>
                )}
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block mb-2">
                  Description
                </label>
                {isEditMode ? (
                  <textarea
                    value={draft.desc}
                    onChange={(e) => setDraft((prev) => ({ ...prev, desc: e.target.value }))}
                    className="w-full min-h-[120px] bg-black border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-purple-500 resize-y"
                  />
                ) : (
                  <p className="text-sm text-gray-300 whitespace-pre-wrap">
                    {activeDoc.desc || 'No description'}
                  </p>
                )}
              </div>

              <div>
                <label className="text-[10px] font-black text-gray-500 uppercase tracking-[0.2em] block mb-2">
                  Tags
                </label>
                {isEditMode ? (
                  <input
                    value={draft.tags}
                    onChange={(e) => setDraft((prev) => ({ ...prev, tags: e.target.value }))}
                    placeholder="comma,separated,tags"
                    className="w-full bg-black border border-white/10 rounded-xl px-4 py-3 text-white outline-none focus:border-purple-500"
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(activeDoc.tags || []).length === 0 && (
                      <span className="text-xs text-gray-600 italic">No tags</span>
                    )}
                    {(activeDoc.tags || []).map((tag) => (
                      <span
                        key={tag}
                        className="text-[10px] px-2 py-1 rounded-full bg-purple-900/20 text-purple-300 border border-purple-700/30 uppercase"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="px-6 py-4 border-t border-white/5 flex justify-end gap-2">
              {!isEditMode && (
                <button
                  onClick={() => setIsEditMode(true)}
                  className="px-4 py-2 rounded-xl bg-[#151515] text-white text-xs font-bold hover:bg-[#1f1f1f] transition-colors"
                >
                  Edit
                </button>
              )}
              {isEditMode && (
                <button
                  onClick={handleSaveDetail}
                  className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold hover:bg-purple-500 transition-colors"
                >
                  Save Changes
                </button>
              )}
              <button
                onClick={closeDetailModal}
                className="px-4 py-2 rounded-xl bg-[#111] text-gray-400 text-xs font-bold hover:text-white transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Library Card Component
 */
const LibraryCard = ({ lib, onView, onEdit, onDelete }) => {
  return (
    <div
      className="p-10 bg-[#0d0d0d] border border-[#1a1a1a] rounded-[2.5rem] relative group shadow-2xl hover:border-[#FFBFF8]/50 transition-all hover:shadow-lg hover:shadow-[#FFBFF8]/10 cursor-pointer"
      onClick={onView}
    >
      <div className="absolute top-4 right-4 flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-all">
        <button
          onClick={(e) => {
            e.stopPropagation();
            onView?.();
          }}
          className="p-2 rounded-full bg-[#111] text-gray-400 hover:text-white transition-all shadow-xl"
          title="View archive item"
        >
          <Eye size={14} />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onEdit?.();
          }}
          className="p-2 rounded-full bg-[#111] text-indigo-400 hover:text-indigo-300 transition-all shadow-xl"
          title="Edit archive item"
        >
          <Edit3 size={14} />
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onDelete?.();
          }}
          className="p-2 rounded-full bg-[#111] text-red-500/70 hover:text-red-400 transition-all shadow-xl"
          title="Delete archive item"
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Tags */}
      <div className="flex gap-2 mb-6">
        {(lib.tags || []).map(t => (
          <span 
            key={t} 
            className="text-[9px] px-3 py-1 rounded-full bg-purple-900/20 text-purple-400 font-black border border-purple-800/30 uppercase"
          >
            {t}
          </span>
        ))}
      </div>
      
      {/* Title */}
      <h4 className="text-2xl font-black text-white italic mb-4">{lib.title}</h4>
      
      {/* Description */}
      <p className="text-sm text-gray-500 italic leading-relaxed">{lib.desc}</p>
    </div>
  );
};

export default LibraryPage;
