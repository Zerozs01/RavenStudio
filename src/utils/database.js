/** @format */

/**
 * SQLite Database Utilities for Raven Studio v11
 * Provides frontend API for database operations
 */

import { requireIpcRenderer } from "./electronBridge";

const ipcRenderer = requireIpcRenderer();

/**
 * Initialize SQLite database
 * Call this early in app lifecycle (e.g., App.jsx useEffect)
 * @returns {Promise<{success: boolean, stats?: object, error?: string}>}
 */
export const initDatabase = async () => {
  try {
    return await ipcRenderer.invoke("db:init");
  } catch (error) {
    console.error("DB Init Error:", error);
    return { success: false, error: error.message };
  }
};

/**
 * List items from SQLite database
 * @param {string} category - Table name (documents, characters, etc.)
 * @returns {Promise<Array>}
 */
export const dbList = async (category) => {
  return await ipcRenderer.invoke("db:list", { category });
};

/**
 * Get single item from SQLite database
 * @param {string} category - Table name
 * @param {string} id - Item ID
 * @returns {Promise<object|null>}
 */
export const dbGet = async (category, id) => {
  return await ipcRenderer.invoke("db:get", { category, id });
};

/**
 * Save item to SQLite database
 * @param {string} category - Table name
 * @param {string} id - Item ID
 * @param {object} data - Item data
 * @returns {Promise<{success: boolean, id?: string, error?: string}>}
 */
export const dbSave = async (category, id, data) => {
  return await ipcRenderer.invoke("db:save", { category, id, data });
};

/**
 * Delete item from SQLite database
 * @param {string} category - Table name
 * @param {string} id - Item ID
 * @returns {Promise<boolean>}
 */
export const dbDelete = async (category, id) => {
  return await ipcRenderer.invoke("db:delete", { category, id });
};

/**
 * Search documents using FTS5 full-text search
 * @param {string} query - Search query
 * @returns {Promise<Array>}
 */
export const dbSearch = async (query) => {
  return await ipcRenderer.invoke("db:search", { query });
};

/**
 * Get database statistics
 * @returns {Promise<object>}
 */
export const dbStats = async () => {
  return await ipcRenderer.invoke("db:stats");
};

/**
 * Create database backup
 * @returns {Promise<string>} Backup file path
 */
export const dbBackup = async () => {
  return await ipcRenderer.invoke("db:backup");
};

/**
 * Compare SQLite record coverage against JSON vault source of truth
 * @param {{includeIdSamples?: boolean}} options
 * @returns {Promise<{success: boolean, stats?: object, categories?: Array, mismatch?: Array, critical?: Array, error?: string}>}
 */
export const dbPreflight = async ({
  includeIdSamples = false,
  includeSoftDeleted = false,
} = {}) => {
  return await ipcRenderer.invoke("db:preflight", {
    includeIdSamples,
    includeSoftDeleted,
  });
};

/**
 * Purge soft-deleted JSON/SQLite entities (one-time maintenance)
 * @param {{categories?: string[], dryRun?: boolean}} options
 * @returns {Promise<{success: boolean, dryRun?: boolean, backupPath?: string, results?: object, error?: string}>}
 */
export const purgeSoftDeleted = async ({
  categories = ["characters", "places"],
  dryRun = false,
} = {}) => {
  return await ipcRenderer.invoke("maintenance:purgeSoftDeleted", {
    categories,
    dryRun,
  });
};

/**
 * Migrate data from JSON files to SQLite
 * This is a one-time operation during upgrade
 * @returns {Promise<{success: boolean, results?: object, error?: string}>}
 */
export const dbMigrate = async () => {
  return await ipcRenderer.invoke("db:migrate");
};

// Export all as default object for convenience
export default {
  init: initDatabase,
  list: dbList,
  get: dbGet,
  save: dbSave,
  delete: dbDelete,
  search: dbSearch,
  stats: dbStats,
  backup: dbBackup,
  preflight: dbPreflight,
  purgeSoftDeleted,
  migrate: dbMigrate
};
