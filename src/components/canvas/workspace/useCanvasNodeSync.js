import { useEffect, useMemo } from 'react';

const useCanvasNodeSync = ({
  setNodes,
  characters,
  places,
  scenes,
  updateNodeData,
  onOpenProfile,
  onNavigateToScene,
  setScenePicker,
}) => {
  const sceneMap = useMemo(() => {
    const map = new Map();
    scenes.forEach((project) => {
      project.chapters?.forEach((chapter) => {
        chapter.scenes?.forEach((scene) => {
          if (scene.id) {
            map.set(scene.id, { ...scene, projectTitle: project.projectTitle });
          }
        });
      });
    });
    return map;
  }, [scenes]);

  useEffect(() => {
    setNodes((currentNodes) =>
      currentNodes.map((node) => {
        let updatedData = { ...node.data, updateNodeData, onOpenProfile };

        if (node.type === 'characterNode' && node.data.refId) {
          const liveCharacter = characters.find(
            (character) => character.id === node.data.refId
          );
          if (liveCharacter) {
            updatedData = {
              ...updatedData,
              label: liveCharacter.name,
              avatar: liveCharacter.avatar,
              role: liveCharacter.role,
              isOrphan: false,
            };
          } else {
            updatedData = {
              ...updatedData,
              label: updatedData.label.includes('(Deleted)')
                ? updatedData.label
                : `${updatedData.label} (Deleted)`,
              isOrphan: true,
              status: 'unknown',
            };
          }
        }

        if (node.type === 'placeNode' && node.data.refId) {
          const livePlace = places.find((place) => place.id === node.data.refId);
          if (livePlace) {
            updatedData = {
              ...updatedData,
              label: livePlace.name,
              cover: livePlace.cover,
              type: livePlace.type,
              isOrphan: false,
            };
          } else {
            updatedData = {
              ...updatedData,
              label: updatedData.label.includes('(Deleted)')
                ? updatedData.label
                : `${updatedData.label} (Deleted)`,
              isOrphan: true,
              type: 'Unknown',
            };
          }
        }

        if (node.type === 'sceneNode') {
          updatedData = {
            ...updatedData,
            onNavigateToScene,
            onOpenScenePicker: (nodeId, onSelectCallback) => {
              setScenePicker({ nodeId, onSelect: onSelectCallback });
            },
          };

          if (node.data.refId) {
            const liveScene = sceneMap.get(node.data.refId);
            if (liveScene) {
              updatedData = {
                ...updatedData,
                title: liveScene.title,
                status: liveScene.status,
                isOrphan: false,
              };
            } else {
              updatedData = {
                ...updatedData,
                title: updatedData.title.includes('(Deleted)')
                  ? updatedData.title
                  : `${updatedData.title} (Deleted)`,
                status: 'unknown',
                isOrphan: true,
              };
            }
          }
        }

        return { ...node, data: updatedData };
      })
    );
  }, [
    setNodes,
    characters,
    places,
    sceneMap,
    updateNodeData,
    onOpenProfile,
    onNavigateToScene,
    setScenePicker,
  ]);
};

export default useCanvasNodeSync;
