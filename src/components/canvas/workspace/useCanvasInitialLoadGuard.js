import { useEffect, useRef } from "react";

const useCanvasInitialLoadGuard = ({ delayMs = 1000 } = {}) => {
  const isInitialLoadRef = useRef(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      isInitialLoadRef.current = false;
    }, delayMs);

    return () => clearTimeout(timer);
  }, [delayMs]);

  return isInitialLoadRef;
};

export default useCanvasInitialLoadGuard;
