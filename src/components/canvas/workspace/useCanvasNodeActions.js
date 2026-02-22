import { useCallback } from 'react';
import { createCanvasNodeId } from './canvasSerialization';

const useCanvasNodeActions = ({
  setNodes,
  setEdges,
  updateNodeData,
  markAsChanged,
  onOpenProfile,
  onNavigateToScene,
  setScenePicker,
  setShowResearchBrowser,
}) => {
  const handleOpenScenePicker = useCallback(
    (nodeId, onSelectCallback) => {
      setScenePicker({ nodeId, onSelect: onSelectCallback });
    },
    [setScenePicker]
  );

  const addTextNode = useCallback(() => {
    const newNode = {
      id: createCanvasNodeId(),
      type: 'textNode',
      position: { x: 250, y: 250 },
      data: { text: '', color: '#fbbf24', updateNodeData },
    };
    setNodes((currentNodes) => [...currentNodes, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const addSceneNode = useCallback(() => {
    setNodes((currentNodes) => {
      const nextSceneNumber =
        currentNodes.filter((node) => node.type === 'sceneNode').length + 1;
      const newNode = {
        id: createCanvasNodeId(),
        type: 'sceneNode',
        position: { x: 300, y: 200 },
        data: {
          title: 'New Scene',
          summary: '',
          status: 'draft',
          number: nextSceneNumber,
          updateNodeData,
          onNavigateToScene,
          onOpenScenePicker: handleOpenScenePicker,
        },
      };
      return [...currentNodes, newNode];
    });
    markAsChanged();
  }, [setNodes, updateNodeData, onNavigateToScene, handleOpenScenePicker, markAsChanged]);

  const addImageNode = useCallback(() => {
    const newNode = {
      id: createCanvasNodeId(),
      type: 'imageNode',
      position: { x: 200, y: 200 },
      data: { src: '', label: '', updateNodeData },
    };
    setNodes((currentNodes) => [...currentNodes, newNode]);
    markAsChanged();
  }, [setNodes, updateNodeData, markAsChanged]);

  const addImageNodeFromResearch = useCallback(
    (imageSrc, imageName) => {
      const img = new window.Image();
      img.onload = () => {
        const maxInitialSize = 300;
        const scale = Math.min(1, maxInitialSize / Math.max(img.naturalWidth, img.naturalHeight));
        const newNode = {
          id: createCanvasNodeId(),
          type: 'imageNode',
          position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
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
          position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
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
    (character) => {
      const newNode = {
        id: createCanvasNodeId(),
        type: 'characterNode',
        position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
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
      markAsChanged();
    },
    [setNodes, onOpenProfile, updateNodeData, markAsChanged]
  );

  const addPlaceNode = useCallback(
    (place) => {
      const newNode = {
        id: createCanvasNodeId(),
        type: 'placeNode',
        position: { x: 150 + Math.random() * 100, y: 150 + Math.random() * 100 },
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

  const deleteSelectedNodes = useCallback(() => {
    setNodes((currentNodes) => currentNodes.filter((node) => !node.selected));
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
    deleteSelectedNodes,
  };
};

export default useCanvasNodeActions;
