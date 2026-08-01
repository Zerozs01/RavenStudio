import React from 'react';
import { Minus, Square, X } from 'lucide-react';
import { requireIpcRenderer } from '../../utils/electronBridge';

const ipcRenderer = requireIpcRenderer();

/**
 * WindowControlButtons Component
 * High-end executive rounded capsule controls for Minimize, Maximize/Restore, and Close.
 */
const WindowControlButtons = ({ className = '' }) => {
  const handleMinimize = async () => {
    try {
      await ipcRenderer?.invoke('window:minimize');
    } catch (e) {
      console.warn('Minimize invocation fallback:', e);
    }
  };

  const handleMaximize = async () => {
    try {
      await ipcRenderer?.invoke('window:toggle-maximize');
    } catch (e) {
      console.warn('Maximize invocation fallback:', e);
    }
  };

  const handleClose = async () => {
    try {
      await ipcRenderer?.invoke('window:close');
    } catch (e) {
      console.warn('Close invocation fallback:', e);
    }
  };

  return (
    <div
      className={`inline-flex items-center gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 shadow-lg backdrop-blur-md select-none ${className}`}
      style={{ WebkitAppRegion: 'no-drag' }}
    >
      {/* Minimize Button */}
      <button
        onClick={handleMinimize}
        className="w-6 h-6 rounded-xl flex items-center justify-center text-gray-400 hover:text-white bg-white/5 hover:bg-white/15 border border-white/5 hover:border-white/20 transition-all duration-200"
        title="Minimize Window"
        aria-label="Minimize Window"
      >
        <Minus size={12} strokeWidth={2.5} />
      </button>

      {/* Maximize / Restore Button */}
      <button
        onClick={handleMaximize}
        className="w-6 h-6 rounded-xl flex items-center justify-center text-gray-400 hover:text-white bg-white/5 hover:bg-white/15 border border-white/5 hover:border-white/20 transition-all duration-200"
        title="Maximize / Restore Window"
        aria-label="Maximize Window"
      >
        <Square size={10} strokeWidth={2.5} />
      </button>

      {/* Close Button */}
      <button
        onClick={handleClose}
        className="w-6 h-6 rounded-xl flex items-center justify-center text-rose-300 hover:text-white bg-rose-500/15 hover:bg-rose-600 border border-rose-500/30 hover:border-rose-500 transition-all duration-200 shadow-sm"
        title="Close Window"
        aria-label="Close Window"
      >
        <X size={12} strokeWidth={2.5} />
      </button>
    </div>
  );
};

export default WindowControlButtons;
