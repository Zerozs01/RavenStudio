# SQLite Migration Plan for Raven Studio v11

## 📋 Overview

แผนการ migrate จาก JSON Files → SQLite Database ตาม architecture ของ Crow Value

### Current Architecture (v10)
- **Storage**: JSON files with `.raven` extension (encrypted)
- **Cache**: In-memory `metadataCache` object
- **Protocol**: `vault://` custom protocol with file-based caching
- **Problems**:
  - Slow startup (many small file reads)
  - No indexing capability
  - Difficult to query across documents
  - File system overhead

### Target Architecture (v11)
- **Storage**: SQLite with `better-sqlite3` (synchronous, no ORM)
- **Performance**: WAL Mode + NORMAL Synchronous + 64MB Cache
- **Indexing**: Strategic single & composite indexes
- **Benefits**:
  - Fast startup (single DB connection)
  - Full-text search capability
  - Atomic transactions
  - Better data integrity

---

## 🏗️ Database Schema

### Core Tables

```sql
-- Documents (manuscripts, notes, etc.)
CREATE TABLE documents (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  content TEXT, -- JSON or HTML content
  type TEXT DEFAULT 'document',
  icon TEXT,
  pinned INTEGER DEFAULT 0,
  manuscript TEXT, -- JSON: chapters/scenes structure
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Characters
CREATE TABLE characters (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT,
  desc TEXT,
  stamina INTEGER DEFAULT 100,
  kinks TEXT, -- JSON array
  relationship TEXT,
  avatar TEXT, -- vault:// URL or base64
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Atlas (Worldbuilding)
CREATE TABLE atlas (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT, -- event, object, concept
  desc TEXT,
  tags TEXT, -- JSON array
  linkedTo TEXT, -- JSON array of character/place IDs
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Places
CREATE TABLE places (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT, -- room, building, outdoor
  cover TEXT, -- vault:// URL
  sensory TEXT, -- JSON: scent, sound, temperature, etc.
  hidden_features TEXT, -- JSON
  project_id TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Archive (Library items)
CREATE TABLE archive (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  author TEXT,
  link TEXT,
  type TEXT,
  notes TEXT,
  rating INTEGER DEFAULT 0,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Ideas
CREATE TABLE ideas (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  desc TEXT,
  heat INTEGER DEFAULT 50,
  tags TEXT, -- JSON array
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Tags
CREATE TABLE tags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  color TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

-- Canvases (Graph System)
CREATE TABLE canvases (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  nodes TEXT, -- JSON: array of nodes
  edges TEXT, -- JSON: array of edges
  viewport TEXT, -- JSON: { x, y, zoom }
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

-- Research (Metadata only - files stay on disk)
CREATE TABLE research_meta (
  path TEXT PRIMARY KEY, -- relative path in research folder
  display_name TEXT,
  tags TEXT, -- JSON array
  color TEXT,
  rating INTEGER DEFAULT 0,
  url_note TEXT,
  created_at TEXT,
  updated_at TEXT
);
```

### Performance Indexes

```sql
-- Critical indexes for common queries
CREATE INDEX idx_documents_updated ON documents(updated_at DESC);
CREATE INDEX idx_documents_type ON documents(type);
CREATE INDEX idx_characters_name ON characters(name);
CREATE INDEX idx_places_project ON places(project_id);
CREATE INDEX idx_tags_name ON tags(name);

-- Composite indexes for filtered sorting
CREATE INDEX idx_documents_type_updated ON documents(type, updated_at DESC);

-- Full-text search (FTS5)
CREATE VIRTUAL TABLE documents_fts USING fts5(
  title, content, 
  content='documents', 
  content_rowid='rowid'
);
```

---

## 🔄 Migration Strategy

### Phase 1: Database Service (Week 1)
1. Add `better-sqlite3` to dependencies
2. Create `electron/services/database.cjs`:
   - Initialize DB with WAL mode
   - Create schema on first run
   - Implement CRUD operations
   - Add FTS5 for search

### Phase 2: Data Migration (Week 2)
1. Create migration script to convert:
   - `.raven` files → documents table
   - `places/*/data.json` → places table
   - research `.meta.json` → research_meta table
2. Keep backup of original files
3. Add version flag to DB

### Phase 3: Update IPC Handlers (Week 3)
1. Modify `vault.cjs` to use DB service
2. Update IPC channels:
   - `vault:list` → SELECT queries
   - `vault:save` → INSERT/UPDATE
   - `vault:delete` → DELETE
3. Keep file system for research assets

### Phase 4: Remove Legacy Code (Week 4)
1. Remove `.raven` file handling
2. Remove metadata cache (DB handles this)
3. Update protocol handler (if needed)
4. Test thoroughly

---

## ⚡ Performance Optimizations

### SQLite Configuration (from Crow Value)
```javascript
// In database.cjs constructor
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('cache_size = -64000'); // 64MB
db.pragma('foreign_keys = ON');
db.pragma('temp_store = MEMORY');
```

### Prepared Statements
```javascript
// Cache prepared statements for frequent operations
this.statements = {
  listDocs: db.prepare('SELECT * FROM documents ORDER BY updated_at DESC'),
  getDoc: db.prepare('SELECT * FROM documents WHERE id = ?'),
  saveDoc: db.prepare(`
    INSERT OR REPLACE INTO documents (id, title, content, type, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
  `),
  deleteDoc: db.prepare('DELETE FROM documents WHERE id = ?'),
  searchDocs: db.prepare(`
    SELECT d.* FROM documents d
    JOIN documents_fts f ON d.rowid = f.rowid
    WHERE documents_fts MATCH ?
    ORDER BY rank
  `)
};
```

### Batch Operations
```javascript
// Use transactions for bulk operations
const insertMany = db.transaction((items) => {
  for (const item of items) {
    this.statements.saveDoc.run(item.id, item.title, item.content, item.type);
  }
});
```

---

## 📁 File Structure (After Migration)

```
RavenVault/
├── raven.db              # Main SQLite database
├── raven.db-wal          # Write-ahead log
├── raven.db-shm          # Shared memory
├── research/             # Raw assets (unchanged)
│   ├── images/
│   ├── pdfs/
│   └── .trash/
├── exports/              # Export folder (unchanged)
└── .backup/              # Auto-backup of DB
    └── raven_YYYYMMDD.db
```

---

## 🧪 Testing Checklist

- [ ] DB creates correctly on fresh install
- [ ] Migration preserves all existing data
- [ ] CRUD operations work correctly
- [ ] Full-text search works
- [ ] Performance is faster than file-based
- [ ] WAL checkpoint works
- [ ] Backup/restore works
- [ ] Concurrent access works (if needed)

---

## 📅 Timeline

| Phase | Task | Status |
|-------|------|--------|
| 1 | Database service + schema | ✅ Done (Electron `database.cjs` + Tauri `src-tauri/src/db/mod.rs` with WAL + FTS5) |
| 2 | Data migration script & Preflight | ✅ Done (Category Preflight with Active-Record Scope + Automated Migration + Backup Report) |
| 3 | IPC handler updates & Parity | ✅ Done (Unified `storageAdapter` dual-read fallback, dual-write safety, full parity across all 8 categories) |
| 4 | Testing, Hardening & Post-Mortem | ✅ Done (Vitest 239/239 green, Cargo test 2/2 green, Places directory format supported, Post-Mortem documented) |

### Current Implementation Snapshot

- SQLite IPC handlers are active in `electron/main.cjs` (`db:init`, `db:list/get/save/delete/search/stats/backup/migrate`).
- Frontend storage adapter now has:
  - Dual-read fallback: SQLite read miss/error -> vault JSON fallback.
  - Dual-write safety: SQLite save/delete mirrored to vault JSON for rollback safety.
- `documents` schema parity foundation is in progress:
  - SQLite `documents` now stores a `meta` JSON payload for full metadata preservation (schema version `1.2.0`).
  - Upgrade path auto-adds `documents.meta` for existing databases.
  - `documents` category is guarded by explicit rollout flag (`sqliteDocumentsEnabled`) in Settings before SQLite path is used.
  - Enabling core SQLite engine now runs a category-level preflight (SQLite vs vault counts) with confirmation before switch.
  - Preflight now defaults to active-record scope (soft-deleted excluded) to avoid false mismatches from historical trash markers.
  - Migration now uses active-record scope by default (soft-deleted source records are excluded).
  - Startup bootstrap now defaults brand-new empty vaults to SQLite mode while leaving existing persisted settings unchanged.
  - Enabling `sqliteDocumentsEnabled` now runs Settings preflight checks (SQLite init + doc count comparison) with explicit user confirmation.
  - One-time maintenance purge is available via IPC for soft-deleted `characters`/`places` (JSON + SQLite) with DB backup before deletion.
  - Migration now emits a timestamped JSON artifact report in `.backup` (summary + per-category failed/missing/extra signals) and surfaces `reportPath` in Settings.
  - Turning off core SQLite engine now auto-resets `sqliteDocumentsEnabled` for safer fallback behavior.

---

## 🔗 References

- [better-sqlite3 docs](https://github.com/WiseLibs/better-sqlite3)
- [SQLite WAL Mode](https://www.sqlite.org/wal.html)
- [FTS5 Full-text Search](https://www.sqlite.org/fts5.html)
- Crow Value architecture (internal reference)

- [Engineering Post-Mortem (2026-10-19)](./POSTMORTEM_2026-10-19_SQLITE_AUTOSAVE_AND_PREFLIGHT.md) - Analysis of Auto-Save lifecycle race condition, directory-based Places traversal, and restoration guidelines.
