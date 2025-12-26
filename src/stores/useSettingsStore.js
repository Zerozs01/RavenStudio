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

      // === ACTIONS ===
      setScreenshotProtection: (enabled) =>
        set({ screenshotProtection: enabled }),
      setSingleClickNav: (enabled) => set({ singleClickNav: enabled }),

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
