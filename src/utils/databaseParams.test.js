/** @format */

/**
 * database _buildSaveParams & _parseJsonFields Tests
 * Phase A (P0) SQLite Cutover Hardening
 *
 * Verifies:
 * - createdAt (camelCase) is accepted alongside created_at (snake_case) in all categories
 * - _parseJsonFields outputs createdAt/updatedAt camelCase aliases
 * - JSON fields are correctly parsed/stringified
 */
import { describe, it, expect } from "vitest";

// ── Inline re-implementation of _buildSaveParams ──
// Mirror of database.cjs logic to unit test without full Electron context.

const stringify = (val) =>
  val && typeof val === "object" ? JSON.stringify(val) : val;

const buildSaveParams = (category, id, data) => {
  switch (category) {
    case "documents": {
      const normalizedDoc = {
        ...data,
        id,
        title: data.title || "Untitled",
        content: data.content || null,
        type: data.type || "document",
        icon: data.icon || null,
        pinned: data.pinned ? 1 : 0,
        manuscript: data.manuscript || null,
        createdAt: data.createdAt || data.created_at || null,
        updatedAt: data.updatedAt || data.updated_at || null,
      };
      return [
        id,
        normalizedDoc.title,
        normalizedDoc.content,
        normalizedDoc.type,
        normalizedDoc.icon,
        normalizedDoc.pinned,
        stringify(normalizedDoc.manuscript),
        stringify(normalizedDoc),
        normalizedDoc.createdAt,
      ];
    }

    case "characters":
      return [
        id,
        data.name || "Unknown",
        data.role || null,
        data.desc || null,
        data.stamina || 100,
        stringify(data.kinks),
        data.relationship || null,
        data.avatar || null,
        data.createdAt || data.created_at || null,
      ];

    case "atlas":
      return [
        id,
        data.name || "Unknown",
        data.type || null,
        data.desc || null,
        stringify(data.tags),
        stringify(data.linkedTo || data.linked_to),
        data.createdAt || data.created_at || null,
      ];

    case "places":
      return [
        id,
        data.name || "Unknown",
        data.type || null,
        data.cover || null,
        stringify(data.sensory),
        stringify(data.hiddenFeatures || data.hidden_features),
        data.projectId || data.project_id || null,
        data.createdAt || data.created_at || null,
      ];

    case "archive":
      return [
        id,
        data.title || "Untitled",
        data.author || null,
        data.link || null,
        data.type || null,
        data.notes || null,
        data.rating || 0,
        data.createdAt || data.created_at || null,
      ];

    case "ideas":
      return [
        id,
        data.title || "Untitled",
        data.desc || null,
        data.heat || 50,
        stringify(data.tags),
        data.createdAt || data.created_at || null,
      ];

    case "tags":
      return [
        id,
        data.name || data.title || id,
        data.parentId || data.parent_id || null,
        data.color || null,
        data.created_at || data.createdAt || null,
      ];

    case "canvases":
      return [
        id,
        data.name || "Untitled Canvas",
        stringify(data.nodes),
        stringify(data.edges),
        stringify(data.viewport),
        data.createdAt || data.created_at || null,
      ];

    default:
      throw new Error(`Unknown category: ${category}`);
  }
};

// ── Inline re-implementation of _parseJsonFields (timestamp alias only) ──

const parseTimestampAliases = (result) => {
  if (result.createdAt === undefined && result.created_at) {
    result.createdAt = result.created_at;
  }
  if (result.updatedAt === undefined && result.updated_at) {
    result.updatedAt = result.updated_at;
  }
  return result;
};

// ── Tests ──

describe("buildSaveParams - createdAt alias", () => {
  const CATEGORIES_WITH_CREATED_AT = [
    "characters",
    "atlas",
    "places",
    "archive",
    "ideas",
    "canvases",
  ];

  for (const category of CATEGORIES_WITH_CREATED_AT) {
    it(`${category}: accepts camelCase createdAt`, () => {
      const ts = "2026-01-01T00:00:00.000Z";
      const data = { name: "Test", title: "Test", createdAt: ts };
      const params = buildSaveParams(category, "test-id", data);
      const lastParam = params[params.length - 1];
      expect(lastParam).toBe(ts);
    });

    it(`${category}: accepts snake_case created_at`, () => {
      const ts = "2025-06-15T12:00:00.000Z";
      const data = { name: "Test", title: "Test", created_at: ts };
      const params = buildSaveParams(category, "test-id", data);
      const lastParam = params[params.length - 1];
      expect(lastParam).toBe(ts);
    });

    it(`${category}: prefers camelCase createdAt over snake_case`, () => {
      const camelTs = "2026-01-01T00:00:00.000Z";
      const snakeTs = "2024-01-01T00:00:00.000Z";
      const data = {
        name: "Test",
        title: "Test",
        createdAt: camelTs,
        created_at: snakeTs,
      };
      const params = buildSaveParams(category, "test-id", data);
      const lastParam = params[params.length - 1];
      expect(lastParam).toBe(camelTs);
    });

    it(`${category}: returns null when neither format is present`, () => {
      const data = { name: "Test", title: "Test" };
      const params = buildSaveParams(category, "test-id", data);
      const lastParam = params[params.length - 1];
      expect(lastParam).toBeNull();
    });
  }

  it("documents: accepts camelCase createdAt", () => {
    const ts = "2026-01-01T00:00:00.000Z";
    const data = { title: "Doc", createdAt: ts };
    const params = buildSaveParams("documents", "doc-1", data);
    // createdAt is the last param
    expect(params[params.length - 1]).toBe(ts);
  });

  it("tags: accepts both formats via created_at || createdAt", () => {
    const ts = "2026-02-01T00:00:00.000Z";
    const data = { name: "Tag", createdAt: ts };
    const params = buildSaveParams("tags", "tag-1", data);
    expect(params[params.length - 1]).toBe(ts);
  });
});

describe("parseTimestampAliases (from _parseJsonFields)", () => {
  it("adds createdAt from created_at if missing", () => {
    const row = { id: "1", created_at: "2026-01-01T00:00:00Z" };
    const result = parseTimestampAliases({ ...row });
    expect(result.createdAt).toBe("2026-01-01T00:00:00Z");
  });

  it("adds updatedAt from updated_at if missing", () => {
    const row = { id: "1", updated_at: "2026-01-02T00:00:00Z" };
    const result = parseTimestampAliases({ ...row });
    expect(result.updatedAt).toBe("2026-01-02T00:00:00Z");
  });

  it("does NOT overwrite existing createdAt", () => {
    const row = {
      id: "1",
      created_at: "2024-01-01T00:00:00Z",
      createdAt: "2026-01-01T00:00:00Z",
    };
    const result = parseTimestampAliases({ ...row });
    expect(result.createdAt).toBe("2026-01-01T00:00:00Z");
  });

  it("does NOT overwrite existing updatedAt", () => {
    const row = {
      id: "1",
      updated_at: "2024-01-01T00:00:00Z",
      updatedAt: "2026-06-15T12:00:00Z",
    };
    const result = parseTimestampAliases({ ...row });
    expect(result.updatedAt).toBe("2026-06-15T12:00:00Z");
  });

  it("leaves row unchanged when no timestamps exist", () => {
    const row = { id: "1", name: "Test" };
    const result = parseTimestampAliases({ ...row });
    expect(result.createdAt).toBeUndefined();
    expect(result.updatedAt).toBeUndefined();
  });
});
