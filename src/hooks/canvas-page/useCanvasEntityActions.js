import { useCallback, useMemo, useState } from "react";
import { saveItem } from "../../utils/storageAdapter";
import { isEntityActive, makeEntityId } from "./shared";

export const useCanvasEntityActions = ({
  currentDoc,
  loadVault,
  navigateToSceneFromCanvas,
  dbCharacters,
  dbPlaces,
  allProjects,
}) => {
  const [showCreateCharModal, setShowCreateCharModal] = useState(false);
  const [showCreatePlaceModal, setShowCreatePlaceModal] = useState(false);
  const [newCharName, setNewCharName] = useState("");
  const [newCharRole, setNewCharRole] = useState("");
  const [newPlaceName, setNewPlaceName] = useState("");
  const [newPlaceType, setNewPlaceType] = useState("Public");
  const [editCharacterModal, setEditCharacterModal] = useState(null);
  const [editPlaceModal, setEditPlaceModal] = useState(null);

  const handleCreateCharacter = useCallback(async () => {
    if (!newCharName.trim()) return;

    const charData = {
      id: makeEntityId("char"),
      name: newCharName.trim(),
      role: newCharRole.trim() || "Supporting",
      avatar: "",
      stamina: 50,
      kinks: [],
      relationship: "",
      desc: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await saveItem("characters", charData.id, charData);
      if (loadVault) await loadVault();
      setNewCharName("");
      setNewCharRole("");
      setShowCreateCharModal(false);
    } catch (err) {
      console.error("Failed to create character:", err);
    }
  }, [loadVault, newCharName, newCharRole]);

  const handleCreatePlace = useCallback(async () => {
    if (!newPlaceName.trim()) return;

    const placeData = {
      id: makeEntityId("place"),
      name: newPlaceName.trim(),
      type: newPlaceType,
      cover: "",
      accessibility: "",
      layout: "",
      lighting: "",
      scent: "",
      sound: "",
      temperature: "Comfortable",
      privacy: 3,
      risk: "None",
      props: [],
      history: "",
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    try {
      await saveItem("places", placeData.id, placeData);
      if (loadVault) await loadVault();
      setNewPlaceName("");
      setNewPlaceType("Public");
      setShowCreatePlaceModal(false);
    } catch (err) {
      console.error("Failed to create place:", err);
    }
  }, [loadVault, newPlaceName, newPlaceType]);

  const handleOpenProfile = useCallback(
    (refId, type) => {
      if (type === "character") {
        const char = dbCharacters.find((item) => item.id === refId);
        if (char) setEditCharacterModal(char);
      } else if (type === "place") {
        const place = dbPlaces.find((item) => item.id === refId);
        if (place) setEditPlaceModal(place);
      }
    },
    [dbCharacters, dbPlaces]
  );

  const handleSaveCharacter = useCallback(
    async (charData) => {
      try {
        await saveItem("characters", charData.id, charData);
        if (loadVault) await loadVault();
        setEditCharacterModal(null);
      } catch (err) {
        console.error("Failed to save character:", err);
      }
    },
    [loadVault]
  );

  const handleSavePlace = useCallback(
    async (placeData) => {
      try {
        await saveItem("places", placeData.id, placeData);
        if (loadVault) await loadVault();
        setEditPlaceModal(null);
      } catch (err) {
        console.error("Failed to save place:", err);
      }
    },
    [loadVault]
  );

  const handleNavigateToScene = useCallback(
    async (docId, chapterIdx, sceneIdx) => {
      if (navigateToSceneFromCanvas) {
        await navigateToSceneFromCanvas(docId, chapterIdx, sceneIdx);
      } else {
        console.error("navigateToSceneFromCanvas not provided");
      }
    },
    [navigateToSceneFromCanvas]
  );

  const workspaceCharacters = useMemo(() => {
    const projectCharacters = Array.isArray(currentDoc?.characters)
      ? currentDoc.characters
      : [];
    const mergedCharacters = [
      ...projectCharacters,
      ...dbCharacters.filter((char) => isEntityActive(char)),
    ];
    return mergedCharacters.filter(
      (char, index, self) => index === self.findIndex((item) => item.id === char.id)
    );
  }, [currentDoc?.characters, dbCharacters]);

  const workspacePlaces = useMemo(() => {
    const projectPlaces = Array.isArray(currentDoc?.places) ? currentDoc.places : [];
    const mergedPlaces = [
      ...projectPlaces,
      ...dbPlaces.filter((place) => isEntityActive(place)),
    ];
    return mergedPlaces.filter(
      (place, index, self) => index === self.findIndex((item) => item.id === place.id)
    );
  }, [currentDoc?.places, dbPlaces]);

  const workspaceScenes = useMemo(() => {
    return allProjects.map((project) => ({
      projectTitle: project.title || project.name || "Untitled Project",
      projectId: project.id,
      chapters: (project.manuscript || []).map((chapter, chapterIdx) => ({
        title: chapter.title || `Chapter ${chapterIdx + 1}`,
        chapterIdx,
        scenes: (chapter.scenes || []).map((scene, sceneIdx) => ({
          id: scene.id || `scene_${project.id}_${chapterIdx}_${sceneIdx}`,
          title: scene.title || `Scene ${sceneIdx + 1}`,
          status: scene.status || "draft",
          sceneIdx,
        })),
      })),
    }));
  }, [allProjects]);

  return {
    showCreateCharModal,
    setShowCreateCharModal,
    showCreatePlaceModal,
    setShowCreatePlaceModal,
    newCharName,
    setNewCharName,
    newCharRole,
    setNewCharRole,
    newPlaceName,
    setNewPlaceName,
    newPlaceType,
    setNewPlaceType,
    editCharacterModal,
    setEditCharacterModal,
    editPlaceModal,
    setEditPlaceModal,
    workspaceCharacters,
    workspacePlaces,
    workspaceScenes,
    handleCreateCharacter,
    handleCreatePlace,
    handleOpenProfile,
    handleSaveCharacter,
    handleSavePlace,
    handleNavigateToScene,
  };
};

export default useCanvasEntityActions;

