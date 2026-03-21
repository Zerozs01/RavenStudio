import { describe, expect, it } from "vitest";
import { generateCharacterDossier } from "./exportDossier";

describe("exportDossier", () => {
  it("includes phase-3 character schema fields when present", () => {
    const dossier = generateCharacterDossier({
      characters: [
        {
          name: "Rin",
          desire: "Win the trial",
          need: "Accept help",
          wound: "Failed her sister",
          coreLie: "Trust is weakness",
          coreTruth: "She cannot survive alone",
        },
      ],
    });

    expect(dossier).toContain("**Desire:** Win the trial");
    expect(dossier).toContain("**Need:** Accept help");
    expect(dossier).toContain("**Core Lie:** Trust is weakness");
    expect(dossier).toContain("**Core Truth:** She cannot survive alone");
  });
});
