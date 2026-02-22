import { describe, expect, it, vi } from "vitest";
import { collectProjectsWithScenes } from "./canvasProjectUtils";

describe("collectProjectsWithScenes", () => {
  it("returns documents with manuscript scenes immediately when present", async () => {
    const docs = [
      { id: "doc_a", manuscript: [{ title: "Scene 1" }] },
      { id: "doc_b", manuscript: [] },
    ];
    const loadFullDocument = vi.fn();

    const projects = await collectProjectsWithScenes({ documents: docs, loadFullDocument });

    expect(projects).toEqual([{ id: "doc_a", manuscript: [{ title: "Scene 1" }] }]);
    expect(loadFullDocument).toHaveBeenCalledTimes(1);
    expect(loadFullDocument).toHaveBeenCalledWith("doc_b");
  });

  it("hydrates missing manuscript docs and filters out invalid/empty ones", async () => {
    const docs = [{ id: "doc_1" }, { id: "doc_2" }, { id: "doc_3" }, { id: null }];
    const loadFullDocument = vi.fn(async (docId) => {
      if (docId === "doc_1") return { id: "doc_1", manuscript: [{ title: "A" }] };
      if (docId === "doc_2") return { id: "doc_2", manuscript: [] };
      throw new Error("broken document");
    });

    const projects = await collectProjectsWithScenes({ documents: docs, loadFullDocument });

    expect(projects).toEqual([{ id: "doc_1", manuscript: [{ title: "A" }] }]);
    expect(loadFullDocument).toHaveBeenCalledTimes(3);
  });

  it("returns empty array for invalid input", async () => {
    const projects = await collectProjectsWithScenes({ documents: null });
    expect(projects).toEqual([]);
  });
});
