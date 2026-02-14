/**
 * TrashPage Component
 * Phase 4: Component Splitting - Copy-Paste from App.jsx (Lines 3292-3675)
 * 
 * ⚠️ DO NOT MODIFY UX/UI - This is a direct extraction from App.jsx
 */

import React from 'react';
import { Trash2, Book, RefreshCw, FileText, Lightbulb, Hash } from 'lucide-react';
import { useDocumentStore } from '../../stores';
import { showAlert } from '../../utils/dialogs';
import { debugLog } from '../../utils/debug';
import { requireIpcRenderer } from '../../utils/electronBridge';
import { confirmTrashAction } from './trash/trashDeleteActions';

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
    return (
               <div className="max-w-5xl mx-auto space-y-8 animate-in fade-in pb-40 p-12">
                  <div className="flex justify-between items-center border-l-4 border-red-600 pl-6">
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
                          // 1. Delete all globally trashed items (documents with isTrashed=true)
                          const trashedDocs = dbDocuments.filter(d => d.isTrashed);
                          const trashedIdeas = dbIdeas.filter(i => i.isTrashed);
                          const trashedTags = dbTags.filter(t => t.isTrashed);
                          
                          for (const doc of trashedDocs) {
                            await deleteVaultItem('documents', doc.id);
                          }
                          for (const idea of trashedIdeas) {
                            await deleteVaultItem('ideas', idea.id);
                          }
                          for (const tag of trashedTags) {
                            await deleteVaultItem('tags', tag.id);
                          }
                          
                          // 2. Clear project-specific trash arrays
                          // CRITICAL: Must fetch FULL document to avoid data loss!
                          const projectsWithTrash = dbDocuments.filter(d => d.trash && d.trash.length > 0 && !d.isTrashed);
                          for (const projectMeta of projectsWithTrash) {
                            const fullProject = await getFullVaultItem('documents', projectMeta.id);
                            if (fullProject) {
                              const clearedProject = { ...fullProject, trash: [], updatedAt: new Date().toISOString() };
                              await saveVaultItem('documents', projectMeta.id, clearedProject);
                              // Update currentDoc if same project
                              if (currentDoc?.id === projectMeta.id) {
                                setCurrentDoc(clearedProject);
                              }
                            }
                          }
                          
                          await loadVault();
                          },
                        });
                      }}
                      className="bg-red-900/30 hover:bg-red-600 px-5 py-2.5 rounded-xl text-red-400 hover:text-white font-black text-[10px] border border-red-800/30 hover:border-red-500 transition-all"
                    >
                      <Trash2 size={14} className="inline mr-2"/> Empty Trash
                    </button>
                  </div>

                  {/* === PROJECT TRASH SECTION === */}
                  {getAllProjectsTrash().length > 0 && (
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 px-2">
                        <Book size={16} className="text-amber-500"/>
                        <span className="text-xs font-black text-amber-400 uppercase tracking-widest">
                          Project Trash ({getAllProjectsTrash().reduce((acc, p) => acc + p.trashItems.length, 0)} items)
                        </span>
                      </div>
                      
                      {getAllProjectsTrash().map(project => (
                        <div key={project.projectId} className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                          <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3 bg-[#0a0a0a]">
                            <span className="text-lg">{project.projectIcon}</span>
                            <div className="flex-1">
                              <p className="text-sm font-bold text-white">{project.projectTitle}</p>
                              <p className="text-[9px] text-gray-600">{project.trashItems.length} deleted items</p>
                            </div>
                            {/* Project Actions */}
                            <div className="flex items-center gap-2">
                              <button 
                                onClick={async () => {
                                  // Restore all items in this project (SINGLE operation)
                                  await restoreAllFromProject(project.projectId);
                                }}
                                className="px-2 py-1 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[8px] font-bold rounded border border-green-800/30 transition-all flex items-center gap-1"
                                title="Restore All"
                              >
                                <RefreshCw size={10}/> Restore All
                              </button>
                              <button 
                                onClick={async () => {
                                  await confirmTrashAction({
                                    ipcRenderer,
                                    message: `Permanently delete all ${project.trashItems.length} items from "${project.projectTitle}"?`,
                                    onConfirm: async () => {
                                      await deleteAllFromProject(project.projectId);
                                    },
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
                            {project.trashItems.map(item => (
                              <div key={item.id} className="px-6 py-3 flex items-center justify-between hover:bg-white/5 transition-colors group">
                                <div className="flex items-center gap-3">
                                  <span className="text-sm opacity-60">{item.type === 'chapter' ? '📁' : '📄'}</span>
                                  <div>
                                    <p className="text-sm text-gray-400 line-through decoration-gray-700">
                                      {item.data?.title || 'Untitled'}
                                    </p>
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
                                  <button 
                                    onClick={() => restoreFromMainTrash(project.projectId, item.id)}
                                    className="px-3 py-1.5 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[9px] font-bold rounded-lg border border-green-800/30 transition-all"
                                  >
                                    Restore
                                  </button>
                                  <button 
                                    onClick={async () => {
                                      await confirmTrashAction({
                                        ipcRenderer,
                                        message: 'Permanently delete this item?',
                                        focusAfterConfirm: true,
                                        onConfirm: async () => {
                                          await deleteFromMainTrash(project.projectId, item.id);
                                        },
                                      });
                                    }}
                                    className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}


                  {/* Trashed Documents */}
                  {dbDocuments.filter(d => d.isTrashed).length > 0 && (
                    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3">
                        <FileText size={16} className="text-gray-500"/>
                        <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Documents ({dbDocuments.filter(d => d.isTrashed).length})</span>
                      </div>
                      <div className="divide-y divide-[#1a1a1a]">
                        {dbDocuments.filter(d => d.isTrashed).map(doc => (
                          <div key={doc.id} className="px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-3">
                              <FileText size={16} className="text-gray-600"/>
                              <div>
                                <p className="text-sm font-bold text-gray-300">{doc.title}</p>
                                <p className="text-[9px] text-gray-600">Deleted {doc.trashedAt ? new Date(doc.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={async () => {
                                  // --- Smart Restore Logic ---
                                  if ((doc.type === 'manuscript-chapter' || doc.type === 'manuscript-scene') && doc.sourceProjectId) {
                                      const project = dbDocuments.find(d => d.id === doc.sourceProjectId && !d.isTrashed);
                                      
                                      // DEBUG: Show what we're looking for
                                      debugLog('Smart Restore Debug:', {
                                          docType: doc.type,
                                          sourceProjectId: doc.sourceProjectId,
                                          projectFound: !!project,
                                          projectTitle: project?.title
                                      });
                                      
                                      if (project) {
                                          try {
                                              let manuscript = [];
                                              try { manuscript = JSON.parse(project.content || '[]'); } catch(e) { console.error('Parse error:', e); }
                                              
                                              if (doc.type === 'manuscript-chapter') {
                                                  const chapterData = JSON.parse(doc.content);
                                                  manuscript.push(chapterData); // Append to end
                                              } else if (doc.type === 'manuscript-scene') {
                                                  let chapterIdx = -1;
                                                  if (doc.sourceChapterIdx !== undefined && manuscript[doc.sourceChapterIdx]) {
                                                      chapterIdx = doc.sourceChapterIdx;
                                                  } else {
                                                      chapterIdx = manuscript.findIndex(c => c.title === doc.sourceChapterTitle);
                                                  }

                                                  if (chapterIdx !== -1) {
                                                      const sceneData = {
                                                          id: crypto.randomUUID(),
                                                          title: doc.title.replace('[Scene] ', ''),
                                                          content: doc.content,
                                                          synopsis: doc.synopsis || '',
                                                          status: doc.status || 'draft',
                                                          label: doc.label || 'none'
                                                      };
                                                      manuscript[chapterIdx].scenes.push(sceneData);
                                                  } else {
                                                      // Create recovery chapter
                                                      manuscript.push({
                                                          id: crypto.randomUUID(),
                                                          title: `Restored Scenes - ${doc.sourceChapterTitle || 'Unknown'}`,
                                                          scenes: [{
                                                              id: crypto.randomUUID(),
                                                              title: doc.title.replace('[Scene] ', ''),
                                                              content: doc.content,
                                                              status: doc.status,
                                                              label: doc.label
                                                          }]
                                                      });
                                                  }
                                              }
                                              
                                              // Save Project & Delete Trash
                                              const updatedProject = { ...project, content: JSON.stringify(manuscript), updatedAt: new Date().toISOString() };
                                              await saveVaultItem('documents', project.id, updatedProject);
                                              await deleteVaultItem('documents', doc.id);
                                              
                                              // CRITICAL: Update currentDoc if it's the same project being viewed
                                              if (currentDoc?.id === project.id) {
                                                  setCurrentDoc(updatedProject);
                                              }
                                              
                                              loadVault();
                                              await showAlert({
                                                title: 'Restore Complete',
                                                message: `Restored to project: ${project.title}`,
                                                type: 'info',
                                              });
                                              return;
                                          } catch (err) {
                                              console.error("Smart Restore Failed:", err);
                                              await showAlert({
                                                title: 'Smart Restore Failed',
                                                message: err.message,
                                                type: 'error',
                                              });
                                          }
                                      } else {
                                          // Project not found - show message
                                          await showAlert({
                                            title: 'Original Project Not Found',
                                            message: `Original project "${doc.sourceProjectTitle}" not found or was deleted. Will restore as standalone document.`,
                                            type: 'warning',
                                          });
                                      }
                                  }

                                  // Default Restore (Fallback: Create as new Standalone Document)
                                  // Use originalParentId if available, otherwise use parentId
                                  const restoreParentId = doc.originalParentId !== undefined ? doc.originalParentId : doc.parentId;
                                  const parentExists = restoreParentId ? dbDocuments.find(d => d.id === restoreParentId && !d.isTrashed) : true;
                                  
                                  const restored = { 
                                      ...doc, 
                                      type: (doc.type === 'manuscript-chapter' || doc.type === 'manuscript-scene') ? 'document' : doc.type, 
                                      isTrashed: false, 
                                      trashedAt: null,
                                      parentId: parentExists ? restoreParentId : null // Restore to original path if possible
                                  };
                                  // Remove tracking properties
                                  delete restored.sourceProjectId;
                                  delete restored.sourceProjectTitle;
                                  delete restored.sourceChapterIdx;
                                  delete restored.originalParentId; // Clean up
                                  
                                  await saveVaultItem('documents', doc.id, restored);
                                  loadVault();
                                  if (!parentExists && restoreParentId) {
                                      await showAlert({
                                        title: 'Folder Not Found',
                                        message: 'Original folder not found. Restored to Home (Root).',
                                        type: 'warning',
                                      });
                                  }
                                }}
                                className="px-3 py-1.5 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[9px] font-bold rounded-lg border border-green-800/30 transition-all"
                              >
                                Restore
                              </button>
                              <button 
                                onClick={async () => {
                                  await confirmTrashAction({
                                    ipcRenderer,
                                    message: 'Permanently delete this document?',
                                    focusAfterConfirm: true,
                                    onConfirm: async () => {
                                      await deleteVaultItem('documents', doc.id);
                                      loadVault();
                                    },
                                  });
                                }}
                                className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trashed Ideas */}
                  {dbIdeas.filter(i => i.isTrashed).length > 0 && (
                    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3">
                        <Lightbulb size={16} className="text-yellow-500"/>
                        <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Ideas ({dbIdeas.filter(i => i.isTrashed).length})</span>
                      </div>
                      <div className="divide-y divide-[#1a1a1a]">
                        {dbIdeas.filter(i => i.isTrashed).map(idea => (
                          <div key={idea.id} className="px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-3">
                              <Lightbulb size={16} className="text-yellow-600"/>
                              <div>
                                <p className="text-sm font-bold text-gray-300">{idea.title}</p>
                                <p className="text-[9px] text-gray-600">Deleted {idea.trashedAt ? new Date(idea.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={async () => {
                                  const restored = { ...idea, isTrashed: false, trashedAt: null };
                                  await saveVaultItem('ideas', idea.id, restored);
                                  loadVault();
                                }}
                                className="px-3 py-1.5 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[9px] font-bold rounded-lg border border-green-800/30 transition-all"
                              >
                                Restore
                              </button>
                              <button 
                                onClick={async () => {
                                  await confirmTrashAction({
                                    ipcRenderer,
                                    message: 'Permanently delete this idea?',
                                    focusAfterConfirm: true,
                                    onConfirm: async () => {
                                      await deleteVaultItem('ideas', idea.id);
                                      loadVault();
                                    },
                                  });
                                }}
                                className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Trashed Tags */}
                  {dbTags.filter(t => t.isTrashed).length > 0 && (
                    <div className="bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl overflow-hidden">
                      <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3">
                        <Hash size={16} className="text-purple-500"/>
                        <span className="text-xs font-black text-gray-400 uppercase tracking-widest">Tags ({dbTags.filter(t => t.isTrashed).length})</span>
                      </div>
                      <div className="divide-y divide-[#1a1a1a]">
                        {dbTags.filter(t => t.isTrashed).map(tag => (
                          <div key={tag.id} className="px-6 py-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                            <div className="flex items-center gap-3">
                              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tag.color || '#8b5cf6' }}></div>
                              <div>
                                <p className="text-sm font-bold text-gray-300">#{tag.title}</p>
                                <p className="text-[9px] text-gray-600">Deleted {tag.trashedAt ? new Date(tag.trashedAt).toLocaleDateString('th-TH') : 'recently'}</p>
                              </div>
                            </div>
                            <div className="flex gap-2">
                              <button 
                                onClick={async () => {
                                  const restored = { ...tag, isTrashed: false, trashedAt: null };
                                  await saveVaultItem('tags', tag.id, restored);
                                  loadVault();
                                }}
                                className="px-3 py-1.5 bg-green-900/20 hover:bg-green-600 text-green-500 hover:text-white text-[9px] font-bold rounded-lg border border-green-800/30 transition-all"
                              >
                                Restore
                              </button>
                              <button 
                                onClick={async () => {
                                  await confirmTrashAction({
                                    ipcRenderer,
                                    message: 'Permanently delete this tag?',
                                    focusAfterConfirm: true,
                                    onConfirm: async () => {
                                      await deleteVaultItem('tags', tag.id);
                                      loadVault();
                                    },
                                  });
                                }}
                                className="px-3 py-1.5 bg-red-900/20 hover:bg-red-600 text-red-500 hover:text-white text-[9px] font-bold rounded-lg border border-red-800/30 transition-all"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Empty State */}
                  {dbDocuments.filter(d => d.isTrashed).length === 0 && 
                   dbIdeas.filter(i => i.isTrashed).length === 0 && 
                   dbTags.filter(t => t.isTrashed).length === 0 &&
                   getAllProjectsTrash().length === 0 && (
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
