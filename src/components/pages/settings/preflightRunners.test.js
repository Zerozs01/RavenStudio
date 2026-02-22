import { describe, expect, it, vi } from "vitest";
import {
  runSQLiteDocumentsPreflight,
  runSQLiteEnginePreflight,
} from "./preflightRunners";

describe("preflightRunners", () => {
  it("returns error when db client is missing", async () => {
    const result = await runSQLiteEnginePreflight();
    expect(result).toEqual({
      ok: false,
      error: "Database client is unavailable",
    });
  });

  it("returns init failure for engine preflight", async () => {
    const db = {
      init: vi.fn().mockResolvedValue({ success: false, error: "init failed" }),
      preflight: vi.fn(),
    };

    const result = await runSQLiteEnginePreflight({ db });

    expect(result).toEqual({ ok: false, error: "init failed" });
    expect(db.preflight).not.toHaveBeenCalled();
  });

  it("returns preflight failure for engine preflight", async () => {
    const db = {
      init: vi.fn().mockResolvedValue({ success: true }),
      preflight: vi.fn().mockResolvedValue({ success: false, error: "preflight failed" }),
    };

    const result = await runSQLiteEnginePreflight({ db });

    expect(result).toEqual({ ok: false, error: "preflight failed" });
  });

  it("returns normalized report for engine preflight success", async () => {
    const db = {
      init: vi.fn().mockResolvedValue({ success: true }),
      preflight: vi.fn().mockResolvedValue({
        success: true,
        stats: { documents: 8 },
        categories: [
          { sourceCategory: "documents", sqliteCount: 8, sourceCount: 9, missingCount: 1 },
          { sourceCategory: "tags", sqliteCount: 3, sourceCount: 3, missingCount: 0 },
        ],
      }),
    };

    const result = await runSQLiteEnginePreflight({ db });

    expect(result.ok).toBe(true);
    expect(result.stats).toEqual({ documents: 8 });
    expect(result.critical).toHaveLength(1);
    expect(result.mismatch).toHaveLength(1);
    expect(db.preflight).toHaveBeenCalledWith({
      includeIdSamples: false,
      includeSoftDeleted: false,
    });
  });

  it("passes custom preflight options for engine preflight", async () => {
    const db = {
      init: vi.fn().mockResolvedValue({ success: true }),
      preflight: vi.fn().mockResolvedValue({
        success: true,
        stats: {},
        categories: [],
      }),
    };

    await runSQLiteEnginePreflight({
      db,
      includeIdSamples: true,
      includeSoftDeleted: true,
    });

    expect(db.preflight).toHaveBeenCalledWith({
      includeIdSamples: true,
      includeSoftDeleted: true,
    });
  });

  it("returns documents preflight counts from category row", async () => {
    const db = {
      init: vi.fn().mockResolvedValue({ success: true }),
      preflight: vi.fn().mockResolvedValue({
        success: true,
        stats: { documents: 2 },
        categories: [{ sourceCategory: "documents", sqliteCount: 11, sourceCount: 13 }],
      }),
    };

    const result = await runSQLiteDocumentsPreflight({ db });

    expect(result).toEqual({
      ok: true,
      stats: { documents: 2 },
      sqliteDocuments: 11,
      vaultDocuments: 13,
    });
    expect(db.preflight).toHaveBeenCalledWith({
      includeIdSamples: false,
      includeSoftDeleted: false,
    });
  });

  it("returns preflight failure for documents mode", async () => {
    const db = {
      init: vi.fn().mockResolvedValue({ success: true }),
      preflight: vi.fn().mockResolvedValue({ success: false }),
    };

    const result = await runSQLiteDocumentsPreflight({ db });

    expect(result).toEqual({
      ok: false,
      error: "Failed to run SQLite preflight",
    });
  });
});
