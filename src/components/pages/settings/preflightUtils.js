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

export const buildMigrationCategoryReport = (
  results = {},
  { categories = SQLITE_PREFLIGHT_CATEGORIES, previewLimit = 8 } = {}
) => {
  const categoryLabelMap = new Map(categories.map((category) => [category.key, category.label]));

  return Object.entries(results).map(([key, value]) => {
    if (!value || typeof value !== "object") {
      return {
        key,
        label: categoryLabelMap.get(key) || key,
        sourceCount: 0,
        migratedCount: 0,
        failedCount: 0,
        missingCount: 0,
        extraCount: 0,
        sourceSoftDeletedCount: 0,
        skippedItems: 0,
        failedIdsPreview: [],
        missingIdsPreview: [],
        extraIdsPreview: [],
        isValid: true,
      };
    }

    const failedIds = Array.isArray(value.failedIds) ? value.failedIds : [];
    const missingIds = Array.isArray(value.missingIds)
      ? value.missingIds
      : Array.isArray(value.missingIdsSample)
        ? value.missingIdsSample
        : [];
    const extraIds = Array.isArray(value.extraIdsSample) ? value.extraIdsSample : [];

    const failedCount = Number(value.failedCount ?? failedIds.length);
    const missingCount = Number(value.missingCount ?? missingIds.length);
    const extraCount = Number(value.extraCount ?? extraIds.length);
    const sourceCount = Number(value.sourceCount ?? 0);
    const migratedCount = Number(value.migratedCount ?? 0);
    const sourceSoftDeletedCount = Number(value.sourceSoftDeletedCount ?? 0);
    const skippedItems = Number(value.skippedItems ?? 0);

    return {
      key,
      label: categoryLabelMap.get(key) || key,
      sourceCount,
      migratedCount,
      failedCount,
      missingCount,
      extraCount,
      sourceSoftDeletedCount,
      skippedItems,
      failedIdsPreview: failedIds.slice(0, previewLimit),
      missingIdsPreview: missingIds.slice(0, previewLimit),
      extraIdsPreview: extraIds.slice(0, previewLimit),
      isValid:
        value.isValid === false ? false : failedCount === 0 && missingCount === 0 && extraCount === 0,
    };
  });
};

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
  const formatCoverageDetails = (items = []) =>
    items
      .slice(0, 4)
      .map((item) => {
        const missingCount = Number(item?.missingCount || 0);
        const extraCount = Number(item?.extraCount || 0);
        const countView = `${item.label} ${item.sqliteCount}/${item.vaultCount}`;
        if (missingCount === 0 && extraCount === 0) {
          return countView;
        }
        const signals = [];
        if (missingCount > 0) signals.push(`missing ${missingCount}`);
        if (extraCount > 0) signals.push(`extra ${extraCount}`);
        return `${countView} (${signals.join(", ")})`;
      })
      .join(", ");

  if (critical.length > 0) {
    const details = formatCoverageDetails(critical);
    return `SQLite is missing data in: ${details}. Run "Re-sync Data" first. Enable SQLite anyway?`;
  }

  if (mismatch.length > 0) {
    const details = formatCoverageDetails(mismatch);
    return `Preflight found coverage mismatches: ${details}. Enable SQLite anyway?`;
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
    sqliteInferredSoftDeletedCount: Number(item.sqliteInferredSoftDeletedCount || 0),
    missingCount: Number(item.missingCount || 0),
    extraCount: Number(item.extraCount || 0),
    missingIdsSample: Array.isArray(item.missingIdsSample) ? item.missingIdsSample : [],
    extraIdsSample: Array.isArray(item.extraIdsSample) ? item.extraIdsSample : [],
  }));

  const mismatch = categoryDetails.filter(
    (item) => item.missingCount > 0 || item.extraCount > 0
  );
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
