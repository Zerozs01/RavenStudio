/**
 * TagCard — Individual tag card with drag-and-drop support
 * 
 * Extracted from TagsPage.jsx (Phase D7) to reduce the main component.
 * 
 * @format
 */

import React from 'react';
import { canDropTag } from '../../app-modal-system/tagModalUtils';

/**
 * @param {object} props
 * @param {object} props.tag
 * @param {object[]} props.childTags — direct children of this tag
 * @param {object[]} props.tagPath — current breadcrumb path
 * @param {object} props.settings
 * @param {object[]} props.dbTags — all tags
 * @param {Function} props.setDbTags
 * @param {Function} props.setTagPath
 * @param {Function} props.saveToVault
 * @param {Function} props.loadVault
 * @param {Function} props.setModals
 * @param {Function} props.showContextMenu
 */
const TagCard = ({
  tag,
  childTags,
  tagPath,
  settings,
  dbTags,
  setDbTags,
  setTagPath,
  saveToVault,
  loadVault,
  setModals,
  showContextMenu,
}) => {
  const childCount = childTags.length;

  const handleDrop = async (e) => {
    e.preventDefault();
    e.currentTarget.classList.remove('border-purple-500', 'bg-purple-900/20');
    const draggedId = e.dataTransfer.getData('application/raven-tag');
    
    if (!canDropTag(draggedId, tag.id, dbTags)) return;
    
    const newTags = [...dbTags];
    const idx = newTags.findIndex(t => t.id === draggedId);
    if (idx !== -1) {
      newTags[idx] = { ...newTags[idx], parentId: tag.id, updatedAt: new Date().toISOString() };
      await saveToVault('tags', newTags[idx]);
      setDbTags(newTags);
      loadVault();
    }
  };

  return (
    <div 
      draggable
      onDragStart={(e) => {
        e.dataTransfer.setData('application/raven-tag', tag.id);
        e.dataTransfer.effectAllowed = 'move';
      }}
      onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('border-purple-500', 'bg-purple-900/20'); }}
      onDragLeave={(e) => { e.currentTarget.classList.remove('border-purple-500', 'bg-purple-900/20'); }}
      onDrop={handleDrop}
      onClick={() => {
        if (settings.singleClickNav) {
          setTagPath([...tagPath, { id: tag.id, title: tag.title }]);
        }
      }}
      onDoubleClick={() => {
        if (!settings.singleClickNav) {
          setTagPath([...tagPath, { id: tag.id, title: tag.title }]);
        }
      }}
      onContextMenu={(e) => {
        e.preventDefault();
        e.stopPropagation();
        showContextMenu(e.clientX, e.clientY, { ...tag, _type: 'tag' });
      }}
      className="p-4 bg-[#0d0d0d] border border-[#1a1a1a] rounded-2xl cursor-pointer transition-all hover:border-purple-500/50"
      style={{ borderLeftColor: tag.color || '#3b3b3b', borderLeftWidth: '4px' }}
    >
      <div className="flex items-center gap-3 mb-3">
        <div 
          className="w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-black"
          style={{ backgroundColor: tag.color || '#6366f1' }}
        >
          #
        </div>
        <h4 className="text-sm font-black text-white truncate">{tag.title}</h4>
      </div>
      
      {/* Child Tags Preview */}
      <div className="space-y-1">
        {childTags.slice(0, 4).map(child => (
          <div key={child.id} className="flex items-center gap-2 px-2 py-1 bg-[#111] rounded text-xs text-gray-400 hover:bg-white/5 transition-colors">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: child.color || '#6366f1' }}></span>
            {child.title}
          </div>
        ))}
        {childCount > 4 && (
          <div className="text-[10px] text-gray-600 px-2">+{childCount - 4} more</div>
        )}
      </div>
      
      {/* Add New Tag Button */}
      <button 
        onClick={(e) => {
          e.stopPropagation();
          setModals({ active: 'newTag', data: { parentId: tag.id } });
        }}
        className="w-full mt-3 py-1.5 text-[10px] text-gray-600 hover:text-white hover:bg-white/5 rounded transition-colors"
      >
        + New Tag
      </button>
    </div>
  );
};

export default TagCard;
