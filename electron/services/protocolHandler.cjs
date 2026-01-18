/** @format */

const fs = require("fs");
const path = require("path");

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

/**
 * Handle file request for vault:// protocol
 * Uses simpler Buffer approach instead of ReadableStream for better compatibility
 */
async function handleFileRequest(request, filePath) {
  try {
    const stats = await fs.promises.stat(filePath);

    if (!stats.isFile()) {
      console.error(`[protocolHandler] Not a file: ${filePath}`);
      return new Response("Not a file", { status: 404 });
    }

    const fileSize = stats.size;
    const mimeType = getMimeType(filePath);

    // Handle Range Header (Crucial for Video Streaming)
    const rangeHeader = request.headers.get("Range");

    if (rangeHeader) {
      // Partial content for video seeking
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

      return new Response(buffer, {
        status: 200,
        headers: {
          "Content-Length": String(fileSize),
          "Content-Type": mimeType,
          "Access-Control-Allow-Origin": "*",
        },
      });
    }
  } catch (error) {
    console.error("[protocolHandler] Error:", error.message);
    console.error("[protocolHandler] Stack:", error.stack);
    return new Response(`Error: ${error.message}`, { status: 500 });
  }
}

module.exports = { handleFileRequest };
