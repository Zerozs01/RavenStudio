/** @format */

const fs = require("fs");
const path = require("path");
const mime = require("mime-types"); // You might need to install this or use a simple map

// Simple mime map if package not available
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
  };
  return map[ext] || "application/octet-stream";
};

async function handleFileRequest(request, filePath) {
  try {
    const stats = await fs.promises.stat(filePath);

    if (!stats.isFile()) {
      return new Response("Not a file", { status: 404 });
    }

    const fileSize = stats.size;
    const mimeType = getMimeType(filePath);

    // Handle Range Header (Crucial for Video Streaming)
    const rangeHeader = request.headers.get("Range");

    if (rangeHeader) {
      const parts = rangeHeader.replace(/bytes=/, "").split("-");
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
      const chunksize = end - start + 1;

      const stream = fs.createReadStream(filePath, { start, end });

      // Allow stream to be converted to Web ReadableStream
      const readable = new ReadableStream({
        start(controller) {
          stream.on("data", (chunk) => controller.enqueue(chunk));
          stream.on("end", () => controller.close());
          stream.on("error", (err) => controller.error(err));
        },
      });

      return new Response(readable, {
        status: 206,
        headers: {
          "Content-Range": `bytes ${start}-${end}/${fileSize}`,
          "Accept-Ranges": "bytes",
          "Content-Length": chunksize,
          "Content-Type": mimeType,
          "Access-Control-Allow-Origin": "*", // Optional, for canvas taint
        },
      });
    } else {
      // Full Content Response
      const stream = fs.createReadStream(filePath);
      const readable = new ReadableStream({
        start(controller) {
          stream.on("data", (chunk) => controller.enqueue(chunk));
          stream.on("end", () => controller.close());
          stream.on("error", (err) => controller.error(err));
        },
      });

      return new Response(readable, {
        status: 200,
        headers: {
          "Content-Length": fileSize,
          "Content-Type": mimeType,
          "Access-Control-Allow-Origin": "*",
        },
      });
    }
  } catch (error) {
    console.error("Protocol Handler Error:", error);
    return new Response("Internal Server Error", { status: 500 });
  }
}

module.exports = { handleFileRequest };
