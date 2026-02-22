import { useState } from "react";
import {
  createEmptyColorPickerModal,
  createEmptyExportModal,
  createEmptyFileRenameModal,
  createEmptyPropertiesModal,
  createEmptyRenameModal,
  createEmptySubFolderModal,
  createEmptyTagEditorModal,
} from "../../utils/researchModalDefaults";

export const useResearchContextModals = () => {
  const [renameModal, setRenameModal] = useState(() => createEmptyRenameModal());
  const [fileRenameModal, setFileRenameModal] = useState(() =>
    createEmptyFileRenameModal()
  );
  const [propertiesModal, setPropertiesModal] = useState(() =>
    createEmptyPropertiesModal()
  );
  const [subFolderModal, setSubFolderModal] = useState(() =>
    createEmptySubFolderModal()
  );
  const [tagEditorModal, setTagEditorModal] = useState(() =>
    createEmptyTagEditorModal()
  );
  const [colorPickerModal, setColorPickerModal] = useState(() =>
    createEmptyColorPickerModal()
  );
  const [exportModal, setExportModal] = useState(() => createEmptyExportModal());

  return {
    renameModal,
    setRenameModal,
    resetRenameModal: () => setRenameModal(createEmptyRenameModal()),
    fileRenameModal,
    setFileRenameModal,
    resetFileRenameModal: () => setFileRenameModal(createEmptyFileRenameModal()),
    propertiesModal,
    setPropertiesModal,
    resetPropertiesModal: () => setPropertiesModal(createEmptyPropertiesModal()),
    subFolderModal,
    setSubFolderModal,
    resetSubFolderModal: () => setSubFolderModal(createEmptySubFolderModal()),
    tagEditorModal,
    setTagEditorModal,
    resetTagEditorModal: () => setTagEditorModal(createEmptyTagEditorModal()),
    colorPickerModal,
    setColorPickerModal,
    resetColorPickerModal: () => setColorPickerModal(createEmptyColorPickerModal()),
    exportModal,
    setExportModal,
    resetExportModal: () => setExportModal(createEmptyExportModal()),
  };
};

export default useResearchContextModals;
