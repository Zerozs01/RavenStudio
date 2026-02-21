/** @format */

import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useVaultDocumentOps } from "./useVaultDocumentOps";

const mountHook = (props) => {
  let result;
  const HookHarness = () => {
    result = useVaultDocumentOps(props);
    return React.createElement("div");
  };
  renderToStaticMarkup(React.createElement(HookHarness));
  return result;
};

describe("useVaultDocumentOps", () => {
  let flushPendingSave;
  let setCurrentDoc;
  let setContentSilent;
  let setHasUnsavedChanges;
  let setLastSavedContent;
  let setSelectedScene;
  let setSelectedChapter;
  let setSidebarOpen;
  let setActiveTab;
  let getFullVaultItem;
  let saveVaultItem;
  let loadVault;
  let setDbDocuments;

  beforeEach(() => {
    flushPendingSave = vi.fn().mockResolvedValue(undefined);
    setCurrentDoc = vi.fn();
    setContentSilent = vi.fn();
    setHasUnsavedChanges = vi.fn();
    setLastSavedContent = vi.fn();
    setSelectedScene = vi.fn();
    setSelectedChapter = vi.fn();
    setSidebarOpen = vi.fn();
    setActiveTab = vi.fn();
    getFullVaultItem = vi.fn();
    saveVaultItem = vi.fn().mockResolvedValue(undefined);
    loadVault = vi.fn().mockResolvedValue(undefined);
    setDbDocuments = vi.fn();
  });

  it("opens full manuscript doc and clears editor content state", async () => {
    const fullDoc = {
      id: "doc-1",
      title: "Project",
      manuscript: [{ id: "ch-1", title: "Chapter 1", scenes: [] }],
      content: "should-not-be-used",
    };
    getFullVaultItem.mockResolvedValueOnce(fullDoc);

    const ops = mountHook({
      currentDoc: { id: "doc-old" },
      flushPendingSave,
      setCurrentDoc,
      setContentSilent,
      setHasUnsavedChanges,
      setLastSavedContent,
      setSelectedScene,
      setSelectedChapter,
      setSidebarOpen,
      setActiveTab,
      getFullVaultItem,
      saveVaultItem,
      loadVault,
      setDbDocuments,
    });

    const opened = await ops.openDocument({ id: "doc-1", content: "fallback" });

    expect(flushPendingSave).toHaveBeenCalledTimes(1);
    expect(getFullVaultItem).toHaveBeenCalledWith("documents", "doc-1");
    expect(opened).toEqual(fullDoc);
    expect(setCurrentDoc).toHaveBeenCalledWith(fullDoc);
    expect(setContentSilent).toHaveBeenCalledWith("");
    expect(setHasUnsavedChanges).toHaveBeenCalledWith(false);
    expect(setLastSavedContent).toHaveBeenCalledWith("");
    expect(setSelectedScene).toHaveBeenCalledWith(null);
    expect(setSelectedChapter).toHaveBeenCalledWith(0);
    expect(setSidebarOpen).toHaveBeenCalledWith(false);
    expect(setActiveTab).toHaveBeenCalledWith("writing");
  });

  it("falls back to metadata doc content when full document is unavailable", async () => {
    getFullVaultItem.mockResolvedValueOnce(null);
    const doc = { id: "doc-2", content: "restored content" };

    const ops = mountHook({
      currentDoc: null,
      flushPendingSave,
      setCurrentDoc,
      setContentSilent,
      setHasUnsavedChanges,
      setLastSavedContent,
      setSelectedScene,
      setSelectedChapter,
      setSidebarOpen,
      setActiveTab,
      getFullVaultItem,
      saveVaultItem,
      loadVault,
      setDbDocuments,
    });

    const opened = await ops.openDocument(doc);

    expect(opened).toEqual(doc);
    expect(setCurrentDoc).toHaveBeenCalledWith(doc);
    expect(setContentSilent).toHaveBeenCalledWith("restored content");
    expect(setLastSavedContent).toHaveBeenCalledWith("restored content");
    expect(setSidebarOpen).toHaveBeenCalledWith(false);
  });

  it("updates document by id and syncs db/current doc", async () => {
    getFullVaultItem.mockResolvedValueOnce({
      id: "doc-3",
      title: "Original",
      content: "alpha",
    });

    const ops = mountHook({
      currentDoc: { id: "doc-3" },
      flushPendingSave,
      setCurrentDoc,
      setContentSilent,
      setHasUnsavedChanges,
      setLastSavedContent,
      setSelectedScene,
      setSelectedChapter,
      setSidebarOpen,
      setActiveTab,
      getFullVaultItem,
      saveVaultItem,
      loadVault,
      setDbDocuments,
    });

    const updated = await ops.updateDocumentById(
      "doc-3",
      (doc) => ({ ...doc, title: "Updated" }),
      { refreshVault: true, syncCurrentDoc: true },
    );

    expect(updated.title).toBe("Updated");
    expect(saveVaultItem).toHaveBeenCalledWith(
      "documents",
      "doc-3",
      expect.objectContaining({ id: "doc-3", title: "Updated" }),
    );
    expect(setDbDocuments).toHaveBeenCalledTimes(1);
    const dbUpdater = setDbDocuments.mock.calls[0][0];
    const nextDocs = dbUpdater([{ id: "doc-3", title: "Before" }]);
    expect(nextDocs).toEqual([
      expect.objectContaining({ id: "doc-3", title: "Updated" }),
    ]);
    expect(setCurrentDoc).toHaveBeenCalledWith(
      expect.objectContaining({ id: "doc-3", title: "Updated" }),
    );
    expect(loadVault).toHaveBeenCalledTimes(1);
  });

  it("safely aborts update if getFullVaultItem returns null (full-item safety rule)", async () => {
    getFullVaultItem.mockResolvedValueOnce(null);

    const ops = mountHook({
      currentDoc: { id: "doc-missing" },
      flushPendingSave,
      setCurrentDoc,
      setContentSilent,
      setHasUnsavedChanges,
      setLastSavedContent,
      setSelectedScene,
      setSelectedChapter,
      setSidebarOpen,
      setActiveTab,
      getFullVaultItem,
      saveVaultItem,
      loadVault,
      setDbDocuments,
    });

    const updated = await ops.updateDocumentById("doc-missing", (doc) => ({
      ...doc,
      title: "Wipe attempt",
    }));

    expect(updated).toBeNull();
    expect(saveVaultItem).not.toHaveBeenCalled();
    expect(setDbDocuments).not.toHaveBeenCalled();
  });
});
