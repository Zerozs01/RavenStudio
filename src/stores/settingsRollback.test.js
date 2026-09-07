/** @format */

/**
 * Settings Store SQLite Rollback Safety Tests
 * Phase A (P0) SQLite Cutover Hardening
 *
 * Verifies:
 * - setUseSQLite(false) resets sqliteDocumentsEnabled
 * - setSqliteMigrated(false) resets sqliteDocumentsEnabled
 * - setSqliteDocumentsEnabled guards: only enabled when both useSQLite + sqliteMigrated
 */
import { describe, it, expect, beforeEach } from "vitest";

// ── Inline simulation of useSettingsStore logic ──
// We test the raw state transition logic without Zustand runtime.

const createSettingsState = (overrides = {}) => ({
  useSQLite: false,
  sqliteMigrated: false,
  sqliteDocumentsEnabled: false,
  ...overrides,
});

const setUseSQLite = (state, enabled) => ({
  ...state,
  useSQLite: enabled,
  // Safety: documents-on-SQLite cannot stay enabled when engine is off.
  sqliteDocumentsEnabled: enabled ? state.sqliteDocumentsEnabled : false,
});

const setSqliteMigrated = (state, migrated) => ({
  ...state,
  sqliteMigrated: migrated,
  // Safety: disable experimental documents path if migration state is reset.
  sqliteDocumentsEnabled: migrated ? state.sqliteDocumentsEnabled : false,
});

const setSqliteDocumentsEnabled = (state, enabled) => ({
  ...state,
  sqliteDocumentsEnabled:
    state.useSQLite && state.sqliteMigrated ? enabled : false,
});

// ── Tests ──

describe("SQLite Rollback Safety", () => {
  let state;

  beforeEach(() => {
    // Start with a fully enabled state
    state = createSettingsState({
      useSQLite: true,
      sqliteMigrated: true,
      sqliteDocumentsEnabled: true,
    });
  });

  it("setUseSQLite(false) disables sqliteDocumentsEnabled", () => {
    const next = setUseSQLite(state, false);
    expect(next.useSQLite).toBe(false);
    expect(next.sqliteDocumentsEnabled).toBe(false);
  });

  it("setUseSQLite(true) preserves existing sqliteDocumentsEnabled", () => {
    const withDocsOn = createSettingsState({
      useSQLite: false,
      sqliteMigrated: true,
      sqliteDocumentsEnabled: true,
    });
    const next = setUseSQLite(withDocsOn, true);
    expect(next.useSQLite).toBe(true);
    expect(next.sqliteDocumentsEnabled).toBe(true);
  });

  it("setSqliteMigrated(false) disables sqliteDocumentsEnabled", () => {
    const next = setSqliteMigrated(state, false);
    expect(next.sqliteMigrated).toBe(false);
    expect(next.sqliteDocumentsEnabled).toBe(false);
  });

  it("setSqliteMigrated(true) preserves existing sqliteDocumentsEnabled", () => {
    const next = setSqliteMigrated(state, true);
    expect(next.sqliteMigrated).toBe(true);
    expect(next.sqliteDocumentsEnabled).toBe(true);
  });

  it("setSqliteDocumentsEnabled(true) only works when engine + migration are both on", () => {
    const base = createSettingsState({
      useSQLite: true,
      sqliteMigrated: true,
      sqliteDocumentsEnabled: false,
    });
    const next = setSqliteDocumentsEnabled(base, true);
    expect(next.sqliteDocumentsEnabled).toBe(true);
  });

  it("setSqliteDocumentsEnabled(true) blocked when useSQLite is false", () => {
    const base = createSettingsState({
      useSQLite: false,
      sqliteMigrated: true,
      sqliteDocumentsEnabled: false,
    });
    const next = setSqliteDocumentsEnabled(base, true);
    expect(next.sqliteDocumentsEnabled).toBe(false);
  });

  it("setSqliteDocumentsEnabled(true) blocked when sqliteMigrated is false", () => {
    const base = createSettingsState({
      useSQLite: true,
      sqliteMigrated: false,
      sqliteDocumentsEnabled: false,
    });
    const next = setSqliteDocumentsEnabled(base, true);
    expect(next.sqliteDocumentsEnabled).toBe(false);
  });

  it("full rollback sequence: off → off → off", () => {
    // 1. Turn off SQLite engine
    let next = setUseSQLite(state, false);
    expect(next).toEqual({
      useSQLite: false,
      sqliteMigrated: true,
      sqliteDocumentsEnabled: false,
    });

    // 2. Turn off migration status (optional but should be safe)
    next = setSqliteMigrated(next, false);
    expect(next).toEqual({
      useSQLite: false,
      sqliteMigrated: false,
      sqliteDocumentsEnabled: false,
    });

    // 3. Attempt to re-enable docs should be blocked
    next = setSqliteDocumentsEnabled(next, true);
    expect(next.sqliteDocumentsEnabled).toBe(false);
  });

  it("dispatches raven:settings-changed event on window", async () => {
    const { notifySettingsChanged } = await import("./useSettingsStore");
    const listener = vi.fn();
    window.addEventListener("raven:settings-changed", listener);
    notifySettingsChanged();
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener("raven:settings-changed", listener);
  });
});
