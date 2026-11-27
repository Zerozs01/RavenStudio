import React from "react";
import PosesTab from "./PosesTab";

const SceneSupportTab = ({
  atlasCat,
  setAtlasCat,
  dbAtlas,
  insertText,
  setModals,
  onApplyPose,
}) => {
  return (
    <div>
      <PosesTab
        atlasCat={atlasCat}
        setAtlasCat={setAtlasCat}
        dbAtlas={dbAtlas}
        insertText={insertText}
        setModals={setModals}
        onApplyPose={onApplyPose}
      />
    </div>
  );
};

export default SceneSupportTab;
