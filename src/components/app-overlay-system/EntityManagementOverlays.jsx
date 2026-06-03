import React, { useState, useCallback, useMemo } from "react";
import { MapPin, User } from "lucide-react";
import {
  DeleteEntityConfirmModal,
  DeleteGlobalItemModal,
  ImportCharacterModal,
  ImportPlaceModal,
} from "../ui";
import {
  useUIStore,
  useDocumentStore,
  useCharacterStore,
  usePlaceStore,
  useVaultStore,
} from "../../stores";
import { deleteItem, getItem, getStorageBackend, saveItem } from "../../utils/storageAdapter";
import { requireIpcRenderer } from "../../utils/electronBridge";
import { useVaultGlobalDeleteCleanup } from "../../hooks/vault-io/useVaultGlobalDeleteCleanup";
import { flattenResearchItemsContextual } from "../../utils/researchUtils";

const ipcRenderer = requireIpcRenderer();

const EntityManagementOverlays = () => {
  const { modals, setModals } = useUIStore();
  const currentDoc = useDocumentStore((state) => state.currentDoc);

  // Character Store
  const {
    showImportCharModal,
    setShowImportCharModal,
    deleteCharConfirm,
    setDeleteCharConfirm,
    deleteProjectCharacter,
    deleteGlobalCharConfirm,
    setDeleteGlobalCharConfirm,
    deleteGlobalCharacter: deleteGlobalCharacterAction,
    importGlobalCharacter,
    getActiveCharacters,
  } = useCharacterStore();

  // Place Store
  const {
    showImportPlaceModal,
    setShowImportPlaceModal,
    deleteGlobalPlaceConfirm,
    setDeleteGlobalPlaceConfirm,
    deleteGlobalPlace: deleteGlobalPlaceAction,
    deleteProjectPlaceConfirm,
    setDeleteProjectPlaceConfirm,
    removePlaceFromProject,
    importGlobalPlace,
    getActivePlaces,
  } = usePlaceStore();

  // Vault Store & global deletion hooks
  const loadVault = useVaultStore((state) => state.loadVault);
  const dbTags = useVaultStore((state) => state.dbTags || []);
  const dbDocuments = useVaultStore((state) => state.dbDocuments || []);
  const dbResearch = useVaultStore((state) => state.dbResearch || []);
  const dbCanvases = useVaultStore((state) => state.dbCanvases || []);
  const setDbTags = useVaultStore((state) => state.setDbTags);
  const setDbDocuments = useVaultStore((state) => state.setDbDocuments);
  const setDbPlaces = usePlaceStore((state) => state.setDbPlaces);
  const setDbCharacters = useCharacterStore((state) => state.setDbCharacters);

  const deleteVaultItem = useCallback(async (category, id) => {
    await deleteItem(category, id);
  }, []);

  const saveVaultItem = useCallback(async (category, id, data) => {
    await saveItem(category, id, data);
  }, []);

  const getFullVaultItem = useCallback(async (category, id) => {
    const backend = await getStorageBackend();
    if (backend === "sqlite") {
      return getItem(category, id);
    }
    return ipcRenderer.invoke("vault:getFullItem", { category, id });
  }, []);

  const deleteCharacterTimelineEntries = useCallback(async (characterIds = []) => {
    const ids = [...new Set((characterIds || []).filter(Boolean))];
    for (const characterId of ids) {
      await ipcRenderer.invoke("db:relTimeline:deleteByChar", { characterId });
    }
  }, []);

  const notifyVaultChange = useCallback(() => {
    window.dispatchEvent(new CustomEvent("raven:refresh-vault"));
    loadVault();
  }, [loadVault]);

  const { deleteGlobalItemWithCleanup } = useVaultGlobalDeleteCleanup({
    loadVault,
    deleteVaultItem,
    getFullVaultItem,
    saveVaultItem,
    setDbTags,
    setDbPlaces,
    setDbCharacters,
    setDbDocuments,
    deleteCharacterTimelineEntries,
  });

  // Local state for delete confirmation text
  const [deleteInputName, setDeleteInputName] = useState("");

  const handleConfirmDeleteGlobal = useCallback(async () => {
    const target = modals.data;
    if (!target || !target.id) {
      console.error("[handleConfirmDeleteGlobal] target is invalid or has no id:", target);
      setModals({ active: null, data: null });
      setDeleteInputName("");
      return;
    }

    await deleteGlobalItemWithCleanup({
      target,
      documents: dbDocuments,
      tags: dbTags,
      notifyVaultChange,
    });

    setModals({ active: null, data: null });
    setDeleteInputName("");
  }, [modals.data, dbDocuments, dbTags, notifyVaultChange, deleteGlobalItemWithCleanup, setModals]);

  // Derived state for modals
  const deleteModalTarget = modals.active === "deleteItem" ? modals.data : null;

  const allTaggableItems = useMemo(() => [
    ...dbDocuments,
    ...flattenResearchItemsContextual(dbResearch),
    ...(dbCanvases || []).map((c) => ({ ...c, _source: "canvas", title: c.name, type: "canvas" })),
  ], [dbDocuments, dbResearch, dbCanvases]);

  const deleteModalUsageCount = useMemo(() => {
    return deleteModalTarget?._type === "tag"
      ? allTaggableItems.filter((item) => (item.tags || []).includes(deleteModalTarget.id)).length
      : 0;
  }, [deleteModalTarget, allTaggableItems]);

  const activeGlobalCharacters = getActiveCharacters();
  const activeGlobalPlaces = getActivePlaces();

  return (
    <>
      <ImportCharacterModal
        isOpen={showImportCharModal}
        characters={activeGlobalCharacters}
        currentDoc={currentDoc}
        onImport={importGlobalCharacter}
        onClose={() => setShowImportCharModal(false)}
      />

      <ImportPlaceModal
        isOpen={showImportPlaceModal}
        places={activeGlobalPlaces}
        currentDoc={currentDoc}
        onImport={importGlobalPlace}
        onClose={() => setShowImportPlaceModal(false)}
      />

      <DeleteEntityConfirmModal
        isOpen={!!deleteCharConfirm}
        title="ยืนยันการลบตัวละคร"
        subtitle="การกระทำนี้ไม่สามารถย้อนกลับได้"
        entityName={deleteCharConfirm?.char?.name || ""}
        entityMeta={deleteCharConfirm?.char?.role || "ไม่ระบุบทบาท"}
        imageSrc={deleteCharConfirm?.char?.avatar}
        fallbackIcon={<User size={20} className="text-red-400" />}
        inputValue={deleteCharConfirm?.inputValue || ""}
        onInputChange={(value) =>
          setDeleteCharConfirm({ ...deleteCharConfirm, inputValue: value })
        }
        promptLabel={`พิมพ์ "${deleteCharConfirm?.char?.name || ""}" เพื่อยืนยัน`}
        placeholder="พิมพ์ชื่อตัวละครที่นี่..."
        onCancel={() => setDeleteCharConfirm(null)}
        onConfirm={async () => {
          if (!deleteCharConfirm?.char?.id) return;
          await deleteProjectCharacter(deleteCharConfirm.char.id);
          setDeleteCharConfirm(null);
        }}
      />

      <DeleteEntityConfirmModal
        isOpen={!!deleteGlobalCharConfirm}
        title="ลบตัวละครจาก Global"
        warningText="⚠️ การกระทำนี้จะลบถาวรจากทุกโปรเจค!"
        subtitle="ตัวละครจะถูกลบออกจากฐานข้อมูลหลัก"
        entityName={deleteGlobalCharConfirm?.char?.name || ""}
        entityMeta={deleteGlobalCharConfirm?.char?.role || "ไม่ระบุบทบาท"}
        imageSrc={deleteGlobalCharConfirm?.char?.avatar}
        fallbackIcon={<User size={20} className="text-red-400" />}
        inputValue={deleteGlobalCharConfirm?.inputValue || ""}
        onInputChange={(value) =>
          setDeleteGlobalCharConfirm({ ...deleteGlobalCharConfirm, inputValue: value })
        }
        promptLabel={`พิมพ์ "${deleteGlobalCharConfirm?.char?.name || ""}" เพื่อยืนยัน`}
        placeholder="พิมพ์ชื่อตัวละครที่นี่..."
        onCancel={() => setDeleteGlobalCharConfirm(null)}
        onConfirm={async () => {
          if (!deleteGlobalCharConfirm?.char?.id) return;
          await deleteGlobalCharacterAction(deleteGlobalCharConfirm.char.id);
          setDeleteGlobalCharConfirm(null);
        }}
      />

      <DeleteEntityConfirmModal
        isOpen={!!deleteGlobalPlaceConfirm}
        title="ลบสถานที่จาก Global"
        warningText="⚠️ การกระทำนี้จะลบถาวรจากทุกโปรเจค!"
        subtitle="สถานที่จะถูกลบออกจากฐานข้อมูลหลัก"
        entityName={deleteGlobalPlaceConfirm?.place?.name || ""}
        entityMeta={deleteGlobalPlaceConfirm?.place?.type || "ไม่ระบุประเภท"}
        imageSrc={deleteGlobalPlaceConfirm?.place?.cover}
        fallbackIcon={<MapPin size={20} className="text-red-400" />}
        inputValue={deleteGlobalPlaceConfirm?.inputValue || ""}
        onInputChange={(value) =>
          setDeleteGlobalPlaceConfirm({ ...deleteGlobalPlaceConfirm, inputValue: value })
        }
        promptLabel="พิมพ์ชื่อสถานที่เพื่อยืนยัน:"
        onCancel={() => setDeleteGlobalPlaceConfirm(null)}
        onConfirm={async () => {
          if (!deleteGlobalPlaceConfirm?.place?.id) return;
          await deleteGlobalPlaceAction(deleteGlobalPlaceConfirm.place.id);
          setDeleteGlobalPlaceConfirm(null);
        }}
      />

      <DeleteEntityConfirmModal
        isOpen={!!deleteProjectPlaceConfirm}
        title="ลบสถานที่จากโปรเจค"
        warningText="⚠️ ไม่มีสำเนาใน Global - จะลบถาวร!"
        subtitle="การกระทำนี้ไม่สามารถย้อนกลับได้"
        entityName={deleteProjectPlaceConfirm?.place?.name || ""}
        entityMeta={deleteProjectPlaceConfirm?.place?.type || "ไม่ระบุประเภท"}
        imageSrc={deleteProjectPlaceConfirm?.place?.cover}
        fallbackIcon={<MapPin size={20} className="text-red-400" />}
        inputValue={deleteProjectPlaceConfirm?.inputValue || ""}
        onInputChange={(value) =>
          setDeleteProjectPlaceConfirm({ ...deleteProjectPlaceConfirm, inputValue: value })
        }
        promptLabel="พิมพ์ชื่อสถานที่เพื่อยืนยัน:"
        onCancel={() => setDeleteProjectPlaceConfirm(null)}
        onConfirm={async () => {
          if (!deleteProjectPlaceConfirm?.place?.id) return;
          await removePlaceFromProject(deleteProjectPlaceConfirm.place.id);
          setDeleteProjectPlaceConfirm(null);
        }}
      />

      <DeleteGlobalItemModal
        isOpen={modals.active === "deleteItem" && !!deleteModalTarget}
        target={deleteModalTarget}
        usageCount={deleteModalUsageCount}
        inputValue={deleteInputName}
        onInputChange={setDeleteInputName}
        onCancel={() => {
          setModals({ active: null, data: null });
          setDeleteInputName("");
        }}
        onConfirm={handleConfirmDeleteGlobal}
      />
    </>
  );
};

export default EntityManagementOverlays;
