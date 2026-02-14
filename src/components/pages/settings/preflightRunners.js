import {
  SQLITE_PREFLIGHT_CATEGORIES,
  buildSQLiteDocumentsCoverage,
  buildSQLitePreflightReport,
} from "./preflightUtils";

export const runSQLiteEnginePreflight = async ({
  db,
  categories = SQLITE_PREFLIGHT_CATEGORIES,
} = {}) => {
  if (!db) {
    return {
      ok: false,
      error: "Database client is unavailable",
    };
  }

  const initResult = await db.init();
  if (!initResult?.success) {
    return {
      ok: false,
      error: initResult?.error || "Failed to initialize SQLite",
    };
  }

  const preflightResult = await db.preflight();
  if (!preflightResult?.success) {
    return {
      ok: false,
      error: preflightResult?.error || "Failed to run SQLite preflight",
    };
  }

  const { stats, categories: categoryRows, mismatch, critical } = buildSQLitePreflightReport(
    preflightResult,
    categories
  );
  return {
    ok: true,
    stats,
    categories: categoryRows,
    mismatch,
    critical,
  };
};

export const runSQLiteDocumentsPreflight = async ({ db } = {}) => {
  if (!db) {
    return {
      ok: false,
      error: "Database client is unavailable",
    };
  }

  const initResult = await db.init();
  if (!initResult?.success) {
    return {
      ok: false,
      error: initResult?.error || "Failed to initialize SQLite",
    };
  }

  const preflightResult = await db.preflight();
  if (!preflightResult?.success) {
    return {
      ok: false,
      error: preflightResult?.error || "Failed to run SQLite preflight",
    };
  }

  const { stats, sqliteDocuments, vaultDocuments } =
    buildSQLiteDocumentsCoverage(preflightResult);
  return {
    ok: true,
    stats,
    sqliteDocuments,
    vaultDocuments,
  };
};

export default {
  runSQLiteEnginePreflight,
  runSQLiteDocumentsPreflight,
};

