/** @format */

import { describe, expect, it } from "vitest";
import {
  buildMigrationCategoryReport,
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
      mismatch: [
        { label: "Tags", sqliteCount: 3, vaultCount: 3, extraCount: 1 },
      ],
    });

    expect(message).toContain(
      "Preflight found coverage mismatches: Tags 3/3 (extra 1)",
    );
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
          sqliteInferredSoftDeletedCount: 1,
          missingCount: 1,
          extraCount: 0,
          missingIdsSample: ["doc_1"],
        },
        {
          sourceCategory: "tags",
          sqliteCount: 3,
          sourceCount: 3,
          missingCount: 1,
          extraCount: 1,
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
        missingIdsSample: ["doc_1"],
        sqliteInferredSoftDeletedCount: 1,
      }),
    );
    expect(report.mismatch).toHaveLength(2);
    expect(report.critical).toHaveLength(2);
  });

  it("marks mismatch when counts are equal but IDs differ", () => {
    const report = buildSQLitePreflightReport({
      categories: [
        {
          sourceCategory: "characters",
          sqliteCount: 12,
          sourceCount: 12,
          missingCount: 2,
          extraCount: 2,
        },
      ],
    });

    expect(report.mismatch).toHaveLength(1);
    expect(report.mismatch[0]).toEqual(
      expect.objectContaining({
        key: "characters",
        sqliteCount: 12,
        vaultCount: 12,
        missingCount: 2,
        extraCount: 2,
      }),
    );
  });

  it("extracts documents coverage using category when present", () => {
    const result = buildSQLiteDocumentsCoverage({
      stats: { documents: 2 },
      categories: [
        { sourceCategory: "documents", sqliteCount: 9, sourceCount: 10 },
      ],
    });

    expect(result).toEqual({
      stats: { documents: 2 },
      sqliteDocuments: 9,
      vaultDocuments: 10,
    });
  });

  it("builds migration category report with id previews", () => {
    const report = buildMigrationCategoryReport(
      {
        documents: {
          sourceCount: 10,
          migratedCount: 8,
          sourceSoftDeletedCount: 2,
          skippedItems: 1,
          failedIds: ["doc_a", "doc_b"],
          missingIds: ["doc_c"],
          extraCount: 2,
          extraIdsSample: ["doc_x", "doc_y"],
          isValid: false,
        },
      },
      { previewLimit: 1 },
    );

    expect(report).toEqual([
      expect.objectContaining({
        key: "documents",
        label: "Documents",
        sourceCount: 10,
        migratedCount: 8,
        sourceSoftDeletedCount: 2,
        skippedItems: 1,
        failedCount: 2,
        missingCount: 1,
        extraCount: 2,
        failedIdsPreview: ["doc_a"],
        missingIdsPreview: ["doc_c"],
        extraIdsPreview: ["doc_x"],
        isValid: false,
      }),
    ]);
  });

  it("handles null or missing entries in migration results gracefully (edge case)", () => {
    const report = buildMigrationCategoryReport({
      empty: null,
      missingCount: {
        sourceCount: 5,
        migratedCount: 5,
        // no missingCount property, should default to 0
      },
      textVal: "should be ignored and return zero counts",
    });

    expect(report).toEqual([
      expect.objectContaining({
        key: "empty",
        sourceCount: 0,
        migratedCount: 0,
        isValid: true,
      }),
      expect.objectContaining({
        key: "missingCount",
        sourceCount: 5,
        migratedCount: 5,
        missingCount: 0,
        extraCount: 0,
        isValid: true,
      }),
      expect.objectContaining({
        key: "textVal",
        sourceCount: 0,
        migratedCount: 0,
        isValid: true,
      }),
    ]);
  });
});
