/**
 * useKeyboardShortcuts.js
 * Centralized keyboard shortcut handler
 * 
 * Supports configurable shortcuts with conditions
 */

import { useEffect, useCallback } from 'react';

/**
 * Keyboard shortcut configuration
 * @typedef {Object} ShortcutConfig
 * @property {string} key - Key to listen for (e.g., 's', 'Delete', 'F2')
 * @property {boolean} [ctrl] - Require Ctrl/Cmd key
 * @property {boolean} [shift] - Require Shift key
 * @property {boolean} [alt] - Require Alt key
 * @property {Function} handler - Handler function (receives event)
 * @property {Function} [condition] - Optional condition function, returns boolean
 * @property {boolean} [preventDefault] - Whether to prevent default (default: true)
 */

/**
 * Hook to handle keyboard shortcuts
 * @param {ShortcutConfig[]} shortcuts - Array of shortcut configurations
 * @param {any[]} deps - Dependencies array for useEffect
 */
export const useKeyboardShortcuts = (shortcuts, deps = []) => {
  const handleKeyDown = useCallback((e) => {
    for (const shortcut of shortcuts) {
      // Check key match (case insensitive)
      const keyMatch = e.key.toLowerCase() === shortcut.key.toLowerCase() ||
                       e.key === shortcut.key;
      
      if (!keyMatch) continue;
      
      // Check modifier keys
      const ctrlMatch = shortcut.ctrl ? (e.ctrlKey || e.metaKey) : !shortcut.ctrl;
      const shiftMatch = shortcut.shift ? e.shiftKey : !shortcut.shift || !e.shiftKey;
      const altMatch = shortcut.alt ? e.altKey : !shortcut.alt || !e.altKey;
      
      // Strict modifier check - if ctrl is required but we also have shift, still okay
      // But if ctrl is NOT required, we should not trigger on ctrl+key
      const modifiersOk = (
        (shortcut.ctrl === true ? (e.ctrlKey || e.metaKey) : !e.ctrlKey && !e.metaKey || shortcut.ctrl === false) &&
        (shortcut.shift === true ? e.shiftKey : true) &&
        (shortcut.alt === true ? e.altKey : true)
      );
      
      // Simplified check
      const isMatch = keyMatch &&
        (shortcut.ctrl ? (e.ctrlKey || e.metaKey) : true) &&
        (shortcut.shift ? e.shiftKey : true) &&
        (shortcut.alt ? e.altKey : true);
      
      if (!isMatch) continue;
      
      // Check condition if provided
      if (shortcut.condition && !shortcut.condition(e)) continue;
      
      // Prevent default unless explicitly set to false
      if (shortcut.preventDefault !== false) {
        e.preventDefault();
      }
      
      // Execute handler
      shortcut.handler(e);
      break; // Only handle first matching shortcut
    }
  }, [shortcuts, ...deps]);

  useEffect(() => {
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
};

/**
 * Pre-defined common shortcuts factory
 */
export const createCommonShortcuts = {
  /**
   * Create Ctrl+S save shortcut
   * @param {Function} onSave - Save handler
   * @param {Function} [condition] - Optional condition
   */
  save: (onSave, condition) => ({
    key: 's',
    ctrl: true,
    handler: onSave,
    condition
  }),
  
  /**
   * Create Delete key shortcut
   * @param {Function} onDelete - Delete handler
   * @param {Function} [condition] - Optional condition
   */
  delete: (onDelete, condition) => ({
    key: 'Delete',
    handler: onDelete,
    condition
  }),
  
  /**
   * Create Shift+Delete permanent delete shortcut
   * @param {Function} onPermDelete - Permanent delete handler
   * @param {Function} [condition] - Optional condition
   */
  permanentDelete: (onPermDelete, condition) => ({
    key: 'Delete',
    shift: true,
    handler: onPermDelete,
    condition
  }),
  
  /**
   * Create F2 rename shortcut
   * @param {Function} onRename - Rename handler
   * @param {Function} [condition] - Optional condition
   */
  rename: (onRename, condition) => ({
    key: 'F2',
    handler: onRename,
    condition
  }),
  
  /**
   * Create Ctrl+A select all shortcut
   * @param {Function} onSelectAll - Select all handler
   * @param {Function} [condition] - Optional condition
   */
  selectAll: (onSelectAll, condition) => ({
    key: 'a',
    ctrl: true,
    handler: onSelectAll,
    condition
  }),
  
  /**
   * Create Ctrl+X cut shortcut
   * @param {Function} onCut - Cut handler
   * @param {Function} [condition] - Optional condition
   */
  cut: (onCut, condition) => ({
    key: 'x',
    ctrl: true,
    handler: onCut,
    condition
  }),
  
  /**
   * Create Ctrl+V paste shortcut
   * @param {Function} onPaste - Paste handler
   * @param {Function} [condition] - Optional condition
   */
  paste: (onPaste, condition) => ({
    key: 'v',
    ctrl: true,
    handler: onPaste,
    condition
  }),
  
  /**
   * Create Ctrl+C copy shortcut
   * @param {Function} onCopy - Copy handler
   * @param {Function} [condition] - Optional condition
   */
  copy: (onCopy, condition) => ({
    key: 'c',
    ctrl: true,
    handler: onCopy,
    condition
  }),
  
  /**
   * Create Ctrl+Z undo shortcut
   * @param {Function} onUndo - Undo handler
   * @param {Function} [condition] - Optional condition
   */
  undo: (onUndo, condition) => ({
    key: 'z',
    ctrl: true,
    handler: onUndo,
    condition
  }),
  
  /**
   * Create Ctrl+Y or Ctrl+Shift+Z redo shortcut
   * @param {Function} onRedo - Redo handler
   * @param {Function} [condition] - Optional condition
   */
  redo: (onRedo, condition) => ({
    key: 'y',
    ctrl: true,
    handler: onRedo,
    condition
  }),
  
  /**
   * Create Escape shortcut
   * @param {Function} onEscape - Escape handler
   * @param {Function} [condition] - Optional condition
   */
  escape: (onEscape, condition) => ({
    key: 'Escape',
    handler: onEscape,
    condition,
    preventDefault: false // Don't prevent default for Escape
  })
};

export default useKeyboardShortcuts;
