/**
 * ResearchBrowserModal - Browse and insert images from Research Vault
 * Supports both local images (vault://) and Link items with image URLs
 * 
 * v11.x Phase D4: Decomposed into focused modules.
 * - research-browser/researchBrowserUtils.js — file checks, navigation, search
 * - research-browser/ResearchBrowserGrid.jsx — folder/image/link grid
 * 
 * Triggered by:
 * - Slash command /image
 * - Custom event 'raven:open-research-browser'
 * 
 * @format
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { X, Search, Image as ImageIcon, Folder, ChevronRight } from 'lucide-react';
import { requireIpcRenderer } from '../utils/electronBridge';
import {
  getCurrentContent,
  filterContent,
  flattenFiles,
  getImageSrc,
} from './research-browser/researchBrowserUtils';
import ResearchBrowserGrid from './research-browser/ResearchBrowserGrid';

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

  // Derived content
  const currentContent = useMemo(
    () => getCurrentContent(files, currentPath),
    [files, currentPath]
  );
  const filteredContent = useMemo(
    () => filterContent(currentContent, searchQuery),
    [currentContent, searchQuery]
  );

  // Navigation
  const enterFolder = (folder) => {
    setCurrentPath([...currentPath, folder]);
    setSelectedItem(null);
  };

  const navigateTo = (index) => {
    if (index === -1) {
      setCurrentPath([]);
    } else {
      setCurrentPath(currentPath.slice(0, index + 1));
    }
    setSelectedItem(null);
  };

  // Selection
  const handleSelectImage = (item) => {
    if (item.type !== 'folder') {
      setSelectedItem(item);
    }
  };

  const handleSelectFolder = () => {
    const name = currentPath.length > 0 ? currentPath[currentPath.length - 1].name : 'Research';
    const items = currentContent;
    setSelectedItem({ type: 'folder', name, items });
  };

  // Confirm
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

  if (!isOpen) return null;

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
          <ResearchBrowserGrid
            filteredContent={filteredContent}
            selectedItem={selectedItem}
            loading={loading}
            onEnterFolder={enterFolder}
            onSelectImage={handleSelectImage}
          />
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
