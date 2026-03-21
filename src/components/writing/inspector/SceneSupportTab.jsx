import React from "react";
import PosesTab from "./PosesTab";
import AftermathTab from "./AftermathTab";

const SceneSupportTab = ({
  atlasCat,
  setAtlasCat,
  dbAtlas,
  insertText,
  selectedAftermath,
  setSelectedAftermath,
}) => {
  return (
    <div className="space-y-5">
      <PosesTab
        atlasCat={atlasCat}
        setAtlasCat={setAtlasCat}
        dbAtlas={dbAtlas}
        insertText={insertText}
      />

      <div className="border-t border-white/5 pt-4">
        <AftermathTab
          insertText={insertText}
          selectedAftermath={selectedAftermath}
          setSelectedAftermath={setSelectedAftermath}
        />
      </div>
    </div>
  );
};

export default SceneSupportTab;
