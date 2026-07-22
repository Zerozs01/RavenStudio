import React from "react";
import AppContextMenu from "./AppContextMenu";
import AppModalSystem from "./AppModalSystem";
import VocabularyManager from "./VocabularyManager";
import BinderContextMenu from "./writing/BinderContextMenu";
import CharacterEditorOverlay from "./app-overlay-system/CharacterEditorOverlay";
import DeleteConfirmModal from "./app-overlay-system/DeleteConfirmModal";
import EntityManagementOverlays from "./app-overlay-system/EntityManagementOverlays";
import ResearchAndSearchOverlays from "./app-overlay-system/ResearchAndSearchOverlays";
import { useUIStore } from "../stores";

const AppOverlaySystem = ({
  openDocument,
  updateDocumentById,
  applyFormat,
  handleExport,
  executeExport,
  exportToGoogleDoc,
  insertText,
}) => {
  const { vocabManagerOpen, setVocabManagerOpen, isRawMode } = useUIStore();

  return (
    <>
      <BinderContextMenu />

      <DeleteConfirmModal />

      <AppModalSystem
        openDocument={openDocument}
        updateDocumentById={updateDocumentById}
        applyFormat={applyFormat}
        handleExport={handleExport}
        executeExport={executeExport}
        exportToGoogleDoc={exportToGoogleDoc}
        insertText={insertText}
      />

      <AppContextMenu
        updateDocumentById={updateDocumentById}
      />

      <VocabularyManager
        isOpen={vocabManagerOpen}
        onClose={() => setVocabManagerOpen(false)}
        onInsertWord={(word) => {
          insertText(word);
          setVocabManagerOpen(false);
        }}
        initialTone={isRawMode ? "iron" : "gold"}
      />

      <CharacterEditorOverlay />

      <EntityManagementOverlays />

      <ResearchAndSearchOverlays
        openDocument={openDocument}
        updateDocumentById={updateDocumentById}
      />
    </>
  );
};

export default AppOverlaySystem;
