import { describe, expect, test } from "vitest";
import {
  buildProjectSymbolAnalytics,
  getSceneSymbolInsights,
} from "./symbolAnalytics";

describe("symbolAnalytics", () => {
  test("marks motifs without payoff as awaiting payoff", () => {
    const analytics = buildProjectSymbolAnalytics(
      [
        {
          title: "Architecture",
          scenes: [
            {
              title: "Meta-Design",
              symbolBeats: [
                {
                  id: "scarf_1",
                  symbolId: "symbol_scarf",
                  label: "Scarf",
                  stage: "setup",
                  note: "",
                },
              ],
            },
          ],
        },
      ],
      [{ id: "symbol_scarf", label: "Scarf", aliases: [], appearanceCount: 1 }],
    );

    expect(analytics[0]).toMatchObject({
      symbolId: "symbol_scarf",
      label: "Scarf",
      status: "awaiting_payoff",
    });
  });

  test("marks motifs with payoff as resolved and preserves stage counts", () => {
    const analytics = buildProjectSymbolAnalytics(
      [
        {
          title: "Architecture",
          scenes: [
            {
              title: "Meta-Design",
              symbolBeats: [
                {
                  id: "mask_1",
                  symbolId: "symbol_mask",
                  label: "Mask",
                  stage: "setup",
                  note: "",
                },
              ],
            },
            {
              title: "Research Pack",
              symbolBeats: [
                {
                  id: "mask_2",
                  symbolId: "symbol_mask",
                  label: "Mask",
                  stage: "payoff",
                  note: "it breaks",
                },
              ],
            },
          ],
        },
      ],
      [{ id: "symbol_mask", label: "Mask", aliases: [], appearanceCount: 2 }],
    );

    expect(analytics[0]).toMatchObject({
      symbolId: "symbol_mask",
      status: "resolved",
      stageCounts: {
        setup: 1,
        trigger: 0,
        payoff: 1,
        echo: 0,
      },
    });
  });

  test("builds scene insights from project analytics", () => {
    const insights = getSceneSymbolInsights(
      [
        {
          id: "key_1",
          symbolId: "symbol_key",
          label: "Key",
          stage: "trigger",
          note: "",
        },
      ],
      [
        {
          title: "Chapter 1",
          scenes: [
            {
              title: "Scene A",
              symbolBeats: [
                {
                  id: "key_0",
                  symbolId: "symbol_key",
                  label: "Key",
                  stage: "setup",
                  note: "",
                },
              ],
            },
            {
              title: "Scene B",
              symbolBeats: [
                {
                  id: "key_1",
                  symbolId: "symbol_key",
                  label: "Key",
                  stage: "trigger",
                  note: "",
                },
              ],
            },
          ],
        },
      ],
      [{ id: "symbol_key", label: "Key", aliases: [], appearanceCount: 2 }],
    );

    expect(insights[0].summary.status).toBe("awaiting_payoff");
    expect(insights[0].summary.stageCounts.trigger).toBe(1);
    expect(insights[0].summary.occurrences.length).toBe(2);
  });
});
