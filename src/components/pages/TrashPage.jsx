/**
 * TrashPage Component
 * 
 * v11.x Phase D6: Decomposed into focused modules.
 * - trash/TrashItemSection.jsx — reusable section for Ideas/Tags
 * - trash/restoreDocument.js — smart document restore logic
 * - trash/trashDeleteActions.js — confirm delete dialog
 * - trash/emptyTrashActions.js — empty all trash
 * 
 * @format
 */

import React from 'react';
import { Trash2, Book, RefreshCw, FileText, Lightbulb, Hash } from 'lucide-react';
import { useDocumentStore } from '../../stores';
import { requireIpcRenderer } from '../../utils/electronBridge';
import { confirmTrashAction } from './trash/trashDeleteActions';
import { performEmptyTrash } from './trash/emptyTrashActions';
import { restoreDocument } from './trash/restoreDocument';
import TrashItemSection from './trash/TrashItemSection';

const ipcRenderer = requireIpcRenderer();

const TrashPage = ({
    dbDocuments,
    dbIdeas,
    dbTags,
    loadVault,
    saveVaultItem,
    deleteVaultItem,
    getFullVaultItem,
    getAllProjectsTrash,
    restoreFromMainTrash,
    restoreAllFromProject,
    deleteFromMainTrash,
    deleteAllFromProject
}) => {
    const currentDoc = useDocumentStore((state) => state.currentDoc);
    const setCurrentDoc = useDocumentStore((state) => state.setCurrentDoc);

    const trashedDocs = dbDocuments.filter(d => d.isTrashed);
    const projectTrash = getAllProjectsTrash();
    const hasAnyTrash = trashedDocs.length > 0 || 
                        dbIdeas.filter(i => i.isTrashed).length > 0 || 
                        dbTags.filter(t => t.isTrashed).length > 0 || 
                        projectTrash.length > 0;

    return (
               <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in pb-40 p-12">
                  {/* Header */}
                  <div className="flex justify-between items-center border-l-4 border-indigo-500 pl-6">
                    <div>
                       <h3 className="text-3xl font-black italic uppercase tracking-widest text-white">Trash</h3>
                       <p className="text-[10px] text-gray-500 font-mono uppercase tracking-[0.2em]">Deleted Items • Shift+Del to Permanently Delete</p>
                    </div>
                    <button 
                      onClick={async () => {
                        await confirmTrashAction({
                          ipcRenderer,
                          message: 'Permanently delete ALL items in trash? This cannot be undone!',
                          onConfirm: async () => {
                            await performEmptyTrash({
                              dbDocuments, dbIdeas, dbTags,
                              deleteVaultItem, getFullVaultItem, saveVaultItem,
                              currentDoc, setCurrentDoc, loadVault,
                            });
                          },
                        });
                      }}
                      className="bg-red-900/30 hover:bg-red-600 px-5 py-2.5 rounded-xl text-red-400 hover:text-white font-black text-[10px] border border-red-800/30 hover:border-red-500 transition-all"
                    >
                      <Trash2 size={14} className="inline mr-2"/> Empty Trash
                    </button>
                  </div>

                  {/* === PROJECT TRASH === */}
                  {projectTrash.length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 px-2">
                        <Book size={16} className="text-indigo-300"/>
                        <span className="text-xs font-black text-indigo-200 uppercase tracking-widest">
                          Project Trash ({projectTrash.reduce((acc, p) => acc + p.trashItems.length, 0)} items)
                        </span>
                      </div>
                      
                      {projectTrash.map((project, projectIdx) => (
                        <div key={project.projectId || `project-trash-${projectIdx}`} className="bg-[#0d0d0d] border border-indigo-500/10 rounded-2xl overflow-hidden">
                          <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3 bg-[#0a0a0a]">
                            <span className="text-lg">{project.projectIcon}</span>
                            <div className="flex-1">
                              <p className="text-sm font-bold text-white">{project.projectTitle}</p>
                              <p className="text-[9px] text-gray-600">{project.trashItems.length} deleted items</p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={async () => { await restoreAllFromProject(project.projectId); }}
                                className="px-2 py-1 bg-indigo-950/30 hover:bg-indigo-600 text-indigo-300 hover:text-white text-[8px] font-bold rounded border border-indigo-800/30 transition-all flex items-center gap-1"
                                title="Restore All"
                              >
                                <RefreshCw size={10}/> Restore All
                              </button>
                              <button 
                                onClick={async () => {
                                  await confirmTrashAction({
                                    ipcRenderer,
                                    message: `Permanently delete all ${project.trashItems.length} items from "${project.projectTitle}"?`,
                                    onConfirm: async () => { await deleteAllFromProject(project.projectId); },
                                  });
                                }}
                                className="px-2 py-1 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[8px] font-bold rounded border border-red-800/30 transition-all flex items-center gap-1"
                                title="Delete All"
                              >
                                <Trash2 size={10}/> Delete All
                              </button>
                            </div>
                          </div>
                          <div className="divide-y divide-[#1a1a1a]">
                            {project.trashItems.map((item, itemIdx) => (
                              <div
                                key={
                                  item.id ||
                                  `${project.projectId || projectIdx}-${item.type || "item"}-${itemIdx}`
                                }
                                className="px-6 py-3 flex items-center justify-between hover:bg-indigo-500/5 transition-colors group"
                              >
                                <div className="flex items-center gap-3">
                                  <span className="text-sm opacity-60">{item.type === 'chapter' ? '📁' : '📄'}</span>
                                  <div>
                                    <p className="text-sm text-gray-400 line-through decoration-gray-700">{item.data?.title || 'Untitled'}</p>
                                    <p className="text-[9px] text-gray-700">
                                      {item.type === 'chapter' ? 'Chapter' : 'Scene'} • 
                                      Deleted {item.trashedAt ? new Date(item.trashedAt).toLocaleDateString('th-TH') : 'recently'}
                                      {item.type === 'scene' && item.originalChapterTitle && (
                                        <span className="text-gray-600"> • from "{item.originalChapterTitle}"</span>
                                      )}
                                    </p>
                                  </div>
                                </div>
                                <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <button onClick={() => restoreFromMainTrash(project.projectId, item.id)} className="px-3 py-1.5 bg-indigo-950/30 hover:bg-indigo-600 text-indigo-300 hover:text-white text-[9px] font-bold rounded-lg border border-indigo-800/30 transition-all">Restore</button>
                                  <button 
                                    onClick={async () => {
                                      await confirmTrashAction({
                                        ipcRenderer,
                                        message: 'Permanently delete this item?',
                                        focusAfterConfirm: true,
                                        onConfirm: async () => { await deleteFromMainTrash(project.projectId, item.id); },
                                      });
                                    }}
                                    className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                                  >Delete</button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* === TRASHED DOCUMENTS === */}
                  {trashedDocs.length > 0 && (
                    <div className="bg-[#0d0d0d] border border-indigo-500/10 rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3">
                        <FileText size={16} className="text-indigo-300"/>
                        <span className="text-xs font-black text-indigo-200 uppercase tracking-widest">Documents ({trashedDocs.length})</span>
                      </div>
                      <div className="divide-y divide-[#1a1a1a]">
                        {trashedDocs.map((doc, docIdx) => (
                          <div
                            key={doc.id || `trashed-doc-${doc.title || docIdx}`}
                            className="px-6 py-4 flex items-center justify-between hover:bg-indigo-500/5 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <FileText size={16} className="text-gray-600"/>
                              <div>
                                <p className="text-sm font-bold text-gray-300">{doc.title}</p>
                                <p className="text-[9px] text-gray-600">Deleted {doc.trashedAt ? new Date(doc.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={() => restoreDocument({ doc, dbDocuments, currentDoc, setCurrentDoc, saveVaultItem, deleteVaultItem, loadVault })}
                                className="px-3 py-1.5 bg-indigo-950/30 hover:bg-indigo-600 text-indigo-300 hover:text-white text-[9px] font-bold rounded-lg border border-indigo-800/30 transition-all"
                              >Restore</button>
                              <button 
                                onClick={async () => {
                                  await confirmTrashAction({
                                    ipcRenderer,
                                    message: 'Permanently delete this document?',
                                    focusAfterConfirm: true,
                                    onConfirm: async () => { await deleteVaultItem('documents', doc.id); loadVault(); },
                                  });
                                }}
                                className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                              >Delete</button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* === TRASHED IDEAS === */}
                  <TrashItemSection
                    icon={<Lightbulb size={16} className="text-indigo-300"/>}
                    label="Ideas"
                    items={dbIdeas}
                    category="ideas"
                    saveVaultItem={saveVaultItem}
                    deleteVaultItem={deleteVaultItem}
                    loadVault={loadVault}
                    renderItemInfo={(idea) => (
                      <>
                        <Lightbulb size={16} className="text-yellow-600"/>
                        <div>
                          <p className="text-sm font-bold text-gray-300">{idea.title}</p>
                          <p className="text-[9px] text-gray-600">Deleted {idea.trashedAt ? new Date(idea.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                        </div>
                      </>
                    )}
                  />

                  {/* === TRASHED TAGS === */}
                  <TrashItemSection
                    icon={<Hash size={16} className="text-indigo-300"/>}
                    label="Tags"
                    items={dbTags}
                    category="tags"
                    saveVaultItem={saveVaultItem}
                    deleteVaultItem={deleteVaultItem}
                    loadVault={loadVault}
                    renderItemInfo={(tag) => (
                      <>
                        <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color || '#8b5cf6' }}></div>
                        <div>
                          <p className="text-sm font-bold text-gray-300">#{tag.title}</p>
                          <p className="text-[9px] text-gray-600">Deleted {tag.trashedAt ? new Date(tag.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                        </div>
                      </>
                    )}
                  />

                  {/* Empty State */}
                  {!hasAnyTrash && (
                    <div className="text-center py-20">
                      <Trash2 size={64} className="mx-auto text-gray-800 mb-6"/>
                      <p className="text-lg font-black text-gray-600 uppercase tracking-widest">Trash is Empty</p>
                      <p className="text-xs text-gray-700 mt-2">Items you delete will appear here</p>
                    </div>
                  )}
               </div>
    );
};

export default TrashPage;
