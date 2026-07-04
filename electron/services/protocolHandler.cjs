/** @format */

const fs = require("fs");
const path = require("path");

// === PHASE 10: PROTOCOL CACHE ===
// In-memory cache for small files (thumbnails, icons, etc.)
// Based on Crow Value architecture pattern
const protocolCache = new Map();
const CACHE_MAX_SIZE = 50 * 1024 * 1024; // 50MB max cache
const CACHE_FILE_LIMIT = 2 * 1024 * 1024; // Only cache files < 2MB
let currentCacheSize = 0;

// Cache TTL (10 minutes)
const CACHE_TTL = 10 * 60 * 1000;

// Simple mime map
const getMimeType = (filename) => {
  const ext = path.extname(filename).toLowerCase();
  const map = {
    ".html": "text/html",
    ".js": "text/javascript",
    ".css": "text/css",
    ".json": "application/json",
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".gif": "image/gif",
    ".webp": "image/webp",
    ".svg": "image/svg+xml",
    ".wav": "audio/wav",
    ".mp4": "video/mp4",
    ".webm": "video/webm",
    ".ogg": "video/ogg",
    ".mp3": "audio/mpeg",
    ".pdf": "application/pdf",
    ".txt": "text/plain",
    ".md": "text/markdown",
    ".bmp": "image/bmp",
    ".ico": "image/x-icon",
    ".avif": "image/avif",
  };
  return map[ext] || "application/octet-stream";
};

// Check if file type should be cached (images and small assets)
const isCacheableType = (filename) => {
  const ext = path.extname(filename).toLowerCase();
  const cacheableExts = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.ico', '.bmp', '.avif'];
  return cacheableExts.includes(ext);
};

// Get from cache or null
const getCached = (filePath) => {
  const cached = protocolCache.get(filePath);
  if (!cached) return null;
  
  // Check TTL
  if (Date.now() - cached.timestamp > CACHE_TTL) {
    currentCacheSize -= cached.buffer.length;
    protocolCache.delete(filePath);
    return null;
  }
  
  return cached;
};

// Add to cache (LRU eviction if needed)
const addToCache = (filePath, buffer, mimeType) => {
  const size = buffer.length;
  
  // Skip if file too large
  if (size > CACHE_FILE_LIMIT) return;
  
  // Evict old entries if cache is full (simple FIFO)
  while (currentCacheSize + size > CACHE_MAX_SIZE && protocolCache.size > 0) {
    const firstKey = protocolCache.keys().next().value;
    const evicted = protocolCache.get(firstKey);
    if (evicted) {
      currentCacheSize -= evicted.buffer.length;
      protocolCache.delete(firstKey);
    }
  }
  
  // Add to cache
  protocolCache.set(filePath, {
    buffer,
    mimeType,
    timestamp: Date.now()
  });
  currentCacheSize += size;
  
  console.log(`📦 Cached: ${path.basename(filePath)} (${(size / 1024).toFixed(1)}KB, total: ${(currentCacheSize / 1024 / 1024).toFixed(1)}MB)`);
};

/**
 * Handle file request for vault:// protocol
 * Uses simpler Buffer approach instead of ReadableStream for better compatibility
 * Phase 10: Added in-memory caching for images and small files
 */
async function handleFileRequest(request, filePath) {
  try {
    // === PHASE 10: CHECK CACHE FIRST (Fast Path) ===
    const rangeHeader = request.headers.get("Range");
    
    // Only use cache for non-range requests on cacheable files
    if (!rangeHeader && isCacheableType(filePath)) {
      const cached = getCached(filePath);
      if (cached) {
        console.log(`⚡ Cache hit: ${path.basename(filePath)}`);
        return new Response(cached.buffer, {
          status: 200,
          headers: {
            "Content-Length": String(cached.buffer.length),
            "Content-Type": cached.mimeType,
            "Access-Control-Allow-Origin": "*",
            "X-Cache": "HIT",
          },
        });
      }
    }
    
    const stats = await fs.promises.stat(filePath);

    if (!stats.isFile()) {
      console.error(`[protocolHandler] Not a file: ${filePath}`);
      return new Response("Not a file", { status: 404 });
    }

    const fileSize = stats.size;
    const mimeType = getMimeType(filePath);

    // Handle Range Header (Crucial for Video Streaming)
    if (rangeHeader) {
      // Partial content for video seeking - no caching for range requests
      const parts = rangeHeader.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;

      // Read the specific chunk
      const buffer = Buffer.alloc(chunksize);
      const fd = await fs.promises.open(filePath, "r");
      await fd.read(buffer, 0, chunksize, start);
      await fd.close();

      return new Response(buffer, {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": String(chunksize),
          "Content-Type": mimeType,
          "Access-Control-Allow-Origin": "*",
        },
      });
    } else {
      // Full Content Response - Read entire file into buffer
      const buffer = await fs.promises.readFile(filePath);
      
      // === PHASE 10: ADD TO CACHE ===
      if (isCacheableType(filePath)) {
        addToCache(filePath, buffer, mimeType);
      }

      return new Response(buffer, {
        status: 200,
        headers: {
          "Content-Length": String(fileSize),
          "Content-Type": mimeType,
          "Access-Control-Allow-Origin": "*",
          "X-Cache": "MISS",
        },
      });
    }
  } catch (error) {
    console.error("[protocolHandler] Error:", error.message);
    console.error("[protocolHandler] Stack:", error.stack);
    return new Response(`Error: ${error.message}`, { status: 500 });
  }
}

// Export cache stats for debugging
function getCacheStats() {
  return {
    entries: protocolCache.size,
    sizeBytes: currentCacheSize,
    sizeMB: (currentCacheSize / 1024 / 1024).toFixed(2)
  };
}

// Clear cache (useful when files change externally)
function clearCache() {
  protocolCache.clear();
  currentCacheSize = 0;
  console.log('🧹 Protocol cache cleared');
}

// Invalidate specific file from cache when written/updated
function invalidateCachedFile(filePath) {
  if (!filePath) return;
  const cached = protocolCache.get(filePath);
  if (cached) {
    currentCacheSize -= cached.buffer.length;
    protocolCache.delete(filePath);
    console.log(`🧹 Protocol cache invalidated for: ${path.basename(filePath)}`);
  }
}

module.exports = { handleFileRequest, getCacheStats, clearCache, invalidateCachedFile };
