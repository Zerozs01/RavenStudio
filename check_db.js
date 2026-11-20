const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const os = require("os");

const vaultPath = path.join(os.homedir(), "Documents", "RavenVault");
const dbPath = path.join(vaultPath, "raven.db");

if (!fs.existsSync(dbPath)) {
  console.log(`Database not found at ${dbPath}`);
  process.exit(1);
}

console.log(`Checking database at: ${dbPath}`);
const db = new Database(dbPath);

// Get table counts
const tables = ["documents", "characters", "atlas", "places", "archive", "ideas", "tags", "canvases"];
for (const table of tables) {
  try {
    const row = db.prepare(`SELECT COUNT(*) as count FROM ${table}`).get();
    console.log(`Table '${table}': ${row.count} rows`);
  } catch (e) {
    console.log(`Table '${table}': Error - ${e.message}`);
  }
}

// Get database size
const stat = fs.statSync(dbPath);
console.log(`Database file size: ${(stat.size / 1024 / 1024).toFixed(2)} MB`);
db.close();
