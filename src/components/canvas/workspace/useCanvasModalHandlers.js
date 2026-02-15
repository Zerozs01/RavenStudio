import { useCallback } from "react";

const useCanvasModalHandlers = ({
  scenePicker,
  setScenePicker,
  setEditingEdge,
  setShowResearchBrowser,
}) => {
  const closeEdgeEditor = useCallback(() => {
    setEditingEdge(null);
  }, [setEditingEdge]);

  const closeScenePicker = useCallback(() => {
    setScenePicker(null);
  }, [setScenePicker]);

  const closeResearchBrowser = useCallback(() => {
    setShowResearchBrowser(false);
  }, [setShowResearchBrowser]);

  const handleSceneSelect = useCallback(
    (project, chapter, scene) => {
      if (!scenePicker?.onSelect) return;
      const scenePath = `${project.projectTitle} > ${chapter.title} > ${scene.title}`;
      scenePicker.onSelect(project.projectId, chapter.chapterIdx, scene.sceneIdx, scenePath);
      setScenePicker(null);
    },
    [scenePicker, setScenePicker]
  );

  return {
    closeEdgeEditor,
    closeScenePicker,
    closeResearchBrowser,
    handleSceneSelect,
  };
};

export default useCanvasModalHandlers;

