/**
 * Pure layer-ordering & reparenting engine for Figma-style drag-to-reorder in SidebarLayersPanel.
 *
 * Visual order in the Layers panel is TOP = highest zIndex (frontmost on Canvas),
 * BOTTOM = lowest zIndex (backmost on Canvas).
 * Preserves ReactFlow's parent-before-child array ordering invariant.
 */

const getAbsolutePosition = (node, nodeMap) => {
  let x = node?.position?.x || 0;
  let y = node?.position?.y || 0;
  let current = node;
  const visited = new Set([node?.id]);
  while (
    current?.parentId &&
    nodeMap.has(current.parentId) &&
    !visited.has(current.parentId)
  ) {
    visited.add(current.parentId);
    current = nodeMap.get(current.parentId);
    x += current?.position?.x || 0;
    y += current?.position?.y || 0;
  }
  return { x, y };
};

const isDescendant = (candidateId, ancestorId, nodeMap) => {
  let current = nodeMap.get(candidateId);
  const visited = new Set();
  while (current?.parentId && !visited.has(current.parentId)) {
    if (current.parentId === ancestorId) return true;
    visited.add(current.parentId);
    current = nodeMap.get(current.parentId);
  }
  return false;
};

const compareByLayerVisualOrder = (a, b) => {
  const zDiff = (b.zIndex ?? 1) - (a.zIndex ?? 1);
  if (zDiff !== 0) return zDiff;
  return 0;
};

/**
 * Reorders `sourceId` relative to `targetId` with dropPosition:
 * - 'before': visually above target (higher zIndex, same parent as target)
 * - 'after':  visually below target (lower zIndex, same parent as target)
 * - 'inside': reparented into target (when target is a frameNode), placed on top of its children
 */
export const reorderCanvasLayers = (
  nodes = [],
  sourceId,
  targetId,
  dropPosition = "before"
) => {
  if (!Array.isArray(nodes) || !sourceId || !targetId || sourceId === targetId) {
    return nodes;
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const sourceNode = nodeMap.get(sourceId);
  const targetNode = nodeMap.get(targetId);
  if (!sourceNode || !targetNode) return nodes;

  // Prevent cycles (dropping a parent frame onto/inside its own descendant)
  if (isDescendant(targetId, sourceId, nodeMap)) {
    return nodes;
  }

  const isContainerTarget =
    targetNode.type === "frameNode" || targetNode.type === "timelineNode";
  const nextParentId =
    dropPosition === "inside" && isContainerTarget
      ? targetNode.id
      : targetNode.parentId || null;

  // Guard: don't allow nesting a frame inside itself
  if (nextParentId === sourceId) return nodes;

  // Convert coordinates cleanly if parent changed
  const prevParentId = sourceNode.parentId || null;
  let updatedSource = sourceNode;
  if (prevParentId !== nextParentId) {
    const absPos = getAbsolutePosition(sourceNode, nodeMap);
    if (nextParentId) {
      const nextParent = nodeMap.get(nextParentId);
      const parentAbs = nextParent ? getAbsolutePosition(nextParent, nodeMap) : { x: 0, y: 0 };
      updatedSource = {
        ...sourceNode,
        parentId: nextParentId,
        position: {
          x: Math.round(absPos.x - parentAbs.x),
          y: Math.round(absPos.y - parentAbs.y),
        },
      };
    } else {
      const { parentId: _removedParent, extent: _removedExtent, ...rest } = sourceNode;
      updatedSource = {
        ...rest,
        position: {
          x: Math.round(absPos.x),
          y: Math.round(absPos.y),
        },
      };
    }
  }

  // Build parent -> sorted visual children buckets (top-to-bottom = zIndex desc)
  const workingNodes = nodes.map((n) => (n.id === sourceId ? updatedSource : n));
  const childrenByParent = new Map();
  const getBucket = (pid) => {
    const key = pid || "__root__";
    let list = childrenByParent.get(key);
    if (!list) {
      list = [];
      childrenByParent.set(key, list);
    }
    return list;
  };

  workingNodes.forEach((n) => {
    const pid = n.parentId && nodeMap.has(n.parentId) ? n.parentId : null;
    getBucket(pid).push(n);
  });

  childrenByParent.forEach((list) => list.sort(compareByLayerVisualOrder));

  // Reposition source inside its destination bucket
  const destBucket = getBucket(nextParentId);
  const existingIdx = destBucket.findIndex((n) => n.id === sourceId);
  if (existingIdx !== -1) {
    destBucket.splice(existingIdx, 1);
  }

  if (dropPosition === "inside" && isContainerTarget) {
    // Place on top (index 0) inside the target frame
    destBucket.unshift(updatedSource);
  } else {
    const targetIdx = destBucket.findIndex((n) => n.id === targetId);
    if (targetIdx === -1) {
      destBucket.unshift(updatedSource);
    } else {
      const insertIdx = dropPosition === "after" ? targetIdx + 1 : targetIdx;
      destBucket.splice(insertIdx, 0, updatedSource);
    }
  }

  // Assign deterministic zIndex values from bottom-to-top so stacking strictly matches visual order
  // and every child always sits above its parent frame.
  const zIndexById = new Map();
  const topologicalOrder = [];
  let zCursor = 1;

  const visitBottomUp = (parentKey) => {
    const bucket = childrenByParent.get(parentKey) || [];
    // Bottom-most visual item is at the end of bucket -> gets lowest zIndex
    for (let i = bucket.length - 1; i >= 0; i -= 1) {
      const item = bucket[i];
      const itemZ = zCursor;
      zCursor += 1;
      zIndexById.set(item.id, itemZ);
      // Visit descendants right after parent so children always get zIndex > parent.zIndex
      visitBottomUp(item.id);
    }
  };
  visitBottomUp("__root__");

  // Build topological array (parents strictly before children for ReactFlow stability)
  const visited = new Set();
  const emitTopDown = (parentKey) => {
    const bucket = childrenByParent.get(parentKey) || [];
    for (let i = 0; i < bucket.length; i += 1) {
      const item = bucket[i];
      if (visited.has(item.id)) continue;
      visited.add(item.id);
      const nextZ = zIndexById.get(item.id) ?? 1;
      topologicalOrder.push(item.zIndex === nextZ ? item : { ...item, zIndex: nextZ });
      emitTopDown(item.id);
    }
  };
  emitTopDown("__root__");

  // Safety fallback for any disconnected nodes
  workingNodes.forEach((item) => {
    if (!visited.has(item.id)) {
      topologicalOrder.push(item);
    }
  });

  return topologicalOrder;
};

const getNodeDimensions = (node) => {
  const defaultW =
    node?.type === "frameNode"
      ? 680
      : node?.type === "timelineNode"
      ? 860
      : node?.type === "metricsRibbonNode"
      ? 620
      : node?.type === "sceneNode"
      ? 220
      : node?.type === "characterNode" || node?.type === "placeNode"
      ? 160
      : 180;
  const defaultH =
    node?.type === "frameNode"
      ? 440
      : node?.type === "timelineNode"
      ? 340
      : node?.type === "metricsRibbonNode"
      ? 280
      : node?.type === "sceneNode"
      ? 190
      : node?.type === "characterNode"
      ? 180
      : node?.type === "placeNode"
      ? 170
      : 120;
  return {
    width: Number(node?.width ?? node?.style?.width ?? node?.data?.width) || defaultW,
    height: Number(node?.height ?? node?.style?.height ?? node?.data?.height) || defaultH,
  };
};

/**
 * Finds the topmost eligible Frame (non-group, visible, expanded) whose bounding box
 * contains the center of `draggedNode` in absolute canvas coordinates.
 */
export const findDropTargetFrame = (
  nodes = [],
  draggedNode,
  nodeMapOverride = null,
  excludedIds = null
) => {
  if (!draggedNode) {
    return null;
  }

  const nodeMap = nodeMapOverride || new Map(nodes.map((n) => [n.id, n]));
  const currentDragged = nodeMap.get(draggedNode.id) || draggedNode;
  const draggedAbs = getAbsolutePosition(currentDragged, nodeMap);
  const draggedDims = getNodeDimensions(currentDragged);
  const draggedArea = draggedDims.width * draggedDims.height;
  const cx = draggedAbs.x + draggedDims.width / 2;
  const cy = draggedAbs.y + draggedDims.height / 2;

  let bestFrame = null;
  let bestZ = -Infinity;
  let bestArea = Infinity;

  for (let i = 0; i < nodes.length; i += 1) {
    const candidate = nodeMap.get(nodes[i].id) || nodes[i];
    const isEligibleContainer =
      candidate?.type === "frameNode" ||
      (candidate?.type === "timelineNode" && currentDragged.type === "sceneNode");
    if (
      !candidate ||
      !isEligibleContainer ||
      candidate.data?.isGroup ||
      candidate.visible === false ||
      candidate.data?.collapsed ||
      candidate.id === currentDragged.id ||
      excludedIds?.has(candidate.id) ||
      isDescendant(candidate.id, currentDragged.id, nodeMap)
    ) {
      continue;
    }

    const frameDims = getNodeDimensions(candidate);
    const frameArea = frameDims.width * frameDims.height;
    if (currentDragged.type === "frameNode" && !currentDragged.data?.isGroup && draggedArea >= frameArea) {
      continue;
    }

    const frameAbs = getAbsolutePosition(candidate, nodeMap);
    const inside =
      cx >= frameAbs.x &&
      cx <= frameAbs.x + frameDims.width &&
      cy >= frameAbs.y &&
      cy <= frameAbs.y + frameDims.height;

    if (!inside) continue;

    const candidateZ = candidate.zIndex ?? 0;
    if (candidateZ > bestZ || (candidateZ === bestZ && frameArea <= bestArea)) {
      bestFrame = candidate;
      bestZ = candidateZ;
      bestArea = frameArea;
    }
  }

  return bestFrame;
};

/**
 * Auto-parents dragged elements dropped inside a Frame and auto-unparents elements
 * dragged outside their parent Frame, preserving ReactFlow parent-before-child ordering.
 */
export const resolveFrameAutoReparent = (nodes = [], draggedNodes = []) => {
  if (!Array.isArray(nodes) || nodes.length === 0 || !Array.isArray(draggedNodes) || draggedNodes.length === 0) {
    return nodes;
  }

  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const draggedIdSet = new Set();
  for (let i = 0; i < draggedNodes.length; i += 1) {
    const d = draggedNodes[i];
    if (!d?.id) continue;
    draggedIdSet.add(d.id);
    const existing = nodeMap.get(d.id);
    if (existing) {
      nodeMap.set(d.id, {
        ...existing,
        position: d.position ?? existing.position,
        width: d.width ?? existing.width,
        height: d.height ?? existing.height,
      });
    }
  }

  const updatesById = new Map();

  for (let i = 0; i < draggedNodes.length; i += 1) {
    const rawDragged = draggedNodes[i];
    const dragged = nodeMap.get(rawDragged?.id);
    if (!dragged) continue;
    if (dragged.parentId && draggedIdSet.has(dragged.parentId)) continue;

    const prevParentId = dragged.parentId || null;
    const prevParent = prevParentId ? nodeMap.get(prevParentId) : null;
    // Keep children inside an explicit Ctrl+G group attached to their group,
    // while allowing the Group itself to move into or out of a Frame.
    if (prevParent?.type === "frameNode" && prevParent.data?.isGroup) continue;

    const targetFrame = findDropTargetFrame(nodes, dragged, nodeMap, draggedIdSet);
    if (targetFrame?.type === "timelineNode") continue;
    const nextParentId = targetFrame?.id || null;

    if (prevParentId === nextParentId) continue;

    const absPos = getAbsolutePosition(dragged, nodeMap);
    if (nextParentId) {
      const parentAbs = getAbsolutePosition(targetFrame, nodeMap);
      const { extent: _removedExtent, ...rest } = dragged;
      const minChildZ = (targetFrame.zIndex ?? 0) + 1;
      updatesById.set(dragged.id, {
        ...rest,
        parentId: nextParentId,
        position: {
          x: Math.round(absPos.x - parentAbs.x),
          y: Math.round(absPos.y - parentAbs.y),
        },
        zIndex: Math.max(dragged.zIndex ?? 1, minChildZ),
      });
    } else {
      const { parentId: _removedParent, extent: _removedExtent, ...rest } = dragged;
      updatesById.set(dragged.id, {
        ...rest,
        position: {
          x: Math.round(absPos.x),
          y: Math.round(absPos.y),
        },
      });
    }
  }

  if (updatesById.size === 0) {
    return nodes;
  }

  const updatedNodes = nodes.map((n) => updatesById.get(n.id) || n);
  const updatedMap = new Map(updatedNodes.map((n) => [n.id, n]));
  const childrenByParent = new Map();

  updatedNodes.forEach((n) => {
    const pid = n.parentId && updatedMap.has(n.parentId) ? n.parentId : "__root__";
    let bucket = childrenByParent.get(pid);
    if (!bucket) {
      bucket = [];
      childrenByParent.set(pid, bucket);
    }
    bucket.push(n);
  });

  const topologicalOrder = [];
  const visited = new Set();
  const emitTopDown = (parentKey, minChildZ = null) => {
    const bucket = childrenByParent.get(parentKey) || [];
    for (let i = 0; i < bucket.length; i += 1) {
      const rawItem = bucket[i];
      if (visited.has(rawItem.id)) continue;
      visited.add(rawItem.id);
      const itemZ = rawItem.zIndex ?? 1;
      const effectiveZ = minChildZ !== null ? Math.max(itemZ, minChildZ) : itemZ;
      const item = effectiveZ !== itemZ ? { ...rawItem, zIndex: effectiveZ } : rawItem;
      topologicalOrder.push(item);
      emitTopDown(item.id, effectiveZ + 1);
    }
  };
  emitTopDown("__root__", null);

  updatedNodes.forEach((item) => {
    if (!visited.has(item.id)) {
      topologicalOrder.push(item);
    }
  });

  return topologicalOrder;
};

export default reorderCanvasLayers;
