export const SQLITE_PREFLIGHT_CATEGORIES = [
  { key: "documents", label: "Documents" },
  { key: "characters", label: "Characters" },
  { key: "atlas", label: "Atlas" },
  { key: "places", label: "Places" },
  { key: "archive", label: "Archive" },
  { key: "ideas", label: "Ideas" },
  { key: "tags", label: "Tags" },
  { key: "canvases", label: "Canvases" },
];

export const formatMigrationResults = (results = {}) =>
  Object.entries(results)
    .map(([key, value]) => {
      if (typeof value === "number") return `${key}: ${value}`;
      if (!value || typeof value !== "object") return `${key}: 0`;
      const migrated = value.migratedCount ?? 0;
      const source = value.sourceCount ?? 0;
      const marker = value.isValid === false ? " (issues)" : "";
      return `${key}: ${migrated}/${source}${marker}`;
    })
    .join(", ");

export const formatDocumentsPreflightMessage = ({
  sqliteDocuments = 0,
  vaultDocuments = 0,
}) => {
  if (vaultDocuments > sqliteDocuments) {
    return `SQLite currently has ${sqliteDocuments} of ${vaultDocuments} documents from JSON vault. Run "Re-sync Data" first if needed. Enable experimental mode anyway?`;
  }

  return `Preflight passed. SQLite documents: ${sqliteDocuments}, JSON vault documents: ${vaultDocuments}. Enable experimental mode?`;
};

export const formatSQLiteEnginePreflightMessage = ({ critical = [], mismatch = [] }) => {
  if (critical.length > 0) {
    const details = critical
      .slice(0, 4)
      .map((item) => `${item.label} ${item.sqliteCount}/${item.vaultCount}`)
      .join(", ");
    return `SQLite is missing data in: ${details}. Run "Re-sync Data" first. Enable SQLite anyway?`;
  }

  if (mismatch.length > 0) {
    const details = mismatch
      .slice(0, 4)
      .map((item) => `${item.label} ${item.sqliteCount}/${item.vaultCount}`)
      .join(", ");
    return `Preflight found count mismatches: ${details}. Enable SQLite anyway?`;
  }

  return "Preflight passed for all core categories. Enable SQLite now?";
};

export const buildSQLitePreflightReport = (
  preflightResult = {},
  categories = SQLITE_PREFLIGHT_CATEGORIES
) => {
  const stats = preflightResult.stats || {};
  const categoryLabelMap = new Map(categories.map((category) => [category.key, category.label]));
  const categoryDetails = (preflightResult.categories || []).map((item) => ({
    key: item.sourceCategory,
    label: categoryLabelMap.get(item.sourceCategory) || item.sourceCategory,
    sqliteCount: Number(item.sqliteCount || 0),
    vaultCount: Number(item.sourceCount || 0),
    sourceSoftDeletedCount: Number(item.sourceSoftDeletedCount || 0),
    sqliteSoftDeletedCount: Number(item.sqliteSoftDeletedCount || 0),
    missingCount: Number(item.missingCount || 0),
    extraCount: Number(item.extraCount || 0),
  }));

  const mismatch = categoryDetails.filter((item) => item.sqliteCount !== item.vaultCount);
  const critical = categoryDetails.filter((item) => item.missingCount > 0);

  return {
    stats,
    categories: categoryDetails,
    mismatch,
    critical,
  };
};

export const buildSQLiteDocumentsCoverage = (preflightResult = {}) => {
  const stats = preflightResult.stats || {};
  const documentCategory = (preflightResult.categories || []).find(
    (item) => item.sourceCategory === "documents"
  );
  const sqliteDocuments = Number(documentCategory?.sqliteCount || stats?.documents || 0);
  const vaultDocuments = Number(documentCategory?.sourceCount || 0);

  return {
    stats,
    sqliteDocuments,
    vaultDocuments,
  };
};

