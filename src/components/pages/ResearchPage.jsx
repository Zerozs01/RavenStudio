import React, { useState, useEffect, useMemo } from 'react';
import { 
  Folder, FileText, Image as ImageIcon, Film, File, 
  ChevronRight, ChevronDown, Search, Plus, Grid, List as ListIcon,
  Download, Trash2, ExternalLink, FolderPlus, Scissors, X,
  ArrowLeftRight, ArrowUpDown, ZoomIn, ZoomOut, Hash, Filter, Star, SlidersHorizontal
} from 'lucide-react';

const { ipcRenderer } = window.require('electron');
import { useSettingsStore } from '../../stores';
import { useVaultStore } from '../../stores';
import { TagInputWithAutocomplete } from '../TagInput';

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
  const { dbTags, saveToVault, loadVault } = useVaultStore();
  
  const [files, setFiles] = useState([]); // Flat list of root items ? No, tree structure.
  const [isLoading, setIsLoading] = useState(true);
  const [currentPath, setCurrentPath] = useState([]); // Stack of folder objects {id, name}
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  
  // === CONTEXT MENU STATE ===
  const [contextMenu, setContextMenu] = useState({ visible: false, x: 0, y: 0, target: null, targetType: null }); // targetType: 'folder' | 'file'
  const [renameModal, setRenameModal] = useState({ visible: false, folder: null, newName: '' });
  const [propertiesModal, setPropertiesModal] = useState({ visible: false, folder: null, stats: null });
  const [subFolderModal, setSubFolderModal] = useState({ visible: false, parentFolder: null, name: '' });
  
  // === TAG EDITOR STATE ===
  const [tagEditorModal, setTagEditorModal] = useState({ visible: false, file: null, tags: [] });
  
  // === COLOR PICKER STATE ===
  const [colorPickerModal, setColorPickerModal] = useState({ visible: false, folder: null, color: null });
  
  // === FILTER STATE ===
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [currentFilters, setCurrentFilters] = useState({
    sortBy: 'name_asc', // 'name_asc' | 'name_desc' | 'newest' | 'oldest' | 'rating_high' | 'rating_low'
    rating: 0, // Filter by exact rating (0 = disabled)
    ratingMin: 0, // Min rating range
    ratingMax: 5, // Max rating range
    unratedOnly: false, // Show only unrated items
    includedTags: [], // Must have ALL these tags (AND logic)
    excludedTags: [], // Must NOT have any of these tags
    fileTypes: [] // Filter by extensions, empty = all
  });
  
  // Hidden input ref
  const fileInputRef = React.useRef(null);

  // Notify App.jsx to refresh vault data (Tags Page sync)
  const notifyVaultChange = () => {
      window.dispatchEvent(new CustomEvent('raven:refresh-vault'));
  };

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
    loadVault(); // Load dbTags for tag autocomplete
  }, []);

  // Listen for navigation commands from Tags Page (via localStorage)
  useEffect(() => {
    const checkNavigateCommand = () => {
        const navData = localStorage.getItem('raven-research-navigate');
        if (!navData) return;
        
        try {
            const { path, highlightId, timestamp } = JSON.parse(navData);
            
            // Only process if recent (within 2 seconds)
            if (Date.now() - timestamp > 2000) return;
            
            // Clear the command
            localStorage.removeItem('raven-research-navigate');
            
            // Set the path
            if (path && path.length > 0) {
                setCurrentPath(path);
            }
            
            // Highlight the file after a short delay (let UI update)
            if (highlightId) {
                setTimeout(() => {
                    setSelectedId(highlightId);
                    
                    // Try to scroll to the element
                    const element = document.querySelector(`[data-item-id="${highlightId}"]`);
                    if (element) {
                        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                }, 100);
            }
        } catch (e) {
            console.error('Parse navigate command error:', e);
        }
    };
    
    // Check immediately and on storage change
    checkNavigateCommand();
    window.addEventListener('storage', checkNavigateCommand);
    
    // Also check on focus (in case same-tab navigation)
    const interval = setInterval(checkNavigateCommand, 500);
    
    return () => {
        window.removeEventListener('storage', checkNavigateCommand);
        clearInterval(interval);
    };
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

  // === FILTERED & SORTED CONTENT ===
  const filteredContent = useMemo(() => {
    let result = [...currentContent];
    
    // 1. Filter by File Types (only for non-folders)
    if (currentFilters.fileTypes.length > 0) {
      result = result.filter(item => {
        if (item.type === 'folder') return true; // Always show folders
        const ext = item.name.split('.').pop()?.toLowerCase() || '';
        return currentFilters.fileTypes.includes(ext);
      });
    }
    
    // 2. Filter by Rating
    if (currentFilters.unratedOnly) {
      result = result.filter(item => item.type === 'folder' || !item.rating || item.rating === 0);
    } else if (currentFilters.rating > 0) {
      result = result.filter(item => item.type === 'folder' || item.rating === currentFilters.rating);
    } else if (currentFilters.ratingMin > 0 || currentFilters.ratingMax < 5) {
      result = result.filter(item => {
        if (item.type === 'folder') return true;
        const r = item.rating || 0;
        return r >= currentFilters.ratingMin && r <= currentFilters.ratingMax;
      });
    }
    
    // 3. Filter by Included Tags (AND logic - item must have ALL these tags)
    // ✓ = Show items that have ALL selected tags (more tags = fewer results)
    if (currentFilters.includedTags.length > 0) {
      // Convert tag titles to IDs using dbTags lookup
      const includedTagIds = currentFilters.includedTags.map(tagTitle => {
        const found = dbTags.find(t => t.title === tagTitle || t.title?.toLowerCase() === tagTitle.toLowerCase());
        return found?.id || tagTitle; // fallback to title if not found
      });
      
      result = result.filter(item => {
        if (item.type === 'folder') return true;
        const itemTags = item.tags || [];
        // item.tags contains tag IDs, includedTagIds are also IDs
        // AND logic: show only if item has ALL of the included tags
        return includedTagIds.every(tagId => itemTags.includes(tagId));
      });
    }
    
    // 4. Filter by Excluded Tags (item must NOT have ANY of these tags)
    // ✕ = HIDE items that have this tag
    if (currentFilters.excludedTags.length > 0) {
      // Convert tag titles to IDs using dbTags lookup
      const excludedTagIds = currentFilters.excludedTags.map(tagTitle => {
        const found = dbTags.find(t => t.title === tagTitle || t.title?.toLowerCase() === tagTitle.toLowerCase());
        return found?.id || tagTitle; // fallback to title if not found
      });
      
      result = result.filter(item => {
        if (item.type === 'folder') return true;
        const itemTags = item.tags || [];
        // Return true only if item has NONE of the excluded tags
        return !excludedTagIds.some(tagId => itemTags.includes(tagId));
      });
    }
    
    // 5. Sort
    const getTimestamp = (item) => {
      // Try multiple date fields that might exist
      if (item.mtime) return new Date(item.mtime).getTime();
      if (item.createdAt) return new Date(item.createdAt).getTime();
      if (item.modifiedAt) return new Date(item.modifiedAt).getTime();
      if (item.importedAt) return new Date(item.importedAt).getTime();
      // Fallback: use file name (often has date/time info in research files)
      return 0;
    };
    
    const sortFn = (a, b) => {
      // Folders always first
      if (a.type === 'folder' && b.type !== 'folder') return -1;
      if (a.type !== 'folder' && b.type === 'folder') return 1;
      
      switch (currentFilters.sortBy) {
        case 'name_asc':
          return a.name.localeCompare(b.name);
        case 'name_desc':
          return b.name.localeCompare(a.name);
        case 'newest':
          return getTimestamp(b) - getTimestamp(a);
        case 'oldest':
          return getTimestamp(a) - getTimestamp(b);
        case 'rating_high':
          return (b.rating || 0) - (a.rating || 0);
        case 'rating_low':
          return (a.rating || 0) - (b.rating || 0);
        default:
          return 0;
      }
    };
    
    return result.sort(sortFn);
  }, [currentContent, currentFilters]);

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
                 notifyVaultChange();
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
              notifyVaultChange();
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
              notifyVaultChange();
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
       notifyVaultChange();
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

  // === CONTEXT MENU HANDLERS ===
  const handleContextMenu = (e, item) => {
      e.preventDefault();
      e.stopPropagation();
      setContextMenu({ 
          visible: true, 
          x: e.clientX, 
          y: e.clientY, 
          target: item,
          targetType: item.type // 'folder' or 'file'
      });
  };

  // Legacy alias for folder context menu
  const handleFolderContextMenu = (e, folder) => handleContextMenu(e, folder);

  const closeContextMenu = () => setContextMenu({ visible: false, x: 0, y: 0, target: null, targetType: null });

  // Close context menu on outside click
  useEffect(() => {
      const handleClick = () => closeContextMenu();
      if (contextMenu.visible) {
          window.addEventListener('click', handleClick);
          window.addEventListener('contextmenu', handleClick);
      }
      return () => {
          window.removeEventListener('click', handleClick);
          window.removeEventListener('contextmenu', handleClick);
      };
  }, [contextMenu.visible]);

  // --- Rename ---
  const openRenameModal = () => {
      if (contextMenu.target) {
          setRenameModal({ visible: true, folder: contextMenu.target, newName: contextMenu.target.name });
      }
      closeContextMenu();
  };

  const handleRename = async () => {
      if (!renameModal.folder || !renameModal.newName.trim()) return;
      
      const oldPath = renameModal.folder.id; // e.g., "parent/oldfolder"
      const pathParts = oldPath.split('/');
      pathParts[pathParts.length - 1] = renameModal.newName.trim();
      const newPath = pathParts.join('/');
      
      await ipcRenderer.invoke('vault:move', { category: 'research', oldId: oldPath, newId: newPath });
      setRenameModal({ visible: false, folder: null, newName: '' });
      loadFiles();
      notifyVaultChange();
  };

  // --- New Sub-folder (Modal-based) ---
  const handleNewSubFolder = () => {
      if (!contextMenu.target) return;
      setSubFolderModal({ visible: true, parentFolder: contextMenu.target, name: '' });
      closeContextMenu();
  };

  const confirmNewSubFolder = async () => {
      if (!subFolderModal.parentFolder || !subFolderModal.name.trim()) return;
      
      const parentPath = subFolderModal.parentFolder.id;
      const newFolderPath = `${parentPath}/${subFolderModal.name.trim()}`;
      
      await ipcRenderer.invoke('vault:save', {
          category: 'research',
          id: newFolderPath,
          data: { isFolder: true }
      });
      
      setSubFolderModal({ visible: false, parentFolder: null, name: '' });
      loadFiles();
      notifyVaultChange();
  };

  // --- Properties ---
  const openPropertiesModal = async () => {
      if (!contextMenu.target) return;
      
      // Calculate folder stats
      const folder = contextMenu.target;
      const countItems = (items) => {
          let count = 0;
          for (const item of items) {
              count++;
              if (item.type === 'folder' && item.children) {
                  count += countItems(item.children);
              }
          }
          return count;
      };
      
      const stats = {
          name: folder.name,
          path: folder.id,
          itemCount: folder.children ? countItems(folder.children) : 0,
          type: 'Folder',
      };
      
      setPropertiesModal({ visible: true, folder, stats });
      closeContextMenu();
  };

  // --- Delete Folder ---
  const handleDeleteFolder = async () => {
      if (!contextMenu.target) return;
      
      const confirmed = await ipcRenderer.invoke('dialog:confirm', { 
          message: `Delete folder "${contextMenu.target.name}" and all its contents?` 
      });
      
      if (confirmed) {
          await ipcRenderer.invoke('vault:delete', { category: 'research', id: contextMenu.target.id });
          loadFiles();
          notifyVaultChange();
      }
      closeContextMenu();
  };

  // --- Export Folder ---
  const handleExportFolder = async () => {
      if (!contextMenu.target) {
          closeContextMenu();
          return;
      }
      
      const folderPath = contextMenu.target.id;
      closeContextMenu();
      
      // Open directory picker
      const destination = await ipcRenderer.invoke('dialog:openDirectory');
      if (!destination) return; // User cancelled
      
      // Perform export
      const result = await ipcRenderer.invoke('vault:exportFolder', {
          category: 'research',
          folderPath,
          destination
      });
      
      if (result.success) {
          await ipcRenderer.invoke('dialog:confirm', { 
              message: `Folder "${contextMenu.target?.name || 'Folder'}" exported successfully!`,
              title: 'Export Complete'
          });
      } else {
          await ipcRenderer.invoke('dialog:confirm', { 
              message: `Export failed: ${result.error}`,
              title: 'Export Error'
          });
      }
  };

  // === TAG SYSTEM HANDLERS ===
  
  // Create new tag (callback for TagInputWithAutocomplete)
  const handleCreateTag = async (tagData) => {
      const newTag = {
          ...tagData,
          id: 'tag_' + Date.now(),
      };
      await saveToVault('tags', newTag);
      await loadVault(); // Refresh tags
      return newTag;
  };

  // Open Tag Editor for a file or folder
  const openTagEditor = () => {
      if (!contextMenu.target) {
          closeContextMenu();
          return;
      }
      
      const item = contextMenu.target;
      setTagEditorModal({ 
          visible: true, 
          file: item, // works for both file and folder
          tags: item.tags || [] // Load existing tags
      });
      closeContextMenu();
  };

  // Save Tags to file or folder (uses sidecar .meta.json)
  const saveFileTags = async () => {
      if (!tagEditorModal.file) return;
      
      const item = tagEditorModal.file;
      
      // Load existing meta first (to preserve color if exists)
      const existingMeta = await ipcRenderer.invoke('vault:loadResearchMeta', { itemPath: item.id });
      
      // Merge with new tags
      const newMeta = {
          ...existingMeta,
          tags: tagEditorModal.tags
      };
      
      // Save to sidecar file
      await ipcRenderer.invoke('vault:saveResearchMeta', {
          itemPath: item.id,
          meta: newMeta
      });
      
      setTagEditorModal({ visible: false, file: null, tags: [] });
      loadFiles();
      notifyVaultChange();
  };

  // === FOLDER COLOR HANDLERS ===
  const openColorPicker = () => {
      if (!contextMenu.target || contextMenu.targetType !== 'folder') {
          closeContextMenu();
          return;
      }
      
      setColorPickerModal({ 
          visible: true, 
          folder: contextMenu.target,
          color: contextMenu.target.color || null
      });
      closeContextMenu();
  };

  const saveFolderColor = async (color) => {
      if (!colorPickerModal.folder) return;
      
      const folder = colorPickerModal.folder;
      
      // Load existing meta
      const existingMeta = await ipcRenderer.invoke('vault:loadResearchMeta', { itemPath: folder.id }) || {};
      
      // Merge with new color
      const newMeta = {
          ...existingMeta,
          color
      };
      
      // Save to sidecar file
      await ipcRenderer.invoke('vault:saveResearchMeta', {
          itemPath: folder.id,
          meta: newMeta
      });
      
      setColorPickerModal({ visible: false, folder: null, color: null });
      loadFiles();
      notifyVaultChange();
  };

  // Predefined color palette
  const FOLDER_COLORS = [
      '#ef4444', '#f97316', '#f59e0b', '#eab308', '#84cc16', '#22c55e',
      '#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1',
      '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#6b7280'
  ];

  return (
    <div className="h-full flex flex-col bg-[#050505] text-white relative">
      
      {/* Preview Modal */}
      {/* Preview Modal */}
      {previewItem && (
         <MediaPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}

      {/* === FILTER PANEL === */}
      {filterPanelOpen && (
        <>
          <div className="fixed inset-0 z-[190]" onClick={() => setFilterPanelOpen(false)} />
          <div className="fixed right-6 top-20 z-[200] w-80 bg-[#0d0d0d] border border-white/10 rounded-2xl shadow-2xl shadow-black/80 animate-in slide-in-from-right-5 duration-200">
            <div className="p-4 border-b border-white/10 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-indigo-400" /> Filters
              </h3>
              <button 
                onClick={() => setCurrentFilters({
                  sortBy: 'name_asc', rating: 0, ratingMin: 0, ratingMax: 5,
                  unratedOnly: false, includedTags: [], excludedTags: [], fileTypes: []
                })}
                className="text-xs text-red-400 hover:text-red-300"
              >
                Reset All
              </button>
            </div>
            
            <div className="p-4 space-y-5 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {/* SORT BY */}
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Sort By</p>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'name_asc', label: 'A→Z' },
                    { id: 'name_desc', label: 'Z→A' },
                    { id: 'newest', label: 'New' },
                    { id: 'oldest', label: 'Old' }
                  ].map(s => (
                    <button
                      key={s.id}
                      onClick={() => setCurrentFilters(f => ({ ...f, sortBy: s.id }))}
                      className={`px-2 py-1.5 text-[10px] font-bold rounded-lg border transition-all ${
                        currentFilters.sortBy === s.id
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1 mt-1">
                  {[
                    { id: 'rating_high', label: '⭐ High' },
                    { id: 'rating_low', label: '⭐ Low' }
                  ].map(s => (
                    <button
                      key={s.id}
                      onClick={() => setCurrentFilters(f => ({ ...f, sortBy: s.id }))}
                      className={`px-2 py-1.5 text-[10px] font-bold rounded-lg border transition-all ${
                        currentFilters.sortBy === s.id
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* RATING FILTER */}
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Rating</p>
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-xs text-gray-500">Only:</span>
                  <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map(star => (
                      <button
                        key={star}
                        onClick={() => setCurrentFilters(f => ({ ...f, rating: f.rating === star ? 0 : star, unratedOnly: false }))}
                        className={`text-lg transition-colors ${currentFilters.rating >= star ? 'text-yellow-400' : 'text-gray-700 hover:text-yellow-600'}`}
                      >
                        ★
                      </button>
                    ))}
                    <button
                      onClick={() => setCurrentFilters(f => ({ ...f, unratedOnly: !f.unratedOnly, rating: 0 }))}
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border ml-2 ${
                        currentFilters.unratedOnly
                          ? 'bg-amber-600 border-amber-500 text-white'
                          : 'bg-white/5 border-white/10 text-gray-500 hover:text-white'
                      }`}
                    >
                      ☆ None
                    </button>
                  </div>
                </div>
              </div>
              
              {/* FILE TYPES */}
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">File Types</p>
                <div className="flex flex-wrap gap-1">
                  {['jpg', 'png', 'webp', 'gif', 'mp4', 'pdf', 'zip', 'rar'].map(ext => (
                    <button
                      key={ext}
                      onClick={() => setCurrentFilters(f => ({
                        ...f,
                        fileTypes: f.fileTypes.includes(ext)
                          ? f.fileTypes.filter(t => t !== ext)
                          : [...f.fileTypes, ext]
                      }))}
                      className={`px-2 py-1 text-[10px] font-bold uppercase rounded-lg border transition-all ${
                        currentFilters.fileTypes.includes(ext)
                          ? 'bg-emerald-600 border-emerald-500 text-white'
                          : 'bg-white/5 border-white/10 text-gray-500 hover:text-white hover:bg-white/10'
                      }`}
                    >
                      {ext}
                    </button>
                  ))}
                </div>
              </div>
              
              {/* TAGS (Include/Exclude) */}
              <div>
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">
                  Tags <span className="text-gray-700">({dbTags.length} available)</span>
                </p>
                {currentFilters.includedTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {currentFilters.includedTags.map(tag => (
                      <span 
                        key={tag} 
                        onClick={() => setCurrentFilters(f => ({ ...f, includedTags: f.includedTags.filter(t => t !== tag) }))}
                        className="px-2 py-0.5 text-[10px] font-bold bg-emerald-900/30 text-emerald-400 rounded-full border border-emerald-800 cursor-pointer hover:bg-emerald-800"
                      >
                        ✓ {tag}
                      </span>
                    ))}
                  </div>
                )}
                {currentFilters.excludedTags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {currentFilters.excludedTags.map(tag => (
                      <span 
                        key={tag} 
                        onClick={() => setCurrentFilters(f => ({ ...f, excludedTags: f.excludedTags.filter(t => t !== tag) }))}
                        className="px-2 py-0.5 text-[10px] font-bold bg-red-900/30 text-red-400 rounded-full border border-red-800 cursor-pointer hover:bg-red-800"
                      >
                        ✕ {tag}
                      </span>
                    ))}
                  </div>
                )}
                <div className="max-h-32 overflow-y-auto space-y-1">
                  {dbTags.filter(t => !t.isTrashed).slice(0, 20).map(tag => (
                    <div key={tag.id} className="flex items-center justify-between py-1 px-2 rounded hover:bg-white/5 group">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: tag.color || '#6366f1' }} />
                        <span className="text-xs text-gray-300">{tag.title}</span>
                      </div>
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => {
                            if (!currentFilters.includedTags.includes(tag.title)) {
                              setCurrentFilters(f => ({
                                ...f,
                                includedTags: [...f.includedTags, tag.title],
                                excludedTags: f.excludedTags.filter(t => t !== tag.title)
                              }));
                            }
                          }}
                          className={`p-1 rounded text-[10px] ${
                            currentFilters.includedTags.includes(tag.title)
                              ? 'bg-emerald-600 text-white'
                              : 'bg-white/10 text-gray-400 hover:bg-emerald-600 hover:text-white'
                          }`}
                        >
                          ✓
                        </button>
                        <button
                          onClick={() => {
                            if (!currentFilters.excludedTags.includes(tag.title)) {
                              setCurrentFilters(f => ({
                                ...f,
                                excludedTags: [...f.excludedTags, tag.title],
                                includedTags: f.includedTags.filter(t => t !== tag.title)
                              }));
                            }
                          }}
                          className={`p-1 rounded text-[10px] ${
                            currentFilters.excludedTags.includes(tag.title)
                              ? 'bg-red-600 text-white'
                              : 'bg-white/10 text-gray-400 hover:bg-red-600 hover:text-white'
                          }`}
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* === CONTEXT MENU (Folder / File) === */}
      {contextMenu.visible && (
          <div 
             className="fixed z-[200] bg-[#1a1a1a] border border-white/10 rounded-lg shadow-2xl py-2 min-w-[180px] animate-in fade-in zoom-in-95 duration-100"
             style={{ left: contextMenu.x, top: contextMenu.y }}
             onClick={(e) => e.stopPropagation()}
          >
              {/* === FILE OPTIONS === */}
              {contextMenu.targetType === 'file' && (
                  <>
                      <button onClick={openTagEditor} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <Hash size={14} className="text-indigo-400" /> Manage Tags
                      </button>
                      <button onClick={() => { openPreview(contextMenu.target); closeContextMenu(); }} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <span className="text-gray-400">👁️</span> Preview
                      </button>
                      <div className="border-t border-white/10 my-1" />
                      <button onClick={() => handleDelete(null, contextMenu.target)} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-red-400">
                          <span>🗑️</span> Delete
                      </button>
                  </>
              )}
              
              {/* === FOLDER OPTIONS === */}
              {contextMenu.targetType === 'folder' && (
                  <>
                      <button onClick={openTagEditor} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <Hash size={14} className="text-indigo-400" /> Manage Tags
                      </button>
                      <button onClick={openRenameModal} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <span className="text-gray-400">✏️</span> Rename
                      </button>
                      <button onClick={handleNewSubFolder} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <span className="text-gray-400">📂</span> New Sub-folder
                      </button>
                      <button onClick={openPropertiesModal} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <span className="text-gray-400">ℹ️</span> Properties
                      </button>
                      <button onClick={openColorPicker} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <span className="text-gray-400">🎨</span> Change Color
                      </button>
                      <div className="border-t border-white/10 my-1" />
                      <button onClick={handleExportFolder} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-blue-400">
                          <span>📤</span> Export Folder
                      </button>
                      <button onClick={handleDeleteFolder} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-red-400">
                          <span>🗑️</span> Delete
                      </button>
                  </>
              )}
          </div>
      )}

      {/* === RENAME MODAL === */}
      {renameModal.visible && (
          <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
                  <h3 className="text-sm font-bold text-white mb-4">Rename Folder</h3>
                  <input 
                      type="text"
                      value={renameModal.newName}
                      onChange={(e) => setRenameModal(m => ({...m, newName: e.target.value}))}
                      onKeyDown={(e) => e.key === 'Enter' && handleRename()}
                      className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500 mb-4"
                      autoFocus
                  />
                  <div className="flex gap-2 justify-end">
                      <button onClick={() => setRenameModal({ visible: false, folder: null, newName: '' })} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm">Cancel</button>
                      <button onClick={handleRename} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold">Rename</button>
                  </div>
              </div>
          </div>
      )}

      {/* === PROPERTIES MODAL === */}
      {propertiesModal.visible && propertiesModal.stats && (
          <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
                  <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2">
                      <Folder size={16} className="text-yellow-500" /> Folder Properties
                  </h3>
                  <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                          <span className="text-gray-500">Name</span>
                          <span className="text-white font-medium">{propertiesModal.stats.name}</span>
                      </div>
                      <div className="flex justify-between">
                          <span className="text-gray-500">Path</span>
                          <span className="text-white font-mono text-xs truncate max-w-[150px]">{propertiesModal.stats.path}</span>
                      </div>
                      <div className="flex justify-between">
                          <span className="text-gray-500">Items Inside</span>
                          <span className="text-white">{propertiesModal.stats.itemCount}</span>
                      </div>
                  </div>
                  <div className="mt-6 flex justify-end">
                      <button onClick={() => setPropertiesModal({ visible: false, folder: null, stats: null })} className="px-4 py-2 bg-white/10 hover:bg-white/20 rounded-lg text-sm">Close</button>
                  </div>
              </div>
          </div>
      )}

      {/* === NEW SUB-FOLDER MODAL === */}
      {subFolderModal.visible && (
          <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
                  <h3 className="text-sm font-bold text-white mb-1">New Sub-folder</h3>
                  <p className="text-xs text-gray-500 mb-4">Inside: {subFolderModal.parentFolder?.name}</p>
                  <input 
                      type="text"
                      value={subFolderModal.name}
                      onChange={(e) => setSubFolderModal(m => ({...m, name: e.target.value}))}
                      onKeyDown={(e) => e.key === 'Enter' && confirmNewSubFolder()}
                      placeholder="Folder name..."
                      className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500 mb-4"
                      autoFocus
                  />
                  <div className="flex gap-2 justify-end">
                      <button onClick={() => setSubFolderModal({ visible: false, parentFolder: null, name: '' })} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm">Cancel</button>
                      <button onClick={confirmNewSubFolder} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold">Create</button>
                  </div>
              </div>
          </div>
      )}

      {/* === TAG EDITOR MODAL === */}
      {tagEditorModal.visible && (
          <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-96">
                  <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                      <Hash size={16} className="text-indigo-400" /> Manage Tags
                  </h3>
                  <p className="text-xs text-gray-500 mb-4 truncate">File: {tagEditorModal.file?.name}</p>
                  
                  <div className="mb-4">
                      <TagInputWithAutocomplete
                          value={tagEditorModal.tags}
                          onChange={(newTags) => setTagEditorModal(m => ({...m, tags: newTags}))}
                          allTags={dbTags}
                          onCreateTag={handleCreateTag}
                          placeholder="Search or create tags..."
                      />
                  </div>
                  
                  <div className="flex gap-2 justify-end">
                      <button onClick={() => setTagEditorModal({ visible: false, file: null, tags: [] })} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm">Cancel</button>
                      <button onClick={saveFileTags} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold">Save Tags</button>
                  </div>
              </div>
          </div>
      )}

      {/* === COLOR PICKER MODAL === */}
      {colorPickerModal.visible && (
          <div className="absolute inset-0 z-[150] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
              <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-80">
                  <h3 className="text-sm font-bold text-white mb-1 flex items-center gap-2">
                      🎨 Change Folder Color
                  </h3>
                  <p className="text-xs text-gray-500 mb-4 truncate">Folder: {colorPickerModal.folder?.name}</p>
                  
                  <div className="grid grid-cols-6 gap-2 mb-4">
                      {FOLDER_COLORS.map(color => (
                          <button
                              key={color}
                              onClick={() => saveFolderColor(color)}
                              className={`w-8 h-8 rounded-lg transition-transform hover:scale-110 ${colorPickerModal.color === color ? 'ring-2 ring-white ring-offset-2 ring-offset-[#111]' : ''}`}
                              style={{ backgroundColor: color }}
                          />
                      ))}
                  </div>
                  
                  <div className="flex gap-2 justify-end">
                      <button onClick={() => setColorPickerModal({ visible: false, folder: null, color: null })} className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm">Cancel</button>
                      <button onClick={() => saveFolderColor(null)} className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-sm">Reset</button>
                  </div>
              </div>
          </div>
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
          
          {/* Filter Button */}
          <div className="relative">
            <button 
              onClick={() => setFilterPanelOpen(!filterPanelOpen)}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg border transition-all flex items-center gap-2 ${
                filterPanelOpen || currentFilters.fileTypes.length > 0 || currentFilters.includedTags.length > 0 || currentFilters.rating > 0
                  ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400'
                  : 'bg-white/5 border-white/10 text-gray-400 hover:text-white hover:bg-white/10'
              }`}
            >
              <Filter size={14} /> Filter
              {(currentFilters.fileTypes.length > 0 || currentFilters.includedTags.length > 0 || currentFilters.rating > 0) && (
                <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
              )}
            </button>
          </div>
          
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
          {!isLoading && filteredContent.length === 0 && (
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
              {filteredContent.map((item) => {
                const isCut = clipboard.action === 'cut' && clipboard.items.includes(item.id);
                const isSelected = selectedId === item.id;
                
                return (
                <div 
                  key={item.id}
                  data-item-id={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item)}
                  onDragOver={(e) => item.type === 'folder' ? handleDragOver(e) : null}
                  onDrop={(e) => item.type === 'folder' ? handleDropOnFolder(e, item) : null}
                  onContextMenu={(e) => handleContextMenu(e, item)}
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
                          <Folder 
                              size={48} 
                              className="group-hover:scale-105 transition-all" 
                              style={{ 
                                  color: item.color || '#eab308', // Default yellow
                                  filter: item.color ? `drop-shadow(0 0 10px ${item.color}80)` : undefined
                              }}
                          />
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
                     {/* Tags Display */}
                     {item.tags && item.tags.length > 0 && (
                        <div className="flex flex-wrap gap-1 mt-1.5">
                            {item.tags.slice(0, 3).map(tagId => {
                                const tag = dbTags.find(t => t.id === tagId);
                                if (!tag) return null;
                                return (
                                    <span 
                                        key={tagId}
                                        className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[8px] font-medium"
                                        style={{ 
                                            backgroundColor: (tag.color || '#6366f1') + '30',
                                            color: tag.color || '#6366f1'
                                        }}
                                    >
                                        <Hash size={7} /> {tag.title}
                                    </span>
                                );
                            })}
                            {item.tags.length > 3 && (
                                <span className="text-[8px] text-gray-500">+{item.tags.length - 3}</span>
                            )}
                        </div>
                     )}
                  </div>
                </div>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
               {/* List View */}
               {filteredContent.map((item) => {
                 const isSelected = selectedId === item.id;
                 return (
                 <div 
                    key={item.id} 
                    onContextMenu={(e) => handleContextMenu(e, item)}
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
                       {item.type === 'folder' 
                           ? <Folder size={16} style={{ color: item.color || '#eab308' }} /> 
                           : <File size={16} className="text-gray-400" />}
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
