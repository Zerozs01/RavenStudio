import { describe, expect, test } from "vitest";
import { syncDocumentSymbolRegistry } from "./symbolRegistry";

describe("symbolRegistry", () => {
  test("assigns durable symbol ids across scenes with the same label", () => {
    const { manuscript, symbolRegistry } = syncDocumentSymbolRegistry([
      {
        title: "Architecture",
        scenes: [
          {
            title: "Scene 1",
            symbolBeats: [{ id: "door_a", label: "Door", stage: "setup", note: "" }],
          },
          {
            title: "Scene 2",
            symbolBeats: [{ id: "door_b", label: "Door", stage: "payoff", note: "" }],
          },
        ],
      },
    ]);

    const first = manuscript[0].scenes[0].symbolBeats[0];
    const second = manuscript[0].scenes[1].symbolBeats[0];

    expect(first.symbolId).toBe(second.symbolId);
    expect(symbolRegistry).toEqual([
      expect.objectContaining({
        id: first.symbolId,
        label: "Door",
        appearanceCount: 2,
      }),
    ]);
  });

  test("preserves explicit symbol ids when they already exist", () => {
    const { manuscript, symbolRegistry } = syncDocumentSymbolRegistry(
      [
        {
          title: "Architecture",
          scenes: [
            {
              title: "Scene 1",
              symbolBeats: [
                {
                  id: "mask_a",
                  symbolId: "symbol_mask",
                  label: "Mask",
                  stage: "setup",
                  note: "",
                },
              ],
            },
          ],
        },
      ],
      [{ id: "symbol_mask", label: "Mask", aliases: [], appearanceCount: 1 }],
    );

    expect(manuscript[0].scenes[0].symbolBeats[0].symbolId).toBe("symbol_mask");
    expect(symbolRegistry[0].id).toBe("symbol_mask");
  });
});
