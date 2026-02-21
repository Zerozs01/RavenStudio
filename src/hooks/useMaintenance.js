/** @format */

import { showAlert } from "../utils/dialogs";

export const useMaintenance = ({ runOrphanTagCleanupIO }) => {
  const runOrphanTagCleanup = async () => {
    try {
      const cleanedCount = await runOrphanTagCleanupIO();
      await showAlert({
        title: "Maintenance Complete",
        message: `Cleaned ${cleanedCount} orphaned item references.`,
        type: "info",
      });
    } catch (err) {
      console.error("Orphan tag cleanup failed:", err);
      void showAlert({
        title: "Maintenance Failed",
        message: err.message,
        type: "error",
      });
    }
  };

  return { runOrphanTagCleanup };
};
