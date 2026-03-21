import { useCallback, useMemo, useState } from "react";
import { saveItem } from "../../utils/storageAdapter";
import { isEntityActive, makeEntityId } from "./shared";
import { useDocumentStore } from "../../stores/useDocumentStore";

export const useCanvasEntityActions = ({
  currentDoc,
  loadVault,
  navigateToSceneFromCanvas,
  dbCharacters,
  dbPlaces,
  allProjects,
}) => {
  const setCurrentDoc = useDocumentStore((state) => state.setCurrentDoc);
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
      if (currentDoc && currentDoc.id) {
        // Save to project only (Local)
        const updatedCharacters = [...(currentDoc.characters || []), charData];
        const updatedDoc = {
          ...currentDoc,
          characters: updatedCharacters,
          updatedAt: new Date().toISOString(),
        };
        setCurrentDoc(updatedDoc);
        await saveItem("documents", currentDoc.id, updatedDoc);
      } else {
        // Fallback to Global if no project is active
        await saveItem("characters", charData.id, charData);
      }
      if (loadVault) await loadVault();
      setNewCharName("");
      setNewCharRole("");
      setShowCreateCharModal(false);
    } catch (err) {
      console.error("Failed to create character:", err);
    }
  }, [currentDoc, setCurrentDoc, loadVault, newCharName, newCharRole]);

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
      if (currentDoc && currentDoc.id) {
        // Save to project only (Local)
        const updatedPlaces = [...(currentDoc.places || []), placeData];
        const updatedDoc = {
          ...currentDoc,
          places: updatedPlaces,
          updatedAt: new Date().toISOString(),
        };
        setCurrentDoc(updatedDoc);
        await saveItem("documents", currentDoc.id, updatedDoc);
      } else {
        // Fallback to Global if no project is active
        await saveItem("places", placeData.id, placeData);
      }
      if (loadVault) await loadVault();
      setNewPlaceName("");
      setNewPlaceType("Public");
      setShowCreatePlaceModal(false);
    } catch (err) {
      console.error("Failed to create place:", err);
    }
  }, [currentDoc, setCurrentDoc, loadVault, newPlaceName, newPlaceType]);

  const handleOpenProfile = useCallback(
    (refId, type) => {
      const projectCharacters = Array.isArray(currentDoc?.characters)
        ? currentDoc.characters
        : [];
      const projectPlaces = Array.isArray(currentDoc?.places)
        ? currentDoc.places
        : [];

      if (type === "character") {
        const char =
          [...projectCharacters, ...dbCharacters].find((item) => item.id === refId) ||
          [...projectCharacters, ...dbCharacters].find(
            (item) => item.sourceGlobalId === refId
          );
        if (char) setEditCharacterModal(char);
      } else if (type === "place") {
        const place =
          [...projectPlaces, ...dbPlaces].find((item) => item.id === refId) ||
          [...projectPlaces, ...dbPlaces].find((item) => item.sourceGlobalId === refId);
        if (place) setEditPlaceModal(place);
      }
    },
    [currentDoc?.characters, currentDoc?.places, dbCharacters, dbPlaces]
  );

  const handleSaveCharacter = useCallback(
    async (charData) => {
      try {
        const now = new Date().toISOString();
        const isProjectCharacter = Array.isArray(currentDoc?.characters)
          ? currentDoc.characters.some((item) => item.id === charData.id)
          : false;

        if (isProjectCharacter && currentDoc?.id) {
          const updatedDoc = {
            ...currentDoc,
            characters: (currentDoc.characters || []).map((item) =>
              item.id === charData.id ? { ...item, ...charData, updatedAt: now } : item
            ),
            updatedAt: now,
          };
          setCurrentDoc(updatedDoc);
          await saveItem("documents", currentDoc.id, updatedDoc);
        } else {
          await saveItem("characters", charData.id, { ...charData, updatedAt: now });
        }
        if (loadVault) await loadVault();
        setEditCharacterModal(null);
      } catch (err) {
        console.error("Failed to save character:", err);
      }
    },
    [currentDoc, loadVault, setCurrentDoc]
  );

  const handleSavePlace = useCallback(
    async (placeData) => {
      try {
        const now = new Date().toISOString();
        const isProjectPlace = Array.isArray(currentDoc?.places)
          ? currentDoc.places.some((item) => item.id === placeData.id)
          : false;

        if (isProjectPlace && currentDoc?.id) {
          const updatedDoc = {
            ...currentDoc,
            places: (currentDoc.places || []).map((item) =>
              item.id === placeData.id ? { ...item, ...placeData, updatedAt: now } : item
            ),
            updatedAt: now,
          };
          setCurrentDoc(updatedDoc);
          await saveItem("documents", currentDoc.id, updatedDoc);
        } else {
          await saveItem("places", placeData.id, { ...placeData, updatedAt: now });
        }
        if (loadVault) await loadVault();
        setEditPlaceModal(null);
      } catch (err) {
        console.error("Failed to save place:", err);
      }
    },
    [currentDoc, loadVault, setCurrentDoc]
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
