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
    <div className="flex items-center gap-1.5 mb-6 bg-[#0a0c12] p-1.5 rounded-2xl border border-[#1e2334] w-fit mx-auto shadow-inner">
      {tabs.map((tab) => {
        const isActive = activeTab === tab.key;
        const isRed = tab.color === 'red';

        let activeStyle = '';
        if (isActive) {
          activeStyle = isRed 
            ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-600/30 border border-red-400/30' 
            : 'bg-gradient-to-r from-indigo-600 via-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-600/30 border border-indigo-400/30';
        } else {
          activeStyle = isRed 
            ? 'text-red-400/70 hover:text-red-300 hover:bg-red-950/20' 
            : 'text-gray-400 hover:text-gray-200 hover:bg-white/5';
        }

        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onTabChange(tab.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${activeStyle}`}
          >
            {tab.icon} <span>{tab.label}</span>
          </button>
        );
      })}
    </div>
  );
};

export default ProfileTabHeader;
