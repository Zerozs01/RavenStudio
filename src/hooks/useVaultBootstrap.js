/** @format */

import { useEffect } from "react";
import db from "../utils/database";

export const useVaultBootstrap = ({
  setSqliteMigrated,
  setUseSQLite,
  setSqliteDocumentsEnabled,
}) => {
  useEffect(() => {
    const bootstrapNewVaultStorageMode = async () => {
      try {
        const persisted = localStorage.getItem("raven-settings");
        if (persisted) return;

        const initResult = await db.init();
        if (!initResult?.success) return;

        const preflight = await db.preflight();
        if (!preflight?.success) return;

        const totalActiveSource = (preflight.categories || []).reduce(
          (sum, item) => sum + Number(item.sourceCount || 0),
          0,
        );
        if (totalActiveSource > 0) return;

        setSqliteMigrated(true);
        setUseSQLite(true);
        setSqliteDocumentsEnabled(true);
      } catch (error) {
        console.warn("SQLite bootstrap skipped:", error);
      }
    };

    bootstrapNewVaultStorageMode();
  }, [setSqliteDocumentsEnabled, setSqliteMigrated, setUseSQLite]);
};
