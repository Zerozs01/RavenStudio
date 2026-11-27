import { useCallback, useRef } from 'react';
import { createCanvasNodeId, syncNodesVisibility } from './canvasSerialization';
import { reorderCanvasLayers, resolveFrameAutoReparent } from './canvasLayerOrder';
import { requireIpcRenderer, resolveVaultUrl } from '../../../utils/electronBridge';

const useCanvasNodeActions = ({
  nodes,
  setNodes,
  setEdges,
  updateNodeData,
  markAsChanged,
  onOpenProfile,
  onNavigateToScene,
  setScenePicker,
  setShowResearchBrowser,
  characters,
}) => {
  // Keep latest nodes in ref so callbacks like addCharacterNode remain referentially stable during drag
  const nodesRef = useRef(nodes);
  nodesRef.current = nodes;
  const handleOpenScenePicker = useCallback(
    (nodeId, onSelectCallback) => {
      setScenePicker({ nodeId, onSelect: onSelectCallback });
    },
    [setScenePicker]
  );

  const addTextNode = useCallback((position, customData) => {
    const hasCustomDim = Boolean(customData?.width || customData?.height);
    const newNode = {
      id: createCanvasNodeId(),
      type: 'textNode',
      position: position || { x: 250, y: 250 },
      style: hasCustomDim
        ? {
            width: customData.width,
            height: customData.height,
          }
        : undefined,
      data: { text: '', color: '#CFB580', shape: 'note', updateNodeData, ...customData },
    };
    setNodes((currentNodes) => [...currentNodes, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const addSceneNode = useCallback((position, sceneData) => {
    setNodes((currentNodes) => {
      const nextSceneNumber =
        currentNodes.filter((node) => node.type === 'sceneNode').length + 1;
      const newNode = {
        id: createCanvasNodeId(),
        type: 'sceneNode',
        position: position || { x: 300, y: 200 },
        data: {
          title: sceneData?.title || 'New Scene',
          summary: sceneData?.summary || '',
          status: sceneData?.status || 'draft',
          number: sceneData?.number || nextSceneNumber,
          updateNodeData,
          onNavigateToScene,
          onOpenScenePicker: handleOpenScenePicker,
        },
      };
      return [...currentNodes, newNode];
    });
    markAsChanged();
  }, [setNodes, updateNodeData, onNavigateToScene, handleOpenScenePicker, markAsChanged]);

  const addImageNode = useCallback((position) => {
    const newNode = {
      id: createCanvasNodeId(),
      type: 'imageNode',
      position: position || { x: 200, y: 200 },
      data: { src: '', label: '', updateNodeData },
    };
    setNodes((currentNodes) => [...currentNodes, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const addImageNodeFromResearch = useCallback(
    (imageSrc, imageName, position) => {
      const img = new window.Image();
      img.onload = () => {
        const maxInitialSize = 300;
        const scale = Math.min(1, maxInitialSize / Math.max(img.naturalWidth, img.naturalHeight));
        const newNode = {
          id: createCanvasNodeId(),
          type: 'imageNode',
          position: position || { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
          data: {
            src: imageSrc,
            label: imageName || '',
            width: Math.round(img.naturalWidth * scale),
            height: Math.round(img.naturalHeight * scale),
            originalWidth: img.naturalWidth,
            originalHeight: img.naturalHeight,
            updateNodeData,
          },
        };
        setNodes((currentNodes) => [...currentNodes, newNode]);
        markAsChanged();
      };

      img.onerror = () => {
        const newNode = {
          id: createCanvasNodeId(),
          type: 'imageNode',
          position: position || { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
          data: { src: imageSrc, label: imageName || '', updateNodeData },
        };
        setNodes((currentNodes) => [...currentNodes, newNode]);
        markAsChanged();
      };

      img.src = resolveVaultUrl(imageSrc);
      setShowResearchBrowser(false);
    },
    [setNodes, updateNodeData, markAsChanged, setShowResearchBrowser]
  );

  const addCharacterNode = useCallback(
    (character, position) => {
      const newNodeId = createCanvasNodeId();
      const newNode = {
        id: newNodeId,
        type: 'characterNode',
        position: position || { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
        data: {
          refId: character.id,
          label: character.name,
          avatar: character.avatar,
          role: character.role,
          status: 'alive',
          onOpenProfile,
          updateNodeData,
        },
      };

      setNodes((currentNodes) => [...currentNodes, newNode]);

      let relsToImport = [];
      if (typeof character.relationships === 'string' && character.relationships.trim().startsWith('[')) {
        try {
          relsToImport = JSON.parse(character.relationships);
        } catch (e) {
          console.warn("Failed to parse relationships for canvas import", e);
        }
      } else if (Array.isArray(character.relationships)) {
        relsToImport = character.relationships;
      }

      if (relsToImport.length > 0) {
        if (window.confirm(`นำเข้าข้อมูลสายสัมพันธ์ของ ${character.name} ลงใน Canvas ด้วยหรือไม่?\n(Import existing relationships?)`)) {
          setEdges((currentEdges) => {
            const newEdges = [];
            for (const rel of relsToImport) {
              const targetChar = characters?.find(c => c.name === rel.target || c.id === rel.target || c.aliases?.includes(rel.target));
              if (!targetChar) continue;

              const targetNode = nodesRef.current?.find(n => n.type === 'characterNode' && n.data?.refId === targetChar.id);
              if (targetNode) {
                const edgeId = `edge_${newNodeId}_${targetNode.id}_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
                newEdges.push({
                  id: edgeId,
                  source: newNodeId,
                  target: targetNode.id,
                  type: 'default',
                  label: rel.type || '',
                  data: {
                    relationshipLabel: rel.type || '',
                    relationshipStyle: 'gray',
                    dashed: false,
                  },
                });
              }
            }
            return [...currentEdges, ...newEdges];
          });
        }
      }

      markAsChanged();
    },
    [setNodes, setEdges, characters, onOpenProfile, updateNodeData, markAsChanged]
  );

  const addPlaceNode = useCallback(
    (place, position) => {
      const newNode = {
        id: createCanvasNodeId(),
        type: 'placeNode',
        position: position || { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
        data: {
          refId: place.id,
          label: place.name,
          cover: place.cover,
          type: place.type || 'Public',
          onOpenProfile,
          updateNodeData,
        },
      };
      setNodes((currentNodes) => [...currentNodes, newNode]);
      markAsChanged();
    },
    [setNodes, onOpenProfile, updateNodeData, markAsChanged]
  );

  const addFrameNode = useCallback((position, customData) => {
    const newNode = {
      id: createCanvasNodeId('frame'),
      type: 'frameNode',
      position: position || { x: 180, y: 140 },
      zIndex: 0,
      locked: false,
      visible: true,
      data: {
        label: customData?.label || 'New Frame',
        sharpLevel: customData?.sharpLevel || 1,
        width: customData?.width || 680,
        height: customData?.height || 440,
        fillColor: customData?.fillColor || 'rgba(18, 20, 26, 0.45)',
        updateNodeData,
        ...customData,
      },
    };
    setNodes((currentNodes) => [...currentNodes, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const addTimelineNode = useCallback((position, customData) => {
    const newNode = {
      id: createCanvasNodeId('timeline'),
      type: 'timelineNode',
      position: position || { x: 160, y: 140 },
      zIndex: 0,
      locked: false,
      visible: true,
      data: {
        label: customData?.label || 'Timeline',
        width: customData?.width || 860,
        height: customData?.height || 340,
        fillColor: customData?.fillColor || 'rgba(18, 20, 28, 0.72)',
        strokeColor: customData?.strokeColor || '#f59e0b',
        updateNodeData,
        ...customData,
      },
    };
    setNodes((currentNodes) => [...currentNodes, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const addMetricsRibbonNode = useCallback((position, customData) => {
    const newNode = {
      id: createCanvasNodeId('metrics'),
      type: 'metricsRibbonNode',
      position: position || { x: 180, y: 520 },
      zIndex: 2,
      locked: false,
      visible: true,
      data: {
        label: customData?.label || 'Metrics Ribbon',
        width: customData?.width || 620,
        height: customData?.height || 280,
        sourceId: customData?.sourceId || '',
        updateNodeData,
        ...customData,
      },
    };
    setNodes((currentNodes) => [...currentNodes, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const toggleNodeVisibility = useCallback((nodeId) => {
    setNodes((currentNodes) => {
      const toggled = currentNodes.map((n) =>
        n.id === nodeId ? { ...n, visible: n.visible === false ? true : false } : n
      );
      return syncNodesVisibility(toggled);
    });
    markAsChanged();
  }, [setNodes, markAsChanged]);

  const toggleNodeLock = useCallback((nodeId) => {
    setNodes((currentNodes) =>
      currentNodes.map((n) => {
        if (n.id !== nodeId) return n;
        const nextLocked = !n.locked;
        const isGroupNode = n.type === 'frameNode' && Boolean(n.data?.isGroup);
        return {
          ...n,
          locked: nextLocked,
          // Groups may only be dragged while explicitly selected via the left sidebar
          draggable: isGroupNode ? (!nextLocked && Boolean(n.selected)) : !nextLocked,
          data: { ...n.data, locked: nextLocked },
        };
      })
    );
    markAsChanged();
  }, [setNodes, markAsChanged]);

  const selectNode = useCallback((nodeIdOrIds, modeOrIsMulti = false) => {
    setNodes((currentNodes) => {
      const applySelection = (n, nextSelected) => {
        const isGroupNode = n.type === 'frameNode' && Boolean(n.data?.isGroup);
        if (!isGroupNode) {
          return n.selected === nextSelected ? n : { ...n, selected: nextSelected };
        }
        const nextDraggable = nextSelected && !n.locked;
        const nextSelectable = nextSelected;
        if (
          n.selected === nextSelected &&
          n.draggable === nextDraggable &&
          n.selectable === nextSelectable
        ) {
          return n;
        }
        return {
          ...n,
          selected: nextSelected,
          draggable: nextDraggable,
          selectable: nextSelectable,
        };
      };

      if (Array.isArray(nodeIdOrIds)) {
        const targetSet = new Set(nodeIdOrIds);
        const additive = Boolean(modeOrIsMulti);
        return currentNodes.map((n) =>
          applySelection(n, additive ? (n.selected || targetSet.has(n.id)) : targetSet.has(n.id))
        );
      }

      const isMulti = Boolean(modeOrIsMulti);
      return currentNodes.map((n) => {
        if (isMulti) {
          return n.id === nodeIdOrIds ? applySelection(n, !n.selected) : n;
        }
        return applySelection(n, n.id === nodeIdOrIds);
      });
    });
  }, [setNodes]);

  const groupSelectedNodes = useCallback(() => {
    setNodes((currentNodes) => {
      const selectedNodes = currentNodes.filter((n) => n.selected && !n.locked);
      if (
        selectedNodes.length === 0 ||
        (selectedNodes.length === 1 && selectedNodes[0].type === 'frameNode')
      ) {
        return currentNodes;
      }

      const nodeMap = new Map(currentNodes.map((n) => [n.id, n]));
      const selectedIds = new Set(selectedNodes.map((n) => n.id));

      const getAbsolutePosition = (node) => {
        let x = node.position?.x || 0;
        let y = node.position?.y || 0;
        let current = node;
        const visited = new Set([node.id]);
        while (current.parentId && nodeMap.has(current.parentId) && !visited.has(current.parentId)) {
          visited.add(current.parentId);
          current = nodeMap.get(current.parentId);
          x += current.position?.x || 0;
          y += current.position?.y || 0;
        }
        return { x, y };
      };

      const getNodeDimensions = (node) => {
        const defaultW = node.type === 'sceneNode' ? 220 : node.type === 'characterNode' || node.type === 'placeNode' ? 160 : 180;
        const defaultH = node.type === 'sceneNode' ? 190 : node.type === 'characterNode' ? 180 : node.type === 'placeNode' ? 170 : 120;
        return {
          width: node.width ?? node.style?.width ?? node.data?.width ?? defaultW,
          height: node.height ?? node.style?.height ?? node.data?.height ?? defaultH,
        };
      };

      let minX = Infinity;
      let minY = Infinity;
      let maxX = -Infinity;
      let maxY = -Infinity;
      const absPositions = new Map();

      selectedNodes.forEach((node) => {
        const abs = getAbsolutePosition(node);
        const dims = getNodeDimensions(node);
        absPositions.set(node.id, abs);
        minX = Math.min(minX, abs.x);
        minY = Math.min(minY, abs.y);
        maxX = Math.max(maxX, abs.x + dims.width);
        maxY = Math.max(maxY, abs.y + dims.height);
      });

      const pad = 16;
      const firstParentId = selectedNodes[0].parentId || null;
      const commonParentId =
        firstParentId &&
        nodeMap.has(firstParentId) &&
        selectedNodes.every((n) => (n.parentId || null) === firstParentId)
          ? firstParentId
          : null;
      const commonParentAbs = commonParentId
        ? getAbsolutePosition(nodeMap.get(commonParentId))
        : { x: 0, y: 0 };

      const absGroupX = Math.round(minX - pad);
      const absGroupY = Math.round(minY - pad);
      const groupX = Math.round(absGroupX - commonParentAbs.x);
      const groupY = Math.round(absGroupY - commonParentAbs.y);
      const groupWidth = Math.max(120, Math.round(maxX - minX + pad * 2));
      const groupHeight = Math.max(80, Math.round(maxY - minY + pad * 2));
      const groupCount = currentNodes.filter((n) => n.type === 'frameNode' && n.data?.isGroup).length + 1;
      const groupId = createCanvasNodeId('group');
      const minGroupZ = commonParentId
        ? (nodeMap.get(commonParentId)?.zIndex ?? 0) + 1
        : 0;

      const groupNode = {
        id: groupId,
        type: 'frameNode',
        ...(commonParentId ? { parentId: commonParentId } : {}),
        position: { x: groupX, y: groupY },
        zIndex: minGroupZ,
        locked: false,
        visible: true,
        // Prevent accidental whole-zone dragging on canvas; user selects group from left sidebar to drag
        selected: false,
        draggable: false,
        selectable: false,
        data: {
          label: `Group ${groupCount}`,
          isGroup: true,
          width: groupWidth,
          height: groupHeight,
          fillColor: 'transparent',
          strokeColor: '#38bdf8',
          updateNodeData,
        },
      };

      const updatedNodes = currentNodes.map((node) => {
        if (selectedIds.has(node.id)) {
          const abs = absPositions.get(node.id);
          return {
            ...node,
            parentId: groupId,
            position: {
              x: Math.round(abs.x - absGroupX),
              y: Math.round(abs.y - absGroupY),
            },
            selected: false,
            zIndex: Math.max(minGroupZ + 1, node.zIndex || 1),
          };
        }
        return node.selected ? { ...node, selected: false } : node;
      });

      if (!commonParentId) {
        return [groupNode, ...updatedNodes];
      }
      const parentIdx = updatedNodes.findIndex((n) => n.id === commonParentId);
      if (parentIdx === -1) {
        return [groupNode, ...updatedNodes];
      }
      const next = [...updatedNodes];
      next.splice(parentIdx + 1, 0, groupNode);
      return next;
    });
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const ungroupSelectedNodes = useCallback(() => {
    setNodes((currentNodes) => {
      const nodeMap = new Map(currentNodes.map((n) => [n.id, n]));
      const isGroupNode = (n) => Boolean(n && n.type === 'frameNode' && n.data?.isGroup);

      const selectedGroupIds = new Set(
        currentNodes.filter((n) => n.selected && isGroupNode(n)).map((n) => n.id)
      );
      const detachedChildIds = new Set(
        currentNodes
          .filter(
            (n) =>
              n.selected &&
              n.parentId &&
              isGroupNode(nodeMap.get(n.parentId)) &&
              !selectedGroupIds.has(n.parentId)
          )
          .map((n) => n.id)
      );

      if (selectedGroupIds.size === 0 && detachedChildIds.size === 0) {
        return currentNodes;
      }

      const movedNodes = currentNodes
        .filter((n) => !selectedGroupIds.has(n.id))
        .map((node) => {
          const shouldPromote =
            node.parentId &&
            (selectedGroupIds.has(node.parentId) || detachedChildIds.has(node.id));
          if (!shouldPromote) return node;

          const parentGroup = nodeMap.get(node.parentId);
          if (!parentGroup) return node;

          const grandParentId =
            parentGroup.parentId && !selectedGroupIds.has(parentGroup.parentId)
              ? parentGroup.parentId
              : null;
          const { parentId: _oldParent, extent: _oldExtent, ...rest } = node;
          return {
            ...rest,
            ...(grandParentId ? { parentId: grandParentId } : {}),
            position: {
              x: Math.round((parentGroup.position?.x || 0) + (node.position?.x || 0)),
              y: Math.round((parentGroup.position?.y || 0) + (node.position?.y || 0)),
            },
            selected: true,
          };
        });

      // Auto-remove any group that now has 0 remaining children
      const populatedGroupIds = new Set();
      movedNodes.forEach((n) => {
        if (n.parentId) populatedGroupIds.add(n.parentId);
      });

      return movedNodes.filter(
        (n) => !isGroupNode(n) || populatedGroupIds.has(n.id)
      );
    });
    markAsChanged();
  }, [setNodes, markAsChanged]);

  const reorderNodeZIndex = useCallback((nodeId, delta) => {
    setNodes((currentNodes) => {
      return currentNodes.map((n) => {
        if (n.id === nodeId) {
          const newZ = Math.max(0, (n.zIndex || 1) + delta);
          return { ...n, zIndex: newZ };
        }
        return n;
      });
    });
    markAsChanged();
  }, [setNodes, markAsChanged]);

  const reorderLayer = useCallback(
    (sourceId, targetId, dropPosition = 'before') => {
      setNodes((currentNodes) =>
        syncNodesVisibility(reorderCanvasLayers(currentNodes, sourceId, targetId, dropPosition))
      );
      markAsChanged();
    },
    [setNodes, markAsChanged]
  );

  const autoReparentNodesOnDrop = useCallback(
    (draggedNodes) => {
      if (!Array.isArray(draggedNodes) || draggedNodes.length === 0) return;
      const reparented = resolveFrameAutoReparent(nodesRef.current, draggedNodes);
      if (reparented !== nodesRef.current) {
        setNodes(syncNodesVisibility(reparented));
        markAsChanged();
      }
    },
    [setNodes, markAsChanged]
  );

  const cloneSceneNodesIntoTimeline = useCallback(
    (draggedScenes, timelineId, startPositionsMap) => {
      if (!Array.isArray(draggedScenes) || draggedScenes.length === 0 || !timelineId) return;

      setNodes((currentNodes) => {
        const nodeMap = new Map(currentNodes.map((n) => [n.id, n]));
        const timelineNode = nodeMap.get(timelineId);
        if (!timelineNode) return currentNodes;

        const getAbs = (node) => {
          let x = node.position?.x || 0;
          let y = node.position?.y || 0;
          let curr = node;
          const visited = new Set([node.id]);
          while (curr.parentId && nodeMap.has(curr.parentId) && !visited.has(curr.parentId)) {
            visited.add(curr.parentId);
            curr = nodeMap.get(curr.parentId);
            x += curr.position?.x || 0;
            y += curr.position?.y || 0;
          }
          return { x, y };
        };

        const timelineAbs = getAbs(timelineNode);
        const draggedIds = new Set(draggedScenes.map((d) => d.id));
        const clones = [];

        draggedScenes.forEach((d) => {
          const orig = nodeMap.get(d.id);
          if (!orig || orig.type !== 'sceneNode' || orig.parentId === timelineId) return;
          const dropAbs = getAbs({ ...orig, position: d.position ?? orig.position });
          const { updateNodeData: _u, onNavigateToScene: _n, onOpenScenePicker: _p, ...cleanData } = orig.data || {};
          clones.push({
            id: createCanvasNodeId('scene_tl'),
            type: 'sceneNode',
            parentId: timelineId,
            position: {
              x: Math.round(dropAbs.x - timelineAbs.x),
              y: Math.round(dropAbs.y - timelineAbs.y),
            },
            width: orig.width,
            height: orig.height,
            style: orig.style ? { ...orig.style } : undefined,
            zIndex: Math.max(orig.zIndex ?? 1, (timelineNode.zIndex ?? 0) + 1),
            locked: false,
            visible: true,
            selected: false,
            data: {
              ...cleanData,
              isTimelineClone: true,
              sourceNodeId: orig.id,
              updateNodeData,
              onNavigateToScene,
              onOpenScenePicker: handleOpenScenePicker,
            },
          });
        });

        if (clones.length === 0) return currentNodes;

        // Restore original SceneNodes back to their pre-drag positions so they stay outside Timeline
        const restoredNodes = currentNodes.map((n) => {
          if (!draggedIds.has(n.id)) return n;
          const saved = startPositionsMap?.get(n.id);
          if (!saved) return n;
          return {
            ...n,
            position: saved.position,
          };
        });

        return syncNodesVisibility([...restoredNodes, ...clones]);
      });
      markAsChanged();
    },
    [setNodes, updateNodeData, onNavigateToScene, handleOpenScenePicker, markAsChanged]
  );

  const deleteSelectedNodes = useCallback(() => {
    setNodes((currentNodes) => {
      const selectedIds = new Set(
        currentNodes.filter((node) => node.selected).map((node) => node.id)
      );

      if (selectedIds.size === 0) return currentNodes;

      const selectedImageNodes = currentNodes.filter((node) => node.selected && node.type === 'imageNode');
      if (selectedImageNodes.length > 0) {
        const ipcRenderer = requireIpcRenderer();
        selectedImageNodes.forEach((node) => {
          const src = node.data?.src;
          if (src && src.startsWith("raven-asset://canvas/")) {
            const parts = src.replace("raven-asset://canvas/", "").split("/");
            if (parts.length >= 2) {
              const canvasId = parts[0];
              const filename = parts.slice(1).join("/");
              ipcRenderer.invoke("vault:deleteCachedAsset", { canvasId, filename })
                .catch((err) => console.error("❌ Failed to delete cached asset on node deletion:", err));
            }
          }
        });
      }

      // Filter out deleted nodes and clean up any orphaned parentId
      return currentNodes
        .filter((node) => !selectedIds.has(node.id))
        .map((node) => {
          if (node.parentId && selectedIds.has(node.parentId)) {
            const { parentId, extent, ...rest } = node;
            return rest;
          }
          return node;
        });
    });
    setEdges((currentEdges) => currentEdges.filter((edge) => !edge.selected));
    markAsChanged();
  }, [setNodes, setEdges, markAsChanged]);

  return {
    addTextNode,
    addSceneNode,
    addImageNode,
    addImageNodeFromResearch,
    addCharacterNode,
    addPlaceNode,
    addFrameNode,
    addTimelineNode,
    addMetricsRibbonNode,
    toggleNodeVisibility,
    toggleNodeLock,
    selectNode,
    groupSelectedNodes,
    ungroupSelectedNodes,
    reorderNodeZIndex,
    reorderLayer,
    autoReparentNodesOnDrop,
    cloneSceneNodesIntoTimeline,
    deleteSelectedNodes,
  };
};

export default useCanvasNodeActions;

