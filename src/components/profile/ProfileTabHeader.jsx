/**
 * ProfileTabHeader — Reusable tab header for profile modals
 * 
 * Shared between CharacterProfileModal and PlaceProfileModal.
 * 
 * @format
 */

import React from 'react';

/**
 * @param {object} props
 * @param {Array<{key: string, label: string, icon: React.ReactNode, color?: string}>} props.tabs
 * @param {string} props.activeTab
 * @param {(tab: string) => void} props.onTabChange
 */
const ProfileTabHeader = ({ tabs, activeTab, onTabChange }) => {
  return (
    <div className="flex items-center gap-1 mb-6 bg-black/40 p-1 rounded-2xl border border-white/5 w-fit mx-auto">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const color = tab.color || 'indigo';
        const activeClass = isActive
          ? `bg-${color}-600 text-white shadow-lg shadow-${color}-500/30`
          : 'text-gray-500 hover:text-white';

        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            className={`px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all flex items-center gap-2 ${activeClass}`}
          >
            {tab.icon} {tab.label}
          </button>
        );
      })}
    </div>
  );
};

export default ProfileTabHeader;
