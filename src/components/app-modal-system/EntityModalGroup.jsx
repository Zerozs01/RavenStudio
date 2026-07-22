import React from "react";
import CharacterProfileModal from "../CharacterProfileModal";
import PlaceProfileModal from "../PlaceProfileModal";
import { useModalSubmit } from "../../hooks/useModalSubmit";

const EntityModalGroup = ({
  modals,
  closeModals,
  saveToVault,
  currentDoc,
  updateDocumentById,
  setQuickViewPlace,
}) => {
  const { wrapSubmit } = useModalSubmit(closeModals);

  const handleSaveCharacter = wrapSubmit(async (data) => {
    const saveData = {
      id: data.id || modals.data?.id,
      ...data,
    };
    await saveToVault("characters", saveData);
  });

  const handleSavePlace = wrapSubmit(async (data) => {
    const projectId = modals.data?.projectId || null;
    const isProjectPlace = !!projectId;

    const saveData = {
      id:
        data.id ||
        modals.data?.id ||
        "place_" + Date.now() + "_" + Math.random().toString(36).substr(2, 9),
      ...data,
      projectId,
      updatedAt: new Date().toISOString(),
    };

    if (isProjectPlace) {
      if (currentDoc && currentDoc.id === projectId) {
        await updateDocumentById(
          projectId,
          (fullDoc) => {
            const places = fullDoc.places || [];
            const idx = places.findIndex((p) => p.id === saveData.id);
            const newPlaces =
              idx === -1
                ? [...places, saveData]
                : places.map((p, i) => (i === idx ? saveData : p));

            return {
              ...fullDoc,
              places: newPlaces,
              updatedAt: new Date().toISOString(),
            };
          },
          { refreshVault: true }
        );
      }
    } else {
      await saveToVault("places", saveData);
    }

    setQuickViewPlace(null);
  });

  if (modals.active === "editChar" || modals.active === "addChar") {
    return (
      <CharacterProfileModal
        initialData={modals.data}
        onClose={closeModals}
        projectId={currentDoc?.id}
        onSave={handleSaveCharacter}
      />
    );
  }

  if (modals.active === "addPlace" || modals.active === "editPlace") {
    return (
      <PlaceProfileModal
        initialData={modals.data}
        onClose={closeModals}
        onSave={handleSavePlace}
      />
    );
  }

  return null;
};

export default EntityModalGroup;
