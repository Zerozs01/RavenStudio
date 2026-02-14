/**
 * useModifierKeys.js
 * Track Ctrl/Shift/Alt key states globally
 * 
 * Useful for drag-and-drop modifiers and other multi-key combinations
 */

import { useEffect, useRef } from 'react';

/**
 * Hook to track modifier key states
 * @returns {Object} Refs for isCtrlPressed, isShiftPressed, isAltPressed
 */
export const useModifierKeys = () => {
  const isCtrlPressedRef = useRef(false);
  const isShiftPressedRef = useRef(false);
  const isAltPressedRef = useRef(false);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Control') isCtrlPressedRef.current = true;
      if (e.key === 'Shift') isShiftPressedRef.current = true;
      if (e.key === 'Alt') isAltPressedRef.current = true;
    };
    
    const handleKeyUp = (e) => {
      if (e.key === 'Control') isCtrlPressedRef.current = false;
      if (e.key === 'Shift') isShiftPressedRef.current = false;
      if (e.key === 'Alt') isAltPressedRef.current = false;
    };
    
    // Reset all on blur (window loses focus)
    const handleBlur = () => {
      isCtrlPressedRef.current = false;
      isShiftPressedRef.current = false;
      isAltPressedRef.current = false;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  return {
    isCtrlPressedRef,
    isShiftPressedRef,
    isAltPressedRef
  };
};

export default useModifierKeys;
