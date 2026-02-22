export const QUICK_LINK_IMAGE_EXTENSIONS = [
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".bmp",
  ".svg",
];

export const QUICK_LINK_IMAGE_HOSTS = [
  "static.wikia.nocookie.net",
  "i.imgur.com",
  "pbs.twimg.com",
  "media.discordapp.net",
  "cdn.discordapp.com",
  "i.pinimg.com",
  "images.unsplash.com",
  "googleusercontent.com",
  "ggpht.com",
  "gstatic.com",
  "pixiv.net",
  "artstation.com",
  "deviantart.com",
  "pximg.net",
];

export const DROP_IMAGE_HOSTS = [
  "static.wikia.nocookie.net",
  "i.imgur.com",
  "pbs.twimg.com",
  "media.discordapp.net",
  "cdn.discordapp.com",
  "i.pinimg.com",
  "images.unsplash.com",
  "googleusercontent.com",
  "ggpht.com",
  "gstatic.com",
  "pixiv.net/img",
  "artstation.com/p/assets",
];

export const createEmptyGhostPreview = () => ({
  active: false,
  targetFolder: null,
  fileCount: 0,
  fileTypes: [],
});

export const createEmptyImportProgress = () => ({
  active: false,
  current: 0,
  total: 0,
  currentFile: "",
});

export const buildResearchTargetFolder = (currentPath = []) =>
  currentPath.map((item) => item.name).join("/");

export const collectUniqueExtractedTags = (importedItems = []) => {
  return [...new Set(importedItems.flatMap((item) => item.extractedTags || []))];
};

export const collectUniqueFileTypesFromDragItems = (dragItems) => {
  const fileTypes = [];
  for (let i = 0; i < dragItems.length; i += 1) {
    if (dragItems[i].kind === "file") {
      const ext = dragItems[i].type?.split("/")[1] || "unknown";
      if (!fileTypes.includes(ext)) {
        fileTypes.push(ext);
      }
    }
  }
  return fileTypes;
};

export const isLikelyImageUrlForQuickSave = (url) => {
  const normalized = String(url || "").toLowerCase();
  return (
    QUICK_LINK_IMAGE_EXTENSIONS.some((ext) => normalized.includes(ext)) ||
    QUICK_LINK_IMAGE_HOSTS.some((host) => normalized.includes(host))
  );
};

export const isLikelyImageUrlForDrop = (url) => {
  const normalized = String(url || "").toLowerCase();
  return (
    QUICK_LINK_IMAGE_EXTENSIONS.some((ext) => normalized.includes(ext)) ||
    normalized.includes("image/") ||
    DROP_IMAGE_HOSTS.some((host) => normalized.includes(host))
  );
};

export const parseUrlsFromUriList = (uriList) => {
  return String(uriList || "")
    .split("\n")
    .map((url) => url.trim())
    .filter((url) => url.startsWith("http"));
};
