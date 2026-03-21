/**
 * TrashItemSection — Reusable section for trashed items (Ideas, Tags, simple items)
 * 
 * Extracted from TrashPage.jsx (Phase D6) to eliminate repeated section pattern.
 * 
 * @format
 */

import React from 'react';
import { Trash2, RefreshCw } from 'lucide-react';
import { requireIpcRenderer } from '../../../utils/electronBridge';
import { confirmTrashAction } from './trashDeleteActions';

const ipcRenderer = requireIpcRenderer();

/**
 * @param {object} props
 * @param {React.ReactNode} props.icon — section icon
 * @param {string} props.label — section label
 * @param {object[]} props.items — array of trashed items
 * @param {string} props.category — vault category ('ideas', 'tags', etc.)
 * @param {(item: object) => React.ReactNode} props.renderItemInfo — render item-specific info
 * @param {Function} props.saveVaultItem
 * @param {Function} props.deleteVaultItem
 * @param {Function} props.loadVault
 */
const TrashItemSection = ({
  icon,
  label,
  items,
  category,
  renderItemInfo,
  saveVaultItem,
  deleteVaultItem,
  loadVault,
}) => {
  const trashedItems = items.filter(i => i.isTrashed);
  if (trashedItems.length === 0) return null;

  return (
    <div className="bg-[#0d0d0d] border border-indigo-500/10 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-[#1a1a1a] flex items-center gap-3">
        {icon}
        <span className="text-xs font-black text-indigo-200 uppercase tracking-widest">
          {label} ({trashedItems.length})
        </span>
      </div>
      <div className="divide-y divide-[#1a1a1a]">
        {trashedItems.map((item, itemIdx) => (
          <div
            key={item.id || `${category}-${item.title || item.name || "item"}-${itemIdx}`}
            className="px-6 py-4 flex items-center justify-between hover:bg-indigo-500/5 transition-colors"
          >
            <div className="flex items-center gap-3">
              {renderItemInfo(item)}
            </div>
            <div className="flex gap-2">
              <button 
                onClick={async () => {
                  const restored = { ...item, isTrashed: false, trashedAt: null };
                  await saveVaultItem(category, item.id, restored);
                  loadVault();
                }}
                className="px-3 py-1.5 bg-indigo-950/30 hover:bg-indigo-600 text-indigo-300 hover:text-white text-[9px] font-bold rounded-lg border border-indigo-800/30 transition-all"
              >
                Restore
              </button>
              <button 
                onClick={async () => {
                  await confirmTrashAction({
                    ipcRenderer,
                    message: `Permanently delete this ${category.slice(0, -1)}?`,
                    focusAfterConfirm: true,
                    onConfirm: async () => {
                      await deleteVaultItem(category, item.id);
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
  );
};

export default TrashItemSection;
