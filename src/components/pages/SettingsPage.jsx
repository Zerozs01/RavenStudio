/**
 * Settings Page Component
 * 
 * v11.x Phase D1: Decomposed into focused section components.
 * - StorageEngineSection: SQLite toggles, migration, preflight
 * - SettingsToggle: Reusable toggle switch
 * 
 * @format
 */

import React from 'react';
import { Settings, ExternalLink } from 'lucide-react';
import { useSettingsStore } from '../../stores';
import { requireIpcRenderer } from '../../utils/electronBridge';
import SettingsToggle from './settings/SettingsToggle';
import StorageEngineSection from './settings/StorageEngineSection';

const ipcRenderer = requireIpcRenderer();

const SettingsPage = () => {
  const { 
    screenshotProtection, 
    singleClickNav, 
    setScreenshotProtection, 
    setSingleClickNav,
  } = useSettingsStore();

  const handleToggleScreenshotProtection = async () => {
    const newVal = !screenshotProtection;
    setScreenshotProtection(newVal);
    await ipcRenderer.invoke('toggle-content-protection', newVal);
  };

  const handleOpenVaultFolder = async () => {
    await ipcRenderer.invoke('vault:open-folder');
  };

  return (
    <div className="flex-1 p-8 pr-36 overflow-y-auto">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-3 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-gray-700 to-gray-800 flex items-center justify-center">
            <Settings size={24} className="text-gray-300" />
          </div>
          <div>
            <h1 className="text-2xl font-black text-white">Settings</h1>
            <p className="text-sm text-gray-500">Configure your workspace</p>
          </div>
        </div>

        {/* Security Section */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4">Security</h4>

        <SettingsToggle
          label="Screenshot Protection"
          description="Block screenshots and screen recording"
          value={screenshotProtection}
          onChange={handleToggleScreenshotProtection}
          warning={screenshotProtection && (
            <p className="text-[10px] text-amber-500 mt-2 font-mono">
              ⚠️ Turn OFF for development/debugging
            </p>
          )}
        />

        {/* Navigation Section */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 mt-8">Navigation</h4>

        <SettingsToggle
          label="Single Click Navigation"
          description="Open folders and tags with a single click instead of double click"
          value={singleClickNav}
          onChange={() => setSingleClickNav(!singleClickNav)}
        />

        {/* Library Locations Section */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 mt-8">Library Locations</h4>

        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6 group hover:border-indigo-500/30 transition-colors">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-white mb-1">Vault Location</h3>
              <p className="text-sm text-gray-500 font-mono">Documents/RavenVault</p>
            </div>
            <button 
              onClick={handleOpenVaultFolder}
              className="px-4 py-2 bg-[#1a1a1a] hover:bg-indigo-600 text-gray-400 hover:text-white text-sm font-bold rounded-lg transition-all flex items-center gap-2"
            >
              <ExternalLink size={14}/> Open
            </button>
          </div>
        </div>

        {/* Storage Engine Section (Phase 11 — Extracted to separate component) */}
        <StorageEngineSection />

        {/* About Section */}
        <h4 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-4 mt-8">About</h4>

        <div className="bg-[#0d0d0d] border border-white/5 rounded-2xl p-6 mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 flex items-center justify-center text-2xl">
              🪽
            </div>
            <div>
              <h3 className="text-xl font-black text-white">RavenStudio</h3>
              <p className="text-sm text-gray-500">Version 11.0.0</p>
              <p className="text-xs text-gray-600 mt-1">Local-First Novel Writing Studio</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
