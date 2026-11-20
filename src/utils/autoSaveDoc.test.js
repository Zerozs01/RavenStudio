import { describe, expect, it } from "vitest";
import {
  buildDocumentContentAutosaveDoc,
  buildSceneContentAutosaveDoc,
} from "./autoSaveDoc";

describe("autoSaveDoc", () => {
  it("builds an immutable scene-content autosave document", () => {
    const currentDoc = {
      id: "doc-1",
      title: "Project",
      manuscript: [
        {
          title: "Architecture",
          scenes: [
            { id: "scene-1", title: "Meta-Design", content: "old" },
            { id: "scene-2", title: "Research Pack", content: "keep" },
          ],
        },
      ],
    };

    const updatedDoc = buildSceneContentAutosaveDoc({
      currentDoc,
      chapterIdx: 0,
      sceneIdx: 0,
      content: "new content",
    });

    expect(updatedDoc?.manuscript[0].scenes[0].content).toBe("new content");
    expect(updatedDoc?.manuscript[0].scenes[1].content).toBe("keep");
    expect(currentDoc.manuscript[0].scenes[0].content).toBe("old");
    expect(updatedDoc?.updatedAt).toBeTruthy();
  });

  it("builds an immutable document-level autosave payload", () => {
    const currentDoc = {
      id: "doc-2",
      title: "Standalone",
      content: "old",
    };

    const updatedDoc = buildDocumentContentAutosaveDoc({
      currentDoc,
      content: "new",
    });

    expect(updatedDoc?.content).toBe("new");
    expect(currentDoc.content).toBe("old");
    expect(updatedDoc?.updatedAt).toBeTruthy();
  });
});
