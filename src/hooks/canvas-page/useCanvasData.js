import { useCallback, useEffect, useMemo, useState } from "react";
import { getItem, listItems } from "../../utils/storageAdapter";
import { isEntityActive } from "./shared";
import { collectProjectsWithScenes } from "./canvasProjectUtils";

export const useCanvasData = () => {
  const [canvases, setCanvases] = useState([]);
  const [activeCanvas, setActiveCanvas] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [allProjects, setAllProjects] = useState([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchTerm);
    }, 150);
    return () => clearTimeout(timer);
  }, [searchTerm]);

  const loadCanvases = useCallback(async () => {
    try {
      setIsLoading(true);
      const result = await listItems("canvases");
      setCanvases((result || []).filter((canvas) => isEntityActive(canvas)));
    } catch (err) {
      console.error("Failed to load canvases:", err);
      setCanvases([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const upsertCanvasLocal = useCallback((canvasData) => {
    if (!canvasData?.id) return;

    setCanvases((prev) => {
      const list = Array.isArray(prev) ? prev : [];
      const idx = list.findIndex((item) => item?.id === canvasData.id);

      if (idx === -1) {
        return [canvasData, ...list];
      }

      const next = [...list];
      next[idx] = { ...next[idx], ...canvasData };
      return next;
    });

    setActiveCanvas((prev) => {
      if (!prev || prev.id !== canvasData.id) return prev;
      return { ...prev, ...canvasData };
    });
  }, []);

  const removeCanvasLocal = useCallback((canvasId) => {
    if (!canvasId) return;

    setCanvases((prev) => (Array.isArray(prev) ? prev.filter((item) => item?.id !== canvasId) : []));
    setActiveCanvas((prev) => (prev?.id === canvasId ? null : prev));
  }, []);

  const loadAllProjects = useCallback(async () => {
    try {
      const result = await listItems("documents");
      const projectsWithScenes = await collectProjectsWithScenes({
        documents: result || [],
        loadFullDocument: (docId) => getItem("documents", docId),
      });
      setAllProjects(projectsWithScenes);
    } catch (err) {
      console.error("Failed to load projects:", err);
      setAllProjects([]);
    }
  }, []);

  const handleOpenCanvas = useCallback(async (canvas) => {
    try {
      const fullData = await getItem("canvases", canvas.id);
      setActiveCanvas(fullData || canvas);
    } catch (err) {
      console.error("Failed to load canvas:", err);
      setActiveCanvas(canvas);
    }
  }, []);

  useEffect(() => {
    loadCanvases();
  }, [loadCanvases]);

  useEffect(() => {
    if (activeCanvas) {
      loadAllProjects();
    }
  }, [activeCanvas, loadAllProjects]);

  useEffect(() => {
    const handleOpenRequest = (event) => {
      const { canvasId } = event.detail || {};
      if (!canvasId || canvases.length === 0) return;
      const targetCanvas = canvases.find((item) => item.id === canvasId);
      if (targetCanvas) {
        handleOpenCanvas(targetCanvas);
      }
    };

    window.addEventListener("raven:open-canvas", handleOpenRequest);
    return () => window.removeEventListener("raven:open-canvas", handleOpenRequest);
  }, [canvases, handleOpenCanvas]);

  const filteredCanvases = useMemo(() => {
    if (!debouncedSearch) return canvases;
    const lower = debouncedSearch.toLowerCase();
    return canvases.filter((canvas) =>
      canvas.name?.toLowerCase().includes(lower)
    );
  }, [canvases, debouncedSearch]);

  return {
    canvases,
    activeCanvas,
    setActiveCanvas,
    isLoading,
    searchTerm,
    setSearchTerm,
    allProjects,
    loadCanvases,
    upsertCanvasLocal,
    removeCanvasLocal,
    loadAllProjects,
    handleOpenCanvas,
    filteredCanvases,
  };
};

export default useCanvasData;
