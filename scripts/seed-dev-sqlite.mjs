/**
 * One-Way Read-Only SQLite Seed:
 * Copies non-manuscript tables (characters, places, atlas, tags, research_files, archive, ideas)
 * from Production Vault (RavenVault) into Dev Sandbox (RavenStudio-Dev/raven.db)
 * without ever modifying Production files.
 */
import fs from "fs";
import path from "path";
import os from "os";
import { DatabaseSync } from "node:sqlite";

const docsDir = path.join(os.homedir(), "Documents");
const prodVault = process.env.PROD_VAULT || path.join(docsDir, "RavenVault");
const devVault = process.env.DEV_VAULT || path.join(docsDir, "RavenStudio-Dev");

const prodDbPath = path.join(prodVault, "raven.db");
const devDbPath = path.join(devVault, "raven.db");

if (!fs.existsSync(prodDbPath)) {
  console.log(`[Seed] Production DB not found at ${prodDbPath}, skipping SQLite seed.`);
  process.exit(0);
}

fs.mkdirSync(devVault, { recursive: true });

// Copy prod DB (+ wal/shm) to a temp snapshot so we never touch or lock Production DB
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "raven-seed-"));
const tmpProdDb = path.join(tmpDir, "raven.db");

try {
  for (const suffix of ["", "-wal", "-shm"]) {
    const src = prodDbPath + suffix;
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, tmpProdDb + suffix);
    }
  }

  const srcDb = new DatabaseSync(tmpProdDb, { readOnly: true });
  const dstDb = new DatabaseSync(devDbPath);

  const tablesToSeed = [
    "characters",
    "places",
    "atlas",
    "tags",
    "research_files",
    "archive",
    "ideas",
  ];

  for (const table of tablesToSeed) {
    const existsInSrc = srcDb
      .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?")
      .get(table);
    const existsInDst = dstDb
      .prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name=?")
      .get(table);

    if (!existsInSrc || !existsInDst) continue;

    const srcCols = srcDb.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    const dstCols = dstDb.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
    const commonCols = srcCols.filter((c) => dstCols.includes(c));
    if (commonCols.length === 0) continue;

    const colList = commonCols.map((c) => `"${c}"`).join(", ");
    const placeholders = commonCols.map(() => "?").join(", ");
    const rows = srcDb.prepare(`SELECT ${colList} FROM ${table}`).all();

    const insertStmt = dstDb.prepare(
      `INSERT OR REPLACE INTO ${table} (${colList}) VALUES (${placeholders})`
    );
    dstDb.exec("BEGIN");
    try {
      for (const row of rows) {
        insertStmt.run(...commonCols.map((c) => row[c]));
      }
      dstDb.exec("COMMIT");
    } catch (err) {
      dstDb.exec("ROLLBACK");
      throw err;
    }
    console.log(`[Seed] ${table}: ${rows.length} rows -> Dev DB`);
  }

  srcDb.close();
  dstDb.close();
  console.log("[Seed] SQLite non-manuscript seed completed safely.");
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
