/**
 * Research Browser utility functions
 *
 * Extracted from ResearchBrowserModal.jsx (Phase D4)
 * Contains: file type checks, image source helpers, file flattening.
 *
 * @format
 */

const IMAGE_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".svg",
  ".bmp",
  ".ico",
];
const LINK_IMAGE_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".svg",
  ".bmp",
];

/**
 * Check if item is a local image file
 * @param {object} item — research file item
 * @returns {boolean}
 */
export function isImageFile(item) {
  if (!item || item.type === "folder" || item.type === "link") return false;

  const ext = item.name?.toLowerCase().match(/\.[^.]+$/)?.[0];
  if (ext && IMAGE_EXTENSIONS.includes(ext)) return true;

  if (item.fileType) {
    return item.fileType.startsWith("image/");
  }

  return false;
}

/**
 * Check if item is a Link with an image URL
 * @param {object} item — research link item
 * @returns {boolean}
 */
export function isLinkWithImageUrl(item) {
  if (!item || item.type !== "link" || !item.url) return false;
  return LINK_IMAGE_EXTENSIONS.some((ext) =>
    item.url.toLowerCase().includes(ext),
  );
}

/**
 * Get the display image source for a research item
 * @param {object} item
 * @returns {string}
 */
export function getImageSrc(item) {
  if (item.type === "link" && item.url) {
    return item.url;
  }
  return item.path;
}

/**
 * Recursively flatten folder tree into a flat list of image/link items
 * @param {object[]} items
 * @returns {object[]}
 */
export function flattenFiles(items) {
  let results = [];
  for (const entry of items) {
    if (entry.type === "folder") {
      results = results.concat(flattenFiles(entry.children || []));
    } else if (isImageFile(entry) || isLinkWithImageUrl(entry)) {
      results.push(entry);
    }
  }
  return results;
}

/**
 * Navigate through folder tree to get current directory contents
 * @param {object[]} files — root file list
 * @param {object[]} currentPath — array of folder objects representing breadcrumb
 * @returns {object[]}
 */
export function getCurrentContent(files, currentPath) {
  if (currentPath.length === 0) return files;

  let current = files;
  for (const folder of currentPath) {
    const found = current.find(
      (item) => item.name === folder.name && item.type === "folder",
    );
    if (found) {
      current = found.children || [];
    } else {
      return [];
    }
  }
  return current;
}

/**
 * Filter content via recursive search query
 * @param {object[]} content — current directory contents
 * @param {string} searchQuery
 * @returns {object[]}
 */
export function filterContent(content, searchQuery) {
  if (!searchQuery.trim()) return content;

  const q = searchQuery.toLowerCase();

  const searchRecursive = (items) => {
    let results = [];
    for (const item of items) {
      if (item.type === "folder") {
        results = [...results, ...searchRecursive(item.children || [])];
      } else if (item.name.toLowerCase().includes(q)) {
        results.push(item);
      }
    }
    return results;
  };

  return searchRecursive(content);
}
