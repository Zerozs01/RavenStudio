/**
 * @vitest-environment jsdom
 */
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { describe, expect, it, vi, beforeEach } from "vitest";
import StorageEngineSection from "./StorageEngineSection";
import { useSettingsStore } from "../../../stores";
import { requireIpcRenderer } from "../../../utils/electronBridge";
import * as preflightRunners from "./preflightRunners";

vi.mock("../../../stores", () => ({
  useSettingsStore: vi.fn(),
}));

vi.mock("./preflightUtils", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    formatSQLiteEnginePreflightMessage: vi.fn(),
    formatDocumentsPreflightMessage: vi.fn(),
  };
});

const hoistedMocks = vi.hoisted(() => ({
  invoke: vi.fn((channel, args) => {
    console.log("INVOKE CALLED:", channel, args);
    return Promise.resolve(true);
  }),
}));

vi.mock("../../../utils/electronBridge", () => ({
  requireIpcRenderer: vi.fn(() => ({
    invoke: hoistedMocks.invoke
  })),
}));

// Mock the db object
vi.mock("../../../utils/database", () => ({
  default: {
    init: vi.fn().mockResolvedValue({ success: true, stats: { characters: 5 } }),
    migrate: vi.fn().mockResolvedValue({ success: true, summary: { totalMigrated: 10 } }),
    stats: vi.fn().mockResolvedValue({ documents: 2 }),
  },
}));

vi.mock("./preflightRunners", () => ({
  runSQLiteDocumentsPreflight: vi.fn(),
  runSQLiteEnginePreflight: vi.fn(),
}));

describe("StorageEngineSection Smoke Tests", () => {
  let mockSetUseSQLite;
  let mockSetSqliteMigrated;
  let mockSetSqliteDocumentsEnabled;

  beforeEach(() => {
    hoistedMocks.invoke.mockReset();
    hoistedMocks.invoke.mockResolvedValue(true);
    
    mockSetUseSQLite = vi.fn();
    mockSetSqliteMigrated = vi.fn();
    mockSetSqliteDocumentsEnabled = vi.fn();

    useSettingsStore.mockReturnValue({
      useSQLite: false,
      sqliteMigrated: false,
      sqliteDocumentsEnabled: false,
      setUseSQLite: mockSetUseSQLite,
      setSqliteMigrated: mockSetSqliteMigrated,
      setSqliteDocumentsEnabled: mockSetSqliteDocumentsEnabled,
    });

    preflightRunners.runSQLiteEnginePreflight.mockResolvedValue({
      ok: true,
      stats: { characters: 5 },
      categories: [],
    });

    preflightRunners.runSQLiteDocumentsPreflight.mockResolvedValue({
      ok: true,
      stats: { documents: 2 },
    });
  });

  it("renders correctly with default settings", () => {
    render(<StorageEngineSection />);
    expect(screen.getByText("Storage Engine")).toBeTruthy();
    expect(screen.getByText("Use SQLite Database")).toBeTruthy();
  });

  it("prompts for migration if enabling SQLite without being migrated", async () => {
    render(<StorageEngineSection />);
    
    // Attempt to toggle SQLite
    const toggleButton = screen.getAllByRole("button")[0]; // the first button is the toggle
    fireEvent.click(toggleButton);

    // It should open a confirm dialog
    await waitFor(() => {
      expect(hoistedMocks.invoke).toHaveBeenCalledWith("dialog:confirm", expect.objectContaining({
        title: "Enable SQLite",
      }));
    });
  });

  it("runs preflight and enables SQLite if already migrated", async () => {
    useSettingsStore.mockReturnValue({
      useSQLite: false,
      sqliteMigrated: true,
      sqliteDocumentsEnabled: false,
      setUseSQLite: mockSetUseSQLite,
      setSqliteMigrated: mockSetSqliteMigrated,
      setSqliteDocumentsEnabled: mockSetSqliteDocumentsEnabled,
    });

    render(<StorageEngineSection />);
    
    // Toggle SQLite
    const toggleButton = screen.getAllByRole("button")[0];
    fireEvent.click(toggleButton);

    await waitFor(() => {
      expect(preflightRunners.runSQLiteEnginePreflight).toHaveBeenCalled();
      expect(hoistedMocks.invoke).toHaveBeenCalledWith("dialog:confirm", expect.objectContaining({
        title: "Enable SQLite",
      }));
    });
  });

  it("handles migration flow correctly", async () => {
    render(<StorageEngineSection />);
    
    // Click 'Migrate Now' button. Use getAllByText as there's a title with same words maybe
    const migrateBtn = screen.getAllByText(/Migrate Now/)[0];
    fireEvent.click(migrateBtn);

    await waitFor(() => {
      expect(hoistedMocks.invoke).toHaveBeenCalledWith("dialog:confirm", expect.objectContaining({
        title: "Migrate to SQLite",
      }));
    });
  });

  it("disables Documents on SQLite if SQLite is not enabled", () => {
    useSettingsStore.mockReturnValue({
      useSQLite: false,
      sqliteMigrated: true,
      sqliteDocumentsEnabled: false,
      setUseSQLite: mockSetUseSQLite,
      setSqliteMigrated: mockSetSqliteMigrated,
      setSqliteDocumentsEnabled: mockSetSqliteDocumentsEnabled,
    });

    render(<StorageEngineSection />);
    
    // Fourth button is Documents on SQLite
    const docToggle = screen.getAllByRole("button")[3];
    expect(docToggle.disabled).toBeTruthy();
  });

  it("enables Documents on SQLite when permitted and preflight passes", async () => {
    useSettingsStore.mockReturnValue({
      useSQLite: true,
      sqliteMigrated: true,
      sqliteDocumentsEnabled: false,
      setUseSQLite: mockSetUseSQLite,
      setSqliteMigrated: mockSetSqliteMigrated,
      setSqliteDocumentsEnabled: mockSetSqliteDocumentsEnabled,
    });

    render(<StorageEngineSection />);
    
    const buttons = screen.getAllByRole("button");
    const docToggle = buttons[buttons.length - 1]; // Last button
    fireEvent.click(docToggle);

    await waitFor(() => {
      expect(preflightRunners.runSQLiteDocumentsPreflight).toHaveBeenCalled();
      expect(hoistedMocks.invoke).toHaveBeenCalledWith("dialog:confirm", expect.objectContaining({
        title: "Enable Documents on SQLite",
      }));
    });
  });
});
