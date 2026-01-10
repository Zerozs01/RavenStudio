import React, { useState, useEffect, useMemo } from 'react';
import { 
  Folder, FileText, Image as ImageIcon, Film, File, 
  ChevronRight, ChevronDown, Search, Plus, Grid, List as ListIcon,
  Download, Trash2, ExternalLink, FolderPlus, Scissors, X,
  ArrowLeftRight, ArrowUpDown, ZoomIn, ZoomOut
} from 'lucide-react';

const { ipcRenderer } = window.require('electron');
import { useSettingsStore } from '../../stores';

/**
 * ResearchPage - The Alchemist's Library
 * Managing assets, references, and research materials
 */
// === MEDIA PREVIEW MODAL (Image/Video/PDF) ===
const MediaPreviewModal = ({ item, onClose }) => {
    const isImage = ['jpg','jpeg','png','webp','gif'].includes(item.fileType);
    
    // IMAGE LOGIC
    const imgRef = React.useRef(null);
    const containerRef = React.useRef(null);
    const [scale, setScale] = useState(1);
    const [flip, setFlip] = useState({ h: false, v: false });
    
    // Refs for Drag/Pan (No Re-renders)
    const position = React.useRef({ x: 0, y: 0 });
    const dragStart = React.useRef({ x: 0, y: 0 });
    const isDragging = React.useRef(false);

    // Apply Transforms (Image Only)
    const updateTransform = () => {
        if (!imgRef.current) return;
        const { x, y } = position.current;
        const scaleX = flip.h ? -1 : 1;
        const scaleY = flip.v ? -1 : 1;
        imgRef.current.style.transform = `translate(${x}px, ${y}px) scale(${scale}) scaleX(${scaleX}) scaleY(${scaleY})`;
    };

    // Zoom Logic (Wheel) - Manual Listener for Non-Passive
    useEffect(() => {
        const container = containerRef.current;
        if (!container || !isImage) return;

        const handleWheelArg = (e) => {
            e.preventDefault();
            e.stopPropagation();
            const delta = e.deltaY * -0.001;
            // Use functional update to access latest scale if needed, or refs.
            // But since we use setScale(prev => ...), we don't need scale dependency for logic,
            // BUT we need 'scale' state if we want to clamp based on current value?
            // Actually, functional update is safer: setScale(s => ...)
            
            setScale(currentScale => {
                let newScale = currentScale + delta;
                return Math.min(Math.max(0.1, newScale), 10);
            });
        };

        container.addEventListener('wheel', handleWheelArg, { passive: false });
        
        return () => {
            container.removeEventListener('wheel', handleWheelArg);
        };
    }, [isImage]); // Remove 'scale' dep to avoid re-binding listener on every zoom frame
    
    useEffect(() => {
        if(isImage) updateTransform();
    }, [scale, flip, isImage]);

    // Pan Logic
    const handleMouseDown = (e) => {
        if (!isImage) return;
        e.preventDefault();
        isDragging.current = true;
        dragStart.current = { x: e.clientX - position.current.x, y: e.clientY - position.current.y };
        if (imgRef.current) imgRef.current.style.transition = 'none';
    };
    
    const handleMouseMove = (e) => {
        if (!isDragging.current || !isImage) return;
        e.preventDefault();
        position.current = {
            x: e.clientX - dragStart.current.x,
            y: e.clientY - dragStart.current.y
        };
        requestAnimationFrame(updateTransform);
    };
    
    const handleMouseUp = () => {
        isDragging.current = false;
        if (imgRef.current) imgRef.current.style.transition = 'transform 0.1s ease-out';
    };

    const handleReset = () => {
        setScale(1);
        setFlip({ h: false, v: false });
        position.current = { x: 0, y: 0 };
        updateTransform();
    };

    const handleOpenExternal = async () => {
        await ipcRenderer.invoke('shell:open', item.path);
    };

    return (
        <div className="absolute inset-0 z-[100] bg-black/95 backdrop-blur-md flex flex-col animate-in fade-in duration-200">
             {/* Toolbar */}
             <div className="h-12 flex items-center justify-between px-4 border-b border-white/10 bg-black/50 z-50">
                 <div className="flex items-center gap-3 overflow-hidden">
                    <span className="text-sm font-medium text-gray-300 truncate max-w-[300px]">{item.name}</span>
                    {isImage && <span className="text-xs text-gray-500 font-mono">{(scale * 100).toFixed(0)}%</span>}
                 </div>
                 
                 <div className="flex items-center gap-1">
                     {/* Image Controls */}
                     {isImage && (
                        <>
                            <div className="flex items-center bg-white/5 rounded-lg mr-2 border border-white/5">
                                <button onClick={() => setScale(s => Math.max(0.1, s - 0.1))} className="p-1.5 hover:text-indigo-400 hover:bg-white/5 rounded-l-lg transition-colors"><ZoomOut size={16}/></button>
                                <button onClick={handleReset} className="px-2 text-xs font-bold hover:text-white text-gray-400 hover:bg-white/5 h-full transition-colors border-x border-white/5">RESET</button>
                                <button onClick={() => setScale(s => Math.min(10, s + 0.1))} className="p-1.5 hover:text-indigo-400 hover:bg-white/5 rounded-r-lg transition-colors"><ZoomIn size={16}/></button>
                            </div>
                            
                            <div className="flex items-center bg-white/5 rounded-lg mr-2 border border-white/5">
                                <button onClick={() => setFlip(f => ({...f, h: !f.h}))} className={`p-1.5 rounded-l-lg transition-colors border-r border-white/5 ${flip.h ? 'text-indigo-500 bg-indigo-500/10' : 'text-gray-400 hover:text-white hover:bg-white/5'}`} title="Flip Horizontal"><ArrowLeftRight size={16}/></button>
                                <button onClick={() => setFlip(f => ({...f, v: !f.v}))} className={`p-1.5 rounded-r-lg transition-colors ${flip.v ? 'text-indigo-500 bg-indigo-500/10' : 'text-gray-400 hover:text-white hover:bg-white/5'}`} title="Flip Vertical"><ArrowUpDown size={16}/></button>
                            </div>
                        </>
                     )}

                     <div className="h-6 w-px bg-white/10 mx-2" />
                     
                     <button 
                        onClick={handleOpenExternal}
                        className="p-1.5 hover:bg-white/10 rounded text-gray-400 hover:text-white transition-colors"
                        title="Open Externally (Edit)"
                     >
                        <ExternalLink size={18} />
                     </button>
                     <button 
                        onClick={onClose}
                        className="p-1.5 hover:bg-red-500/20 hover:text-red-400 rounded text-gray-400 transition-colors ml-1"
                     >
                        <X size={20} />
                     </button>
                 </div>
             </div>
             
             {/* Content Area */}
             <div 
                ref={containerRef}
                className="flex-1 flex items-center justify-center overflow-hidden bg-black/20 select-none relative" // Changed bg to lighter/transparent to see if backdrop works
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
             >
                 {isImage ? (
                     <img 
                        ref={imgRef}
                        src={item.path} 
                        className="max-w-full max-h-full object-contain cursor-move will-change-transform shadow-2xl"
                        draggable={false}
                     />
                 ) : item.fileType === 'pdf' ? (
                     <iframe src={item.path} className="w-full h-full bg-white" />
                 ) : ['mp4','webm','ogg'].includes(item.fileType) ? (
                     <video src={item.path} controls autoPlay className="max-w-full max-h-full shadow-2xl" />
                 ) : (
                     <div className="flex flex-col items-center gap-4 text-gray-500">
                         <FileText size={64} />
                         <p>Preview not available</p>
                     </div>
                 )}
             </div>
        </div>
    );
};

const ResearchPage = () => {
  const { singleClickNav } = useSettingsStore();
  const [files, setFiles] = useState([]); // Flat list of root items ? No, tree structure.
  const [isLoading, setIsLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState([]); // Stack of folder objects {id, name}
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  
  // Hidden input ref
  const fileInputRef = React.useRef(null);

  // Load files from vault
  const loadFiles = async () => {
    try {
      setIsLoading(true);
      const result = await ipcRenderer.invoke('vault:list', { category: 'research' });
      setFiles(result || []);
    } catch (err) {
      console.error('Failed to load research:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadFiles();
  }, []);

  // Compute current directory contents based on currentPath
  const currentContent = useMemo(() => {
    if (currentPath.length === 0) return files;
    
    // Traverse the tree
    let currentLevel = files;
    for (const folder of currentPath) {
      const found = currentLevel.find(item => item.name === folder.name && item.type === 'folder');
      if (found) {
        currentLevel = found.children || [];
      } else {
        return []; // Folder might have been deleted
      }
    }
    return currentLevel;
  }, [files, currentPath]);

  // Handle File Import
  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    // Construct relative path string for backend
    const pathString = currentPath.map(f => f.name).join('/');
    
    for (const file of selectedFiles) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const content = event.target.result;
        // ID should be relative path: "subfolder/image.png" or just "image.png"
        const finalPath = pathString ? `${pathString}/${file.name}` : file.name;
        
        await ipcRenderer.invoke('vault:save', {
           category: 'research',
           id: finalPath, 
           data: { content: content } 
        });
        
        // Reload after last file
        if (file === selectedFiles[selectedFiles.length - 1]) {
           loadFiles();
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Modal State
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  // Handle New Folder
  const handleNewFolderClick = () => {
     setNewFolderName('');
     setShowFolderModal(true);
  };

  const confirmNewFolder = async () => {
    if (!newFolderName.trim()) return;
    
    const pathString = currentPath.map(f => f.name).join('/');
    const finalPath = pathString ? `${pathString}/${newFolderName.trim()}` : newFolderName.trim();
    
    await ipcRenderer.invoke('vault:save', {
        category: 'research',
        id: finalPath,
        data: { isFolder: true }
    });
    
    setShowFolderModal(false);
    loadFiles();
  };
  
  const [selectedId, setSelectedId] = useState(null);
  const [dragOverTarget, setDragOverTarget] = useState(null); // 'root' | index (0,1,...)
  const [clipboard, setClipboard] = useState({ action: null, items: [] }); // { action: 'cut'|'copy', items: [path] }

  // Drag Over Breadcrumb Indicators
  const handleDragEnterBreadcrumb = (e, target) => {
      e.preventDefault();
      setDragOverTarget(target);
  };
  
  const handleDropBreadcrumbFinal = async (e, idx) => {
      setDragOverTarget(null);
      handleDropOnBreadcrumb(e, idx);
  }
  
  // Helper: Move Item
  const moveItem = async (sourceId, targetFolderId) => {
      // sourceId: "folder/file.png"
      // targetFolderId: "folder2"
      // New Id: "folder2/file.png"
      
      const fileName = sourceId.split('/').pop();
      const newId = targetFolderId ? `${targetFolderId}/${fileName}` : fileName;
      
      if (sourceId === newId) return; // Same location
      
      
      await ipcRenderer.invoke('vault:move', {
          category: 'research',
          oldId: sourceId,
          newId: newId
      });
  };

  const [previewItem, setPreviewItem] = useState(null);

  const openPreview = (item) => {
      setPreviewItem(item);
  };

  // Close preview on Esc
  useEffect(() => {
      const handleEsc = (e) => {
          if (e.key === 'Escape') setPreviewItem(null);
      };
      window.addEventListener('keydown', handleEsc);
      return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  // Keyboard Shortcuts (Ctrl+X, Ctrl+V, Space)
  useEffect(() => {
     const handleKeyDown = async (e) => {
         // Space: Toggle Preview
         if (e.code === 'Space' && !e.target.matches('input, textarea')) {
            e.preventDefault(); // Prevent scrolling
            if (previewItem) {
                setPreviewItem(null);
            } else if (selectedId) {
                const item = currentContent.find(i => i.id === selectedId);
                if (item) setPreviewItem(item);
            }
            return;
         }

         // Cut (Ctrl+X)
         if ((e.ctrlKey || e.metaKey) && (e.key === 'x')) {
             if (selectedId) {
                 setClipboard({ action: 'cut', items: [selectedId] });
             }
         }
         
         // Paste (Ctrl+V)
         if ((e.ctrlKey || e.metaKey) && e.key === 'v') {
             if (clipboard.items.length > 0 && clipboard.action === 'cut') {
                 const targetPath = currentPath.map(f => f.name).join('/');
                 for (const itemPath of clipboard.items) {
                     await moveItem(itemPath, targetPath);
                 }
                 setClipboard({ action: null, items: [] });
                 loadFiles();
             }
         }
     };
     
     window.addEventListener('keydown', handleKeyDown);
     return () => window.removeEventListener('keydown', handleKeyDown);
  }, [clipboard, currentPath, selectedId, previewItem, currentContent]);

  // Handle Cut (via Button/Icon)
  const handleCut = (e, item) => {
      e.stopPropagation();
      setClipboard({ action: 'cut', items: [item.id] });
  };

  // Drag Over
  const handleDragOver = (e) => {
      e.preventDefault(); // Allow Drop
      e.dataTransfer.dropEffect = 'move';
  };

  // Drop on Folder
  const handleDropOnFolder = async (e, targetFolder) => {
      e.preventDefault();
      e.stopPropagation();
      
      try {
          const data = e.dataTransfer.getData('application/raven-research');
          if (data) {
              const sourceItem = JSON.parse(data);
              await moveItem(sourceItem.id, targetFolder.id); // targetFolder.id is relative path e.g. "root/sub"
              loadFiles();
          }
      } catch (err) {
          console.error("Drop Error:", err);
      }
  };

  // Drop on Breadcrumb (Move Up)
  const handleDropOnBreadcrumb = async (e, targetIndex) => {
      e.preventDefault();
      try {
          const data = e.dataTransfer.getData('application/raven-research');
          if (data) {
              const sourceItem = JSON.parse(data);
              
              // Construct target path from breadcrumb index
              // breadcrumb: [FolderA, FolderB, FolderC]
              // targetIndex: 1 (FolderB) -> path is "FolderA/FolderB"
              const targetPathObj = currentPath.slice(0, targetIndex + 1);
              const targetPath = targetPathObj.map(f => f.name).join('/');
              
              // Special case: Root (navigateUp -1)
              const finalTarget = targetIndex === -1 ? '' : targetPath;
              
              await moveItem(sourceItem.id, finalTarget);
              loadFiles();
          }
      } catch (err) {
          console.error("Drop Breadcrumb Error:", err);
      }
  };
  
  // Handle Delete
  const handleDelete = async (e, item) => {
    e.stopPropagation();
    const confirmed = await ipcRenderer.invoke('dialog:confirm', { message: `Delete '${item.name}'?` });
    if (confirmed) {
       // item.id IS the full relative path e.g. "folder/img.png"
       await ipcRenderer.invoke('vault:delete', { category: 'research', id: item.id });
       loadFiles();
    }
  };

  // Handle Drag Start
  const handleDragStart = (e, item) => {
    e.dataTransfer.setData('application/raven-research', JSON.stringify(item));
    // Provide a URL if possible for Canvas ImageNode
    if (item.path) {
        e.dataTransfer.setData('text/uri-list', item.path);
        // Also custom type for direct canvas drop
        e.dataTransfer.setData('application/raven-image-url', item.path);
    }
    e.dataTransfer.setData('text/plain', item.name);
  };
  
  // Navigate
  const enterFolder = (folder) => {
    setCurrentPath([...currentPath, { name: folder.name, id: folder.id }]);
  };
  
  const navigateUp = (index) => {
     // If index is -1, go to root. If index is 0, go to first folder.
     if (index === -1) {
       setCurrentPath([]);
     } else {
       setCurrentPath(currentPath.slice(0, index + 1));
     }
  };

  return (
    <div className="h-full flex flex-col bg-[#050505] text-white relative">
      
      {/* Preview Modal */}
      {/* Preview Modal */}
      {previewItem && (
         <MediaPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}
      {/* New Folder Modal */}
      {showFolderModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
           <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80 transform scale-100 animate-in zoom-in-95 duration-200">
              <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                 <FolderPlus size={16} className="text-yellow-500"/> New Folder
              </h3>
              <input 
                 autoFocus
                 type="text" 
                 placeholder="Enter folder name..." 
                 value={newFolderName}
                 onChange={(e) => setNewFolderName(e.target.value)}
                 onKeyDown={(e) => e.key === 'Enter' && confirmNewFolder()}
                 className="w-full bg-black/50 border border-white/10 rounded-lg px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none mb-4"
              />
              <div className="flex justify-end gap-2">
                 <button 
                    onClick={() => setShowFolderModal(false)}
                    className="px-3 py-1.5 text-xs text-gray-400 hover:text-white transition-colors"
                 >
                    Cancel
                 </button>
                 <button 
                    onClick={confirmNewFolder}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-colors"
                 >
                    Create
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Hidden Input */}
      <input 
        type="file" 
        multiple 
        ref={fileInputRef} 
        onChange={handleFileChange} 
        className="hidden" 
        accept="image/*,.pdf,.txt,.md"
      />

      {/* Header */}
      <div className="h-16 px-6 border-b border-white/10 flex items-center justify-between bg-[#0a0a0a]">
        <div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">
            Archive & Research
          </h1>
          <p className="text-xs text-gray-500 flex items-center gap-1">
             The Alchemist's Library <span className="w-1 h-1 rounded-full bg-gray-500"/> {files.length} items
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button 
             onClick={handleNewFolderClick}
             className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-xs font-bold uppercase tracking-wider rounded-lg border border-white/10 transition-colors flex items-center gap-2"
          >
             <FolderPlus size={14} /> New Folder
          </button>
          <button 
             onClick={handleImportClick}
             className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold uppercase tracking-wider rounded-lg shadow-lg shadow-indigo-900/20 transition-all flex items-center gap-2"
          >
             <Download size={14} /> Import Assets
          </button>
          
          <div className="h-4 w-px bg-white/10 mx-2" />
          
          <div className="flex bg-black rounded-lg p-0.5 border border-white/10">
            <button 
                onClick={() => setViewMode('grid')}
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'grid' ? 'bg-white/20 text-white' : 'text-gray-500 hover:text-white'}`}
            >
                <Grid size={16} />
            </button>
            <button 
                onClick={() => setViewMode('list')}
                className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-white/20 text-white' : 'text-gray-500 hover:text-white'}`}
            >
                <ListIcon size={16} />
            </button>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {/* Breadcrumb Bar */}
        <div className="px-6 py-3 border-b border-white/5 bg-[#0a0a0a]/50 flex items-center gap-2 text-sm text-gray-400 overflow-x-auto">
             <button 
                onClick={() => navigateUp(-1)}
                onDragOver={handleDragOver}
                onDragEnter={(e) => handleDragEnterBreadcrumb(e, 'root')}
                onDrop={(e) => handleDropBreadcrumbFinal(e, -1)}
                className={`flex items-center gap-1 transition-all duration-200 px-2 py-1 rounded ${
                    dragOverTarget === 'root' 
                    ? 'bg-indigo-500/20 text-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.3)] font-bold scale-105' 
                    : (currentPath.length === 0 ? 'text-white font-bold' : 'hover:text-white')
                }`}
             >
                <Folder size={14} /> Root
             </button>
             
             {currentPath.map((folder, idx) => (
                 <div key={folder.id || idx} className="flex items-center gap-2">
                     <ChevronRight size={12} className="opacity-50"/>
                     <button 
                        onClick={() => navigateUp(idx)}
                        onDragOver={handleDragOver}
                        onDragEnter={(e) => handleDragEnterBreadcrumb(e, idx)}
                        onDrop={(e) => handleDropBreadcrumbFinal(e, idx)}
                        className={`whitespace-nowrap transition-all duration-200 px-2 py-1 rounded ${
                           dragOverTarget === idx 
                           ? 'bg-indigo-500/20 text-indigo-300 shadow-[0_0_15px_rgba(99,102,241,0.3)] font-bold scale-105'
                           : (idx === currentPath.length - 1 ? 'text-white font-bold' : 'hover:text-white')
                        }`}
                     >
                        {folder.name}
                     </button>
                 </div>
             ))}
        </div>

        {/* Content Area */}
        <div className="flex-1 p-6 overflow-y-auto" onClick={() => setSelectedId(null)}>
          {!isLoading && currentContent.length === 0 && (
            <div 
               onClick={handleImportClick}
               className="flex flex-col items-center justify-center h-64 text-gray-500 border-2 border-dashed border-white/10 rounded-xl hover:border-indigo-500/30 hover:bg-white/5 transition-all cursor-pointer group"
            >
              <div className="p-4 bg-white/5 rounded-full mb-4 group-hover:scale-110 transition-transform">
                 <Download size={32} className="opacity-50" />
              </div>
              <p className="font-medium text-gray-300">This folder is empty</p>
              <p className="text-xs mt-2">Click to import files or drag & drop here</p>
              <p className="text-[10px] uppercase tracking-widest mt-4 text-gray-600">Supports PNG, JPG, PDF, MD</p>
            </div>
          )}

          {viewMode === 'grid' ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
              {currentContent.map((item) => {
                const isCut = clipboard.action === 'cut' && clipboard.items.includes(item.id);
                const isSelected = selectedId === item.id;
                
                return (
                <div 
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item)}
                  onDragOver={(e) => item.type === 'folder' ? handleDragOver(e) : null}
                  onDrop={(e) => item.type === 'folder' ? handleDropOnFolder(e, item) : null}
                  onClick={(e) => { 
                      e.stopPropagation(); 
                      // Single Click Nav: Only for Folders
                      if (singleClickNav && item.type === 'folder') {
                          enterFolder(item);
                      } else {
                          setSelectedId(item.id); 
                      }
                  }}
                  onDoubleClick={(e) => {
                      // Prevent double-trigger for folders if single click is on
                      if (singleClickNav && item.type === 'folder') return;
                      
                      item.type === 'folder' ? enterFolder(item) : openPreview(item);
                  }}
                  className={`group relative aspect-[3/4] bg-white/5 border rounded-xl overflow-hidden cursor-pointer transition-all ${isSelected ? 'border-indigo-500 ring-1 ring-indigo-500 bg-white/10' : 'border-white/10 hover:bg-white/10 hover:border-indigo-500/50 hover:-translate-y-1'} ${isCut ? 'opacity-40 grayscale' : ''}`}
                >
                  <div className="absolute top-2 right-2 z-20 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {/* Delete Button */}
                      <button 
                         onClick={(e) => handleDelete(e, item)}
                         className="p-1.5 bg-black/50 hover:bg-red-500/80 text-white rounded backdrop-blur-sm"
                         title="Delete"
                      >
                         <Trash2 size={12} />
                      </button>
                  </div>
                  
                  {/* Content Preview */}
                  <div className="h-2/3 w-full bg-black/20 flex items-center justify-center overflow-hidden relative">
                      {item.type === 'folder' ? (
                          <Folder size={48} className="text-yellow-500/80 group-hover:text-yellow-400 transition-colors" />
                      ) : (
                          item.fileType && ['jpg','jpeg','png','webp','gif'].includes(item.fileType) ? (
                              <img src={item.path} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" loading="lazy" />
                          ) : (
                              <FileText size={40} className="text-gray-400 group-hover:text-white transition-colors" />
                          )
                      )}
                      
                      {/* File Type Badge */}
                      {item.type !== 'folder' && (
                         <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/60 rounded text-[9px] font-mono text-gray-300 uppercase backdrop-blur-md">
                            {item.fileType}
                         </div>
                      )}
                  </div>
                  
                  {/* Info Footer */}
                  <div className="h-1/3 p-3 flex flex-col justify-start bg-gradient-to-t from-black/80 to-transparent">
                     <p className={`text-xs font-medium truncate w-full transition-colors ${isSelected ? 'text-indigo-300' : 'group-hover:text-indigo-300'}`} title={item.name}>
                        {item.name}
                     </p>
                     <p className="text-[10px] text-gray-500 mt-1">
                        {item.type === 'folder' ? `${item.children?.length || 0} items` : (item.size ? `${(item.size/1024).toFixed(0)} KB` : '')}
                     </p>
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
               {/* List View */}
               {currentContent.map((item) => {
                 const isSelected = selectedId === item.id;
                 return (
                 <div 
                    key={item.id} 
                    onClick={(e) => { 
                       e.stopPropagation(); 
                       // Single Click Nav: Only for Folders
                       if (singleClickNav && item.type === 'folder') {
                           enterFolder(item);
                       } else {
                           setSelectedId(item.id); 
                       }
                    }}
                    onDoubleClick={(e) => {
                       // Prevent double-trigger for folders if single click is on
                       if (singleClickNav && item.type === 'folder') return;

                       item.type === 'folder' ? enterFolder(item) : openPreview(item);
                    }}
                    className={`flex items-center gap-3 p-2 rounded-lg border cursor-pointer group transition-colors ${isSelected ? 'bg-white/10 border-indigo-500' : 'bg-white/5 border-white/10 hover:border-indigo-500/50'}`}
                 >
                    <div className="w-8 h-8 flex items-center justify-center bg-black/20 rounded">
                       {item.type === 'folder' ? <Folder size={16} className="text-yellow-500" /> : <File size={16} className="text-gray-400" />}
                    </div>
                    <span className={`flex-1 text-sm transition-colors truncate ${isSelected ? 'text-indigo-300' : 'group-hover:text-indigo-300'}`}>{item.name}</span>
                    <span className="text-xs text-gray-500 w-20 text-right uppercase">{item.fileType || 'DIR'}</span>
                    
                    <button onClick={(e) => handleDelete(e, item)} className="p-1.5 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Trash2 size={14} />
                    </button>
                 </div>
                 );
               })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResearchPage;
