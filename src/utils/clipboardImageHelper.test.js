import { describe, it, expect, vi } from "vitest";
import {
  extractImageFilesFromEvent,
  fileToDataUrl,
  generateScreenshotFilename,
  savePastedImageToVault,
  cleanOriginalImageUrl,
  extractImageUrlFromDropEvent,
  downloadAndSaveImageToVault,
  processDroppedImages,
} from "./clipboardImageHelper";

describe("clipboardImageHelper", () => {
  describe("generateScreenshotFilename", () => {
    it("generates filename starting with Screenshot_ and ending with .png by default", () => {
      const filename = generateScreenshotFilename();
      expect(filename).toMatch(/^Screenshot_\d{8}_\d{6}\.png$/);
    });

    it("supports custom extension", () => {
      const filename = generateScreenshotFilename("jpg");
      expect(filename).toMatch(/^Screenshot_\d{8}_\d{6}\.jpg$/);
    });
  });

  describe("extractImageFilesFromEvent", () => {
    it("returns empty array for null/undefined event", () => {
      expect(extractImageFilesFromEvent(null)).toEqual([]);
      expect(extractImageFilesFromEvent({})).toEqual([]);
    });

    it("extracts image from clipboardData items", () => {
      const mockFile = new File(["dummy content"], "test.png", { type: "image/png" });
      const event = {
        clipboardData: {
          items: [
            {
              kind: "file",
              type: "image/png",
              getAsFile: () => mockFile,
            },
            {
              kind: "string",
              type: "text/plain",
              getAsFile: () => null,
            },
          ],
        },
      };

      const extracted = extractImageFilesFromEvent(event);
      expect(extracted).toHaveLength(1);
      expect(extracted[0]).toBe(mockFile);
    });

    it("extracts images from dataTransfer files on drop", () => {
      const imgFile = new File(["dummy"], "dropped.png", { type: "image/png" });
      const txtFile = new File(["dummy text"], "doc.txt", { type: "text/plain" });
      const event = {
        dataTransfer: {
          files: [imgFile, txtFile],
        },
      };

      const extracted = extractImageFilesFromEvent(event);
      expect(extracted).toHaveLength(1);
      expect(extracted[0]).toBe(imgFile);
    });
  });

  describe("savePastedImageToVault", () => {
    it("throws if ipcRenderer is missing", async () => {
      await expect(savePastedImageToVault(null, {})).rejects.toThrow(
        "ipcRenderer is required to save pasted image"
      );
    });

    it("invokes vault:savePastedImage with dataUrl and targetFolder", async () => {
      const mockInvoke = vi.fn().mockResolvedValue({
        success: true,
        id: "Screenshot_123.png",
        url: "vault://research/Screenshot_123.png",
      });
      const ipcRenderer = { invoke: mockInvoke };

      const res = await savePastedImageToVault(ipcRenderer, {
        dataUrl: "data:image/png;base64,mockdata",
        targetFolder: "References",
      });

      expect(mockInvoke).toHaveBeenCalledWith("vault:savePastedImage", {
        dataUrl: "data:image/png;base64,mockdata",
        targetFolder: "References",
        filename: null,
        originalName: null,
      });
      expect(res.success).toBe(true);
      expect(res.url).toBe("vault://research/Screenshot_123.png");
    });
  });

  describe("cleanOriginalImageUrl", () => {
    it("converts Pinterest thumbnails to originals", () => {
      const pinUrl = "https://i.pinimg.com/736x/ab/cd/ef/abcdef123.jpg";
      expect(cleanOriginalImageUrl(pinUrl)).toBe(
        "https://i.pinimg.com/originals/ab/cd/ef/abcdef123.jpg"
      );
    });

    it("cleans fandom thumbnail URLs", () => {
      const fandomUrl =
        "https://static.wikia.nocookie.net/mygame/images/hero.png/revision/latest/scale-to-width/360";
      expect(cleanOriginalImageUrl(fandomUrl)).toBe(
        "https://static.wikia.nocookie.net/mygame/images/hero.png/revision/latest"
      );
    });
  });

  describe("extractImageUrlFromDropEvent", () => {
    it("extracts and cleans image URL from html img tag", () => {
      const event = {
        dataTransfer: {
          getData: (format) => {
            if (format === "text/html") {
              return '<div><img src="https://i.pinimg.com/236x/11/22/33/photo.jpg" alt="Pin"></div>';
            }
            return "";
          },
        },
      };
      const url = extractImageUrlFromDropEvent(event);
      expect(url).toBe("https://i.pinimg.com/originals/11/22/33/photo.jpg");
    });

    it("extracts from text/uri-list", () => {
      const event = {
        dataTransfer: {
          getData: (format) => {
            if (format === "text/uri-list") {
              return "# comment\nhttps://images.unsplash.com/photo-1\n";
            }
            return "";
          },
        },
      };
      const url = extractImageUrlFromDropEvent(event);
      expect(url).toBe("https://images.unsplash.com/photo-1");
    });

    it("extracts from text/plain", () => {
      const event = {
        dataTransfer: {
          getData: (format) => {
            if (format === "text/plain") {
              return "https://i.pinimg.com/736x/test.png";
            }
            return "";
          },
        },
      };
      const url = extractImageUrlFromDropEvent(event);
      expect(url).toBe("https://i.pinimg.com/originals/test.png");
    });
  });

  describe("downloadAndSaveImageToVault", () => {
    it("calls vault:downloadImage and formats vault:// URL", async () => {
      const mockInvoke = vi.fn().mockResolvedValue({
        success: true,
        filename: "place_photo_1.jpg",
        destPath: "/vault/research/places/place_photo_1.jpg",
      });
      const ipcRenderer = { invoke: mockInvoke };

      const res = await downloadAndSaveImageToVault(ipcRenderer, {
        url: "https://i.pinimg.com/736x/pin.jpg",
        targetFolder: "places",
      });

      expect(mockInvoke).toHaveBeenCalledWith("vault:downloadImage", {
        url: "https://i.pinimg.com/originals/pin.jpg",
        targetFolder: "places",
      });
      expect(res.success).toBe(true);
      expect(res.url).toBe("vault://research/places/place_photo_1.jpg");
      expect(res.filename).toBe("place_photo_1.jpg");
    });
  });
});

