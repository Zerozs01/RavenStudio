/**
 * ResearchBrowserModal - Browse and insert images from Research Vault
 * Supports both local images (vault://) and Link items with image URLs
 * 
 * Triggered by:
 * - Slash command /image
 * - Custom event 'raven:open-research-browser'
 */

import React, { useState, useEffect, useCallback } from 'react';
import { X, Search, Image as ImageIcon, Folder, ChevronRight, Check, Link, ExternalLink } from 'lucide-react';
import { requireIpcRenderer } from '../utils/electronBridge';

const ipcRenderer = requireIpcRenderer();

const ResearchBrowserModal = ({ isOpen, onClose, onSelectImage, mode = 'insert' }) => {
  const [files, setFiles] = useState([]);
  const [currentPath, setCurrentPath] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const allowFolderSelect = mode === 'project';

  // Load Research files
  const loadFiles = useCallback(async () => {
    setLoading(true);
    try {
      // Use vault:list (same as ResearchPage)
      const result = await ipcRenderer.invoke('vault:list', { category: 'research' });
      setFiles(result || []);
    } catch (err) {
      console.error('Failed to load research files:', err);
      setFiles([]);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadFiles();
      setSelectedItem(null);
      setSearchQuery('');
      setCurrentPath([]);
    }
  }, [isOpen, loadFiles]);

  // Get current directory contents
  const getCurrentContent = useCallback(() => {
    if (currentPath.length === 0) return files;
    
    let current = files;
    for (const folder of currentPath) {
      const found = current.find(item => item.name === folder.name && item.type === 'folder');
      if (found) {
        current = found.children || [];
      } else {
        return [];
      }
    }
    return current;
  }, [files, currentPath]);

  // Filter images only (exclude folders in search)
  const getFilteredContent = useCallback(() => {
    const content = getCurrentContent();
    
    if (!searchQuery.trim()) {
      return content;
    }
    
    const q = searchQuery.toLowerCase();
    
    // Recursive search for images
    const searchRecursive = (items) => {
      let results = [];
      for (const item of items) {
        if (item.type === 'folder') {
          results = [...results, ...searchRecursive(item.children || [])];
        } else if (item.name.toLowerCase().includes(q)) {
          results.push(item);
        }
      }
      return results;
    };
    
    return searchRecursive(content);
  }, [getCurrentContent, searchQuery]);

  // Handle folder navigation
  const enterFolder = (folder) => {
    setCurrentPath([...currentPath, folder]);
    setSelectedImage(null);
  };

  // Handle breadcrumb click
  const navigateTo = (index) => {
    if (index === -1) {
      setCurrentPath([]);
    } else {
      setCurrentPath(currentPath.slice(0, index + 1));
    }
    setSelectedImage(null);
  };

  // Handle image selection
  const handleSelectImage = (item) => {
    if (item.type !== 'folder') {
      setSelectedItem(item);
    }
  };

  const flattenFiles = (items) => {
    let results = [];
    for (const entry of items) {
      if (entry.type === 'folder') {
        results = results.concat(flattenFiles(entry.children || []));
      } else if (isImageFile(entry) || isLinkWithImageUrl(entry)) {
        results.push(entry);
      }
    }
    return results;
  };

  const handleSelectFolder = () => {
    const name = currentPath.length > 0 ? currentPath[currentPath.length - 1].name : 'Research';
    const items = getCurrentContent();
    setSelectedItem({ type: 'folder', name, items });
  };

  // Handle confirm
  const handleConfirm = () => {
    if (!selectedItem || !onSelectImage) return;

    if (selectedItem.type === 'folder' && allowFolderSelect) {
      const flattened = flattenFiles(selectedItem.items || []);
      onSelectImage({ type: 'folder', name: selectedItem.name, items: flattened });
      onClose();
      return;
    }

    if (selectedItem.type !== 'folder') {
      const imageSrc = getImageSrc(selectedItem);
      onSelectImage(imageSrc, selectedItem.name || selectedItem.title, selectedItem);
      onClose();
    }
  };

  // Check if item is an image (local file)
  const isImageFile = (item) => {
    if (!item || item.type === 'folder' || item.type === 'link') return false;
    
    // Check by extension
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp', '.ico'];
    const ext = item.name?.toLowerCase().match(/\.[^.]+$/)?.[0];
    if (ext && imageExtensions.includes(ext)) return true;
    
    // Check by fileType
    if (item.fileType) {
      return item.fileType.startsWith('image/');
    }
    
    return false;
  };
  
  // Check if item is a Link with image URL
  const isLinkWithImageUrl = (item) => {
    if (!item || item.type !== 'link' || !item.url) return false;
    
    const imageExtensions = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg', '.bmp'];
    return imageExtensions.some(ext => item.url.toLowerCase().includes(ext));
  };
  
  // Get image source for display
  const getImageSrc = (item) => {
    if (item.type === 'link' && item.url) {
      return item.url;
    }
    return item.path;
  };

  if (!isOpen) return null;

  const filteredContent = getFilteredContent();
  const imageItems = filteredContent.filter(item => item.type !== 'folder' && isImageFile(item));
  const linkImageItems = filteredContent.filter(item => isLinkWithImageUrl(item));
  const folderItems = filteredContent.filter(item => item.type === 'folder');

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-[#0a0a12] border border-white/10 rounded-2xl shadow-2xl w-[800px] max-h-[80vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="p-4 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-br from-cyan-500/30 to-blue-500/30 rounded-xl">
              <ImageIcon size={20} className="text-cyan-400" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Insert from Research</h2>
              <p className="text-xs text-gray-500">เลือกรูปภาพจาก Research Vault</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
          >
            <X size={18} className="text-gray-400" />
          </button>
        </div>

        {/* Search & Breadcrumb */}
        <div className="p-3 border-b border-white/5 bg-white/[0.02] shrink-0">
          <div className="flex items-center gap-3">
            {/* Search */}
            <div className="flex-1 relative">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="ค้นหารูปภาพ..."
                className="w-full bg-black/50 border border-white/10 rounded-lg pl-9 pr-4 py-2 text-sm text-white focus:border-cyan-500 outline-none"
              />
            </div>

            {allowFolderSelect && (
              <button
                onClick={handleSelectFolder}
                className="px-3 py-2 rounded-lg text-xs font-bold bg-white/5 hover:bg-white/10 text-gray-300 transition-colors flex items-center gap-2"
                title="เพิ่มโฟลเดอร์ปัจจุบัน"
              >
                <Folder size={14} />
                Add Folder
              </button>
            )}
            
            {/* Breadcrumb */}
            <div className="flex items-center gap-1 text-xs">
              <button
                onClick={() => navigateTo(-1)}
                className={`px-2 py-1 rounded hover:bg-white/10 ${currentPath.length === 0 ? 'text-cyan-400' : 'text-gray-500'}`}
              >
                Research
              </button>
              {currentPath.map((folder, idx) => (
                <React.Fragment key={folder.id || idx}>
                  <ChevronRight size={12} className="text-gray-700" />
                  <button
                    onClick={() => navigateTo(idx)}
                    className={`px-2 py-1 rounded hover:bg-white/10 ${idx === currentPath.length - 1 ? 'text-cyan-400' : 'text-gray-500'}`}
                  >
                    {folder.name}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </div>
        </div>

        {/* Content Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {loading ? (
            <div className="flex items-center justify-center h-40">
              <div className="animate-spin rounded-full h-8 w-8 border-2 border-cyan-500 border-t-transparent" />
            </div>
          ) : filteredContent.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 text-gray-500">
              <ImageIcon size={32} className="mb-2 opacity-50" />
              <p className="text-sm">ไม่พบรูปภาพ</p>
            </div>
          ) : (
            <div className="grid grid-cols-5 gap-3">
              {/* Folders first */}
              {folderItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => enterFolder(item)}
                  className="aspect-square bg-white/5 border border-white/10 rounded-xl flex flex-col items-center justify-center cursor-pointer hover:bg-white/10 hover:border-cyan-500/50 transition-all group"
                >
                  <Folder 
                    size={32} 
                    className="text-amber-400 mb-2 group-hover:scale-110 transition-transform"
                    style={{ color: item.color || '#eab308' }}
                  />
                  <span className="text-[10px] text-gray-400 text-center px-2 truncate w-full">
                    {item.name}
                  </span>
                </div>
              ))}
              
              {/* Images */}
              {imageItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectImage(item)}
                  className={`aspect-square bg-black/30 border rounded-xl overflow-hidden cursor-pointer transition-all relative group ${
                    selectedItem?.id === item.id 
                      ? 'border-cyan-500 ring-2 ring-cyan-500/50' 
                      : 'border-white/10 hover:border-cyan-500/50'
                  }`}
                >
                  <img
                    src={getImageSrc(item)}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    loading="lazy"
                  />
                  
                  {/* Selected Indicator */}
                  {selectedItem?.id === item.id && (
                    <div className="absolute inset-0 bg-cyan-500/20 flex items-center justify-center">
                      <div className="p-2 bg-cyan-500 rounded-full">
                        <Check size={16} className="text-white" />
                      </div>
                    </div>
                  )}
                  
                  {/* Name Overlay */}
                  <div className="absolute bottom-0 inset-x-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                    <span className="text-[9px] text-white truncate block">
                      {item.name}
                    </span>
                  </div>
                </div>
              ))}
              
              {/* Link Items with Image URLs */}
              {linkImageItems.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleSelectImage(item)}
                  className={`aspect-square bg-black/30 border rounded-xl overflow-hidden cursor-pointer transition-all relative group ${
                    selectedItem?.id === item.id 
                      ? 'border-emerald-500 ring-2 ring-emerald-500/50' 
                      : 'border-white/10 hover:border-emerald-500/50'
                  }`}
                >
                  <img
                    src={item.url}
                    alt={item.title || item.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                    loading="lazy"
                    onError={(e) => { e.target.style.display = 'none'; }}
                  />
                  
                  {/* Link Badge */}
                  <div className="absolute top-2 right-2 p-1 bg-emerald-600/80 rounded backdrop-blur-sm">
                    <ExternalLink size={10} className="text-white" />
                  </div>
                  
                  {/* Selected Indicator */}
                  {selectedItem?.id === item.id && (
                    <div className="absolute inset-0 bg-emerald-500/20 flex items-center justify-center">
                      <div className="p-2 bg-emerald-500 rounded-full">
                        <Check size={16} className="text-white" />
                      </div>
                    </div>
                  )}
                  
                  {/* Name Overlay */}
                  <div className="absolute bottom-0 inset-x-0 p-2 bg-gradient-to-t from-black/80 to-transparent">
                    <span className="text-[9px] text-white truncate block">
                      {item.title || item.url?.split('/').pop()?.split('?')[0] || 'Link'}
                    </span>
                    <span className="text-[8px] text-emerald-400">🔗 {item.siteName || 'Link'}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 flex items-center justify-between shrink-0 bg-white/[0.02]">
          <div className="text-xs text-gray-500">
            {selectedItem ? (
              <span className="text-cyan-400">
                เลือก: {selectedItem.name || selectedItem.title || selectedItem.type}
              </span>
            ) : (
              <span>คลิกเลือกรายการที่ต้องการ</span>
            )}
          </div>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 bg-white/5 hover:bg-white/10 rounded-lg text-sm text-gray-400 transition-colors"
            >
              ยกเลิก
            </button>
            <button
              onClick={handleConfirm}
              disabled={!selectedItem}
              className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${
                selectedItem 
                  ? 'bg-cyan-600 hover:bg-cyan-500 text-white' 
                  : 'bg-gray-800 text-gray-600 cursor-not-allowed'
              }`}
            >
              {allowFolderSelect && selectedItem?.type === 'folder' ? 'เพิ่มโฟลเดอร์' : 'แทรกรูปภาพ'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ResearchBrowserModal;
