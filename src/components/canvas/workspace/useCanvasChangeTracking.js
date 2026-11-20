import { useCallback } from "react";

export const shouldTrackNodeChange = (change) => {
  const type = change?.type;
  if (type === "position") {
    return change?.dragging !== true;
  }
  return (
    type === "dimensions" ||
    type === "remove" ||
    type === "add" ||
    type === "replace" ||
    type === "reset"
  );
};

export const shouldTrackEdgeChange = (change) => {
  const type = change?.type;
  return type === "remove" || type === "add" || type === "replace" || type === "reset";
};

const useCanvasChangeTracking = ({
  setNodes,
  setHasUnsavedChanges,
  isInitialLoadRef,
  onNodesChange,
  onEdgesChange,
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

  const onNodesChangeTracked = useCallback(
    (changes) => {
      // If any nodes are being removed, check if they were parent nodes (e.g. frameNode)
      // and unlink any children referencing them to prevent "Parent node ... not found" in ReactFlow
      const removeChanges = Array.isArray(changes)
        ? changes.filter((c) => c.type === "remove")
        : [];

      if (removeChanges.length > 0) {
        const removedIds = new Set(removeChanges.map((c) => c.id));
        setNodes((currentNodes) => {
          let hasOrphans = false;
          const nextNodes = currentNodes.map((n) => {
            if (n.parentId && removedIds.has(n.parentId)) {
              hasOrphans = true;
              const { parentId, extent, ...rest } = n;
              return rest;
            }
            return n;
          });
          return hasOrphans ? nextNodes : currentNodes;
        });
      }

      if (typeof onNodesChange === "function") {
        onNodesChange(changes);
      }
      if (Array.isArray(changes) && changes.some(shouldTrackNodeChange)) {
        markAsChanged();
      }
    },
    [markAsChanged, onNodesChange, setNodes]
  );

  const onEdgesChangeTracked = useCallback(
    (changes) => {
      if (typeof onEdgesChange === "function") {
        onEdgesChange(changes);
      }
      if (Array.isArray(changes) && changes.some(shouldTrackEdgeChange)) {
        markAsChanged();
      }
    },
    [markAsChanged, onEdgesChange]
  );

  return {
    markAsChanged,
    updateNodeData,
    onNodesChangeTracked,
    onEdgesChangeTracked,
  };
};

export default useCanvasChangeTracking;
