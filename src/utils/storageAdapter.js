/** @format */

/**
 * Storage Adapter for Raven Studio v11
 * Seamlessly switches between JSON files and SQLite based on user settings
 * 
 * This adapter provides a unified API that works with both storage backends,
 * making it easy to migrate between them without changing application code.
 */

const { ipcRenderer } = window.require("electron");

/**
 * Get current storage backend preference
 * @returns {Promise<boolean>} - true if SQLite is enabled
 */
const getSQLiteEnabled = async () => {
  try {
    // Read from localStorage (same key as Zustand persist)
    const settings = localStorage.getItem('raven-settings');
    if (settings) {
      const parsed = JSON.parse(settings);
      return parsed.state?.useSQLite === true;
    }
    return false;
  } catch (error) {
    console.warn('Could not read SQLite setting, defaulting to JSON:', error);
    return false;
  }
};

/**
 * List items from storage (auto-switches based on settings)
 * @param {string} category - Category/table name
 * @returns {Promise<Array>}
 */
export const listItems = async (category) => {
  const useSQLite = await getSQLiteEnabled();
  
  if (useSQLite) {
    return await ipcRenderer.invoke('db:list', { category });
  } else {
    return await ipcRenderer.invoke('vault:list', { category });
  }
};

/**
 * Get single item from storage
 * @param {string} category - Category/table name
 * @param {string} id - Item ID
 * @returns {Promise<object|null>}
 */
export const getItem = async (category, id) => {
  const useSQLite = await getSQLiteEnabled();
  
  if (useSQLite) {
    return await ipcRenderer.invoke('db:get', { category, id });
  } else {
    return await ipcRenderer.invoke('vault:get', { category, id });
  }
};

/**
 * Save item to storage
 * @param {string} category - Category/table name
 * @param {string} id - Item ID
 * @param {object} data - Item data
 * @returns {Promise<{success: boolean, id?: string, error?: string}>}
 */
export const saveItem = async (category, id, data) => {
  const useSQLite = await getSQLiteEnabled();
  
  if (useSQLite) {
    return await ipcRenderer.invoke('db:save', { category, id, data });
  } else {
    await ipcRenderer.invoke('vault:save', { category, id, data });
    return { success: true, id };
  }
};

/**
 * Delete item from storage
 * @param {string} category - Category/table name
 * @param {string} id - Item ID
 * @returns {Promise<boolean>}
 */
export const deleteItem = async (category, id) => {
  const useSQLite = await getSQLiteEnabled();
  
  if (useSQLite) {
    return await ipcRenderer.invoke('db:delete', { category, id });
  } else {
    return await ipcRenderer.invoke('vault:delete', { category, id });
  }
};

/**
 * Full-text search (SQLite only, falls back to basic filter for JSON)
 * @param {string} query - Search query
 * @param {string} category - Optional category filter
 * @returns {Promise<Array>}
 */
export const searchItems = async (query, category = null) => {
  const useSQLite = await getSQLiteEnabled();
  
  if (useSQLite) {
    const results = await ipcRenderer.invoke('db:search', { query });
    const filtered = category ? results.filter(r => r._category === category) : results;

    // Include research results (file system) when requested or for all
    if (!category || category === 'research') {
      try {
        const researchTree = await ipcRenderer.invoke('vault:list', { category: 'research' });
        const flatResearch = [];
        const flatten = (items = []) => {
          items.forEach(item => {
            const entry = {
              ...item,
              _category: 'research',
              title: item.name || item.displayName || item.originalName || item.id,
            };
            flatResearch.push(entry);
            if (item.children && item.children.length > 0) {
              flatten(item.children);
            }
          });
        };
        flatten(researchTree);

        const q = query.toLowerCase();
        const researchMatches = flatResearch.filter(item => {
          const tags = Array.isArray(item.tags) ? item.tags.join(' ') : '';
          const haystack = [
            item.name,
            item.displayName,
            item.originalName,
            item.title,
            item.description,
            item.urlNote,
            item.id,
            tags,
          ].filter(Boolean).join(' ').toLowerCase();
          return haystack.includes(q);
        });

        return category === 'research'
          ? researchMatches.slice(0, 50)
          : [...filtered, ...researchMatches].slice(0, 50);
      } catch (error) {
        console.warn('Research search fallback failed:', error);
      }
    }

    return filtered;
  } else {
    // Fallback: Basic search for JSON backend
    // Load all items and filter client-side
    if (category) {
      const items = await ipcRenderer.invoke('vault:list', { category });
      const lowerQuery = query.toLowerCase();
      return items.filter(item => {
        const title = item.title || item.name || '';
        const content = item.content || '';
        return title.toLowerCase().includes(lowerQuery) || 
               content.toLowerCase().includes(lowerQuery);
      });
    }
    return [];
  }
};

/**
 * Bulk save items (optimized for SQLite transactions)
 * @param {string} category - Category/table name
 * @param {Array<{id: string, data: object}>} items - Items to save
 * @returns {Promise<{success: boolean, count: number}>}
 */
export const bulkSave = async (category, items) => {
  const useSQLite = await getSQLiteEnabled();
  
  if (useSQLite) {
    // SQLite: Use transaction for batch inserts
    let count = 0;
    for (const item of items) {
      const result = await ipcRenderer.invoke('db:save', { 
        category, 
        id: item.id, 
        data: item.data 
      });
      if (result.success) count++;
    }
    return { success: true, count };
  } else {
    // JSON: Save each file individually
    let count = 0;
    for (const item of items) {
      await ipcRenderer.invoke('vault:save', { 
        category, 
        id: item.id, 
        data: item.data 
      });
      count++;
    }
    return { success: true, count };
  }
};

/**
 * Get storage statistics
 * @returns {Promise<object>}
 */
export const getStats = async () => {
  const useSQLite = await getSQLiteEnabled();
  
  if (useSQLite) {
    return await ipcRenderer.invoke('db:stats');
  } else {
    // For JSON, return basic stats
    const categories = ['documents', 'characters', 'library', 'ideas', 'places', 'research', 'canvases'];
    const stats = { storage: 'json', tables: {} };
    
    for (const cat of categories) {
      const items = await ipcRenderer.invoke('vault:list', { category: cat });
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
  const useSQLite = await getSQLiteEnabled();
  return useSQLite ? 'sqlite' : 'json';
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
