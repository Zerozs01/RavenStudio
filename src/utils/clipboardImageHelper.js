/**
 * clipboardImageHelper.js
 * Utility for extracting and saving clipboard/dragged images to the Raven vault.
 *
 * @format
 */

/**
 * Extracts image File objects from a ClipboardEvent or DragEvent.
 *
 * @param {ClipboardEvent | DragEvent} event
 * @returns {File[]}
 */
export const extractImageFilesFromEvent = (event) => {
  if (!event) return [];

  const transfer = event.clipboardData || event.dataTransfer;
  if (!transfer) return [];

  const files = [];

  // 1. Check items (preferred for clipboard paste)
  if (transfer.items && transfer.items.length > 0) {
    for (let i = 0; i < transfer.items.length; i += 1) {
      const item = transfer.items[i];
      if (item.kind === "file" && item.type && item.type.startsWith("image/")) {
        const file = item.getAsFile();
        if (file) {
          files.push(file);
        }
      }
    }
    if (files.length > 0) return files;
  }

  // 2. Check files (for drag & drop or fallback)
  if (transfer.files && transfer.files.length > 0) {
    for (let i = 0; i < transfer.files.length; i += 1) {
      const file = transfer.files[i];
      if (file && file.type && file.type.startsWith("image/")) {
        files.push(file);
      }
    }
  }

  return files;
};

/**
 * Converts a File or Blob into a base64 DataURL.
 *
 * @param {Blob | File} file
 * @returns {Promise<string>}
 */
export const fileToDataUrl = (file) => {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error("No file provided"));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = (err) => reject(err);
    reader.readAsDataURL(file);
  });
};

/**
 * Generates a timestamped default filename for screenshots.
 *
 * @param {string} [extension="png"]
 * @returns {string}
 */
export const generateScreenshotFilename = (extension = "png") => {
  const now = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  const dateStr = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
  const timeStr = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const cleanExt = extension.replace(/^\./, "");
  return `Screenshot_${dateStr}_${timeStr}.${cleanExt}`;
};

/**
 * Saves a pasted image file or dataURL to the vault research storage.
 *
 * @param {object} ipcRenderer - Electron ipcRenderer bridge
 * @param {object} options
 * @param {File | Blob} [options.file]
 * @param {string} [options.dataUrl]
 * @param {string} [options.targetFolder=""]
 * @param {string} [options.filename]
 * @param {string} [options.originalName]
 * @returns {Promise<{ success: boolean, id?: string, url?: string, filename?: string, error?: string }>}
 */
export const savePastedImageToVault = async (
  ipcRenderer,
  { file = null, dataUrl = null, targetFolder = "", filename = null, originalName = null } = {}
) => {
  if (!ipcRenderer || typeof ipcRenderer.invoke !== "function") {
    throw new Error("ipcRenderer is required to save pasted image");
  }

  let finalDataUrl = dataUrl;

  if (!finalDataUrl && file) {
    try {
      finalDataUrl = await fileToDataUrl(file);
    } catch (err) {
      console.error("Failed to convert file to dataUrl:", err);
    }
  }

  const effectiveOriginalName = originalName || (file && file.name !== "image.png" ? file.name : null);
  const effectiveFilename = filename || (file && file.name && file.name !== "image.png" ? file.name : null);

  return await ipcRenderer.invoke("vault:savePastedImage", {
    dataUrl: finalDataUrl,
    targetFolder,
    filename: effectiveFilename,
    originalName: effectiveOriginalName,
  });
};

/**
 * Clean up Pinterest and web URLs to get original resolution
 * @param {string} rawUrl
 * @returns {string}
 */
export const cleanOriginalImageUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== "string") return "";
  let cleanUrl = rawUrl.trim();

  // Pinterest CDN cleanup: /236x/ or /474x/ or /736x/ -> /originals/
  if (cleanUrl.includes("pinimg.com")) {
    cleanUrl = cleanUrl.replace(/\/\d+x\//gi, "/originals/");
  }

  // Fandom / Wikia cleanup
  if (cleanUrl.includes("wikia.nocookie.net") || cleanUrl.includes("fandom.com")) {
    cleanUrl = cleanUrl.replace(/\/scale-to-width\/\d+/gi, "");
    cleanUrl = cleanUrl.replace(/\/scale-to-height\/\d+/gi, "");
    cleanUrl = cleanUrl.replace(/\/scale-to-width-down\/\d+/gi, "");
    cleanUrl = cleanUrl.replace(/\/smart\/width\/\d+\/height\/\d+/gi, "");
    cleanUrl = cleanUrl.replace(/\/window-crop\/[^?]+/gi, "");
  }

  // Google proxy
  if (cleanUrl.includes("googleusercontent.com")) {
    cleanUrl = cleanUrl.replace(/=s\d+(-c)?$/gi, "=s0");
    cleanUrl = cleanUrl.replace(/=w\d+-h\d+(-c)?$/gi, "=s0");
  }

  // Twitter
  if (cleanUrl.includes("pbs.twimg.com")) {
    cleanUrl = cleanUrl.replace(/name=(small|medium|large)/gi, "name=orig");
  }

  return cleanUrl;
};

/**
 * Extracts image URL from drag event (URI list, HTML img tag, or plain text)
 * @param {DragEvent} event
 * @returns {string|null}
 */
export const extractImageUrlFromDropEvent = (event) => {
  if (!event) return null;
  const transfer = event.dataTransfer;
  if (!transfer) return null;

  // 1. Try text/html (common when dragging an image from Pinterest or web page)
  const html = transfer.getData ? transfer.getData("text/html") : "";
  if (html) {
    const imgMatch = html.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (imgMatch && imgMatch[1]) {
      const src = imgMatch[1].replace(/&amp;/g, "&");
      if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("data:image/")) {
        return cleanOriginalImageUrl(src);
      }
    }
  }

  // 2. Try text/uri-list
  const uriList = transfer.getData ? transfer.getData("text/uri-list") : "";
  if (uriList) {
    const lines = uriList.split(/\r?\n/).map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
    for (const line of lines) {
      if (line.startsWith("http://") || line.startsWith("https://") || line.startsWith("data:image/")) {
        return cleanOriginalImageUrl(line);
      }
    }
  }

  // 3. Try text/plain
  const text = transfer.getData ? transfer.getData("text/plain")?.trim() : "";
  if (text && (text.startsWith("http://") || text.startsWith("https://") || text.startsWith("data:image/"))) {
    return cleanOriginalImageUrl(text);
  }

  return null;
};

/**
 * Downloads an image via IPC and saves it to vault, returning vault protocol URL.
 * Falls back to data URL or the direct URL if IPC is unavailable.
 * @param {object} ipcRenderer
 * @param {object} options
 * @param {string} options.url
 * @param {string} [options.targetFolder="places"]
 * @returns {Promise<{ success: boolean, url: string, filename?: string, error?: string }>}
 */
export const downloadAndSaveImageToVault = async (
  ipcRenderer,
  { url, targetFolder = "places" } = {}
) => {
  if (!url) {
    return { success: false, error: "No URL provided" };
  }

  const cleanUrl = cleanOriginalImageUrl(url);

  // If it's already a data URL, save via savePastedImage
  if (cleanUrl.startsWith("data:image/")) {
    if (ipcRenderer && typeof ipcRenderer.invoke === "function") {
      try {
        const res = await ipcRenderer.invoke("vault:savePastedImage", {
          dataUrl: cleanUrl,
          targetFolder,
        });
        if (res?.success && res.filename) {
          const vaultUrl = `vault://research/${targetFolder ? targetFolder + "/" : ""}${res.filename}`;
          return { success: true, url: vaultUrl, filename: res.filename };
        }
      } catch (err) {
        console.warn("Failed to save data URL via IPC, using data URL directly", err);
      }
    }
    return { success: true, url: cleanUrl };
  }

  // Try downloading via vault:downloadImage
  if (ipcRenderer && typeof ipcRenderer.invoke === "function") {
    try {
      const result = await ipcRenderer.invoke("vault:downloadImage", {
        url: cleanUrl,
        targetFolder,
      });

      if (result?.success && result.filename) {
        const vaultUrl = `vault://research/${targetFolder ? targetFolder + "/" : ""}${result.filename}`;
        return {
          success: true,
          url: vaultUrl,
          filename: result.filename,
          destPath: result.destPath,
        };
      }
    } catch (err) {
      console.error("vault:downloadImage error, falling back to direct URL:", err);
    }
  }

  // Fallback: return clean URL directly (can still be rendered in img tags)
  return { success: true, url: cleanUrl };
};

/**
 * All-in-one helper to process dropped items: either files from File Explorer
 * or dragged images from Pinterest / web browser.
 * @param {DragEvent} event
 * @param {object} ipcRenderer
 * @param {object} options
 * @param {string} [options.targetFolder="places"]
 * @returns {Promise<Array<{ success: boolean, url: string, filename?: string, name?: string, error?: string }>>}
 */
export const processDroppedImages = async (
  event,
  ipcRenderer,
  { targetFolder = "places" } = {}
) => {
  const results = [];

  // 1. Check local files (File Explorer)
  const files = extractImageFilesFromEvent(event);
  if (files.length > 0) {
    for (const file of files) {
      try {
        if (ipcRenderer && typeof ipcRenderer.invoke === "function") {
          const res = await savePastedImageToVault(ipcRenderer, {
            file,
            targetFolder,
          });
          if (res?.success && res.filename) {
            const vaultUrl = `vault://research/${targetFolder ? targetFolder + "/" : ""}${res.filename}`;
            results.push({
              success: true,
              url: vaultUrl,
              filename: res.filename,
              name: file.name,
            });
            continue;
          }
        }
        // Fallback to Data URL
        const dataUrl = await fileToDataUrl(file);
        results.push({
          success: true,
          url: dataUrl,
          filename: file.name,
          name: file.name,
        });
      } catch (err) {
        results.push({
          success: false,
          error: err.message,
          name: file.name,
        });
      }
    }
    return results;
  }

  // 2. Check URL / Pinterest / Web image
  const imageUrl = extractImageUrlFromDropEvent(event);
  if (imageUrl) {
    const downloadRes = await downloadAndSaveImageToVault(ipcRenderer, {
      url: imageUrl,
      targetFolder,
    });
    results.push(downloadRes);
  }

  return results;
};

export default {
  extractImageFilesFromEvent,
  fileToDataUrl,
  generateScreenshotFilename,
  savePastedImageToVault,
  cleanOriginalImageUrl,
  extractImageUrlFromDropEvent,
  downloadAndSaveImageToVault,
  processDroppedImages,
};

