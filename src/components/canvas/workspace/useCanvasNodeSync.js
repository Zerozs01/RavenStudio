import { useCallback, useEffect, useMemo } from "react";
import { syncNodesVisibility } from "./canvasSerialization";

const ensureDeletedLabel = (value, fallbackText) => {
  const baseText =
    typeof value === "string" && value.trim().length > 0 ? value : fallbackText;
  return baseText.includes("(Deleted)") ? baseText : `${baseText} (Deleted)`;
};

const setIfChanged = (target, key, value) => {
  if (target[key] === value) {
    return null;
  }
  return { ...target, [key]: value };
};

export const buildSceneMap = (scenes = []) => {
  const map = new Map();
  scenes.forEach((project) => {
    project.chapters?.forEach((chapter, cIdx) => {
      const chapterIdx = chapter?.chapterIdx ?? cIdx;
      chapter.scenes?.forEach((scene, sIdx) => {
        const sceneIdx = scene?.sceneIdx ?? sIdx;
        const payload = { ...scene, projectTitle: project.projectTitle };
        if (scene?.id) {
          map.set(scene.id, payload);
        }
        if (project?.projectId) {
          map.set(`${project.projectId}:${chapterIdx}:${sceneIdx}`, payload);
        }
      });
    });
  });
  return map;
};

export const syncCanvasNodes = ({
  nodes = [],
  characterMap = new Map(),
  placeMap = new Map(),
  sceneMap = new Map(),
  updateNodeData,
  onOpenProfile,
  onNavigateToScene,
  onOpenScenePicker,
}) => {
  let hasChanges = false;

  const nextNodes = nodes.map((node) => {
    const nodeData = node?.data || {};
    let nextData = nodeData;

    const apply = (key, value) => {
      const updated = setIfChanged(nextData, key, value);
      if (updated) {
        nextData = updated;
      }
    };

    apply("updateNodeData", updateNodeData);

    if (node.type === "characterNode") {
      apply("onOpenProfile", onOpenProfile);
      if (nodeData.refId) {
        const liveCharacter = characterMap.get(nodeData.refId);
        if (liveCharacter) {
          apply("label", liveCharacter.name || nodeData.label || "Unknown Character");
          apply("avatar", liveCharacter.avatar);
          apply("role", liveCharacter.role);
          apply("isOrphan", false);
        } else {
          apply("label", ensureDeletedLabel(nodeData.label, "Unknown Character"));
          apply("isOrphan", true);
          apply("status", "unknown");
        }
      }
    }

    if (node.type === "placeNode") {
      apply("onOpenProfile", onOpenProfile);
      if (nodeData.refId) {
        const livePlace = placeMap.get(nodeData.refId);
        if (livePlace) {
          apply("label", livePlace.name || nodeData.label || "Unknown Place");
          apply("cover", livePlace.cover);
          apply("type", livePlace.type || "Public");
          apply("isOrphan", false);
        } else {
          apply("label", ensureDeletedLabel(nodeData.label, "Unknown Place"));
          apply("isOrphan", true);
          apply("type", "Unknown");
        }
      }
    }

    if (node.type === "sceneNode") {
      apply("onNavigateToScene", onNavigateToScene);
      apply("onOpenScenePicker", onOpenScenePicker);

      const linkedKey =
        nodeData.targetDocId !== undefined &&
        nodeData.targetDocId !== null &&
        nodeData.targetChapterIdx !== undefined &&
        nodeData.targetChapterIdx !== null &&
        nodeData.targetSceneIdx !== undefined &&
        nodeData.targetSceneIdx !== null
          ? `${nodeData.targetDocId}:${nodeData.targetChapterIdx}:${nodeData.targetSceneIdx}`
          : null;

      if (nodeData.refId || linkedKey) {
        const liveScene =
          (nodeData.refId && sceneMap.get(nodeData.refId)) ||
          (linkedKey && sceneMap.get(linkedKey)) ||
          null;
        if (liveScene) {
          apply("title", liveScene.title || nodeData.title || "Untitled Scene");
          apply("status", liveScene.status || nodeData.status || "draft");
          if (liveScene.metrics) {
            apply("metrics", liveScene.metrics);
          }
          apply("isOrphan", false);
        } else if (nodeData.refId) {
          apply("title", ensureDeletedLabel(nodeData.title, "Untitled Scene"));
          apply("status", "unknown");
          apply("isOrphan", true);
        }
      }
    }

    const isUnselectedGroup =
      node.type === "frameNode" &&
      Boolean(nextData?.isGroup) &&
      !node.selected &&
      (node.draggable !== false || node.selectable !== false);

    if (nextData !== nodeData || isUnselectedGroup) {
      hasChanges = true;
      return {
        ...node,
        ...(isUnselectedGroup ? { draggable: false, selectable: false } : {}),
        ...(nextData !== nodeData ? { data: nextData } : {}),
      };
    }

    return node;
  });

  const baseNodes = hasChanges ? nextNodes : nodes;
  return syncNodesVisibility(baseNodes);
};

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
  const characterMap = useMemo(
    () =>
      new Map((characters || []).map((character) => [character?.id, character]).filter(([id]) => id)),
    [characters]
  );

  const placeMap = useMemo(
    () => new Map((places || []).map((place) => [place?.id, place]).filter(([id]) => id)),
    [places]
  );

  const sceneMap = useMemo(() => buildSceneMap(scenes), [scenes]);

  const handleOpenScenePicker = useCallback(
    (nodeId, onSelectCallback) => {
      setScenePicker({ nodeId, onSelect: onSelectCallback });
    },
    [setScenePicker]
  );

  useEffect(() => {
    setNodes((currentNodes) =>
      syncCanvasNodes({
        nodes: currentNodes,
        characterMap,
        placeMap,
        sceneMap,
        updateNodeData,
        onOpenProfile,
        onNavigateToScene,
        onOpenScenePicker: handleOpenScenePicker,
      })
    );
  }, [
    setNodes,
    characterMap,
    placeMap,
    sceneMap,
    updateNodeData,
    onOpenProfile,
    onNavigateToScene,
    handleOpenScenePicker,
  ]);
};

export default useCanvasNodeSync;
