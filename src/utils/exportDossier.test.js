import { describe, expect, it } from "vitest";
import {
  extractMetadata,
  generateAlchemyDossier,
  generateAtmosphereDossier,
  generateCanvasGraphContext,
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

  it("handles numeric values in character profile fields properly", () => {
    const dossier = generateCharacterDossier({
      characters: [
        {
          name: "Kaelen",
          age: 28,
          libido: 4,
          role: "Protagonist",
        },
      ],
    });

    expect(dossier).toContain("**Age:** 28");
    expect(dossier).toContain("**Libido:** 4");
    expect(dossier).toContain("**Role:** Protagonist");
  });

  it("handles atmosphere props safely whether array, string, or unusual types", () => {
    const dossier = generateAtmosphereDossier({
      places: [
        {
          name: "The Velvet Crow",
          props: ["Brass bell", "Old ledger"],
        },
        {
          name: "Underground Vault",
          props: "Rusty keys, Broken chain",
        },
        {
          name: "Empty Field",
          props: null,
        },
      ],
    });

    expect(dossier).toContain("## The Velvet Crow");
    expect(dossier).toContain("**Props Available:** Brass bell, Old ledger");
    expect(dossier).toContain("## Underground Vault");
    expect(dossier).toContain("**Props Available:** Rusty keys, Broken chain");
    expect(dossier).toContain("## Empty Field");
  });

  it("preserves 0 intensity in alchemy dossier rather than overriding to default", () => {
    const dossier = generateAlchemyDossier(
      {
        toneMode: "gold",
        intensity: 0,
        pov: "third",
      },
      null,
    );

    expect(dossier).toContain("**Intensity:** 0/5 (Calm / Zero)");
    expect(dossier).toContain("**Tone Mode:** GOLD (Poetic, Romantic, Elegant)");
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

  it("sanitizes multiline notes in scene metrics to avoid breaking blockquote markdown", () => {
    const dossier = generateSceneMetricsDossier({
      metrics: { tension: 4 },
      symbols: ["Key"],
      symbolBeats: [
        {
          id: "key_0",
          label: "Key",
          stage: "trigger",
          note: "Found in desk drawer.\nShould not break blockquote.",
        },
      ],
    });

    expect(dossier).toContain(
      "Key [trigger] — Found in desk drawer. Should not break blockquote.",
    );
    expect(dossier).not.toContain("\nShould not break blockquote.");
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

  it("extracts metadata efficiently without splitting the entire document", () => {
    const sampleDoc = "[Act 1, Scene 2]\nParagraph 1...\nParagraph 2...\nParagraph 3...";
    const meta = extractMetadata(sampleDoc);
    expect(meta).toBe("> **Metadata:** [Act 1, Scene 2]\n\n");

    const noMetaDoc = "Just a regular first line\nAnother line";
    expect(extractMetadata(noMetaDoc)).toBe("");
  });

  it("appends truncation notices when canvas nodes or edges exceed limits", () => {
    const hugeNodes = Array.from({ length: 130 }, (_, i) => ({
      id: `node_${i}`,
      type: "characterNode",
      data: { label: `Character ${i}` },
    }));
    const hugeEdges = Array.from({ length: 190 }, (_, i) => ({
      id: `edge_${i}`,
      source: "node_0",
      target: `node_${i + 1}`,
      label: "knows",
    }));

    const context = generateCanvasGraphContext(
      { id: "proj_1" },
      [
        {
          id: "canvas_1",
          projectId: "proj_1",
          name: "Main Storyboard",
          nodes: hugeNodes,
          edges: hugeEdges,
        },
      ],
    );

    expect(context).toContain("## Canvas 1: Main Storyboard");
    expect(context).toContain("...and 10 more nodes truncated for context limit.");
    expect(context).toContain("...and 10 more relationships truncated for context limit.");
  });
});
