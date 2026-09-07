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
import {
  DEFAULT_HOME_BANNER_MASK_OPACITY,
  DEFAULT_HOME_BANNER_POSITION,
  DEFAULT_HOME_BANNER_URL,
  normalizeHomeBannerMaskOpacity,
  normalizeHomeBannerPosition,
  normalizeHomeBannerUrl,
} from "../constants/homeBanner";
import { normalizeSomaticCueCustomSuggestions } from "../utils/somaticCuePrompt";

export const notifySettingsChanged = () => {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new CustomEvent("raven:settings-changed"));
  }
};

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

      // === HOME BANNER ===
      homeBannerCover: DEFAULT_HOME_BANNER_URL,
      homeBannerHistory: [],
      homeBannerMaskOpacity: DEFAULT_HOME_BANNER_MASK_OPACITY,
      homeBannerPosition: DEFAULT_HOME_BANNER_POSITION,
      somaticCueCustomSuggestions: normalizeSomaticCueCustomSuggestions(),
      vocabularyAftermathExpanded: true,

      // === ACTIONS ===
      setScreenshotProtection: (enabled) =>
        set({ screenshotProtection: enabled }),
      setSingleClickNav: (enabled) => set({ singleClickNav: enabled }),

      // SQLite actions
      setUseSQLite: (enabled) => {
        set((state) => ({
          useSQLite: enabled,
          // Safety: documents-on-SQLite cannot stay enabled when engine is off.
          sqliteDocumentsEnabled: enabled
            ? state.sqliteDocumentsEnabled
            : false,
        }));
        notifySettingsChanged();
      },
      setSqliteMigrated: (migrated) => {
        set((state) => ({
          sqliteMigrated: migrated,
          // Safety: disable experimental documents path if migration state is reset.
          sqliteDocumentsEnabled: migrated
            ? state.sqliteDocumentsEnabled
            : false,
        }));
        notifySettingsChanged();
      },
      setSqliteDocumentsEnabled: (enabled) => {
        set((state) => ({
          sqliteDocumentsEnabled:
            state.useSQLite && state.sqliteMigrated ? enabled : false,
        }));
        notifySettingsChanged();
      },
      setHomeBannerCover: (url) =>
        set({
          homeBannerCover: normalizeHomeBannerUrl(url),
        }),
      setHomeBannerMaskOpacity: (opacity) =>
        set({
          homeBannerMaskOpacity: normalizeHomeBannerMaskOpacity(opacity),
        }),
      setHomeBannerPosition: (position) =>
        set({
          homeBannerPosition: normalizeHomeBannerPosition(position),
        }),
      setSomaticCueCustomSuggestions: (value) =>
        set((state) => ({
          somaticCueCustomSuggestions: normalizeSomaticCueCustomSuggestions(
            typeof value === "function"
              ? value(state.somaticCueCustomSuggestions)
              : value,
          ),
        })),
      setVocabularyAftermathExpanded: (expanded) =>
        set({
          vocabularyAftermathExpanded: Boolean(expanded),
        }),
      addHomeBannerHistory: (url) =>
        set((state) => {
          const normalized = normalizeHomeBannerUrl(url);
          if (!normalized || normalized === DEFAULT_HOME_BANNER_URL) {
            return state;
          }

          const nextHistory = [
            normalized,
            ...(state.homeBannerHistory || []).filter((item) => item !== normalized),
          ].slice(0, 12);

          return {
            homeBannerCover: normalized,
            homeBannerHistory: nextHistory,
          };
        }),
      removeHomeBannerHistory: (url) =>
        set((state) => {
          const normalized = normalizeHomeBannerUrl(url);
          const nextHistory = (state.homeBannerHistory || []).filter(
            (item) => item !== normalized
          );

          return {
            homeBannerHistory: nextHistory,
            homeBannerCover:
              state.homeBannerCover === normalized
                ? DEFAULT_HOME_BANNER_URL
                : state.homeBannerCover,
          };
        }),
      resetHomeBannerCover: () =>
        set({
          homeBannerCover: DEFAULT_HOME_BANNER_URL,
        }),
      resetHomeBannerMaskOpacity: () =>
        set({
          homeBannerMaskOpacity: DEFAULT_HOME_BANNER_MASK_OPACITY,
        }),
      resetHomeBannerPosition: () =>
        set({
          homeBannerPosition: DEFAULT_HOME_BANNER_POSITION,
        }),

      toggleScreenshotProtection: () =>
        set((state) => ({
          screenshotProtection: !state.screenshotProtection,
        })),
      toggleSingleClickNav: () =>
        set((state) => ({
          singleClickNav: !state.singleClickNav,
        })),
      toggleVocabularyAftermathExpanded: () =>
        set((state) => ({
          vocabularyAftermathExpanded: !state.vocabularyAftermathExpanded,
        })),
    }),
    {
      name: "raven-settings", // localStorage key
    }
  )
);

export default useSettingsStore;
