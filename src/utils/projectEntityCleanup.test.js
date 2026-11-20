import { describe, expect, it } from "vitest";
import {
  removeCharacterFromProjectDoc,
  removeImportedCharacterFromProjectDoc,
  removeImportedPlaceFromProjectDoc,
  removePlaceFromProjectDoc,
} from "./projectEntityCleanup";

describe("projectEntityCleanup", () => {
  it("removes a project character and cleans chapter character refs", () => {
    const doc = {
      id: "doc-1",
      characters: [
        { id: "char-1", name: "Crow" },
        { id: "char-2", name: "Fox" },
      ],
      manuscript: [
        { id: "ch-1", title: "One", characters: ["char-1", "char-2"] },
        { id: "ch-2", title: "Two", characters: ["char-1"] },
      ],
    };

    const result = removeCharacterFromProjectDoc(doc, "char-1");

    expect(result.changed).toBe(true);
    expect(result.removedCharacterIds).toEqual(["char-1"]);
    expect(result.removedChapterRefs).toBe(2);
    expect(result.updatedDoc.characters).toEqual([{ id: "char-2", name: "Fox" }]);
    expect(result.updatedDoc.manuscript[0].characters).toEqual(["char-2"]);
    expect(result.updatedDoc.manuscript[1].characters).toEqual([]);
  });

  it("removes imported global characters without touching exported locals", () => {
    const doc = {
      id: "doc-1",
      characters: [
        { id: "proj-char-1", sourceGlobalId: "global-char-1", name: "Crow" },
        { id: "proj-char-2", exportedGlobalId: "global-char-1", name: "Fox" },
      ],
      manuscript: [
        {
          id: "ch-1",
          title: "One",
          characters: ["proj-char-1", "proj-char-2"],
        },
      ],
    };

    const result = removeImportedCharacterFromProjectDoc(doc, "global-char-1");

    expect(result.changed).toBe(true);
    expect(result.removedCharacterIds).toEqual(["proj-char-1"]);
    expect(result.updatedDoc.characters).toEqual([
      { id: "proj-char-2", exportedGlobalId: "global-char-1", name: "Fox" },
    ]);
    expect(result.updatedDoc.manuscript[0].characters).toEqual(["proj-char-2"]);
  });

  it("removes a project place by id", () => {
    const doc = {
      id: "doc-1",
      places: [
        { id: "place-1", name: "Tower" },
        { id: "place-2", name: "Gate" },
      ],
    };

    const result = removePlaceFromProjectDoc(doc, "place-2");

    expect(result.changed).toBe(true);
    expect(result.removedPlaceIds).toEqual(["place-2"]);
    expect(result.updatedDoc.places).toEqual([{ id: "place-1", name: "Tower" }]);
  });

  it("removes imported places without touching exported local places", () => {
    const doc = {
      id: "doc-1",
      places: [
        { id: "proj-place-1", sourceGlobalId: "global-place-1", name: "Tower" },
        { id: "proj-place-2", exportedGlobalId: "global-place-1", name: "Gate" },
      ],
    };

    const result = removeImportedPlaceFromProjectDoc(doc, "global-place-1");

    expect(result.changed).toBe(true);
    expect(result.removedPlaceIds).toEqual(["proj-place-1"]);
    expect(result.updatedDoc.places).toEqual([
      { id: "proj-place-2", exportedGlobalId: "global-place-1", name: "Gate" },
    ]);
  });
});

