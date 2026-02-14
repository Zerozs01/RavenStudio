import React from "react";
import { MapPin, User } from "lucide-react";
import {
  DeleteEntityConfirmModal,
  DeleteGlobalItemModal,
  ImportCharacterModal,
  ImportPlaceModal,
} from "../ui";

const EntityManagementOverlays = ({
  showImportCharModal,
  activeGlobalCharacters,
  currentDoc,
  importGlobalCharacter,
  setShowImportCharModal,
  showImportPlaceModal,
  activeGlobalPlaces,
  importGlobalPlace,
  setShowImportPlaceModal,
  deleteCharConfirm,
  setDeleteCharConfirm,
  deleteProjectCharacter,
  deleteGlobalCharConfirm,
  setDeleteGlobalCharConfirm,
  deleteGlobalCharacterAction,
  deleteGlobalPlaceConfirm,
  setDeleteGlobalPlaceConfirm,
  deleteGlobalPlaceAction,
  deleteProjectPlaceConfirm,
  setDeleteProjectPlaceConfirm,
  removePlaceFromProject,
  modals,
  deleteModalTarget,
  deleteModalUsageCount,
  deleteInputName,
  setDeleteInputName,
  setModals,
  handleConfirmDeleteGlobal,
}) => {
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
          setDeleteCharConfirm((prev) => ({ ...(prev || {}), inputValue: value }))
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
          setDeleteGlobalCharConfirm((prev) => ({ ...(prev || {}), inputValue: value }))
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
          setDeleteGlobalPlaceConfirm((prev) => ({ ...(prev || {}), inputValue: value }))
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
          setDeleteProjectPlaceConfirm((prev) => ({ ...(prev || {}), inputValue: value }))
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
