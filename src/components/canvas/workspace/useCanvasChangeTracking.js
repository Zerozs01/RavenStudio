import { useCallback } from "react";

const useCanvasChangeTracking = ({
  setNodes,
  setHasUnsavedChanges,
  isInitialLoadRef,
}) => {
  const markAsChanged = useCallback(() => {
    if (!isInitialLoadRef.current) {
      setHasUnsavedChanges(true);
    }
  }, [isInitialLoadRef, setHasUnsavedChanges]);

  const updateNodeData = useCallback(
    (nodeId, newData) => {
      setNodes((currentNodes) =>
        currentNodes.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, ...newData } } : node
        )
      );
      markAsChanged();
    },
    [setNodes, markAsChanged]
  );

  return {
    markAsChanged,
    updateNodeData,
  };
};

export default useCanvasChangeTracking;

