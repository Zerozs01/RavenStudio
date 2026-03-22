import { describe, expect, it } from "vitest";
import {
  generateCharacterDossier,
  generateSceneMetricsDossier,
} from "./exportDossier";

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

  it("renders inline scene metrics and symbols for export surfaces", () => {
    const dossier = generateSceneMetricsDossier({
      metrics: {
        tension: 3,
        infoPressure: 1,
        timePressure: 2,
        physicalPressure: 4,
        emotionBeat: 5,
      },
      symbols: ["Scarf", "Mirror"],
    });

    expect(dossier).toContain(
      "**Scene Metrics:** Tension 3/5 | Info Pressure 1/5 | Time Pressure 2/5 | Physical Pressure 4/5 | Emotion Beat 5/5",
    );
    expect(dossier).toContain("**Symbols:** Scarf, Mirror");
  });
});
