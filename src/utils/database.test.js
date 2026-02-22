import { beforeEach, describe, expect, it, vi } from "vitest";

const { invoke } = vi.hoisted(() => ({
  invoke: vi.fn(),
}));

vi.mock("./electronBridge", () => ({
  requireIpcRenderer: () => ({ invoke }),
}));

import { dbPreflight, initDatabase, purgeSoftDeleted } from "./database";

describe("database IPC wrappers", () => {
  beforeEach(() => {
    invoke.mockReset();
  });

  it("sends db:preflight with expected default options", async () => {
    invoke.mockResolvedValueOnce({ success: true });

    await dbPreflight();

    expect(invoke).toHaveBeenCalledWith("db:preflight", {
      includeIdSamples: false,
      includeSoftDeleted: false,
    });
  });

  it("sends maintenance purge with default categories", async () => {
    invoke.mockResolvedValueOnce({ success: true });

    await purgeSoftDeleted();

    expect(invoke).toHaveBeenCalledWith("maintenance:purgeSoftDeleted", {
      categories: ["characters", "places"],
      dryRun: false,
    });
  });

  it("returns normalized failure when db:init throws", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    invoke.mockRejectedValueOnce(new Error("init failed"));

    const result = await initDatabase();

    expect(result).toEqual({ success: false, error: "init failed" });
    errorSpy.mockRestore();
  });
});
