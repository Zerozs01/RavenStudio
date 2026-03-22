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
      symbolBeats: [
        { id: "scarf_0", label: "Scarf", stage: "setup", note: "Shown in the mirror frame" },
        { id: "mirror_1", label: "Mirror", stage: "payoff", note: "" },
      ],
    });

    expect(dossier).toContain(
      "**Scene Metrics:** Tension 3/5 | Info Pressure 1/5 | Time Pressure 2/5 | Physical Pressure 4/5 | Emotion Beat 5/5",
    );
    expect(dossier).toContain("**Symbols:** Scarf [setup], Mirror [payoff]");
    expect(dossier).toContain(
      "**Symbolic Beats:**",
    );
    expect(dossier).toContain(
      "Scarf [setup] — Shown in the mirror frame",
    );
  });

  it("renders character-arc checklist lines when the scene tracks them", () => {
    const dossier = generateSceneMetricsDossier(
      {
        metrics: { tension: 2 },
        characterArcBeats: {
          rin: {
            needPressure: true,
            lieExposed: true,
            note: "Lets the mask slip during the argument",
          },
        },
      },
      {
        characters: ["rin"],
      },
      {
        characters: [{ id: "rin", name: "Rin" }],
      },
    );

    expect(dossier).toContain("**Character Arc:**");
    expect(dossier).toContain(
      "Rin: Need Pressure, Lie Exposed — Lets the mask slip during the argument",
    );
  });
});
