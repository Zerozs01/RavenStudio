import React, { memo } from "react";

import ResearchBrowserModal from "../../ResearchBrowserModal";
import EdgeEditorModal from "./EdgeEditorModal";
import ScenePickerModal from "./ScenePickerModal";

const CanvasWorkspaceModals = memo(({
  editingEdge,
  onCloseEdgeEditor,
  edgeLabelInput,
  setEdgeLabelInput,
  edgeStyleInput,
  setEdgeStyleInput,
  edgeDashedInput,
  setEdgeDashedInput,
  edgeNoteInput,
  setEdgeNoteInput,
  onDeleteEdge,
  onApplyEdge,
  edgeStyles,
  relationshipPresets,
  scenePicker,
  scenes,
  onCloseScenePicker,
  onSelectScene,
  showResearchBrowser,
  onCloseResearchBrowser,
  onSelectResearchImage,
}) => {
  return (
    <>
      <EdgeEditorModal
        editingEdge={editingEdge}
        onClose={onCloseEdgeEditor}
        edgeLabelInput={edgeLabelInput}
        setEdgeLabelInput={setEdgeLabelInput}
        edgeStyleInput={edgeStyleInput}
        setEdgeStyleInput={setEdgeStyleInput}
        edgeDashedInput={edgeDashedInput}
        setEdgeDashedInput={setEdgeDashedInput}
        edgeNoteInput={edgeNoteInput}
        setEdgeNoteInput={setEdgeNoteInput}
        onDeleteEdge={onDeleteEdge}
        onApplyEdge={onApplyEdge}
        edgeStyles={edgeStyles}
        relationshipPresets={relationshipPresets}
      />

      <ScenePickerModal
        scenePicker={scenePicker}
        scenes={scenes}
        onClose={onCloseScenePicker}
        onSelectScene={onSelectScene}
      />

      <ResearchBrowserModal
        isOpen={showResearchBrowser}
        onClose={onCloseResearchBrowser}
        onSelectImage={onSelectResearchImage}
      />
    </>
  );
});

export default CanvasWorkspaceModals;
