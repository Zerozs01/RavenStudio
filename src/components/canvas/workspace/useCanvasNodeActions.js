import { useCallback } from 'react';
import { createCanvasNodeId } from './canvasSerialization';
import { requireIpcRenderer } from '../../../utils/electronBridge';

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
      data: { text: '', color: '#fbbf24', updateNodeData, ...customData },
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

      img.src = imageSrc;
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

              const targetNode = nodes?.find(n => n.type === 'characterNode' && n.data?.refId === targetChar.id);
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
    [setNodes, setEdges, nodes, characters, onOpenProfile, updateNodeData, markAsChanged]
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
    setNodes((currentNodes) =>
      currentNodes.map((n) =>
        n.id === nodeId ? { ...n, visible: n.visible === false ? true : false } : n
      )
    );
    markAsChanged();
  }, [setNodes, markAsChanged]);

  const toggleNodeLock = useCallback((nodeId) => {
    setNodes((currentNodes) =>
      currentNodes.map((n) =>
        n.id === nodeId
          ? {
              ...n,
              locked: !n.locked,
              draggable: Boolean(n.locked),
              data: { ...n.data, locked: !n.locked },
            }
          : n
      )
    );
    markAsChanged();
  }, [setNodes, markAsChanged]);

  const selectNode = useCallback((nodeId) => {
    setNodes((currentNodes) =>
      currentNodes.map((n) => ({
        ...n,
        selected: n.id === nodeId,
      }))
    );
  }, [setNodes]);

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
    reorderNodeZIndex,
    deleteSelectedNodes,
  };
};

export default useCanvasNodeActions;

