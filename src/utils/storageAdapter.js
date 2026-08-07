/** @format */

/**
 * Storage Adapter for Raven Studio v11
 * Seamlessly switches between JSON files and SQLite based on user settings
 *
 * This adapter provides a unified API that works with both storage backends,
 * making it easy to migrate between them without changing application code.
 */

import { requireIpcRenderer } from "./electronBridge";
import { measureTime, logMetric } from "./debug";

const ipcRenderer = requireIpcRenderer();

const CATEGORY_ALIASES = {
  library: "archive",
};

const SQLITE_SUPPORTED_CATEGORIES = new Set([
  "documents",
  "characters",
  "atlas",
  "places",
  "archive",
  "ideas",
  "tags",
  "canvases",
  "research_files",
]);

const normalizeCategory = (category) => {
  const key = String(category || "")
    .trim()
    .toLowerCase();
  return CATEGORY_ALIASES[key] || key;
};

const canUseSQLite = (category, { sqliteDocumentsEnabled = false } = {}) => {
  if (!SQLITE_SUPPORTED_CATEGORIES.has(category)) return false;
  if (category === "documents") return sqliteDocumentsEnabled;
  return true;
};

const readVaultList = async (category, force = false) =>
  await ipcRenderer.invoke("vault:list", { category, force });

const readVaultItem = async (category, id) =>
  await ipcRenderer.invoke("vault:getFullItem", { category, id });

const writeVaultItem = async (category, id, data) =>
  await ipcRenderer.invoke("vault:save", { category, id, data });

const deleteVaultItem = async (category, id) =>
  await ipcRenderer.invoke("vault:delete", { category, id });

const isSyntheticTagName = (value) => {
  const text = String(value || "").trim();
  return /^tag_\d+/i.test(text) || /^raven_\d+/i.test(text);
};

const SQLITE_PARTIAL_ROW_CATEGORIES = new Set([]);

const mergeRowsWithVaultMirror = async (category, rows, force = false) => {
  if (
    !SQLITE_PARTIAL_ROW_CATEGORIES.has(category) ||
    !Array.isArray(rows) ||
    rows.length === 0
  ) {
    return rows;
  }

  let vaultRows = [];
  try {
    vaultRows = await readVaultList(category, force);
  } catch (error) {
    console.warn(`Vault mirror list failed for "${category}" merge:`, error);
    return rows;
  }

  if (!Array.isArray(vaultRows) || vaultRows.length === 0) {
    return rows;
  }

  const vaultById = new Map(
    vaultRows.map((item) => [item?.id, item]).filter(([id]) => Boolean(id)),
  );

  if (category === "canvases") {
    // Keep Canvas list aligned to vault mirror flags (isTrashed/trashedAt) and full metadata.
    // This prevents SQLite-only stale rows from lingering in Canvas page listings.
    const merged = [];
    const seenIds = new Set();

    rows.forEach((row) => {
      const rowId = row?.id;
      const mirror = vaultById.get(rowId);
      if (!rowId || !mirror) return;
      merged.push({ ...mirror, ...row });
      seenIds.add(rowId);
    });

    vaultRows.forEach((mirror) => {
      if (!mirror?.id || seenIds.has(mirror.id)) return;
      merged.push(mirror);
    });

    return merged;
  }

  return rows.map((row) => {
    const mirror = vaultById.get(row?.id);
    return mirror ? { ...mirror, ...row } : row;
  });
};

/**
 * Get current storage backend preference
 * @returns {Promise<boolean>} - true if SQLite is enabled
 */
let lastSettingsStr = null;
let cachedSettings = null;
let sqliteInitFailed = false;

<<<<<<< HEAD
const invalidateSettingsCache = () => {
  lastSettingsStr = null;
  cachedSettings = null;
};

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "raven-settings") invalidateSettingsCache();
  });
  window.addEventListener("raven:settings-changed", invalidateSettingsCache);
}

=======
export const invalidateStorageSettingsCache = () => {
  cachedSettings = null;
  lastSettingsStr = null;
};

>>>>>>> aacfdd24db5e2b3f43cd350ea3e865c268a03d7c
const markSqliteFailed = () => {
  sqliteInitFailed = true;
  cachedSettings = null;
};

<<<<<<< HEAD
const getStorageSettings = async () => {
  try {
    if (cachedSettings && lastSettingsStr !== null) {
      if (sqliteInitFailed && cachedSettings.sqliteEnabled) {
        cachedSettings = { sqliteEnabled: false, sqliteDocumentsEnabled: false };
      }
      return cachedSettings;
    }
=======
if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === "raven-settings") {
      invalidateStorageSettingsCache();
    }
  });
}

const getStorageSettings = async () => {
  if (cachedSettings && !sqliteInitFailed) {
    return cachedSettings;
  }

  try {
>>>>>>> aacfdd24db5e2b3f43cd350ea3e865c268a03d7c
    const settingsStr = localStorage.getItem("raven-settings");
    lastSettingsStr = settingsStr;
    if (settingsStr) {
      const parsed = JSON.parse(settingsStr);
      const state = parsed?.state || {};
      const sqliteEnabled =
        !sqliteInitFailed && state.useSQLite === true && state.sqliteMigrated === true;
      cachedSettings = {
        sqliteEnabled,
        sqliteDocumentsEnabled:
          sqliteEnabled && state.sqliteDocumentsEnabled === true,
      };
      return cachedSettings;
    }
    cachedSettings = { sqliteEnabled: false, sqliteDocumentsEnabled: false };
    return cachedSettings;
  } catch (error) {
    console.warn("Could not read SQLite setting, defaulting to JSON:", error);
    cachedSettings = { sqliteEnabled: false, sqliteDocumentsEnabled: false };
    return cachedSettings;
  }
};

/**
 * List items from storage (auto-switches based on settings)
 * @param {string} category - Category/table name
 * @returns {Promise<Array>}
 */
export const listItems = async (category, { force = false } = {}) => {
  const normalizedCategory = normalizeCategory(category);
  const storage = await getStorageSettings();

  let result;

  if (
    storage.sqliteEnabled &&
    canUseSQLite(normalizedCategory, {
      sqliteDocumentsEnabled: storage.sqliteDocumentsEnabled,
    })
  ) {
    let rows = [];
    try {
      rows = await measureTime(
        `storageAdapter:listItems:sqlite:${normalizedCategory}`,
        () => ipcRenderer.invoke("db:list", { category: normalizedCategory }),
      );
    } catch (error) {
      markSqliteFailed();
      console.warn(
        `SQLite list failed for "${normalizedCategory}", falling back to vault:`,
        error,
      );
      result = await readVaultList(normalizedCategory, force);
      return sanitizeList(result);
    }

    if (normalizedCategory === "tags") {
      if (rows && rows.length > 0) {
        return sanitizeList(rows);
      }

      // Keep tag labels stable even when older SQLite rows miss title/parent fields.
      const vaultTags = await readVaultList("tags", force);
      return sanitizeList(
        (vaultTags || []).map((tag) => ({
          ...tag,
          title: tag.title || tag.name || tag.id,
          name: tag.name || tag.title || tag.id,
          parentId: tag.parentId ?? null,
        })),
      );
    }

    const mergedRows = await mergeRowsWithVaultMirror(
      normalizedCategory,
      rows,
      force,
    );

    if (force && (!mergedRows || mergedRows.length === 0)) {
      const fallbackRows = await readVaultList(normalizedCategory, force);
      if (Array.isArray(fallbackRows) && fallbackRows.length > 0) {
        console.warn(
          `SQLite list returned empty for "${normalizedCategory}", using vault fallback (${fallbackRows.length} items).`,
        );
        return sanitizeList(fallbackRows);
      }
    }

    return sanitizeList(mergedRows);
  }

  result = await readVaultList(normalizedCategory, force);
  return sanitizeList(result);
};

/**
 * Sanitize list results: filter out entries without a valid id.
 * Prevents ghost/phantom rows from reaching the UI.
 */
const sanitizeList = (items) => {
  if (!Array.isArray(items)) return [];
  return items.filter((item) => item && item.id != null);
};

/**
 * Get single item from storage
 * @param {string} category - Category/table name
 * @param {string} id - Item ID
 * @returns {Promise<object|null>}
 */
export const getItem = async (category, id) => {
  const normalizedCategory = normalizeCategory(category);
  const storage = await getStorageSettings();

  if (
    storage.sqliteEnabled &&
    canUseSQLite(normalizedCategory, {
      sqliteDocumentsEnabled: storage.sqliteDocumentsEnabled,
    })
  ) {
    let row = null;
    try {
      row = await measureTime(
        `storageAdapter:getItem:sqlite:${normalizedCategory}:${id}`,
        () =>
          ipcRenderer.invoke("db:get", { category: normalizedCategory, id }),
      );
    } catch (error) {
      markSqliteFailed();
      console.warn(
        `SQLite get failed for "${normalizedCategory}:${id}", falling back to vault:`,
        error,
      );
      return await readVaultItem(normalizedCategory, id);
    }

    if (!row) {
      const fallback = await readVaultItem(normalizedCategory, id);
      if (fallback) {
        console.warn(
          `SQLite get missed "${normalizedCategory}:${id}", using vault fallback.`,
        );
        return fallback;
      }
      return null;
    }

    if (SQLITE_PARTIAL_ROW_CATEGORIES.has(normalizedCategory)) {
      try {
        const mirror = await readVaultItem(normalizedCategory, id);
        if (mirror && typeof mirror === "object") {
          return { ...mirror, ...row };
        }
      } catch (error) {
        console.warn(
          `Vault mirror get failed for "${normalizedCategory}:${id}" merge:`,
          error,
        );
      }
    }

    if (normalizedCategory !== "tags" || !row) {
      return row;
    }

    return {
      ...row,
      title: row.title || row.name || row.id,
      name: row.name || row.title || row.id,
      parentId: row.parentId ?? row.parent_id ?? null,
    };
  }

  return await readVaultItem(normalizedCategory, id);
};

/**
 * Save item to storage
 * @param {string} category - Category/table name
 * @param {string} id - Item ID
 * @param {object} data - Item data
 * @param {object} options - Options containing skipMirror flag
 * @returns {Promise<{success: boolean, id?: string, error?: string}>}
 */
export const saveItem = async (category, id, data, { skipMirror = false } = {}) => {
  const normalizedCategory = normalizeCategory(category);
  const storage = await getStorageSettings();

  if (
    storage.sqliteEnabled &&
    canUseSQLite(normalizedCategory, {
      sqliteDocumentsEnabled: storage.sqliteDocumentsEnabled,
    })
  ) {
    const payload = { ...data };
    if (normalizedCategory === "tags") {
      const title = payload.title || payload.name || id;
      payload.title = title;
      payload.name = payload.name || title;
    }

    let dbResult = null;
    try {
      dbResult = await measureTime(
        `storageAdapter:saveItem:sqlite:${normalizedCategory}:${id}`,
        () =>
          ipcRenderer.invoke("db:save", {
            category: normalizedCategory,
            id,
            data: payload,
          }),
      );
    } catch (error) {
      markSqliteFailed();
      console.warn(
        `SQLite save failed for "${normalizedCategory}:${id}", falling back to vault:`,
        error,
      );
      await writeVaultItem(normalizedCategory, id, payload);
      return { success: true, id, backend: "vault-fallback" };
    }

    if (!dbResult?.success) {
      console.warn(
        `SQLite save returned failure for "${normalizedCategory}:${id}", falling back to vault.`,
        dbResult?.error || "",
      );
      await writeVaultItem(normalizedCategory, id, payload);
      return {
        success: true,
        id,
        backend: "vault-fallback",
        sqliteError: dbResult?.error,
      };
    }

    // Vault mirror write runs asynchronously (non-blocking) for speed
    if (!skipMirror) {
      writeVaultItem(normalizedCategory, id, payload).catch((vaultError) => {
        console.warn(
          `Vault mirror save failed for "${normalizedCategory}:${id}" after SQLite success:`,
          vaultError,
        );
      });
    }

    return dbResult;
  }

  await writeVaultItem(normalizedCategory, id, data);
  return { success: true, id };
};

/**
 * Delete item from storage
 * @param {string} category - Category/table name
 * @param {string} id - Item ID
 * @returns {Promise<boolean>}
 */
export const deleteItem = async (category, id) => {
  const normalizedCategory = normalizeCategory(category);
  const storage = await getStorageSettings();

  if (
    storage.sqliteEnabled &&
    canUseSQLite(normalizedCategory, {
      sqliteDocumentsEnabled: storage.sqliteDocumentsEnabled,
    })
  ) {
    let sqliteDeleted = false;
    try {
      sqliteDeleted = Boolean(
        await ipcRenderer.invoke("db:delete", {
          category: normalizedCategory,
          id,
        }),
      );
    } catch (error) {
      markSqliteFailed();
      console.warn(
        `SQLite delete failed for "${normalizedCategory}:${id}", falling back to vault:`,
        error,
      );
    }

    // Vault mirror delete runs asynchronously (non-blocking) when SQLite succeeded
    deleteVaultItem(normalizedCategory, id).catch((vaultError) => {
      console.warn(
        `Vault mirror delete failed for "${normalizedCategory}:${id}":`,
        vaultError,
      );
    });

    return sqliteDeleted;
  }

  return await deleteVaultItem(normalizedCategory, id);
};

/**
 * Full-text search (SQLite only, falls back to basic filter for JSON)
 * @param {string} query - Search query
 * @param {string} category - Optional category filter
 * @returns {Promise<Array>}
 */
export const searchItems = async (query, category = null) => {
  const normalizedCategory = category ? normalizeCategory(category) : null;
  const storage = await getStorageSettings();

  if (storage.sqliteEnabled) {
    try {
      const results = await ipcRenderer.invoke("db:search", { query });
      const filtered = normalizedCategory
        ? results.filter(
            (r) => normalizeCategory(r._category) === normalizedCategory,
          )
        : results;

      // Include research results (file system) when requested or for all
      if (!normalizedCategory || normalizedCategory === "research") {
        try {
          const researchTree = await ipcRenderer.invoke("vault:list", {
            category: "research",
          });
          const flatResearch = [];
          const flatten = (items = []) => {
            items.forEach((item) => {
              const entry = {
                ...item,
                _category: "research",
                title:
                  item.name || item.displayName || item.originalName || item.id,
              };
              flatResearch.push(entry);
              if (item.children && item.children.length > 0) {
                flatten(item.children);
              }
            });
          };
          flatten(researchTree);

          const q = String(query || "").toLowerCase();
          const researchMatches = flatResearch.filter((item) => {
            const tags = Array.isArray(item.tags) ? item.tags.join(" ") : "";
            const haystack = [
              item.name,
              item.displayName,
              item.originalName,
              item.title,
              item.description,
              item.urlNote,
              item.id,
              tags,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();
            return haystack.includes(q);
          });

          return normalizedCategory === "research"
            ? researchMatches.slice(0, 50)
            : [...filtered, ...researchMatches].slice(0, 50);
        } catch (error) {
          console.warn("Research search fallback failed:", error);
        }
      }

      return filtered;
    } catch (error) {
      markSqliteFailed();
    }
  }

  // Fallback: Basic search for JSON backend
  if (normalizedCategory) {
    const items = await listItems(normalizedCategory);
    const lowerQuery = String(query || "").toLowerCase();
    return items.filter((item) => {
      const title = item.title || item.name || "";
      const content = item.content || "";
      return (
        title.toLowerCase().includes(lowerQuery) ||
        String(content).toLowerCase().includes(lowerQuery)
      );
    });
  }
  return [];
};

/**
 * Bulk save items (optimized for SQLite transactions)
 * @param {string} category - Category/table name
 * @param {Array<{id: string, data: object}>} items - Items to save
 * @param {object} options - Options containing skipMirror flag
 * @returns {Promise<{success: boolean, count: number}>}
 */
export const bulkSave = async (category, items, options = {}) => {
  const normalizedCategory = normalizeCategory(category);
  const storage = await getStorageSettings();

  const normalizedItems = items.map((item) => {
    const payload = { ...item.data };
    if (normalizedCategory === "tags") {
      const title = payload.title || payload.name || item.id;
      payload.title = title;
      payload.name = payload.name || title;
    }
    return { id: item.id, data: payload };
  });

  if (
    storage.sqliteEnabled &&
    canUseSQLite(normalizedCategory, {
      sqliteDocumentsEnabled: storage.sqliteDocumentsEnabled,
    })
  ) {
    try {
      const dbResult = await measureTime(
        `storageAdapter:bulkSave:sqlite:${normalizedCategory}`,
        () =>
          ipcRenderer.invoke("db:bulkSave", {
            category: normalizedCategory,
            items: normalizedItems,
          }),
      );

      if (dbResult?.success) {
        if (!options.skipMirror) {
          ipcRenderer
            .invoke("vault:bulkSave", {
              category: normalizedCategory,
              items: normalizedItems,
            })
            .catch((vaultError) => {
              console.warn(
                `Vault mirror bulkSave failed for "${normalizedCategory}" after SQLite success:`,
                vaultError,
              );
            });
        }
        return dbResult;
      }

      console.warn(
        `SQLite bulkSave returned failure for "${normalizedCategory}", falling back to vault:`,
        dbResult?.error || "",
      );
    } catch (error) {
      markSqliteFailed();
      console.warn(
        `SQLite bulkSave failed for "${normalizedCategory}", falling back to vault:`,
        error,
      );
    }
  }

  // Fallback: Save to JSON vault in bulk
  try {
    const vaultResult = await ipcRenderer.invoke("vault:bulkSave", {
      category: normalizedCategory,
      items: normalizedItems,
    });
    return vaultResult;
  } catch (error) {
    console.error(`Vault bulkSave completely failed for "${normalizedCategory}":`, error);
    return { success: false, error: error.message };
  }
};

/**
 * Get storage statistics
 * @returns {Promise<object>}
 */
export const getStats = async () => {
  const storage = await getStorageSettings();

  if (storage.sqliteEnabled) {
    try {
      return await ipcRenderer.invoke("db:stats");
    } catch (error) {
      markSqliteFailed();
    }
  }
  {
    // For JSON, return basic stats
    const categories = [
      "documents",
      "characters",
      "archive",
      "ideas",
      "places",
      "research",
      "canvases",
      "tags",
    ];
    const stats = { storage: "json", tables: {} };

    for (const cat of categories) {
      const items = await ipcRenderer.invoke("vault:list", { category: cat });
      stats.tables[cat] = { count: items.length };
    }

    return stats;
  }
};

/**
 * Get current storage backend name
 * @returns {Promise<'sqlite' | 'json'>}
 */
export const getStorageBackend = async () => {
  const storage = await getStorageSettings();
  return storage.sqliteEnabled ? "sqlite" : "json";
};

// Export convenience object for namespace imports
export default {
  list: listItems,
  get: getItem,
  save: saveItem,
  delete: deleteItem,
  search: searchItems,
  bulkSave,
  getStats,
  getBackend: getStorageBackend,
};

export { normalizeCategory };
