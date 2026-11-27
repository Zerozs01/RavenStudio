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
      const groupX = Math.round(minX - pad);
      const groupY = Math.round(minY - pad);
      const groupWidth = Math.max(120, Math.round(maxX - minX + pad * 2));
      const groupHeight = Math.max(80, Math.round(maxY - minY + pad * 2));
      const groupCount = currentNodes.filter((n) => n.type === 'frameNode' && n.data?.isGroup).length + 1;
      const groupId = createCanvasNodeId('group');

      const groupNode = {
        id: groupId,
        type: 'frameNode',
        position: { x: groupX, y: groupY },
        zIndex: 0,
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
              x: Math.round(abs.x - groupX),
              y: Math.round(abs.y - groupY),
            },
            selected: false,
            zIndex: Math.max(1, node.zIndex || 1),
          };
        }
        return node.selected ? { ...node, selected: false } : node;
      });

      return [groupNode, ...updatedNodes];
    });
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const ungroupSelectedNodes = useCallback(() => {
    setNodes((currentNodes) => {
      const selectedGroups = currentNodes.filter((n) => n.selected && n.type === 'frameNode' && n.data?.isGroup);
      if (selectedGroups.length === 0) return currentNodes;

      const groupMap = new Map(selectedGroups.map((g) => [g.id, g]));

      return currentNodes
        .filter((n) => !groupMap.has(n.id))
        .map((node) => {
          if (node.parentId && groupMap.has(node.parentId)) {
            const parentGroup = groupMap.get(node.parentId);
            const { parentId, extent, ...rest } = node;
            return {
              ...rest,
              position: {
                x: Math.round((parentGroup.position?.x || 0) + (node.position?.x || 0)),
                y: Math.round((parentGroup.position?.y || 0) + (node.position?.y || 0)),
              },
              selected: true,
            };
          }
          return node;
        });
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
    toggleNodeVisibility,
    toggleNodeLock,
    selectNode,
    groupSelectedNodes,
    ungroupSelectedNodes,
    reorderNodeZIndex,
    reorderLayer,
    autoReparentNodesOnDrop,
    deleteSelectedNodes,
  };
};

export default useCanvasNodeActions;

