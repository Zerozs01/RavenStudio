/**
 * Settings Store - จัดการ Application Settings
 *
 * ใช้สำหรับ:
 * - User preferences
 * - Persistent settings (localStorage)
 *
 * @format
 */

import { create } from "zustand";
import { persist } from "zustand/middleware";

export const useSettingsStore = create(
  persist(
    (set) => ({
      // === SECURITY ===
      screenshotProtection: false,

      // === NAVIGATION ===
      singleClickNav: false,

      // === STORAGE (Phase 11) ===
      // Keep JSON as safe default until SQLite metadata parity is complete.
      useSQLite: false, // Toggle between SQLite and JSON files
      sqliteMigrated: false, // Track if migration has been done
      sqliteDocumentsEnabled: false, // Guarded rollout for documents-on-SQLite

      // === ACTIONS ===
      setScreenshotProtection: (enabled) =>
        set({ screenshotProtection: enabled }),
      setSingleClickNav: (enabled) => set({ singleClickNav: enabled }),

      // SQLite actions
      setUseSQLite: (enabled) =>
        set((state) => ({
          useSQLite: enabled,
          // Safety: documents-on-SQLite cannot stay enabled when engine is off.
          sqliteDocumentsEnabled: enabled
            ? state.sqliteDocumentsEnabled
            : false,
        })),
      setSqliteMigrated: (migrated) =>
        set((state) => ({
          sqliteMigrated: migrated,
          // Safety: disable experimental documents path if migration state is reset.
          sqliteDocumentsEnabled: migrated
            ? state.sqliteDocumentsEnabled
            : false,
        })),
      setSqliteDocumentsEnabled: (enabled) =>
        set((state) => ({
          sqliteDocumentsEnabled:
            state.useSQLite && state.sqliteMigrated ? enabled : false,
        })),

      toggleScreenshotProtection: () =>
        set((state) => ({
          screenshotProtection: !state.screenshotProtection,
        })),
      toggleSingleClickNav: () =>
        set((state) => ({
          singleClickNav: !state.singleClickNav,
        })),
    }),
    {
      name: "raven-settings", // localStorage key
    }
  )
);

export default useSettingsStore;
