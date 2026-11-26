import { useCallback } from "react";
import { syncNodesVisibility } from "./canvasSerialization";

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
      setNodes((currentNodes) => {
        const updated = currentNodes.map((node) =>
          node.id === nodeId ? { ...node, data: { ...node.data, ...newData } } : node
        );
        return "collapsed" in (newData || {}) ? syncNodesVisibility(updated) : updated;
      });
      markAsChanged();
    },
    [setNodes, markAsChanged]
  );

  const onNodesChangeTracked = useCallback(
    (changes) => {
      // Fast-path active drag frames (position + dragging:true only) to avoid extra scans/allocations at 100Hz+
      const isArrayChanges = Array.isArray(changes);
      const isDragOnlyBatch =
        isArrayChanges &&
        changes.length > 0 &&
        changes.every((c) => c?.type === "position" && c?.dragging === true);

      if (isDragOnlyBatch) {
        if (typeof onNodesChange === "function") {
          onNodesChange(changes);
        }
        return;
      }

      // If any nodes are being removed, check if they were parent nodes (e.g. frameNode)
      // and unlink any children referencing them to prevent "Parent node ... not found" in ReactFlow
      const removeChanges = isArrayChanges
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

      // Whenever a group node is deselected on the canvas, lock its drag/select flags again
      const hasDeselect =
        isArrayChanges &&
        changes.some((c) => (c.type === "select" && !c.selected) || c.type === "reset");
      if (hasDeselect) {
        setNodes((currentNodes) => {
          let changed = false;
          const nextNodes = currentNodes.map((n) => {
            if (
              n.type === "frameNode" &&
              n.data?.isGroup &&
              !n.selected &&
              (n.draggable !== false || n.selectable !== false)
            ) {
              changed = true;
              return { ...n, draggable: false, selectable: false };
            }
            return n;
          });
          return changed ? nextNodes : currentNodes;
        });
      }

      if (isArrayChanges && changes.some(shouldTrackNodeChange)) {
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
