import { describe, expect, it } from "vitest";
import {
  buildSQLiteDocumentsCoverage,
  buildSQLitePreflightReport,
  formatDocumentsPreflightMessage,
  formatMigrationResults,
  formatSQLiteEnginePreflightMessage,
} from "./preflightUtils";

describe("preflightUtils", () => {
  it("formats migration result entries with issue marker", () => {
    const message = formatMigrationResults({
      documents: { migratedCount: 8, sourceCount: 9, isValid: false },
      tags: 3,
    });

    expect(message).toContain("documents: 8/9 (issues)");
    expect(message).toContain("tags: 3");
  });

  it("builds engine preflight message for critical coverage gaps", () => {
    const message = formatSQLiteEnginePreflightMessage({
      critical: [{ label: "Documents", sqliteCount: 8, vaultCount: 9 }],
      mismatch: [],
    });

    expect(message).toContain("SQLite is missing data in: Documents 8/9");
  });

  it("builds engine preflight message for mismatch without critical gaps", () => {
    const message = formatSQLiteEnginePreflightMessage({
      critical: [],
      mismatch: [{ label: "Tags", sqliteCount: 3, vaultCount: 4 }],
    });

    expect(message).toContain("Preflight found count mismatches: Tags 3/4");
  });

  it("formats document preflight warning when sqlite lags vault", () => {
    const message = formatDocumentsPreflightMessage({
      sqliteDocuments: 5,
      vaultDocuments: 7,
    });

    expect(message).toContain("SQLite currently has 5 of 7 documents");
  });

  it("normalizes preflight category report and finds mismatch/critical sets", () => {
    const report = buildSQLitePreflightReport({
      stats: { documents: 8, tags: 3 },
      categories: [
        {
          sourceCategory: "documents",
          sqliteCount: 8,
          sourceCount: 9,
          missingCount: 1,
          extraCount: 0,
        },
        {
          sourceCategory: "tags",
          sqliteCount: 3,
          sourceCount: 3,
          missingCount: 0,
          extraCount: 0,
        },
      ],
    });

    expect(report.stats).toEqual({ documents: 8, tags: 3 });
    expect(report.categories[0]).toEqual(
      expect.objectContaining({
        key: "documents",
        label: "Documents",
        sqliteCount: 8,
        vaultCount: 9,
        missingCount: 1,
      })
    );
    expect(report.mismatch).toHaveLength(1);
    expect(report.critical).toHaveLength(1);
  });

  it("extracts documents coverage using category when present", () => {
    const result = buildSQLiteDocumentsCoverage({
      stats: { documents: 2 },
      categories: [{ sourceCategory: "documents", sqliteCount: 9, sourceCount: 10 }],
    });

    expect(result).toEqual({
      stats: { documents: 2 },
      sqliteDocuments: 9,
      vaultDocuments: 10,
    });
  });
});

