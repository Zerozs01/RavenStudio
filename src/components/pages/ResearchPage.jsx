import React, { useState, useEffect, useMemo } from 'react';
import { 
  Folder, FileText, Image as ImageIcon, Film, File, 
  ChevronRight, ChevronDown, Search, Plus, Grid, List as ListIcon,
  Download, Trash2, ExternalLink, FolderPlus, Scissors, X,
  ArrowLeftRight, ArrowUpDown, ZoomIn, ZoomOut, Hash, Filter, Star, SlidersHorizontal,
  Pin, Link, Bookmark, MessageSquare, Eye, PanelRightOpen, PanelRightClose,
  Upload, Inbox, Archive
} from 'lucide-react';

const { ipcRenderer } = window.require('electron');
import { useSettingsStore } from '../../stores';
import { useVaultStore } from '../../stores';
import { TagInputWithAutocomplete } from '../TagInput';

/**
 * ResearchPage - The Alchemist's Library
 * Managing assets, references, and research materials
 */
// === MEDIA PREVIEW MODAL (Image/Video/PDF + Link with Image URL) ===
const MediaPreviewModal = ({ item, onClose }) => {
    // Check if item is an image file OR a link with image URL
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
    const isLinkWithImageUrl = item.type === 'link' && item.url && 
      imageExtensions.some(ext => item.url.toLowerCase().includes(ext));
    
    const isImage = ['jpg','jpeg','png','webp','gif'].includes(item.fileType) || isLinkWithImageUrl;
    
    // Get image source - local vault:// or remote URL
    const imageSrc = isLinkWithImageUrl ? item.url : item.path;
    
    // IMAGE LOGIC
    const imgRef = React.useRef(null);
    const containerRef = React.useRef(null);
    const [scale, setScale] = useState(1);
    const [flip, setFlip] = useState({ h: false, v: false });
    const [imageLoaded, setImageLoaded] = useState(false);
    
    // Refs for Drag/Pan (No Re-renders)
    const position = React.useRef({ x: 0, y: 0 });
    const dragStart = React.useRef({ x: 0, y: 0 });
    const isDragging = React.useRef(false);

    // Apply Transforms (Image Only) - Use translate3d for GPU acceleration
    const updateTransform = () => {
        if (!imgRef.current) return;
        const { x, y } = position.current;
        const scaleX = flip.h ? -1 : 1;
        const scaleY = flip.v ? -1 : 1;
        imgRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) scaleX(${scaleX}) scaleY(${scaleY})`;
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

    // Pan Logic - Using Pointer Events + Pointer Capture for smooth panning
    const handlePointerDown = (e) => {
        if (!isImage) return;
        e.preventDefault();
        e.stopPropagation();
        
        // Capture pointer to prevent losing events
        e.target.setPointerCapture(e.pointerId);
        
        isDragging.current = true;
        dragStart.current = { x: e.clientX - position.current.x, y: e.clientY - position.current.y };
        
        if (imgRef.current) imgRef.current.style.transition = 'none';
        document.body.style.userSelect = 'none';
    };
    
    const handlePointerMove = (e) => {
        if (!isDragging.current || !isImage) return;
        
        // Direct DOM manipulation for maximum performance (no React re-render)
        position.current = {
            x: e.clientX - dragStart.current.x,
            y: e.clientY - dragStart.current.y
        };
        
        // Immediate update without requestAnimationFrame for faster response
        if (imgRef.current) {
            const { x, y } = position.current;
            const scaleX = flip.h ? -1 : 1;
            const scaleY = flip.v ? -1 : 1;
            imgRef.current.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) scaleX(${scaleX}) scaleY(${scaleY})`;
        }
    };
    
    const handlePointerUp = (e) => {
        if (!isDragging.current) return;
        
        // Release pointer capture
        if (e.target.hasPointerCapture?.(e.pointerId)) {
            e.target.releasePointerCapture(e.pointerId);
        }
        
        isDragging.current = false;
        if (imgRef.current) imgRef.current.style.transition = 'transform 0.1s ease-out';
        document.body.style.userSelect = '';
    };
    
    // Legacy mouse handlers (for compatibility, maps to pointer handlers)
    const handleMouseDown = handlePointerDown;
    const handleMouseMove = handlePointerMove;
    const handleMouseUp = handlePointerUp;
    
    // Prevent context menu while dragging
    const handleContextMenu = (e) => {
        if (isDragging.current) {
            e.preventDefault();
        }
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
                className="flex-1 flex items-center justify-center overflow-hidden bg-black/20 select-none relative cursor-grab active:cursor-grabbing"
                style={{ touchAction: 'none' }}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerLeave={handlePointerUp}
                onPointerCancel={handlePointerUp}
                onContextMenu={handleContextMenu}
                onDragStart={(e) => e.preventDefault()}
             >
                 {isImage ? (
                     <>
                       {!imageLoaded && (
                         <div className="absolute inset-0 flex items-center justify-center">
                           <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
                         </div>
                       )}
                       <img 
                          ref={imgRef}
                          src={imageSrc} 
                          referrerPolicy="no-referrer"
                          className={`max-w-full max-h-full object-contain cursor-move shadow-2xl transition-opacity duration-200 ${imageLoaded ? 'opacity-100' : 'opacity-0'}`}
                          style={{ willChange: 'transform' }}
                          draggable={false}
                          onLoad={() => setImageLoaded(true)}
                       />
                     </>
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
  const [fileRenameModal, setFileRenameModal] = useState({ visible: false, file: null, newName: '' }); // For file display name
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
  
  const [previewPanelOpen, setPreviewPanelOpen] = useState(true); // Default open
  const [panelWidth, setPanelWidth] = useState(500); // Increased default width
  const [compareSplit, setCompareSplit] = useState(50); // 50:50 equal split
  const [previewZoom, setPreviewZoom] = useState(1);
  const [previewPan, setPreviewPan] = useState({ x: 0, y: 0 });
  const [pinnedItems, setPinnedItems] = useState([]); // Max 2 items for compare mode
  const [propertiesPopup, setPropertiesPopup] = useState({ 
    visible: false, 
    item: null,
    sourceUrl: '',
    artistUrl: '',
    notes: ''
  });
  
  // === SELECTION & DRAG STATE ===
  const [selectedId, setSelectedId] = useState(null);  // For single preview focus
  const [selectedIds, setSelectedIds] = useState(new Set()); // Multi-selection (Set for O(1) lookup)
  const [lastClickedIndex, setLastClickedIndex] = useState(null); // For Shift+Click range
  const [dragOverTarget, setDragOverTarget] = useState(null); // 'root' | index (0,1,...)
  const [clipboard, setClipboard] = useState({ action: null, items: [] }); // { action: 'cut'|'copy', items: [path] }
  
  // === 🌑 GHOST PREVIEW: External Drag & Drop Import ===
  const [ghostPreview, setGhostPreview] = useState({
    active: false,           // Is external file being dragged over?
    targetFolder: null,      // Which folder is being hovered? null = root/uncategorized
    fileCount: 0,            // Number of files being dragged
    fileTypes: []            // Array of file extensions
  });
  const [importProgress, setImportProgress] = useState({
    active: false,
    current: 0,
    total: 0,
    currentFile: ''
  });
  
  // === EXPORT OPTIONS MODAL ===
  const [exportModal, setExportModal] = useState({
    visible: false,
    items: [],      // Array of items to export (files/folders)
    type: 'file'    // 'file' | 'folder'
  });
  
  // === 🌐 QUICK LINK SAVE ===
  const [quickLinkInput, setQuickLinkInput] = useState('');
  const [linkSaving, setLinkSaving] = useState(false);
  
  // Hidden input ref
  const fileInputRef = React.useRef(null);
  const dragCounter = React.useRef(0); // Track nested drag events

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

  // ESC key to clear multi-selection
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        if (selectedIds.size > 0) {
          clearSelection();
        }
      }
    };
    
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds.size]);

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
  }, [currentContent, currentFilters, dbTags]);

  // Get selected item from filteredContent
  const selectedItem = useMemo(() => {
    if (!selectedId) return null;
    // Search recursively in all files
    const findItem = (items) => {
      for (const item of items) {
        if (item.id === selectedId) return item;
        if (item.type === 'folder' && item.children) {
          const found = findItem(item.children);
          if (found) return found;
        }
      }
      return null;
    };
    return findItem(files) || filteredContent.find(i => i.id === selectedId);
  }, [selectedId, files, filteredContent]);

  // === SYNC PINNED ITEMS ===
  // Fix: Sync pinned items with files state when files change (e.g. rating/tags update)
  useEffect(() => {
    if (pinnedItems.length === 0) return;
    
    const findInArray = (arr, id) => {
        for (const item of arr) {
            if (item.id === id) return item;
            if (item.children) {
                const found = findInArray(item.children, id);
                if (found) return found;
            }
        }
        return null;
    };

    setPinnedItems(prev => prev.map(p => {
        const found = findInArray(files, p.id);
        return found ? found : p;
    }));
  }, [files]); // Intentionally not including pinnedItems to avoid loops, only when source data changes

  // === 🎯 MULTI-SELECTION SYSTEM ===
  
  // Helper: Check if item is selected
  const isSelected = (itemId) => selectedIds.has(itemId);
  
  // Helper: Get array of selected items from filteredContent
  const getSelectedItems = () => {
    const flattenItems = (items) => {
      let result = [];
      for (const item of items) {
        result.push(item);
        if (item.children) result = result.concat(flattenItems(item.children));
      }
      return result;
    };
    const allItems = flattenItems(filteredContent);
    return allItems.filter(item => selectedIds.has(item.id));
  };
  
  // Helper: Get flat array of visible items (respects current folder)
  const getVisibleItems = () => {
    // If inside a folder, use that folder's children
    // Otherwise use root filteredContent (excluding nested children for selection purposes)
    return filteredContent; // Top-level items only
  };
  
  // Clear all selection
  const clearSelection = () => {
    setSelectedIds(new Set());
    setLastClickedIndex(null);
  };
  
  // Handle item click with Shift/Ctrl modifiers
  const handleItemClick = (e, item, index) => {
    e.stopPropagation();
    
    const itemId = item.id;
    const visibleItems = getVisibleItems();
    
    if (e.shiftKey && lastClickedIndex !== null) {
      // === SHIFT+CLICK: Range Selection ===
      const start = Math.min(lastClickedIndex, index);
      const end = Math.max(lastClickedIndex, index);
      
      const newSelection = new Set(selectedIds);
      for (let i = start; i <= end; i++) {
        if (visibleItems[i]) {
          newSelection.add(visibleItems[i].id);
        }
      }
      setSelectedIds(newSelection);
      
    } else if (e.ctrlKey || e.metaKey) {
      // === CTRL+CLICK: Toggle Single Item ===
      const newSelection = new Set(selectedIds);
      if (newSelection.has(itemId)) {
        newSelection.delete(itemId);
      } else {
        newSelection.add(itemId);
      }
      setSelectedIds(newSelection);
      setLastClickedIndex(index);
      
    } else {
      // === NORMAL CLICK: Single Selection ===
      setSelectedIds(new Set([itemId]));
      setLastClickedIndex(index);
    }
    
    // Also update single selectedId for preview panel
    setSelectedId(item.type === 'folder' ? null : itemId);
  };
  
  // Ghost Selection Prevention: Remove hidden items from selection when filter changes
  useEffect(() => {
    if (selectedIds.size === 0) return;
    
    const flattenIds = (items) => {
      let ids = new Set();
      for (const item of items) {
        ids.add(item.id);
        if (item.children) {
          const childIds = flattenIds(item.children);
          childIds.forEach(id => ids.add(id));
        }
      }
      return ids;
    };
    
    const visibleIds = flattenIds(filteredContent);
    const newSelection = new Set();
    
    selectedIds.forEach(id => {
      if (visibleIds.has(id)) {
        newSelection.add(id);
      }
    });
    
    if (newSelection.size !== selectedIds.size) {
      setSelectedIds(newSelection);
    }
  }, [filteredContent]); // When filter changes, clean up ghost selections
  
  // === PREVIEW PANEL HANDLERS ===
  
  // Update item rating (with Optimistic UI)
  const handleUpdateRating = async (item, newRating) => {
    if (!item) return;
    
    // 1. Optimistic Update (Recursive)
    const updateRecursive = (items) => {
        return items.map(f => {
            if (f.id === item.id) return { ...f, rating: newRating };
            if (f.type === 'folder' && f.children) return { ...f, children: updateRecursive(f.children) };
            return f;
        });
    };
    
    setFiles(prev => updateRecursive(prev));

    // 2. Persist to Disk
    try {
        console.log(`Saving rating ${newRating} for ${item.id}`);
        const existingMeta = await ipcRenderer.invoke('vault:loadResearchMeta', { itemPath: item.id }) || {};
        const newMeta = { ...existingMeta, rating: newRating };
        await ipcRenderer.invoke('vault:saveResearchMeta', { itemPath: item.id, meta: newMeta });
        
        console.log('Rating saved successfully');
        // 3. Sync
        notifyVaultChange();
    } catch (err) {
        console.error("Failed to save rating:", err);
        // Revert on error could be implemented here, but ignoring for now
    }
  };

  // === IMAGE ZOOM/PAN HANDLERS ===
  const [isPanning, setIsPanning] = useState(false);
  const [startPan, setStartPan] = useState({ x: 0, y: 0 });

  const handleWheelZoom = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setPreviewZoom(prev => Math.min(Math.max(0.5, prev * delta), 5));
  };
  
  const handleStartPan = (e) => {
    e.preventDefault();
    setIsPanning(true);
    setStartPan({ x: e.clientX - previewPan.x, y: e.clientY - previewPan.y });
  };
  
  const handlePanImage = (e) => {
    if (!isPanning) return;
    e.preventDefault();
    setPreviewPan({
      x: e.clientX - startPan.x,
      y: e.clientY - startPan.y
    });
  };
  
  const handleStopPan = () => {
    setIsPanning(false);
  };
  
  const resetZoom = () => {
    setPreviewZoom(1);
    setPreviewPan({ x: 0, y: 0 });
  };
  
  // Reset zoom when item changes
  useEffect(() => {
    resetZoom();
  }, [selectedId]);

  // Pin/Unpin item for compare mode
  const handlePinItem = (item) => {
    if (pinnedItems.some(p => p.id === item.id)) {
      // Unpin
      setPinnedItems(prev => prev.filter(p => p.id !== item.id));
    } else if (pinnedItems.length < 2) {
      // Pin (max 2)
      setPinnedItems(prev => [...prev, item]);
    }
  };

  // Open properties popup
  const openPropertiesPopup = async (item) => {
    const meta = await ipcRenderer.invoke('vault:loadResearchMeta', { itemPath: item.id }) || {};
    setPropertiesPopup({
      visible: true,
      item,
      sourceUrl: meta.sourceUrl || '',
      artistUrl: meta.artistUrl || '',
      notes: meta.notes || ''
    });
  };

  // Save properties
  const saveProperties = async () => {
    if (!propertiesPopup.item) return;
    
    const existingMeta = await ipcRenderer.invoke('vault:loadResearchMeta', { itemPath: propertiesPopup.item.id }) || {};
    const newMeta = {
      ...existingMeta,
      sourceUrl: propertiesPopup.sourceUrl,
      artistUrl: propertiesPopup.artistUrl,
      notes: propertiesPopup.notes
    };
    
    await ipcRenderer.invoke('vault:saveResearchMeta', { itemPath: propertiesPopup.item.id, meta: newMeta });
    setPropertiesPopup({ visible: false, item: null, sourceUrl: '', artistUrl: '', notes: '' });
    loadFiles();
    notifyVaultChange();
  };

  // Handle File Import - Using Electron Dialog + Intelligent Import Service
  // This approach:
  // 1. Sends file PATHS (not Base64) to main process - prevents RAM overflow
  // 2. Uses partition-aware move/copy - preserves original timestamps
  // 3. Extracts EXIF/IPTC tags automatically
  const handleImportClick = async () => {
    try {
      // Use Electron dialog to get absolute file paths
      const result = await ipcRenderer.invoke('dialog:openFiles');
      if (!result || result.length === 0) return;

      // Construct target folder path
      const targetFolder = currentPath.map(f => f.name).join('/');
      
      // Call intelligent import service
      const importResult = await ipcRenderer.invoke('vault:importFiles', {
        sourcePaths: result,
        targetFolder: targetFolder,
        options: {
          preserveOriginal: false, // Move files into vault (delete original)
          useUUID: true // Rename files with UUID for privacy
        }
      });

      if (importResult.success || importResult.imported?.length > 0) {
        console.log(`✅ Imported ${importResult.summary?.success || 0} files`);
        
        // Sync extracted tags with vault tag database
        const allExtractedTags = importResult.imported?.flatMap(f => f.extractedTags || []) || [];
        if (allExtractedTags.length > 0) {
          const uniqueTags = [...new Set(allExtractedTags)];
          await ipcRenderer.invoke('vault:syncTags', { extractedTags: uniqueTags });
          console.log(`📋 Synced ${uniqueTags.length} tags from EXIF metadata`);
        }
        
        // Reload files
        loadFiles();
        notifyVaultChange();
      }

      if (importResult.failed?.length > 0) {
        console.warn(`⚠️ Failed to import ${importResult.failed.length} files:`, importResult.failed);
      }
    } catch (err) {
      console.error('Import error:', err);
    }
  };

  // === 🌐 QUICK SAVE LINK HANDLER ===
  // Smart handler: tries to download as image first if URL looks like one
  const handleQuickSaveLink = async (url) => {
    if (!url?.trim()) return;
    
    const trimmedUrl = url.trim();
    
    // Validate URL
    try {
      new URL(trimmedUrl);
    } catch {
      console.warn('Invalid URL:', url);
      return;
    }
    
    setLinkSaving(true);
    try {
      const targetFolder = currentPath.map(f => f.name).join('/');
      
      // === Check if URL is likely an image ===
      const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
      const imageHosts = [
        'static.wikia.nocookie.net',
        'i.imgur.com',
        'pbs.twimg.com',
        'media.discordapp.net',
        'cdn.discordapp.com',
        'i.pinimg.com',
        'images.unsplash.com',
        'googleusercontent.com',
        'ggpht.com',
        'gstatic.com',
        'pixiv.net',
        'artstation.com',
        'deviantart.com',
        'pximg.net',
      ];
      
      const isLikelyImage = 
        imageExtensions.some(ext => trimmedUrl.toLowerCase().includes(ext)) ||
        imageHosts.some(host => trimmedUrl.toLowerCase().includes(host));
      
      if (isLikelyImage) {
        // Try to download as image first
        console.log(`📥 URL looks like image, trying download: ${trimmedUrl}`);
        const downloadResult = await ipcRenderer.invoke('vault:downloadImage', {
          url: trimmedUrl,
          targetFolder
        });
        
        if (downloadResult?.success) {
          console.log(`✅ Image downloaded: ${downloadResult.filename}`);
          setQuickLinkInput('');
          loadFiles();
          notifyVaultChange();
          return; // Success! Exit early
        }
        
        // Download failed, fall through to save as link
        console.warn('Image download failed, saving as link instead:', downloadResult?.error);
      }
      
      // Save as link (either not an image, or download failed)
      const result = await ipcRenderer.invoke('vault:saveLink', {
        url: trimmedUrl,
        targetFolder,
        options: { autoFetch: true }
      });
      
      if (result.success) {
        console.log(`🔗 Saved link: ${result.metadata?.title || url}`);
        setQuickLinkInput('');
        loadFiles();
        notifyVaultChange();
      } else {
        console.error('Failed to save link:', result.error);
      }
    } catch (err) {
      console.error('Save link error:', err);
    } finally {
      setLinkSaving(false);
    }
  };

  // === 🌐 OPEN LINK IN BROWSER ===
  const handleOpenLink = async (url) => {
    try {
      await ipcRenderer.invoke('vault:openLink', { url });
    } catch (err) {
      console.error('Failed to open link:', err);
    }
  };

  // Legacy handler for drag-drop (still uses file input as fallback)
  // TODO: Convert drag-drop to also use file paths if possible
  const handleFileChange = async (e) => {
    const selectedFiles = Array.from(e.target.files || []);
    if (selectedFiles.length === 0) return;

    // In Electron, File objects have a 'path' property with the absolute file path
    const filePaths = selectedFiles.map(f => f.path).filter(Boolean);
    
    if (filePaths.length > 0) {
      // Use intelligent import (preferred)
      const targetFolder = currentPath.map(f => f.name).join('/');
      const importResult = await ipcRenderer.invoke('vault:importFiles', {
        sourcePaths: filePaths,
        targetFolder: targetFolder,
        options: { preserveOriginal: false, useUUID: true }
      });

      if (importResult.imported?.length > 0) {
        const allExtractedTags = importResult.imported.flatMap(f => f.extractedTags || []);
        if (allExtractedTags.length > 0) {
          await ipcRenderer.invoke('vault:syncTags', { extractedTags: [...new Set(allExtractedTags)] });
        }
      }
      
      loadFiles();
      notifyVaultChange();
    } else {
      // Fallback: If no path available (web context), use old Base64 method
      console.warn('⚠️ No file paths available, falling back to Base64 import');
      const pathString = currentPath.map(f => f.name).join('/');
      
      for (const file of selectedFiles) {
        const reader = new FileReader();
        reader.onload = async (event) => {
          const content = event.target.result;
          const finalPath = pathString ? `${pathString}/${file.name}` : file.name;
          
          await ipcRenderer.invoke('vault:save', {
             category: 'research',
             id: finalPath, 
             data: { content: content } 
          });
          
          if (file === selectedFiles[selectedFiles.length - 1]) {
             loadFiles();
          }
        };
        reader.readAsDataURL(file);
      }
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

  // Drag Start - Supports multi-selection
  const handleDragStart = (e, item) => {
      // If the dragged item is part of a multi-selection, drag all selected items
      const itemsToMove = selectedIds.has(item.id) && selectedIds.size > 1
          ? getSelectedItems()
          : [item];
      
      // Store the items for drop handler (NEW: items array for bulk move)
      const payload = {
          items: itemsToMove.map(i => ({ id: i.id, name: i.name, type: i.type, path: i.path })),
          // Legacy single-item support (for backward compatibility)
          id: itemsToMove[0].id,
          name: itemsToMove[0].name,
          type: itemsToMove[0].type
      };
      
      e.dataTransfer.setData('application/raven-research', JSON.stringify(payload));
      e.dataTransfer.effectAllowed = 'move';
      
      // Canvas/TiptapEditor Image support
      const firstItem = itemsToMove[0];
      
      // Check if it's a Link item with image URL
      const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
      const isLinkWithImageUrl = firstItem.type === 'link' && firstItem.url && 
        imageExtensions.some(ext => firstItem.url.toLowerCase().includes(ext));
      
      if (isLinkWithImageUrl) {
          // Link with image URL - send the remote URL
          e.dataTransfer.setData('text/uri-list', firstItem.url);
          e.dataTransfer.setData('application/raven-image-url', firstItem.url);
      } else if (firstItem.path) {
          // Regular file - send vault:// path
          e.dataTransfer.setData('text/uri-list', firstItem.path);
          e.dataTransfer.setData('application/raven-image-url', firstItem.path);
      }
      e.dataTransfer.setData('text/plain', itemsToMove.map(i => i.name).join(', '));
  };

  // Drop on Folder (Supports bulk move)
  const handleDropOnFolder = async (e, targetFolder) => {
      e.preventDefault();
      e.stopPropagation();
      
      try {
          const data = e.dataTransfer.getData('application/raven-research');
          if (data) {
              const payload = JSON.parse(data);
              
              // Support both new multi-item and legacy single-item format
              const itemsToMove = payload.items || [{ id: payload.id, name: payload.name }];
              
              // Move all items
              for (const item of itemsToMove) {
                  await moveItem(item.id, targetFolder.id);
              }
              
              console.log(`📦 Moved ${itemsToMove.length} item(s) to ${targetFolder.name}`);
              loadFiles();
              notifyVaultChange();
              clearSelection(); // Clear selection after move
          }
      } catch (err) {
          console.error("Drop Error:", err);
      }
  };

  // Drop on Breadcrumb (Move Up - Supports bulk move)
  const handleDropOnBreadcrumb = async (e, targetIndex) => {
      e.preventDefault();
      try {
          const data = e.dataTransfer.getData('application/raven-research');
          if (data) {
              const payload = JSON.parse(data);
              
              // Construct target path from breadcrumb index
              // breadcrumb: [FolderA, FolderB, FolderC]
              // targetIndex: 1 (FolderB) -> path is "FolderA/FolderB"
              const targetPathObj = currentPath.slice(0, targetIndex + 1);
              const targetPath = targetPathObj.map(f => f.name).join('/');
              
              // Special case: Root (navigateUp -1)
              const finalTarget = targetIndex === -1 ? '' : targetPath;
              
              // Support both new multi-item and legacy single-item format
              const itemsToMove = payload.items || [{ id: payload.id, name: payload.name }];
              
              // Move all items
              for (const item of itemsToMove) {
                  await moveItem(item.id, finalTarget);
              }
              
              console.log(`📦 Moved ${itemsToMove.length} item(s) to ${finalTarget || 'Root'}`);
              loadFiles();
              notifyVaultChange();
              clearSelection(); // Clear selection after move
          }
      } catch (err) {
          console.error("Drop Breadcrumb Error:", err);
      }
  };
  
  // Handle Delete
  const handleDelete = async (e, item) => {
    if (e) e.stopPropagation();
    const confirmed = await ipcRenderer.invoke('dialog:confirm', { 
      message: `Move '${item.name}' to Trash?\n\n(You can restore it later from Trash)` 
    });
    if (confirmed) {
       // Move to trash instead of permanent delete
       const result = await ipcRenderer.invoke('vault:moveToTrash', { itemPath: item.id });
       if (result.success) {
         console.log(`🗑️ Moved to trash: ${item.id}`);
         loadFiles();
         notifyVaultChange();
       } else {
         console.error('Failed to move to trash:', result.error);
       }
    }
  };

  // === 🌑 GHOST PREVIEW: External Drag & Drop Handlers ===
  
  // Check if drag event contains external files (not internal vault items)
  const isExternalFileDrag = (e) => {
    // If it has our custom type, it's internal
    if (e.dataTransfer.types.includes('application/raven-research')) return false;
    // Check for file drag
    return e.dataTransfer.types.includes('Files');
  };
  
  // Check if drag event contains URL (text/uri-list or text/plain with http)
  const isExternalUrlDrag = (e) => {
    // If it has our custom type, it's internal
    if (e.dataTransfer.types.includes('application/raven-research')) return false;
    // Check for URI list (browser link drag)
    return e.dataTransfer.types.includes('text/uri-list');
  };

  // Handle external drag enter on page
  const handleExternalDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    const isFileDrag = isExternalFileDrag(e);
    const isUrlDrag = isExternalUrlDrag(e);
    
    if (!isFileDrag && !isUrlDrag) return;
    
    dragCounter.current++;
    
    if (dragCounter.current === 1) {
      if (isUrlDrag) {
        // URL Drag - show link ghost preview
        setGhostPreview({
          active: true,
          targetFolder: null,
          fileCount: 1,
          fileTypes: ['🔗 Link']
        });
      } else {
        // File Drag - show file ghost preview
        const files = e.dataTransfer.items;
        const fileCount = files.length;
        const fileTypes = [];
        
        for (let i = 0; i < files.length; i++) {
          if (files[i].kind === 'file') {
            const ext = files[i].type?.split('/')[1] || 'unknown';
            if (!fileTypes.includes(ext)) fileTypes.push(ext);
          }
        }
        
        setGhostPreview({
          active: true,
          targetFolder: null,
          fileCount,
          fileTypes
        });
      }
    }
  };

  // Handle external drag leave on page
  const handleExternalDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    dragCounter.current--;
    
    if (dragCounter.current === 0) {
      setGhostPreview({ active: false, targetFolder: null, fileCount: 0, fileTypes: [] });
    }
  };

  // Handle drag over for external files
  const handleExternalDragOver = (e) => {
    if (!isExternalFileDrag(e)) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'copy';
  };

  // Handle external file drop on folder
  const handleExternalDropOnFolder = async (e, folder) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setGhostPreview({ active: false, targetFolder: null, fileCount: 0, fileTypes: [] });
    
    if (!isExternalFileDrag(e)) return;
    
    // Get files from drop
    const files = Array.from(e.dataTransfer.files);
    if (files.length === 0) return;
    
    await processExternalImport(files, folder?.id || '');
  };

  // Handle external file drop on empty area (uncategorized)
  const handleExternalDropOnPage = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current = 0;
    setGhostPreview({ active: false, targetFolder: null, fileCount: 0, fileTypes: [] });
    
    const targetPath = currentPath.map(f => f.name).join('/');
    
    // === PRIORITY 1: FILE DROP (actual files from drag) ===
    // Check Files FIRST - if dragging from Google Images, it may have both Files AND uri-list
    if (isExternalFileDrag(e)) {
      const files = Array.from(e.dataTransfer.files);
      if (files.length > 0) {
        // Check if we have actual file paths (not just blob references)
        const hasValidPaths = files.some(f => f.path);
        if (hasValidPaths) {
          await processExternalImport(files, targetPath);
          return;
        }
      }
    }
    
    // === PRIORITY 2: URL DROP (dragged links/images from browser) ===
    if (isExternalUrlDrag(e)) {
      const uriList = e.dataTransfer.getData('text/uri-list');
      const urls = uriList.split('\n').filter(u => u.startsWith('http'));
      
      if (urls.length > 0) {
        for (const url of urls) {
          const trimmedUrl = url.trim();
          
          // Known image hosting domains / patterns that definitely contain images
          const imageHosts = [
            'static.wikia.nocookie.net',
            'i.imgur.com',
            'pbs.twimg.com',
            'media.discordapp.net',
            'cdn.discordapp.com',
            'i.pinimg.com',
            'images.unsplash.com',
            'googleusercontent.com',
            'ggpht.com',
            'gstatic.com',
            'pixiv.net/img',
            'artstation.com/p/assets',
          ];
          
          // Check if URL is likely an image
          const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
          const isLikelyImage = 
            imageExtensions.some(ext => trimmedUrl.toLowerCase().includes(ext)) ||
            trimmedUrl.toLowerCase().includes('image/') ||
            imageHosts.some(host => trimmedUrl.toLowerCase().includes(host));
          
          if (isLikelyImage) {
            // Try to download as image
            console.log(`📥 Attempting to download image: ${trimmedUrl}`);
            try {
              const result = await ipcRenderer.invoke('vault:downloadImage', {
                url: trimmedUrl,
                targetFolder: targetPath
              });
              if (result?.success) {
                console.log(`✅ Image downloaded: ${result.filename}`);
              } else {
                // Fallback to link if download fails (server returned non-image)
                console.warn('Download failed or not an image, saving as link:', result?.error);
                await handleQuickSaveLink(trimmedUrl);
              }
            } catch (err) {
              console.error('Download error:', err);
              await handleQuickSaveLink(trimmedUrl);
            }
          } else {
            // Definitely not an image URL - save as link
            await handleQuickSaveLink(trimmedUrl);
          }
        }
        
        loadFiles();
        notifyVaultChange();
        return;
      }
    }
    
    // === FALLBACK: Check text/plain for pasted URLs ===
    const plainText = e.dataTransfer.getData('text/plain');
    if (plainText && plainText.startsWith('http')) {
      await handleQuickSaveLink(plainText.trim());
      loadFiles();
      notifyVaultChange();
    }
  };

  // Process external file import with intelligent move and auto-tagging
  const processExternalImport = async (files, targetFolder) => {
    setImportProgress({
      active: true,
      current: 0,
      total: files.length,
      currentFile: ''
    });
    
    try {
      // Get file paths (Electron gives us full paths!)
      const sourcePaths = files.map(f => f.path).filter(p => p);
      
      if (sourcePaths.length === 0) {
        console.error('No file paths available - might be browser security restriction');
        setImportProgress({ active: false, current: 0, total: 0, currentFile: '' });
        return;
      }
      
      // Call intelligent import
      const result = await ipcRenderer.invoke('vault:importFiles', {
        sourcePaths,
        targetFolder,
        options: { preserveOriginal: false, useUUID: true }
      });
      
      if (result.success || result.imported?.length > 0) {
        console.log(`✅ Imported ${result.imported?.length || 0} files`);
        
        // Sync extracted tags with vault tag database
        const allExtractedTags = [];
        result.imported?.forEach(item => {
          item.extractedTags?.forEach(tag => {
            if (!allExtractedTags.includes(tag)) allExtractedTags.push(tag);
          });
        });
        
        if (allExtractedTags.length > 0) {
          console.log(`📋 Syncing ${allExtractedTags.length} extracted tags...`);
          const tagMapping = await ipcRenderer.invoke('vault:syncTags', { extractedTags: allExtractedTags });
          
          // Update imported items' metadata with tag IDs
          for (const imported of result.imported || []) {
            if (imported.extractedTags?.length > 0) {
              const tagIds = imported.extractedTags
                .map(tagName => tagMapping.find(t => t.name === tagName)?.id)
                .filter(Boolean);
              
              // Save tags to item metadata
              const existingMeta = await ipcRenderer.invoke('vault:loadResearchMeta', { itemPath: imported.id }) || {};
              await ipcRenderer.invoke('vault:saveResearchMeta', {
                itemPath: imported.id,
                meta: { ...existingMeta, tags: tagIds }
              });
            }
          }
          
          // ✅ FIX: Reload vault to sync new tags immediately
          await loadVault();
        }
        
        // Refresh file list
        loadFiles();
        notifyVaultChange();
      }
      
      if (result.failed?.length > 0) {
        console.warn(`⚠️ Failed to import ${result.failed.length} files:`, result.failed);
      }
    } catch (err) {
      console.error('Import error:', err);
    } finally {
      setImportProgress({ active: false, current: 0, total: 0, currentFile: '' });
    }
  };

  // Update ghost preview target when hovering over folders
  const handleFolderDragEnterForGhost = (e, folder) => {
    if (!ghostPreview.active) return;
    e.preventDefault();
    e.stopPropagation();
    setGhostPreview(prev => ({ ...prev, targetFolder: folder }));
  };

  const handleFolderDragLeaveForGhost = (e) => {
    if (!ghostPreview.active) return;
    e.preventDefault();
    e.stopPropagation();
    // Don't reset target here as we might be entering a child element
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

  // --- File Rename (Display Name Only - saved in metadata) ---
  const openFileRenameModal = async () => {
      if (!contextMenu.target) return;
      
      // Load current display name from metadata
      const meta = await ipcRenderer.invoke('vault:loadResearchMeta', { itemPath: contextMenu.target.id }) || {};
      const currentName = meta.displayName || contextMenu.target.name;
      
      setFileRenameModal({ 
          visible: true, 
          file: contextMenu.target, 
          newName: currentName 
      });
      closeContextMenu();
  };
  
  const handleFileRename = async () => {
      if (!fileRenameModal.file || !fileRenameModal.newName.trim()) return;
      
      const file = fileRenameModal.file;
      
      // Load existing meta to preserve other properties
      const existingMeta = await ipcRenderer.invoke('vault:loadResearchMeta', { itemPath: file.id }) || {};
      
      // Update displayName in metadata (preserve createdAt)
      const newMeta = {
          ...existingMeta,
          displayName: fileRenameModal.newName.trim()
          // NOTE: createdAt is NOT changed - preserved from original
      };
      
      // Save to sidecar file
      await ipcRenderer.invoke('vault:saveResearchMeta', {
          itemPath: file.id,
          meta: newMeta
      });
      
      setFileRenameModal({ visible: false, file: null, newName: '' });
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
          message: `Move folder "${contextMenu.target.name}" to Trash?\n\n(All contents will be moved. You can restore it later.)` 
      });
      
      if (confirmed) {
          const result = await ipcRenderer.invoke('vault:moveToTrash', { 
            itemPath: contextMenu.target.id 
          });
          if (result.success) {
            console.log(`🗑️ Folder moved to trash: ${contextMenu.target.id}`);
            loadFiles();
            notifyVaultChange();
          } else {
            console.error('Failed to move folder to trash:', result.error);
          }
      }
      closeContextMenu();
  };

  // --- Export Folder (Open Modal) ---
  const handleExportFolder = () => {
      if (!contextMenu.target) {
          closeContextMenu();
          return;
      }
      
      setExportModal({
        visible: true,
        items: [contextMenu.target],
        type: 'folder'
      });
      closeContextMenu();
  };

  // --- Export File (from context menu) ---
  const handleExportFile = () => {
      if (!contextMenu.target) {
          closeContextMenu();
          return;
      }
      
      // If clicked item is part of multi-selection, export all selected
      if (selectedIds.has(contextMenu.target.id) && selectedIds.size > 1) {
          handleExportSelected();
          return;
      }
      
      setExportModal({
        visible: true,
        items: [contextMenu.target],
        type: 'file'
      });
      closeContextMenu();
  };
  
  // --- Export All Selected Items (Bulk Export) ---
  const handleExportSelected = () => {
      const items = getSelectedItems();
      if (items.length === 0) return;
      
      // Determine type based on if any folders are included
      const hasFolder = items.some(item => item.type === 'folder');
      
      setExportModal({
        visible: true,
        items: items,
        type: hasFolder ? 'mixed' : 'file'
      });
      closeContextMenu();
  };

  // --- Perform Export with Tag Option (Supports Bulk Export) ---
  const performExport = async (withTags) => {
      if (exportModal.items.length === 0) {
          setExportModal({ visible: false, items: [], type: 'file' });
          return;
      }
      
      // Open directory picker
      const destination = await ipcRenderer.invoke('dialog:openDirectory');
      if (!destination) {
          setExportModal({ visible: false, items: [], type: 'file' });
          return; // User cancelled
      }
      
      const itemsToExport = exportModal.items;
      const exportedIds = []; // Track successful exports for optimistic removal
      
      // Close modal immediately (Optimistic UX)
      setExportModal({ visible: false, items: [], type: 'file' });
      
      try {
          // Export all items
          for (const item of itemsToExport) {
              const isFolder = item.type === 'folder';
              
              let result;
              if (isFolder) {
                  result = await ipcRenderer.invoke('vault:exportFolder', {
                      category: 'research',
                      folderPath: item.id,
                      destination,
                      withTags
                  });
              } else {
                  result = await ipcRenderer.invoke('vault:exportFile', {
                      category: 'research',
                      filePath: item.id,
                      destination,
                      withTags
                  });
              }
              
              if (result.success) {
                  // Delete from vault after successful export
                  await ipcRenderer.invoke('vault:delete', { 
                    category: 'research', 
                    id: item.id 
                  });
                  exportedIds.push(item.id);
              }
          }
          
          if (exportedIds.length > 0) {
              console.log(`📤 Exported ${exportedIds.length} items`);
              loadFiles();
              notifyVaultChange();
              clearSelection(); // Clear selection after bulk export
          }
      } catch (err) {
          console.error("Bulk export error:", err);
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
    <div 
      className="h-full flex flex-col bg-[#050505] text-white relative"
      onDragEnter={handleExternalDragEnter}
      onDragLeave={handleExternalDragLeave}
      onDragOver={handleExternalDragOver}
      onDrop={handleExternalDropOnPage}
    >
      
      {/* === 🌑 GHOST PREVIEW OVERLAY === */}
      {ghostPreview.active && (
        <div className="absolute inset-0 z-[300] pointer-events-none animate-in fade-in duration-150">
          {/* Background blur overlay */}
          <div className="absolute inset-0 bg-black/70 backdrop-blur-md" />
          
          {/* Center content */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex flex-col items-center gap-4 text-center">
              {/* Icon */}
              <div className={`
                p-6 rounded-3xl 
                ${ghostPreview.targetFolder 
                  ? 'bg-gradient-to-br from-emerald-500/30 to-teal-600/30 border-2 border-emerald-400/50' 
                  : 'bg-gradient-to-br from-indigo-500/30 to-purple-600/30 border-2 border-indigo-400/50'
                }
                shadow-2xl shadow-indigo-500/20
                animate-pulse
              `}>
                {ghostPreview.targetFolder ? (
                  <Folder size={48} className="text-emerald-300" />
                ) : (
                  <Upload size={48} className="text-indigo-300" />
                )}
              </div>
              
              {/* Target text */}
              <div>
                <h2 className={`text-2xl font-bold mb-2 ${ghostPreview.targetFolder ? 'text-emerald-300' : 'text-indigo-300'}`}>
                  {ghostPreview.targetFolder 
                    ? `Drop to "${ghostPreview.targetFolder.name}"` 
                    : currentPath.length > 0 
                      ? `Import to "${currentPath[currentPath.length - 1].name}"`
                      : 'Import to Uncategorized Evidence'
                  }
                </h2>
                <p className="text-gray-400 text-sm">
                  {ghostPreview.fileCount} file{ghostPreview.fileCount > 1 ? 's' : ''} ready to import
                  {ghostPreview.fileTypes.length > 0 && (
                    <span className="text-gray-500 ml-1">
                      ({ghostPreview.fileTypes.slice(0, 3).join(', ')}{ghostPreview.fileTypes.length > 3 ? '...' : ''})
                    </span>
                  )}
                </p>
              </div>
              
              {/* Features info */}
              <div className="flex gap-4 mt-4 text-xs text-gray-500">
                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-full">
                  <Archive size={12} className="text-purple-400" />
                  <span>UUID Obfuscation</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-full">
                  <Hash size={12} className="text-cyan-400" />
                  <span>Auto-Tag from EXIF</span>
                </div>
                <div className="flex items-center gap-1.5 bg-white/5 px-3 py-1.5 rounded-full">
                  <Star size={12} className="text-amber-400" />
                  <span>Preserve Timestamps</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* === IMPORT PROGRESS OVERLAY === */}
      {importProgress.active && (
        <div className="absolute inset-0 z-[310] flex items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="bg-[#111] border border-white/10 rounded-2xl p-8 shadow-2xl min-w-[320px]">
            <div className="flex items-center gap-4 mb-4">
              <div className="animate-spin">
                <Upload size={24} className="text-indigo-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Importing Files...</h3>
                <p className="text-sm text-gray-500">
                  {importProgress.current} / {importProgress.total} complete
                </p>
              </div>
            </div>
            
            {/* Progress bar */}
            <div className="h-2 bg-white/10 rounded-full overflow-hidden">
              <div 
                className="h-full bg-gradient-to-r from-indigo-500 to-purple-500 transition-all duration-300"
                style={{ width: `${importProgress.total > 0 ? (importProgress.current / importProgress.total) * 100 : 0}%` }}
              />
            </div>
            
            {importProgress.currentFile && (
              <p className="text-xs text-gray-600 mt-2 truncate">
                {importProgress.currentFile}
              </p>
            )}
          </div>
        </div>
      )}
      
      {/* Preview Modal */}
      {/* Preview Modal */}
      {previewItem && (
         <MediaPreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />
      )}

      {/* === PROPERTIES POPUP === */}
      {propertiesPopup.visible && (
        <div className="fixed inset-0 z-[250] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-96">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Link size={16} className="text-indigo-400" /> Properties
              </h3>
              <button 
                onClick={() => setPropertiesPopup({ visible: false, item: null, sourceUrl: '', artistUrl: '', notes: '' })}
                className="p-1 hover:bg-white/10 rounded"
              >
                <X size={14} className="text-gray-500" />
              </button>
            </div>
            <p className="text-xs text-gray-500 mb-4 truncate">File: {propertiesPopup.item?.name}</p>
            
            <div className="space-y-4">
              {/* Source URL */}
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Source URL</label>
                <input 
                  type="url"
                  value={propertiesPopup.sourceUrl}
                  onChange={(e) => setPropertiesPopup(p => ({ ...p, sourceUrl: e.target.value }))}
                  placeholder="https://pixiv.net/..."
                  className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              
              {/* Artist URL */}
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1">Artist / Contact</label>
                <input 
                  type="url"
                  value={propertiesPopup.artistUrl}
                  onChange={(e) => setPropertiesPopup(p => ({ ...p, artistUrl: e.target.value }))}
                  placeholder="https://twitter.com/..."
                  className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500"
                />
              </div>
              
              {/* Secret Notes */}
              <div>
                <label className="block text-[10px] text-gray-500 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <MessageSquare size={10} /> Secret Notes
                </label>
                <textarea 
                  value={propertiesPopup.notes}
                  onChange={(e) => setPropertiesPopup(p => ({ ...p, notes: e.target.value }))}
                  placeholder="Prompts, passwords, thoughts..."
                  rows={3}
                  className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-2 text-white text-sm focus:outline-none focus:border-indigo-500 resize-none"
                />
              </div>
            </div>
            
            <div className="flex gap-2 justify-end mt-6">
              <button 
                onClick={() => setPropertiesPopup({ visible: false, item: null, sourceUrl: '', artistUrl: '', notes: '' })}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button 
                onClick={saveProperties}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
              >
                Save Properties
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === FILE RENAME MODAL === */}
      {fileRenameModal.visible && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#111] border border-white/10 p-6 rounded-2xl shadow-2xl w-96">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-indigo-500/20 rounded-lg">
                <FileText size={18} className="text-indigo-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Rename File</h3>
                <p className="text-[10px] text-gray-500">Change display name (doesn't rename physical file)</p>
              </div>
            </div>
            
            <input
              type="text"
              value={fileRenameModal.newName}
              onChange={(e) => setFileRenameModal(m => ({ ...m, newName: e.target.value }))}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleFileRename();
                if (e.key === 'Escape') setFileRenameModal({ visible: false, file: null, newName: '' });
              }}
              placeholder="New display name..."
              className="w-full bg-black/50 border border-white/20 rounded-lg px-4 py-3 text-white text-sm focus:outline-none focus:border-indigo-500"
              autoFocus
            />
            
            <p className="text-[9px] text-gray-600 mt-2 mb-4">
              💡 This changes the display name in RavenStudio and will be used when exporting.
            </p>
            
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => setFileRenameModal({ visible: false, file: null, newName: '' })}
                className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm"
              >
                Cancel
              </button>
              <button
                onClick={handleFileRename}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-sm font-bold"
              >
                Rename
              </button>
            </div>
          </div>
        </div>
      )}

      {/* === EXPORT OPTIONS MODAL === */}
      {exportModal.visible && (
        <div className="fixed inset-0 z-[280] flex items-center justify-center bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-[#0a0a12] border border-white/10 rounded-2xl shadow-2xl w-[420px] overflow-hidden">
            {/* Header */}
            <div className="p-6 pb-4 flex items-center gap-4">
              <div className="p-3 bg-gradient-to-br from-indigo-500/30 to-purple-500/30 rounded-xl">
                <Download size={28} className="text-indigo-400" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-white">Export Options</h2>
                <p className="text-sm text-gray-500">
                  {exportModal.items.length} {exportModal.type === 'folder' ? 'folder' : 'file'}{exportModal.items.length > 1 ? 's' : ''} selected
                </p>
              </div>
            </div>
            
            {/* Content */}
            <div className="px-6 py-4 border-t border-b border-white/5 bg-white/[0.02]">
              <p className="text-sm text-gray-300 mb-1">
                Do you want to include tags in the exported files?
              </p>
              <p className="text-xs text-gray-500">
                Tags will be embedded as IPTC/XMP metadata (Keywords), readable by Windows Explorer, Lightroom, etc.
              </p>
            </div>
            
            {/* Ghost Mode Notice */}
            <div className="mx-6 my-4 p-4 bg-amber-500/10 border border-amber-500/20 rounded-xl">
              <div className="flex items-start gap-3">
                <div className="p-1 bg-amber-500/20 rounded">
                  <Eye size={14} className="text-amber-400" />
                </div>
                <div>
                  <p className="text-sm font-medium text-amber-300">Ghost Mode Notice</p>
                  <p className="text-xs text-amber-400/70 mt-0.5">
                    "No Tags" keeps files clean with no trace of your organization system.
                  </p>
                </div>
              </div>
            </div>
            
            {/* Buttons */}
            <div className="p-6 pt-2 space-y-3">
              {/* No Tags Button */}
              <button
                onClick={() => performExport(false)}
                className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-white/5 hover:bg-white/10 border border-white/10 rounded-xl text-gray-300 hover:text-white transition-all group"
              >
                <X size={18} className="text-red-400 group-hover:scale-110 transition-transform" />
                <span className="font-medium">No Tags</span>
                <span className="text-xs text-gray-500 ml-1">(Clean Export)</span>
              </button>
              
              {/* With Tags Button */}
              <button
                onClick={() => performExport(true)}
                className="w-full flex items-center justify-center gap-2 px-4 py-3.5 bg-gradient-to-r from-indigo-600 to-blue-500 hover:from-indigo-500 hover:to-blue-400 rounded-xl text-white font-medium transition-all shadow-lg shadow-indigo-500/20 group"
              >
                <Hash size={18} className="group-hover:rotate-12 transition-transform" />
                <span>With Tags</span>
                <span className="text-xs text-indigo-200 ml-1">(Embed Metadata)</span>
              </button>
              
              {/* Cancel */}
              <button
                onClick={() => setExportModal({ visible: false, items: [], type: 'file' })}
                className="w-full py-2 text-sm text-gray-500 hover:text-gray-300 transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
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
                      <button onClick={openFileRenameModal} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <span className="text-gray-400">✏️</span> Rename
                      </button>
                      <button onClick={() => { openPreview(contextMenu.target); closeContextMenu(); }} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <span className="text-gray-400">👁️</span> Preview
                      </button>
                      <div className="border-t border-white/10 my-1" />
                      <button onClick={handleExportFile} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-blue-400">
                          <span>📤</span> Export
                      </button>
                      <button onClick={() => handleDelete(null, contextMenu.target)} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-red-400">
                          <span>🗑️</span> Delete
                      </button>
                  </>
              )}
              
              {/* === 🌐 LINK OPTIONS === */}
              {contextMenu.targetType === 'link' && (
                  <>
                      <button 
                        onClick={() => { handleOpenLink(contextMenu.target?.url); closeContextMenu(); }} 
                        className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3 text-emerald-400"
                      >
                          <ExternalLink size={14} /> Open in Browser
                      </button>
                      <button onClick={openTagEditor} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <Hash size={14} className="text-indigo-400" /> Manage Tags
                      </button>
                      <button onClick={openFileRenameModal} className="w-full px-4 py-2 text-left text-sm hover:bg-white/10 flex items-center gap-3">
                          <span className="text-gray-400">✏️</span> Rename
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
      <div className="h-14 px-4 border-b border-white/10 flex items-center justify-between bg-[#0a0a0a] shrink-0">
        <div>
          <h1 className="text-lg font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-500">
            Archive & Research
          </h1>
          <p className="text-[10px] text-gray-500 flex items-center gap-1">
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
          
          {/* 🌐 Quick Link Save Input */}
          <div className="relative flex items-center">
            <Link size={14} className="absolute left-3 text-gray-500 pointer-events-none" />
            <input 
              type="url"
              placeholder="Paste URL & Enter..."
              value={quickLinkInput}
              onChange={(e) => setQuickLinkInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && quickLinkInput.trim()) {
                  handleQuickSaveLink(quickLinkInput);
                }
              }}
              disabled={linkSaving}
              className={`w-44 pl-9 pr-3 py-1.5 bg-white/5 border border-white/10 rounded-lg text-xs text-white placeholder-gray-600 focus:outline-none focus:border-emerald-500 transition-all ${linkSaving ? 'opacity-50' : ''}`}
            />
            {linkSaving && (
              <div className="absolute right-2 w-3 h-3 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
            )}
          </div>
          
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
          
          {/* Preview Panel Toggle */}
          <button 
            onClick={() => setPreviewPanelOpen(!previewPanelOpen)}
            className={`p-1.5 rounded-lg border transition-colors ${
              previewPanelOpen 
                ? 'bg-indigo-600/20 border-indigo-500 text-indigo-400' 
                : 'bg-white/5 border-white/10 text-gray-500 hover:text-white'
            }`}
            title={previewPanelOpen ? 'Hide Preview Panel' : 'Show Preview Panel'}
          >
            {previewPanelOpen ? <PanelRightClose size={16} /> : <PanelRightOpen size={16} />}
          </button>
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

        {/* Main Content Row: File Grid + Preview Panel */}
        <div className="flex-1 flex overflow-hidden">
          {/* Content Area */}
          <div className={`flex-1 px-4 py-2 overflow-y-auto transition-all ${previewPanelOpen && selectedItem ? '' : ''}`} onClick={() => setSelectedId(null)}>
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
              {filteredContent.map((item, index) => {
                const isCut = clipboard.action === 'cut' && clipboard.items.includes(item.id);
                const itemIsSelected = selectedIds.has(item.id);
                
                return (
                <div 
                  key={item.id}
                  data-item-id={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item)}
                  onDragOver={(e) => {
                    if (item.type === 'folder') {
                      handleDragOver(e);
                      handleExternalDragOver(e);
                    }
                  }}
                  onDragEnter={(e) => {
                    if (item.type === 'folder' && ghostPreview.active) {
                      handleFolderDragEnterForGhost(e, item);
                    }
                  }}
                  onDragLeave={(e) => {
                    if (item.type === 'folder') {
                      handleFolderDragLeaveForGhost(e);
                    }
                  }}
                  onDrop={(e) => {
                    if (item.type === 'folder') {
                      // Check if external first
                      if (e.dataTransfer.types.includes('Files') && !e.dataTransfer.types.includes('application/raven-research')) {
                        handleExternalDropOnFolder(e, item);
                      } else {
                        handleDropOnFolder(e, item);
                      }
                    }
                  }}
                  onContextMenu={(e) => handleContextMenu(e, item)}
                  onClick={(e) => { 
                      // Multi-Select: Use handleItemClick with Shift/Ctrl support
                      handleItemClick(e, item, index);
                      
                      // Single Click Nav: Only for Folders (if enabled)
                      if (singleClickNav && item.type === 'folder' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
                          enterFolder(item);
                      }
                  }}
                  onDoubleClick={(e) => {
                      // Prevent double-trigger for folders if single click is on
                      if (singleClickNav && item.type === 'folder') return;
                      
                      // Handle different item types
                      if (item.type === 'folder') {
                          enterFolder(item);
                      } else if (item.type === 'link') {
                          handleOpenLink(item.url);
                      } else {
                          openPreview(item);
                      }
                  }}
                  className={`group relative aspect-[3/4] bg-white/5 border rounded-xl overflow-hidden cursor-pointer transition-all ${itemIsSelected ? 'border-indigo-500 ring-2 ring-indigo-500/70 bg-indigo-500/10' : 'border-white/10 hover:bg-white/10 hover:border-indigo-500/50 hover:-translate-y-1'} ${isCut ? 'opacity-40 grayscale' : ''} ${ghostPreview.active && ghostPreview.targetFolder?.id === item.id ? 'border-emerald-400 ring-2 ring-emerald-400/50 bg-emerald-500/10 scale-105' : ''}`}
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
                      ) : item.type === 'link' ? (() => {
                          // === 🌐 LINK RENDERING ===
                          // Check if the URL itself is an image (direct image URL like pinimg.com/.../xxx.jpg)
                          const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
                          const isDirectImageUrl = item.url && imageExtensions.some(ext => 
                            item.url.toLowerCase().includes(ext)
                          );
                          
                          // Use URL as preview if it's a direct image, else use OG image
                          const previewImage = isDirectImageUrl ? item.url : item.image;
                          
                          return (
                            <div className="w-full h-full flex flex-col items-center justify-center p-3 relative">
                              {previewImage ? (
                                <img 
                                  src={previewImage} 
                                  className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity absolute inset-0"
                                  loading="lazy"
                                  referrerPolicy="no-referrer"
                                  onError={(e) => { e.target.style.display = 'none'; }}
                                />
                              ) : null}
                              <div className="relative flex flex-col items-center z-10">
                                {!previewImage && (item.favicon ? (
                                  <img 
                                    src={item.favicon} 
                                    className="w-10 h-10 rounded-lg shadow-lg mb-2"
                                    onError={(e) => { e.target.style.display = 'none'; }}
                                  />
                                ) : (
                                  <ExternalLink size={36} className="text-emerald-400 mb-2" />
                                ))}
                                {!previewImage && (
                                  <span className="text-[10px] text-gray-400 bg-black/60 px-2 py-0.5 rounded-full backdrop-blur-sm">
                                    {item.siteName || 'Link'}
                                  </span>
                                )}
                              </div>
                              {/* Open Link Button */}
                              <button
                                onClick={(e) => { e.stopPropagation(); handleOpenLink(item.url); }}
                                className="absolute top-2 left-2 p-1.5 bg-emerald-500/80 hover:bg-emerald-400 text-white rounded backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-opacity"
                                title="Open in Browser"
                              >
                                <ExternalLink size={12} />
                              </button>
                            </div>
                          );
                        })() : (
                          item.fileType && ['jpg','jpeg','png','webp','gif'].includes(item.fileType) ? (
                              <img src={item.path} className="w-full h-full object-cover opacity-80 group-hover:opacity-100 transition-opacity" loading="lazy" />
                          ) : (
                              <FileText size={40} className="text-gray-400 group-hover:text-white transition-colors" />
                          )
                      )}
                      
                      {/* File Type Badge */}
                      {item.type !== 'folder' && item.type !== 'link' && (
                         <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-black/60 rounded text-[9px] font-mono text-gray-300 uppercase backdrop-blur-md">
                            {item.fileType}
                         </div>
                      )}
                      {item.type === 'link' && (
                         <div className="absolute bottom-2 right-2 px-1.5 py-0.5 bg-emerald-600/60 rounded text-[9px] font-bold text-white uppercase backdrop-blur-md">
                            🔗 Link
                         </div>
                      )}
                  </div>
                  
                  {/* Info Footer */}
                  <div className="h-1/3 p-3 flex flex-col justify-start bg-gradient-to-t from-black/80 to-transparent">
                     <p className={`text-xs font-medium truncate w-full transition-colors ${isSelected ? 'text-indigo-300' : 'group-hover:text-indigo-300'}`} title={item.type === 'link' ? (item.title || item.url) : item.name}>
                        {item.type === 'link' 
                          ? (item.title || item.url?.split('/').pop()?.split('?')[0] || item.name)
                          : item.name}
                     </p>
                     <p className="text-[10px] text-gray-500 mt-1">
                        {item.type === 'folder' 
                          ? `${item.children?.length || 0} items` 
                          : item.type === 'link'
                            ? (item.siteName || 'Link')
                            : (item.size ? `${(item.size/1024).toFixed(0)} KB` : '')}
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
               {filteredContent.map((item, index) => {
                 const itemIsSelected = selectedIds.has(item.id);
                 return (
                 <div 
                    key={item.id} 
                    draggable
                    onDragStart={(e) => handleDragStart(e, item)}
                    onDragOver={(e) => {
                      if (item.type === 'folder') {
                        handleDragOver(e);
                        handleExternalDragOver(e);
                      }
                    }}
                    onDragEnter={(e) => {
                      if (item.type === 'folder' && ghostPreview.active) {
                        handleFolderDragEnterForGhost(e, item);
                      }
                    }}
                    onDragLeave={(e) => {
                      if (item.type === 'folder') {
                        handleFolderDragLeaveForGhost(e);
                      }
                    }}
                    onDrop={(e) => {
                      if (item.type === 'folder') {
                        if (e.dataTransfer.types.includes('Files') && !e.dataTransfer.types.includes('application/raven-research')) {
                          handleExternalDropOnFolder(e, item);
                        } else {
                          handleDropOnFolder(e, item);
                        }
                      }
                    }}
                    onContextMenu={(e) => handleContextMenu(e, item)}
                    onClick={(e) => { 
                       // Multi-Select: Use handleItemClick with Shift/Ctrl support
                       handleItemClick(e, item, index);
                       
                       // Single Click Nav: Only for Folders (if enabled)
                       if (singleClickNav && item.type === 'folder' && !e.shiftKey && !e.ctrlKey && !e.metaKey) {
                           enterFolder(item);
                       }
                    }}
                    onDoubleClick={(e) => {
                       // Prevent double-trigger for folders if single click is on
                       if (singleClickNav && item.type === 'folder') return;

                       item.type === 'folder' ? enterFolder(item) : openPreview(item);
                    }}
                    className={`flex items-center gap-3 p-2 rounded-lg border cursor-pointer group transition-all ${itemIsSelected ? 'bg-indigo-500/10 border-indigo-500 ring-1 ring-indigo-500/50' : 'bg-white/5 border-white/10 hover:border-indigo-500/50'} ${ghostPreview.active && ghostPreview.targetFolder?.id === item.id ? 'border-emerald-400 ring-2 ring-emerald-400/50 bg-emerald-500/10' : ''}`}
                 >
                    <div className="w-8 h-8 flex items-center justify-center bg-black/20 rounded">
                       {item.type === 'folder' 
                           ? <Folder size={16} style={{ color: item.color || '#eab308' }} /> 
                           : <File size={16} className="text-gray-400" />}
                    </div>
                    <span className={`flex-1 text-sm transition-colors truncate ${itemIsSelected ? 'text-indigo-300' : 'group-hover:text-indigo-300'}`}>{item.name}</span>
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

        {/* === PREVIEW PANEL === */}
        {previewPanelOpen && (selectedItem || pinnedItems.length > 0) && (() => {
          // Calculate if we're comparing 2 items
          const isComparing = pinnedItems.length === 2 || 
            (pinnedItems.length === 1 && selectedItem && selectedItem.id !== pinnedItems[0].id);
          
          // Use larger width when comparing (60% of window or panelWidth, whichever is bigger)
          const effectiveWidth = isComparing 
            ? Math.max(panelWidth, Math.min(window.innerWidth * 0.65, 900)) 
            : panelWidth;
            
          return (
          <div 
            className="border-l border-white/10 bg-[#0a0a0a] flex flex-col relative"
            style={{ 
              width: effectiveWidth, 
              minWidth: isComparing ? 600 : 320, 
              maxWidth: '90%',
              transition: isPanning ? 'none' : 'width 0.2s ease-out' 
            }}
          >
            {/* Panel Resizer Handle (Left) */}
            <div 
              className="absolute left-0 top-0 bottom-0 w-1.5 -ml-1 cursor-col-resize hover:bg-indigo-500/50 z-[100] transition-colors"
              onMouseDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const startX = e.clientX;
                const startWidth = panelWidth;
                const onMouseMove = (moveEvent) => {
                  requestAnimationFrame(() => {
                    const newWidth = startWidth + (startX - moveEvent.clientX);
                    setPanelWidth(Math.max(320, Math.min(window.innerWidth - 300, newWidth)));
                  });
                };
                const onMouseUp = () => {
                  document.removeEventListener('mousemove', onMouseMove);
                  document.removeEventListener('mouseup', onMouseUp);
                };
                document.addEventListener('mousemove', onMouseMove);
                document.addEventListener('mouseup', onMouseUp);
              }}
            />

            <div className="flex-1 flex overflow-hidden relative" onMouseMove={(e) => e.preventDefault()}>
              {/* Determine items to display */}
              {(() => {
                 // Pin order: Selected item LEFT, Pinned item RIGHT
                 const itemsToDisplay = pinnedItems.length === 2 
                    ? pinnedItems 
                    : (pinnedItems.length === 1 && selectedItem && selectedItem.id !== pinnedItems[0].id)
                        ? [selectedItem, pinnedItems[0]] // Selected LEFT, Pinned RIGHT
                        : (pinnedItems.length > 0 ? [pinnedItems[0]] : (selectedItem ? [selectedItem] : []));
                 
                 const isComparing = itemsToDisplay.length === 2;

                 return itemsToDisplay.map((item, idx) => (
                    <div 
                      key={item.id}
                      className="h-full flex flex-col transition-[flex-basis]"
                      style={{ 
                        flexBasis: isComparing
                          ? (idx === 0 ? `${compareSplit}%` : `${100 - compareSplit}%`) 
                          : '100%' 
                      }}
                    >
                       <FilePreviewPane 
                          item={item}
                          isPinned={pinnedItems.some(p => p.id === item.id)}
                          onPin={handlePinItem}
                          onUnpin={(it) => setPinnedItems(prev => prev.filter(p => p.id !== it.id))}
                          onClose={(it) => {
                             if (pinnedItems.some(p => p.id === it.id)) {
                                setPinnedItems(prev => prev.filter(p => p.id !== it.id));
                             } else {
                                setPreviewPanelOpen(false);
                             }
                          }}
                          onRate={handleUpdateRating}
                          onOpenProperties={openPropertiesPopup}
                          onOpenTags={(it) => setTagEditorModal({ visible: true, file: it, tags: it.tags || [] })}
                          onOpenLink={handleOpenLink}
                          dbTags={dbTags}
                       />
                    </div>
                 ));
              })()}

              {/* Splitter Handle (Only visible if 2 items) */}
              {(pinnedItems.length === 2 || (pinnedItems.length === 1 && selectedItem && selectedItem.id !== pinnedItems[0].id)) && (
                <div 
                  className="absolute top-0 bottom-0 w-1.5 bg-indigo-500/20 hover:bg-indigo-500 cursor-col-resize z-30 transition-colors"
                  style={{ left: `calc(${compareSplit}% - 3px)` }}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    const panelRect = e.currentTarget.parentElement.getBoundingClientRect();
                    const onMouseMove = (moveEvent) => {
                       requestAnimationFrame(() => {
                          const relativeX = moveEvent.clientX - panelRect.left;
                          const percentage = Math.min(90, Math.max(10, (relativeX / panelRect.width) * 100));
                          setCompareSplit(percentage);
                       });
                    };
                    const onMouseUp = () => {
                      document.removeEventListener('mousemove', onMouseMove);
                      document.removeEventListener('mouseup', onMouseUp);
                    };
                    document.addEventListener('mousemove', onMouseMove);
                    document.addEventListener('mouseup', onMouseUp);
                  }}
                />
              )}
            </div>
          </div>
        );})()}
      </div>
      </div>
    </div>
  );
};



// === SUB-COMPONENT: File Preview Pane ===
const FilePreviewPane = ({ 
  item, 
  isPinned, 
  onPin, 
  onUnpin, 
  onClose, 
  onRate, 
  onOpenProperties, 
  onOpenTags,
  onOpenLink,
  dbTags 
}) => {
  // Local state for zoom/pan
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Reset zoom/pan when item changes
  useEffect(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, [item.id]);

  const handleWheelZoom = (e) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom(prev => Math.min(Math.max(0.1, prev * delta), 5));
  };
  
  const handleStartPan = (e) => {
    e.preventDefault();
    setIsPanning(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };
  
  const handlePan = (e) => {
    if (!isPanning) return;
    setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
  };
  
  const handleStopPan = () => setIsPanning(false);

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0a0a0a] min-w-[300px] border-r border-white/5 last:border-r-0 relative group">
      {/* 1. Header */}
      <div className="min-h-[48px] px-3 border-b border-white/10 flex items-center justify-between gap-3 bg-[#0a0a0a] z-10 shrink-0">
        {/* Name & Rating */}
        <div className="flex items-center gap-2 overflow-hidden flex-1">
          <h3 className="text-xs font-bold text-white truncate max-w-[60%]" title={item.name}>
            {item.name}
          </h3>
          {/* Stars */}
          <div className="flex items-center">
            {[1, 2, 3, 4, 5].map(star => (
              <button
                key={star}
                onClick={() => onRate(item, item.rating === star ? 0 : star)}
                className={`text-xs transition-colors px-0.5 ${(item.rating || 0) >= star ? 'text-yellow-400' : 'text-gray-800 hover:text-yellow-600'}`}
              >
                ★
              </button>
            ))}
          </div>
        </div>
        
        {/* Actions */}
        <div className="flex items-center gap-1 shrink-0">
          <button 
            onClick={() => isPinned ? onUnpin(item) : onPin(item)} 
            className={`p-1.5 rounded transition-colors ${isPinned ? 'bg-indigo-600 text-white' : 'hover:bg-white/10 text-gray-500 hover:text-white'}`}
            title={isPinned ? "Unpin" : "Pin"}
          >
             <Pin size={12} fill={isPinned ? "currentColor" : "none"} />
          </button>
          <button onClick={() => onOpenProperties(item)} className="p-1.5 rounded hover:bg-white/10 text-gray-500 hover:text-white" title="Properties">
             <Link size={12} />
          </button>
          <div className="w-px h-3 bg-white/10 mx-1" />
          <button 
            onClick={() => onClose(item)}
            className="p-1.5 hover:bg-white/10 rounded transition-colors text-gray-500 hover:text-white"
            title="Close"
          >
              <PanelRightClose size={12} />
          </button>
        </div>
      </div>

      {/* 2. Image Body */}
      <div 
        className="flex-1 overflow-hidden relative bg-[#050505] cursor-grab active:cursor-grabbing flex items-center justify-center"
        onWheel={handleWheelZoom}
        onMouseDown={handleStartPan}
        onMouseMove={handlePan}
        onMouseUp={handleStopPan}
        onMouseLeave={handleStopPan}
      >
        {/* Float Controls */}
        <div className="absolute top-2 right-2 z-20 bg-black/60 backdrop-blur rounded flex items-center gap-1 px-1.5 py-1 text-[10px] text-white border border-white/10 opacity-0 group-hover:opacity-100 transition-opacity">
           <button onClick={() => setZoom(z => Math.max(0.1, z - 0.1))} className="hover:text-indigo-400 p-0.5"><ZoomOut size={10} /></button>
           <span className="min-w-[24px] text-center">{Math.round(zoom * 100)}%</span>
           <button onClick={() => setZoom(z => Math.min(5, z + 0.1))} className="hover:text-indigo-400 p-0.5"><ZoomIn size={10} /></button>
           <button onClick={() => { setZoom(1); setPan({x:0, y:0}); }} className="hover:text-indigo-400 ml-1 uppercase">R</button>
        </div>

        {/* Image Preview - supports both local files and remote image URLs (links) */}
        {(() => {
          // Check if item is an image file
          const isImageFile = item.fileType && ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(item.fileType.toLowerCase());
          
          // Check if item is a link with image URL
          const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg'];
          const isLinkWithImageUrl = item.type === 'link' && item.url && 
            imageExtensions.some(ext => item.url.toLowerCase().includes(ext));
          
          // Get image source - local vault:// or remote URL
          const imageSrc = isImageFile 
            ? `vault://research/${item.id}` 
            : isLinkWithImageUrl 
              ? item.url 
              : null;
          
          if (imageSrc) {
            return (
              <div 
                style={{ 
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transition: isPanning ? 'none' : 'transform 0.1s ease-out'
                }}
                className="w-full h-full flex items-center justify-center"
              >
                <img 
                  src={imageSrc}
                  alt={item.name}
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="max-w-none object-contain shadow-2xl"
                  style={{ maxHeight: '95%', maxWidth: '95%' }}
                />
              </div>
            );
          } else if (item.type === 'link') {
            // Link without direct image URL - show link info
            return (
              <div className="text-gray-400 flex flex-col items-center p-8 text-center">
                <ExternalLink size={48} className="mb-4 text-emerald-400 opacity-60" />
                <span className="text-sm font-medium mb-2">{item.title || item.siteName || 'Link'}</span>
                {item.description && (
                  <p className="text-xs text-gray-500 mb-4 max-w-sm">{item.description}</p>
                )}
                <button
                  onClick={() => onOpenLink(item.url)}
                  className="px-4 py-2 bg-emerald-500/80 hover:bg-emerald-400 text-white rounded-lg text-sm flex items-center gap-2"
                >
                  <ExternalLink size={14} /> Open in Browser
                </button>
                <span className="text-[10px] text-gray-600 mt-4 break-all max-w-sm">{item.url}</span>
              </div>
            );
          } else {
            // Other file types
            return (
              <div className="text-gray-600 flex flex-col items-center">
                <File size={48} className="mb-2 opacity-20" />
                <span className="text-xs uppercase font-bold opacity-50">{item.fileType || 'FILE'}</span>
              </div>
            );
          }
        })()}
      </div>

      {/* 3. Footer Tags */}
      <div className="p-2 border-t border-white/10 bg-[#0a0a0a] min-h-[40px] shrink-0 z-10 flex items-center justify-between gap-2">
         <div className="flex flex-wrap gap-1 flex-1">
            {(item.tags || []).map(tagId => {
                const tag = dbTags ? dbTags.find(t => t.id === tagId) : null;
                return tag ? (
                  <span 
                    key={tagId}
                    className="px-1.5 py-0.5 text-[9px] font-bold rounded flex items-center gap-1 cursor-default hover:opacity-80"
                    style={{ backgroundColor: `${tag.color}20`, color: tag.color, border: `1px solid ${tag.color}30` }}
                  >
                    <span className="w-1 h-1 rounded-full" style={{ backgroundColor: tag.color }} />
                    {tag.title}
                  </span>
                ) : null;
            })}
            
            <button 
               onClick={() => onOpenTags(item)}
               className="px-1.5 py-0.5 text-[9px] bg-white/5 hover:bg-white/10 border border-white/10 text-gray-400 hover:text-white rounded transition-colors flex items-center gap-1"
               title="Add Tag"
            >
               <Plus size={8} /> Add
            </button>
         </div>
         <button 
            onClick={() => onOpenTags(item)}
            className="p-1 rounded hover:bg-white/10 text-gray-500 hover:text-indigo-400 transition-colors"
            title="Edit Tags"
         >
           <Hash size={12} />
         </button>
      </div>
    </div>
  );
};

export default ResearchPage;
