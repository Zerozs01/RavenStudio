import { describe, expect, it, vi } from "vitest";
import { exportResearchItems, saveResearchMetaPatch } from "./contextActionUtils";

describe("contextActionUtils", () => {
  it("merges existing research metadata with a patch", async () => {
    const ipcRenderer = {
      invoke: vi.fn(async (channel) => {
        if (channel === "vault:loadResearchMeta") {
          return { status: "draft", tags: ["x"] };
        }
        return { success: true };
      }),
    };

    await saveResearchMetaPatch({
      ipcRenderer,
      itemPath: "research/file-a.md",
      patch: { status: "ready", pinned: true },
    });

    expect(ipcRenderer.invoke).toHaveBeenNthCalledWith(1, "vault:loadResearchMeta", {
      itemPath: "research/file-a.md",
    });
    expect(ipcRenderer.invoke).toHaveBeenNthCalledWith(2, "vault:saveResearchMeta", {
      itemPath: "research/file-a.md",
      meta: { status: "ready", tags: ["x"], pinned: true },
    });
  });

  it("exports mixed items and deletes only successfully exported entries", async () => {
    const ipcRenderer = {
      invoke: vi.fn(async (channel, payload) => {
        if (channel === "vault:exportFolder" && payload.folderPath === "research/folder-a") {
          return { success: true };
        }
        if (channel === "vault:exportFile" && payload.filePath === "research/file-b.md") {
          return { success: false };
        }
        if (channel === "vault:delete") {
          return { success: true };
        }
        return { success: true };
      }),
    };

    const exportedIds = await exportResearchItems({
      ipcRenderer,
      items: [
        { id: "research/folder-a", type: "folder" },
        { id: "research/file-b.md", type: "file" },
      ],
      destination: "D:/exports",
      withTags: true,
    });

    expect(exportedIds).toEqual(["research/folder-a"]);
    expect(ipcRenderer.invoke).toHaveBeenCalledWith("vault:exportFolder", {
      category: "research",
      folderPath: "research/folder-a",
      destination: "D:/exports",
      withTags: true,
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith("vault:exportFile", {
      category: "research",
      filePath: "research/file-b.md",
      destination: "D:/exports",
      withTags: true,
    });
    expect(ipcRenderer.invoke).toHaveBeenCalledWith("vault:delete", {
      category: "research",
      id: "research/folder-a",
    });
    expect(ipcRenderer.invoke).not.toHaveBeenCalledWith("vault:delete", {
      category: "research",
      id: "research/file-b.md",
    });
  });
});

