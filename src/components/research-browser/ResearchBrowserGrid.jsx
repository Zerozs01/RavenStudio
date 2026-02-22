/**
 * ResearchBrowserGrid — Image/folder/link grid for research browser
 * 
 * Extracted from ResearchBrowserModal.jsx (Phase D4)
 * Renders: folders, local images, and link items with selection state.
 * 
 * @format
 */

import React from 'react';
import { Image as ImageIcon, Folder, Check, ExternalLink } from 'lucide-react';
import { isImageFile, isLinkWithImageUrl, getImageSrc } from './researchBrowserUtils';

const ResearchBrowserGrid = ({
  filteredContent,
  selectedItem,
  loading,
  onEnterFolder,
  onSelectImage,
}) => {
  const imageItems = filteredContent.filter(item => item.type !== 'folder' && isImageFile(item));
  const linkImageItems = filteredContent.filter(item => isLinkWithImageUrl(item));
  const folderItems = filteredContent.filter(item => item.type === 'folder');

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-cyan-500 border-t-transparent" />
      </div>
    );
  }

  if (filteredContent.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-40 text-gray-500">
        <ImageIcon size={32} className="mb-2 opacity-50" />
        <p className="text-sm">ไม่พบรูปภาพ</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-5 gap-3">
      {/* Folders first */}
      {folderItems.map((item) => (
        <div
          key={item.id}
          onClick={() => onEnterFolder(item)}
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
          onClick={() => onSelectImage(item)}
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
          onClick={() => onSelectImage(item)}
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
  );
};

export default ResearchBrowserGrid;
