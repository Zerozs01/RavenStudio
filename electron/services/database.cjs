/** @format */

/**
 * Database Service for Raven Studio v11
 * Uses better-sqlite3 with WAL mode for optimal performance
 * Based on Crow Value architecture pattern
 */

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");
const { app } = require("electron");

class DatabaseService {
  constructor() {
    this.db = null;
    this.statements = {};
    this.dbPath = null;
    this.listCache = {};
  }

  /**
   * Initialize database connection with optimal settings
   * @param {string} vaultPath - Path to RavenVault folder
   */
  init(vaultPath) {
    this.dbPath = path.join(vaultPath, "raven.db");

    // Create backup folder
    const backupDir = path.join(vaultPath, ".backup");
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    console.log(`📦 SQLite: Opening database at ${this.dbPath}`);

    this.db = new Database(this.dbPath);

    // === PERFORMANCE OPTIMIZATIONS (From Crow Value) ===
    this.db.pragma("journal_mode = WAL"); // Write-Ahead Logging
    this.db.pragma("synchronous = NORMAL"); // Balanced durability/speed
    this.db.pragma("cache_size = -64000"); // 64MB cache
    this.db.pragma("mmap_size = 268435456"); // 256MB memory-mapped I/O
    this.db.pragma("foreign_keys = ON"); // Referential integrity
    this.db.pragma("temp_store = MEMORY"); // Temp tables in RAM

    console.log("⚡ SQLite: WAL mode enabled, 64MB cache, 256MB mmap");

    // Create schema if needed
    this._createSchema();

    // Upgrade schema if needed (for existing databases)
    this._upgradeSchema();

    // Prepare frequently used statements
    this._prepareStatements();

    console.log("✅ SQLite: Database initialized");

    return this;
  }

  /**
   * Create database schema
   * @private
   */
  _createSchema() {
    // Check if tables exist
    const tableCheck = this.db
      .prepare(
        "SELECT name FROM sqlite_master WHERE type='table' AND name='documents'",
      )
      .get();

    if (tableCheck) {
      console.log("📋 SQLite: Schema already exists");
      return;
    }

    console.log("🔨 SQLite: Creating schema...");

    // === CORE TABLES ===

    this.db.exec(`
      -- Documents (manuscripts, notes, etc.)
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL DEFAULT 'Untitled',
        content TEXT,
        type TEXT DEFAULT 'document',
        icon TEXT,
        pinned INTEGER DEFAULT 0,
        manuscript TEXT,
        meta TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      -- Characters
      CREATE TABLE IF NOT EXISTS characters (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        role TEXT,
        desc TEXT,
        stamina INTEGER DEFAULT 100,
        kinks TEXT,
        relationship TEXT,
        avatar TEXT,
        meta TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      -- Atlas (Worldbuilding)
      CREATE TABLE IF NOT EXISTS atlas (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT,
        desc TEXT,
        tags TEXT,
        linked_to TEXT,
        meta TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      -- Places
      CREATE TABLE IF NOT EXISTS places (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        type TEXT,
        cover TEXT,
        sensory TEXT,
        hidden_features TEXT,
        project_id TEXT,
        meta TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      -- Archive (Library items)
      CREATE TABLE IF NOT EXISTS archive (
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
      CREATE TABLE IF NOT EXISTS ideas (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        desc TEXT,
        heat INTEGER DEFAULT 50,
        tags TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      -- Tags
      CREATE TABLE IF NOT EXISTS tags (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL UNIQUE,
        parent_id TEXT,
        color TEXT,
        meta TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );

      -- Canvases (Graph System)
      CREATE TABLE IF NOT EXISTS canvases (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        nodes TEXT,
        edges TEXT,
        viewport TEXT,
        meta TEXT,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      -- Research Metadata (files stay on disk)
      CREATE TABLE IF NOT EXISTS research_meta (
        path TEXT PRIMARY KEY,
        display_name TEXT,
        tags TEXT,
        color TEXT,
        rating INTEGER DEFAULT 0,
        url_note TEXT,
        created_at TEXT,
        updated_at TEXT
      );

      -- Research Files (promoted assets)
      CREATE TABLE IF NOT EXISTS research_files (
        id TEXT PRIMARY KEY,
        filename TEXT NOT NULL,
        path TEXT NOT NULL,
        mime_type TEXT,
        size INTEGER,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
      );

      -- Character Relationship Timeline (per-chapter snapshots)
      CREATE TABLE IF NOT EXISTS character_rel_timeline (
        id TEXT PRIMARY KEY,
        character_id TEXT NOT NULL,
        project_id TEXT NOT NULL,
        chapter_key TEXT NOT NULL,
        chapter_title TEXT,
        snapshot TEXT,
        diff_note TEXT,
        created_at TEXT DEFAULT (datetime('now'))
      );

      -- Version tracking
      CREATE TABLE IF NOT EXISTS _meta (
        key TEXT PRIMARY KEY,
        value TEXT
      );
    `);

    // === PERFORMANCE INDEXES ===

    this.db.exec(`
      -- Single column indexes
      CREATE INDEX IF NOT EXISTS idx_documents_updated ON documents(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_documents_type ON documents(type);
      CREATE INDEX IF NOT EXISTS idx_documents_pinned ON documents(pinned DESC);
      CREATE INDEX IF NOT EXISTS idx_characters_name ON characters(name);
      CREATE INDEX IF NOT EXISTS idx_places_project ON places(project_id);
      CREATE INDEX IF NOT EXISTS idx_places_updated ON places(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_atlas_updated ON atlas(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_archive_updated ON archive(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_canvases_updated ON canvases(updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name);
      CREATE INDEX IF NOT EXISTS idx_ideas_heat ON ideas(heat DESC);
      CREATE INDEX IF NOT EXISTS idx_rel_timeline_char ON character_rel_timeline(character_id);
      CREATE INDEX IF NOT EXISTS idx_rel_timeline_project ON character_rel_timeline(project_id);
      CREATE INDEX IF NOT EXISTS idx_rel_timeline_chapter ON character_rel_timeline(character_id, project_id, chapter_key);

      -- Composite indexes for common queries
      CREATE INDEX IF NOT EXISTS idx_documents_type_updated ON documents(type, updated_at DESC);
      CREATE INDEX IF NOT EXISTS idx_documents_pinned_updated ON documents(pinned DESC, updated_at DESC);
    `);

    // === FULL-TEXT SEARCH (FTS5) TUNING ===
    // We try to use 'trigram' which solves Thai/CJK substring searches without spaces.
    let ftsTokenizer = "unicode61 remove_diacritics 2";
    try {
      this.db.exec(
        "CREATE VIRTUAL TABLE _test_fts USING fts5(x, tokenize='trigram'); DROP TABLE _test_fts;",
      );
      ftsTokenizer = "trigram";
      console.log(
        "🇹🇭 SQLite: FTS5 Trigram tokenizer enabled for advanced segment searches",
      );
    } catch (e) {
      console.log(
        "⚠️ SQLite: FTS5 Trigram tokenizer not supported, using unicode61",
      );
    }

    this.db.exec(`
      -- Documents FTS
      CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
        title, 
        content,
        content='documents',
        content_rowid='rowid',
        tokenize='${ftsTokenizer}'
      );

      -- Characters FTS
      CREATE VIRTUAL TABLE IF NOT EXISTS characters_fts USING fts5(
        name,
        desc,
        role,
        relationship,
        content='characters',
        content_rowid='rowid',
        tokenize='${ftsTokenizer}'
      );

      -- Places FTS
      CREATE VIRTUAL TABLE IF NOT EXISTS places_fts USING fts5(
        name,
        type,
        sensory,
        hidden_features,
        content='places',
        content_rowid='rowid',
        tokenize='${ftsTokenizer}'
      );

      -- Triggers to keep Documents FTS in sync
      CREATE TRIGGER IF NOT EXISTS documents_ai AFTER INSERT ON documents BEGIN
        INSERT INTO documents_fts(rowid, title, content) 
        VALUES (NEW.rowid, NEW.title, NEW.content);
      END;

      CREATE TRIGGER IF NOT EXISTS documents_ad AFTER DELETE ON documents BEGIN
        INSERT INTO documents_fts(documents_fts, rowid, title, content) 
        VALUES('delete', OLD.rowid, OLD.title, OLD.content);
      END;

      CREATE TRIGGER IF NOT EXISTS documents_au AFTER UPDATE ON documents BEGIN
        INSERT INTO documents_fts(documents_fts, rowid, title, content) 
        VALUES('delete', OLD.rowid, OLD.title, OLD.content);
        INSERT INTO documents_fts(rowid, title, content) 
        VALUES (NEW.rowid, NEW.title, NEW.content);
      END;

      -- Triggers to keep Characters FTS in sync
      CREATE TRIGGER IF NOT EXISTS characters_ai AFTER INSERT ON characters BEGIN
        INSERT INTO characters_fts(rowid, name, desc, role, relationship) 
        VALUES (NEW.rowid, NEW.name, NEW.desc, NEW.role, NEW.relationship);
      END;

      CREATE TRIGGER IF NOT EXISTS characters_ad AFTER DELETE ON characters BEGIN
        INSERT INTO characters_fts(characters_fts, rowid, name, desc, role, relationship) 
        VALUES('delete', OLD.rowid, OLD.name, OLD.desc, OLD.role, OLD.relationship);
      END;

      CREATE TRIGGER IF NOT EXISTS characters_au AFTER UPDATE ON characters BEGIN
        INSERT INTO characters_fts(characters_fts, rowid, name, desc, role, relationship) 
        VALUES('delete', OLD.rowid, OLD.name, OLD.desc, OLD.role, OLD.relationship);
        INSERT INTO characters_fts(rowid, name, desc, role, relationship) 
        VALUES (NEW.rowid, NEW.name, NEW.desc, NEW.role, NEW.relationship);
      END;

      -- Triggers to keep Places FTS in sync
      CREATE TRIGGER IF NOT EXISTS places_ai AFTER INSERT ON places BEGIN
        INSERT INTO places_fts(rowid, name, type, sensory, hidden_features) 
        VALUES (NEW.rowid, NEW.name, NEW.type, NEW.sensory, NEW.hidden_features);
      END;

      CREATE TRIGGER IF NOT EXISTS places_ad AFTER DELETE ON places BEGIN
        INSERT INTO places_fts(places_fts, rowid, name, type, sensory, hidden_features) 
        VALUES('delete', OLD.rowid, OLD.name, OLD.type, OLD.sensory, OLD.hidden_features);
      END;

      CREATE TRIGGER IF NOT EXISTS places_au AFTER UPDATE ON places BEGIN
        INSERT INTO places_fts(places_fts, rowid, name, type, sensory, hidden_features) 
        VALUES('delete', OLD.rowid, OLD.name, OLD.type, OLD.sensory, OLD.hidden_features);
        INSERT INTO places_fts(rowid, name, type, sensory, hidden_features) 
        VALUES (NEW.rowid, NEW.name, NEW.type, NEW.sensory, NEW.hidden_features);
      END;
    `);

    // Set version
    this.db
      .prepare("INSERT OR REPLACE INTO _meta (key, value) VALUES (?, ?)")
      .run("schema_version", "1.4.0");

    console.log("✅ SQLite: Schema created with FTS5 support");
  }

  /**
   * Upgrade existing database schema (for migration from older versions)
   * @private
   */
  _upgradeSchema() {
    // Check current version
    const versionRow = this.db
      .prepare("SELECT value FROM _meta WHERE key = 'schema_version'")
      .get();

    const currentVersion = versionRow?.value || "1.0.0";
    const targetVersion = "1.7.0";

    // === FAST PATH: Skip all migration work if already at target version ===
    if (currentVersion === targetVersion) {
      return; // Nothing to do — avoids all PRAGMA table_info queries on every startup
    }

    console.log(
      `🔄 SQLite: Upgrading schema from ${currentVersion} to ${targetVersion}...`,
    );

    try {
      const getColumns = (table) => {
        const rows = this.db.prepare(`PRAGMA table_info('${table}')`).all();
        return rows.map((r) => r.name);
      };

      const hasAll = (columns, expected) =>
        expected.every((col) => columns.includes(col));

      const expectedCharacterCols = ["name", "desc", "role", "relationship"];
      const expectedPlaceCols = ["name", "type", "sensory", "hidden_features"];

      const charFtsExists = this.db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name='characters_fts'",
        )
        .get();
      const placesFtsExists = this.db
        .prepare(
          "SELECT name FROM sqlite_master WHERE type='table' AND name='places_fts'",
        )
        .get();

      const charCols = charFtsExists ? getColumns("characters_fts") : [];
      const placeCols = placesFtsExists ? getColumns("places_fts") : [];

      const rebuildCharacters =
        !charFtsExists || !hasAll(charCols, expectedCharacterCols);
      const rebuildPlaces =
        !placesFtsExists || !hasAll(placeCols, expectedPlaceCols);

      const tagCols = getColumns("tags");
      if (!tagCols.includes("parent_id")) {
        console.log("🔨 Adding parent_id to tags table...");
        this.db.exec(`ALTER TABLE tags ADD COLUMN parent_id TEXT`);
      }

      const documentCols = getColumns("documents");
      if (!documentCols.includes("meta")) {
        console.log("🔨 Adding meta to documents table...");
        this.db.exec(`ALTER TABLE documents ADD COLUMN meta TEXT`);
      }

      if (rebuildCharacters) {
        console.log("🔨 Rebuilding characters_fts table...");
        this.db.exec(`
          DROP TRIGGER IF EXISTS characters_ai;
          DROP TRIGGER IF EXISTS characters_ad;
          DROP TRIGGER IF EXISTS characters_au;
          DROP TABLE IF EXISTS characters_fts;

          CREATE VIRTUAL TABLE characters_fts USING fts5(
            name,
            desc,
            role,
            relationship,
            content='characters',
            content_rowid='rowid'
          );

          CREATE TRIGGER characters_ai AFTER INSERT ON characters BEGIN
            INSERT INTO characters_fts(rowid, name, desc, role, relationship) 
            VALUES (NEW.rowid, NEW.name, NEW.desc, NEW.role, NEW.relationship);
          END;

          CREATE TRIGGER characters_ad AFTER DELETE ON characters BEGIN
            INSERT INTO characters_fts(characters_fts, rowid, name, desc, role, relationship) 
            VALUES('delete', OLD.rowid, OLD.name, OLD.desc, OLD.role, OLD.relationship);
          END;

          CREATE TRIGGER characters_au AFTER UPDATE ON characters BEGIN
            INSERT INTO characters_fts(characters_fts, rowid, name, desc, role, relationship) 
            VALUES('delete', OLD.rowid, OLD.name, OLD.desc, OLD.role, OLD.relationship);
            INSERT INTO characters_fts(rowid, name, desc, role, relationship) 
            VALUES (NEW.rowid, NEW.name, NEW.desc, NEW.role, NEW.relationship);
          END;
        `);

        this.db.exec(`
          INSERT INTO characters_fts(rowid, name, desc, role, relationship)
          SELECT rowid, name, desc, role, relationship FROM characters
        `);
      }

      if (rebuildPlaces) {
        console.log("🔨 Rebuilding places_fts table...");
        this.db.exec(`
          DROP TRIGGER IF EXISTS places_ai;
          DROP TRIGGER IF EXISTS places_ad;
          DROP TRIGGER IF EXISTS places_au;
          DROP TABLE IF EXISTS places_fts;

          CREATE VIRTUAL TABLE places_fts USING fts5(
            name,
            type,
            sensory,
            hidden_features,
            content='places',
            content_rowid='rowid'
          );

          CREATE TRIGGER places_ai AFTER INSERT ON places BEGIN
            INSERT INTO places_fts(rowid, name, type, sensory, hidden_features) 
            VALUES (NEW.rowid, NEW.name, NEW.type, NEW.sensory, NEW.hidden_features);
          END;

          CREATE TRIGGER places_ad AFTER DELETE ON places BEGIN
            INSERT INTO places_fts(places_fts, rowid, name, type, sensory, hidden_features) 
            VALUES('delete', OLD.rowid, OLD.name, OLD.type, OLD.sensory, OLD.hidden_features);
          END;

          CREATE TRIGGER places_au AFTER UPDATE ON places BEGIN
            INSERT INTO places_fts(places_fts, rowid, name, type, sensory, hidden_features) 
            VALUES('delete', OLD.rowid, OLD.name, OLD.type, OLD.sensory, OLD.hidden_features);
            INSERT INTO places_fts(rowid, name, type, sensory, hidden_features) 
            VALUES (NEW.rowid, NEW.name, NEW.type, NEW.sensory, NEW.hidden_features);
          END;
        `);

        this.db.exec(`
          INSERT INTO places_fts(rowid, name, type, sensory, hidden_features)
          SELECT rowid, name, type, sensory, hidden_features FROM places
        `);
      }

      // Upgrade Phase 1.4.0: Character Relationship Timeline table
      if (currentVersion < "1.4.0") {
        console.log(
          "🔨 Upgrading to 1.4.0: Adding character_rel_timeline table...",
        );

        const relTimelineExists = this.db
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='character_rel_timeline'",
          )
          .get();

        if (!relTimelineExists) {
          this.db.exec(`
            CREATE TABLE IF NOT EXISTS character_rel_timeline (
              id TEXT PRIMARY KEY,
              character_id TEXT NOT NULL,
              project_id TEXT NOT NULL,
              chapter_key TEXT NOT NULL,
              chapter_title TEXT,
              snapshot TEXT,
              diff_note TEXT,
              created_at TEXT DEFAULT (datetime('now'))
            );

            CREATE INDEX IF NOT EXISTS idx_rel_timeline_char ON character_rel_timeline(character_id);
            CREATE INDEX IF NOT EXISTS idx_rel_timeline_project ON character_rel_timeline(project_id);
            CREATE INDEX IF NOT EXISTS idx_rel_timeline_chapter ON character_rel_timeline(character_id, project_id, chapter_key);
          `);
          console.log("✅ SQLite: character_rel_timeline table created");
        }
      }

      // Upgrade Phase 1.3.0: FTS5 Trigram Support
      if (currentVersion < "1.3.0") {
        console.log(
          "🔨 Upgrading to 1.3.0: Rebuilding FTS tables with trigram tokenizer (if supported)...",
        );
        let ftsTokenizer = "unicode61 remove_diacritics 2";
        try {
          this.db.exec(
            "CREATE VIRTUAL TABLE _test_fts USING fts5(x, tokenize='trigram'); DROP TABLE _test_fts;",
          );
          ftsTokenizer = "trigram";
        } catch (e) {
          // fallback
        }

        // 1. Documents FTS
        this.db.exec(`
          DROP TRIGGER IF EXISTS documents_ai;
          DROP TRIGGER IF EXISTS documents_ad;
          DROP TRIGGER IF EXISTS documents_au;
          DROP TABLE IF EXISTS documents_fts;

          CREATE VIRTUAL TABLE documents_fts USING fts5(
            title, 
            content,
            content='documents',
            content_rowid='rowid',
            tokenize='${ftsTokenizer}'
          );

          CREATE TRIGGER documents_ai AFTER INSERT ON documents BEGIN
            INSERT INTO documents_fts(rowid, title, content) 
            VALUES (NEW.rowid, NEW.title, NEW.content);
          END;

          CREATE TRIGGER documents_ad AFTER DELETE ON documents BEGIN
            INSERT INTO documents_fts(documents_fts, rowid, title, content) 
            VALUES('delete', OLD.rowid, OLD.title, OLD.content);
          END;

          CREATE TRIGGER documents_au AFTER UPDATE ON documents BEGIN
            INSERT INTO documents_fts(documents_fts, rowid, title, content) 
            VALUES('delete', OLD.rowid, OLD.title, OLD.content);
            INSERT INTO documents_fts(rowid, title, content) 
            VALUES (NEW.rowid, NEW.title, NEW.content);
          END;

          INSERT INTO documents_fts(rowid, title, content)
          SELECT rowid, title, content FROM documents;
        `);

        // 2. Characters FTS
        this.db.exec(`
          DROP TRIGGER IF EXISTS characters_ai;
          DROP TRIGGER IF EXISTS characters_ad;
          DROP TRIGGER IF EXISTS characters_au;
          DROP TABLE IF EXISTS characters_fts;

          CREATE VIRTUAL TABLE characters_fts USING fts5(
            name,
            desc,
            role,
            relationship,
            content='characters',
            content_rowid='rowid',
            tokenize='${ftsTokenizer}'
          );

          CREATE TRIGGER characters_ai AFTER INSERT ON characters BEGIN
            INSERT INTO characters_fts(rowid, name, desc, role, relationship) 
            VALUES (NEW.rowid, NEW.name, NEW.desc, NEW.role, NEW.relationship);
          END;

          CREATE TRIGGER characters_ad AFTER DELETE ON characters BEGIN
            INSERT INTO characters_fts(characters_fts, rowid, name, desc, role, relationship) 
            VALUES('delete', OLD.rowid, OLD.name, OLD.desc, OLD.role, OLD.relationship);
          END;

          CREATE TRIGGER characters_au AFTER UPDATE ON characters BEGIN
            INSERT INTO characters_fts(characters_fts, rowid, name, desc, role, relationship) 
            VALUES('delete', OLD.rowid, OLD.name, OLD.desc, OLD.role, OLD.relationship);
            INSERT INTO characters_fts(rowid, name, desc, role, relationship) 
            VALUES (NEW.rowid, NEW.name, NEW.desc, NEW.role, NEW.relationship);
          END;

          INSERT INTO characters_fts(rowid, name, desc, role, relationship)
          SELECT rowid, name, desc, role, relationship FROM characters;
        `);

        // 3. Places FTS
        this.db.exec(`
          DROP TRIGGER IF EXISTS places_ai;
          DROP TRIGGER IF EXISTS places_ad;
          DROP TRIGGER IF EXISTS places_au;
          DROP TABLE IF EXISTS places_fts;

          CREATE VIRTUAL TABLE places_fts USING fts5(
            name,
            type,
            sensory,
            hidden_features,
            content='places',
            content_rowid='rowid',
            tokenize='${ftsTokenizer}'
          );

          CREATE TRIGGER places_ai AFTER INSERT ON places BEGIN
            INSERT INTO places_fts(rowid, name, type, sensory, hidden_features) 
            VALUES (NEW.rowid, NEW.name, NEW.type, NEW.sensory, NEW.hidden_features);
          END;

          CREATE TRIGGER places_ad AFTER DELETE ON places BEGIN
            INSERT INTO places_fts(places_fts, rowid, name, type, sensory, hidden_features) 
            VALUES('delete', OLD.rowid, OLD.name, OLD.type, OLD.sensory, OLD.hidden_features);
          END;

          CREATE TRIGGER places_au AFTER UPDATE ON places BEGIN
            INSERT INTO places_fts(places_fts, rowid, name, type, sensory, hidden_features) 
            VALUES('delete', OLD.rowid, OLD.name, OLD.type, OLD.sensory, OLD.hidden_features);
            INSERT INTO places_fts(rowid, name, type, sensory, hidden_features) 
            VALUES (NEW.rowid, NEW.name, NEW.type, NEW.sensory, NEW.hidden_features);
          END;

          INSERT INTO places_fts(rowid, name, type, sensory, hidden_features)
          SELECT rowid, name, type, sensory, hidden_features FROM places;
        `);
      }

      // Upgrade Phase 1.5.0: Research Files table
      if (currentVersion < "1.5.0") {
        console.log(
          "🔨 Upgrading to 1.5.0: Adding research_files table...",
        );

        const researchFilesExists = this.db
          .prepare(
            "SELECT name FROM sqlite_master WHERE type='table' AND name='research_files'",
          )
          .get();

        if (!researchFilesExists) {
          this.db.exec(`
            CREATE TABLE IF NOT EXISTS research_files (
              id TEXT PRIMARY KEY,
              filename TEXT NOT NULL,
              path TEXT NOT NULL,
              mime_type TEXT,
              size INTEGER,
              created_at TEXT DEFAULT (datetime('now')),
              updated_at TEXT DEFAULT (datetime('now'))
            );
          `);
          console.log("✅ SQLite: research_files table created");
        }
      }

      // Upgrade Phase 1.6.0: Adding meta column to core tables (characters, places, atlas, canvases, tags)
      if (currentVersion < "1.6.0") {
        console.log("🔨 Upgrading to 1.6.0: Adding meta column to core tables...");
        const tablesToUpdate = ["characters", "places", "atlas", "canvases", "tags"];
        for (const table of tablesToUpdate) {
          const cols = getColumns(table);
          if (!cols.includes("meta")) {
            console.log(`🔨 Adding meta column to ${table} table...`);
            this.db.exec(`ALTER TABLE ${table} ADD COLUMN meta TEXT`);
          }
        }

        // Populate meta column for existing records from JSON files
        console.log("🔨 Populating meta column for existing records from JSON...");
        const vault = require("./vault.cjs");
        for (const table of tablesToUpdate) {
          try {
            const rows = this.db.prepare(`SELECT id FROM ${table}`).all();
            const updateStmt = this.db.prepare(`UPDATE ${table} SET meta = ? WHERE id = ?`);
            for (const row of rows) {
              try {
                const fullItem = vault.getFullItem(table, row.id);
                if (fullItem) {
                  updateStmt.run(JSON.stringify(fullItem), row.id);
                }
              } catch (err) {
                console.warn(`Failed to populate meta for ${table}/${row.id}:`, err.message);
              }
            }
          } catch (tableErr) {
            console.warn(`Failed to scan rows for table ${table}:`, tableErr.message);
          }
        }
      }

      if (currentVersion < "1.7.0") {
        console.log("🔨 Upgrading to 1.7.0: Creating indexes on updated_at...");
        this.db.exec(`
          CREATE INDEX IF NOT EXISTS idx_places_updated ON places(updated_at DESC);
          CREATE INDEX IF NOT EXISTS idx_atlas_updated ON atlas(updated_at DESC);
          CREATE INDEX IF NOT EXISTS idx_archive_updated ON archive(updated_at DESC);
          CREATE INDEX IF NOT EXISTS idx_canvases_updated ON canvases(updated_at DESC);
        `);
      }

      this.db
        .prepare("INSERT OR REPLACE INTO _meta (key, value) VALUES (?, ?)")
        .run("schema_version", targetVersion);

      if (
        currentVersion !== targetVersion ||
        rebuildCharacters ||
        rebuildPlaces
      ) {
        console.log(`✅ SQLite: Schema upgraded to ${targetVersion}`);
      }
    } catch (error) {
      console.error("❌ SQLite: Schema upgrade failed:", error);
    }
  }

  /**
   * Prepare frequently used statements for better performance
   * @private
   */
  _prepareStatements() {
    // === DOCUMENTS ===
    this.statements.listDocuments = this.db.prepare(`
      SELECT id, title, type, icon, pinned, manuscript, meta, created_at, updated_at
      FROM documents 
      ORDER BY pinned DESC, updated_at DESC
    `);

    this.statements.getDocument = this.db.prepare(
      "SELECT * FROM documents WHERE id = ?",
    );

    this.statements.saveDocument = this.db.prepare(`
      INSERT OR REPLACE INTO documents 
      (id, title, content, type, icon, pinned, manuscript, meta, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
    `);

    this.statements.deleteDocument = this.db.prepare(
      "DELETE FROM documents WHERE id = ?",
    );

    // === CHARACTERS ===
    this.statements.listCharacters = this.db.prepare(`
      SELECT * FROM characters ORDER BY name ASC
    `);

    this.statements.getCharacter = this.db.prepare(
      "SELECT * FROM characters WHERE id = ?",
    );

    this.statements.saveCharacter = this.db.prepare(`
      INSERT OR REPLACE INTO characters 
      (id, name, role, desc, stamina, kinks, relationship, avatar, meta, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
    `);

    this.statements.deleteCharacter = this.db.prepare(
      "DELETE FROM characters WHERE id = ?",
    );

    // === ATLAS ===
    this.statements.listAtlas = this.db.prepare(`
      SELECT * FROM atlas ORDER BY updated_at DESC
    `);

    this.statements.getAtlas = this.db.prepare(
      "SELECT * FROM atlas WHERE id = ?",
    );

    this.statements.saveAtlas = this.db.prepare(`
      INSERT OR REPLACE INTO atlas 
      (id, name, type, desc, tags, linked_to, meta, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
    `);

    this.statements.deleteAtlas = this.db.prepare(
      "DELETE FROM atlas WHERE id = ?",
    );

    // === PLACES ===
    this.statements.listPlaces = this.db.prepare(`
      SELECT * FROM places ORDER BY updated_at DESC
    `);

    this.statements.getPlace = this.db.prepare(
      "SELECT * FROM places WHERE id = ?",
    );

    this.statements.savePlace = this.db.prepare(`
      INSERT OR REPLACE INTO places 
      (id, name, type, cover, sensory, hidden_features, project_id, meta, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
    `);

    this.statements.deletePlace = this.db.prepare(
      "DELETE FROM places WHERE id = ?",
    );

    // === ARCHIVE ===
    this.statements.listArchive = this.db.prepare(`
      SELECT * FROM archive ORDER BY updated_at DESC
    `);

    this.statements.getArchive = this.db.prepare(
      "SELECT * FROM archive WHERE id = ?",
    );

    this.statements.saveArchive = this.db.prepare(`
      INSERT OR REPLACE INTO archive 
      (id, title, author, link, type, notes, rating, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
    `);

    this.statements.deleteArchive = this.db.prepare(
      "DELETE FROM archive WHERE id = ?",
    );

    // === IDEAS ===
    this.statements.listIdeas = this.db.prepare(`
      SELECT * FROM ideas ORDER BY heat DESC, updated_at DESC
    `);

    this.statements.getIdea = this.db.prepare(
      "SELECT * FROM ideas WHERE id = ?",
    );

    this.statements.saveIdea = this.db.prepare(`
      INSERT OR REPLACE INTO ideas 
      (id, title, desc, heat, tags, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
    `);

    this.statements.deleteIdea = this.db.prepare(
      "DELETE FROM ideas WHERE id = ?",
    );

    // === TAGS ===
    this.statements.listTags = this.db.prepare(`
      SELECT id, name, parent_id, color, meta, created_at FROM tags ORDER BY name ASC
    `);

    this.statements.getTag = this.db.prepare(
      "SELECT id, name, parent_id, color, meta, created_at FROM tags WHERE id = ?",
    );

    this.statements.saveTag = this.db.prepare(`
      INSERT OR REPLACE INTO tags (id, name, parent_id, color, meta, created_at)
      VALUES (?, ?, ?, ?, ?, COALESCE(?, datetime('now')))
    `);

    this.statements.deleteTag = this.db.prepare(
      "DELETE FROM tags WHERE id = ?",
    );

    // === CANVASES ===
    this.statements.listCanvases = this.db.prepare(`
      SELECT id, name, viewport, meta, created_at, updated_at FROM canvases 
      ORDER BY updated_at DESC
    `);

    this.statements.getCanvas = this.db.prepare(
      "SELECT * FROM canvases WHERE id = ?",
    );

    this.statements.saveCanvas = this.db.prepare(`
      INSERT OR REPLACE INTO canvases 
      (id, name, nodes, edges, viewport, meta, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
    `);

    this.statements.deleteCanvas = this.db.prepare(
      "DELETE FROM canvases WHERE id = ?",
    );

    // === RESEARCH FILES ===
    this.statements.listResearchFiles = this.db.prepare(`
      SELECT * FROM research_files ORDER BY updated_at DESC
    `);

    this.statements.getResearchFile = this.db.prepare(
      "SELECT * FROM research_files WHERE id = ?"
    );

    this.statements.saveResearchFile = this.db.prepare(`
      INSERT OR REPLACE INTO research_files 
      (id, filename, path, mime_type, size, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, COALESCE(?, datetime('now')), datetime('now'))
    `);

    this.statements.deleteResearchFile = this.db.prepare(
      "DELETE FROM research_files WHERE id = ?"
    );

    // === SEARCH ===
    this.statements.searchDocuments = this.db.prepare(`
      SELECT d.*, f.rank as search_rank FROM documents d
      JOIN documents_fts f ON d.rowid = f.rowid
      WHERE documents_fts MATCH ?
      ORDER BY rank
      LIMIT 50
    `);

    this.statements.searchCharacters = this.db.prepare(`
      SELECT c.*, f.rank as search_rank FROM characters c
      JOIN characters_fts f ON c.rowid = f.rowid
      WHERE characters_fts MATCH ?
      ORDER BY rank
      LIMIT 50
    `);

    this.statements.searchPlaces = this.db.prepare(`
      SELECT p.*, f.rank as search_rank FROM places p
      JOIN places_fts f ON p.rowid = f.rowid
      WHERE places_fts MATCH ?
      ORDER BY rank
      LIMIT 50
    `);

    // === CHARACTER RELATIONSHIP TIMELINE ===
    this.statements.listRelTimeline = this.db.prepare(`
      SELECT * FROM character_rel_timeline
      WHERE character_id = ? AND project_id = ?
      ORDER BY created_at ASC
    `);

    this.statements.listRelTimelineByProject = this.db.prepare(`
      SELECT * FROM character_rel_timeline
      WHERE project_id = ?
      ORDER BY chapter_key ASC, created_at ASC
    `);

    this.statements.getRelTimelineEntry = this.db.prepare(
      "SELECT * FROM character_rel_timeline WHERE id = ?",
    );

    this.statements.saveRelTimeline = this.db.prepare(`
      INSERT OR REPLACE INTO character_rel_timeline
      (id, character_id, project_id, chapter_key, chapter_title, snapshot, diff_note, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, COALESCE(?, datetime('now')))
    `);

    this.statements.deleteRelTimeline = this.db.prepare(
      "DELETE FROM character_rel_timeline WHERE id = ?",
    );

    this.statements.deleteRelTimelineByChar = this.db.prepare(
      "DELETE FROM character_rel_timeline WHERE character_id = ?",
    );

    console.log("📋 SQLite: Prepared statements ready");
  }

  // ============================================
  // PUBLIC API - Generic CRUD Operations
  // ============================================

  /**
   * List all items in a category
   * @param {string} category - Table name (documents, characters, etc.)
   * @returns {Array} Array of items
   */
  list(category) {
    if (this.listCache[category]) {
      return structuredClone(this.listCache[category]);
    }

    const stmtKey = `list${this._capitalize(category)}`;
    const stmt = this.statements[stmtKey];

    if (!stmt) {
      console.warn(`SQLite: No list statement for ${category}`);
      return [];
    }

    const rows = stmt.all();

    // Parse JSON fields
    const parsed = rows.map((row) => this._parseJsonFields(category, row, true));
    this.listCache[category] = parsed;
    return structuredClone(parsed);
  }

  /**
   * List IDs only for a category (lightweight integrity/preflight checks)
   * @param {string} category - Table name
   * @returns {Array<string>} Array of IDs
   */
  listIds(category) {
    const allowedCategories = new Set([
      "documents",
      "characters",
      "atlas",
      "places",
      "archive",
      "ideas",
      "tags",
      "canvases",
    ]);

    if (!allowedCategories.has(category)) {
      console.warn(`SQLite: No listIds support for ${category}`);
      return [];
    }

    const rows = this.db.prepare(`SELECT id FROM ${category}`).all();
    return rows.map((row) => row?.id).filter(Boolean);
  }

  /**
   * Get a single item by ID
   * @param {string} category - Table name
   * @param {string} id - Item ID
   * @returns {Object|null} Item or null
   */
  get(category, id) {
    const stmtKey = `get${this._capitalize(this._singularize(category))}`;
    const stmt = this.statements[stmtKey];

    if (!stmt) {
      console.warn(`SQLite: No get statement for ${category}`);
      return null;
    }

    const row = stmt.get(id);
    return row ? this._parseJsonFields(category, row) : null;
  }

  /**
   * Save an item (insert or update)
   * @param {string} category - Table name
   * @param {string} id - Item ID
   * @param {Object} data - Item data
   * @returns {Object} Result with success status
   */
  save(category, id, data) {
    try {
      // Invalidate cache
      delete this.listCache[category];
      if (category === "archive") delete this.listCache["library"];
      if (category === "library") delete this.listCache["archive"];

      const stmtKey = `save${this._capitalize(this._singularize(category))}`;
      const stmt = this.statements[stmtKey];

      if (!stmt) {
        return { success: false, error: `No save statement for ${category}` };
      }

      // Build params based on category
      const params = this._buildSaveParams(category, id, data);
      stmt.run(...params);

      return { success: true, id };
    } catch (error) {
      console.error(`SQLite Save Error (${category}/${id}):`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete an item
   * @param {string} category - Table name
   * @param {string} id - Item ID
   * @returns {boolean} Success status
   */
  delete(category, id) {
    try {
      // Invalidate cache
      delete this.listCache[category];
      if (category === "archive") delete this.listCache["library"];
      if (category === "library") delete this.listCache["archive"];

      const stmtKey = `delete${this._capitalize(this._singularize(category))}`;
      const stmt = this.statements[stmtKey];

      if (!stmt) {
        console.warn(`SQLite: No delete statement for ${category}`);
        return false;
      }

      const result = stmt.run(id);
      return result.changes > 0;
    } catch (error) {
      console.error(`SQLite Delete Error (${category}/${id}):`, error);
      return false;
    }
  }

  /**
   * Search documents using FTS5
   * @param {string} query - Search query
   * @returns {Array} Matching documents
   */
  search(query) {
    try {
      // Escape special FTS5 characters
      const safeQuery = query.replace(/['"]/g, "").trim();
      if (!safeQuery) return [];

      const ftsQuery = `"${safeQuery}"*`;
      const results = [];

      // Search documents
      try {
        const docs = this.statements.searchDocuments.all(ftsQuery);
        docs.forEach((row) => {
          const parsed = this._parseJsonFields("documents", row);
          results.push({
            ...parsed,
            _category: "documents",
            search_rank: row.search_rank,
          });
        });
      } catch (e) {
        console.warn("FTS search documents failed:", e.message);
      }

      // Search characters
      try {
        const chars = this.statements.searchCharacters.all(ftsQuery);
        chars.forEach((row) => {
          const parsed = this._parseJsonFields("characters", row);
          results.push({
            ...parsed,
            _category: "characters",
            title: parsed.name,
            search_rank: row.search_rank,
          });
        });
      } catch (e) {
        console.warn("FTS search characters failed:", e.message);
      }

      // Search places
      try {
        const places = this.statements.searchPlaces.all(ftsQuery);
        places.forEach((row) => {
          const parsed = this._parseJsonFields("places", row);
          results.push({
            ...parsed,
            _category: "places",
            title: parsed.name,
            search_rank: row.search_rank,
          });
        });
      } catch (e) {
        console.warn("FTS search places failed:", e.message);
      }

      // Sort combined results by BM25 rank (lower is better in SQLite)
      results.sort((a, b) => (a.search_rank || 0) - (b.search_rank || 0));

      return results.slice(0, 50); // Limit total combined results
    } catch (error) {
      console.error("SQLite Search Error:", error);
      return [];
    }
  }

  /**
   * Execute a transaction with multiple operations
   * @param {Function} fn - Function containing operations
   * @returns {*} Result of transaction
   */
  transaction(fn) {
    return this.db.transaction(fn)();
  }

  /**
   * Bulk insert items
   * @param {string} category - Table name
   * @param {Array} items - Array of items to insert
   * @returns {Object} Result with count
   */
  bulkInsert(category, items) {
    delete this.listCache[category];
    if (category === "archive") delete this.listCache["library"];
    if (category === "library") delete this.listCache["archive"];

    const insert = this.db.transaction((items) => {
      let count = 0;
      for (const item of items) {
        const result = this.save(category, item.id, item);
        if (result.success) count++;
      }
      return count;
    });

    const count = insert(items);
    return { success: true, count };
  }

  // ============================================
  // UTILITY METHODS
  // ============================================

  /**
   * Checkpoint WAL to main database
   */
  checkpoint() {
    this.db.pragma("wal_checkpoint(TRUNCATE)");
    console.log("📦 SQLite: WAL checkpoint complete");
  }

  /**
   * Create backup of database
   * @param {string} backupDir - Backup directory path
   * @returns {string} Backup file path
   */
  backup(backupDir) {
    const timestamp = new Date()
      .toISOString()
      .replace(/[:.]/g, "-")
      .slice(0, 19);
    const backupPath = path.join(backupDir, `raven_${timestamp}.db`);

    this.db.backup(backupPath);
    console.log(`💾 SQLite: Backup created at ${backupPath}`);

    return backupPath;
  }

  /**
   * Get database statistics
   * @returns {Object} Stats object
   */
  getStats() {
    const tables = [
      "documents",
      "characters",
      "atlas",
      "places",
      "archive",
      "ideas",
      "tags",
      "canvases",
    ];
    const stats = {};

    for (const table of tables) {
      const row = this.db
        .prepare(`SELECT COUNT(*) as count FROM ${table}`)
        .get();
      stats[table] = row.count;
    }

    // Get file size
    if (fs.existsSync(this.dbPath)) {
      const stat = fs.statSync(this.dbPath);
      stats.fileSizeMB = (stat.size / 1024 / 1024).toFixed(2);
    }

    return stats;
  }

  /**
   * Rebuild FTS indexes (for existing data or after schema change)
   */
  rebuildFTSIndex() {
    try {
      console.log("🔨 SQLite: Rebuilding FTS indexes...");

      // Clear and rebuild documents FTS
      this.db.exec(`DELETE FROM documents_fts`);
      this.db.exec(`
        INSERT INTO documents_fts(rowid, title, content)
        SELECT rowid, title, content FROM documents
      `);

      // Clear and rebuild characters FTS
      this.db.exec(`DELETE FROM characters_fts`);
      this.db.exec(`
        INSERT INTO characters_fts(rowid, name, desc, role, relationship)
        SELECT rowid, name, desc, role, relationship FROM characters
      `);

      // Clear and rebuild places FTS
      this.db.exec(`DELETE FROM places_fts`);
      this.db.exec(`
        INSERT INTO places_fts(rowid, name, type, sensory, hidden_features)
        SELECT rowid, name, type, sensory, hidden_features FROM places
      `);

      console.log("✅ SQLite: FTS indexes rebuilt");
    } catch (error) {
      console.error("❌ SQLite: FTS rebuild failed:", error);
    }
  }

  /**
   * Close database connection
   */
  close() {
    if (this.db) {
      this.checkpoint();
      this.db.close();
      this.db = null;
      console.log("📦 SQLite: Database closed");
    }
  }

  // ============================================
  // PRIVATE HELPERS
  // ============================================

  _capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  _singularize(str) {
    // Simple singularization
    const map = {
      documents: "Document",
      characters: "Character",
      atlas: "Atlas",
      places: "Place",
      archive: "Archive",
      ideas: "Idea",
      tags: "Tag",
      canvases: "Canvas",
      research_files: "ResearchFile",
    };
    return map[str] || str;
  }

  /**
   * Parse JSON fields in a row
   * @private
   */
  _parseJsonFields(category, row, isList = false) {
    if (!row) return null;

    const result = { ...row };

    if (category === "tags") {
      if (!result.title && result.name) {
        result.title = result.name;
      }
      if (result.parentId === undefined && result.parent_id !== undefined) {
        result.parentId = result.parent_id;
      }
      if (result.createdAt === undefined && result.created_at) {
        result.createdAt = result.created_at;
      }
    }

    // Fields that are stored as JSON strings
    const jsonFields = {
      documents: ["manuscript", "meta"],
      characters: ["kinks", "meta"],
      atlas: ["tags", "linked_to", "meta"],
      places: ["sensory", "hidden_features", "meta"],
      ideas: ["tags"],
      canvases: ["nodes", "edges", "viewport", "meta"],
      tags: ["meta"],
      research_meta: ["tags"],
    };

    const fields = jsonFields[category] || [];
    for (const field of fields) {
      if (result[field] && typeof result[field] === "string") {
        let rawJsonStr = result[field];
        if (isList && (field === "manuscript" || field === "meta")) {
          // Fast regex pre-strip of heavy content strings before JSON.parse
          rawJsonStr = rawJsonStr.replace(/"content"\s*:\s*"(?:[^"\\]|\\.)*"/g, '"content":""');
        }
        try {
          result[field] = JSON.parse(rawJsonStr);
        } catch (e) {
          // Keep as string if not valid JSON
        }
      }
    }

    if (category === "documents") {
      if (result.parentId === undefined && result.parent_id !== undefined) {
        result.parentId = result.parent_id;
      }
      if (typeof result.tags === "string") {
        try {
          result.tags = JSON.parse(result.tags);
        } catch (e) {
          // Keep as string when invalid JSON.
        }
      }
    }

    // Merge meta column into result if present
    if (
      result.meta &&
      typeof result.meta === "object" &&
      !Array.isArray(result.meta)
    ) {
      const metadata = { ...result.meta };
      delete result.meta;

      if (isList) {
        // Strip heavy fields from metadata for list view
        delete metadata.content;
        if (metadata.manuscript && Array.isArray(metadata.manuscript)) {
          metadata.manuscript = metadata.manuscript.map((ch) => ({
            id: ch.id,
            title: ch.title,
            scenes: (ch.scenes || []).map((s) => {
              const cleanedScene = { ...s };
              delete cleanedScene.content;
              return cleanedScene;
            }),
          }));
        }
      }

      const originalResult = { ...result };
      Object.assign(result, metadata, originalResult);
    } else if (typeof result.meta === "string") {
      delete result.meta;
    }

    if (isList) {
      delete result.content;
      if (result.manuscript && Array.isArray(result.manuscript)) {
        result.manuscript = result.manuscript.map((ch) => ({
          id: ch.id,
          title: ch.title,
          scenes: (ch.scenes || []).map((s) => {
            const cleanedScene = { ...s };
            delete cleanedScene.content;
            return cleanedScene;
          }),
        }));
      }
    }

    // Ensure camelCase timestamp aliases are always present for renderer parity
    if (result.createdAt === undefined && result.created_at) {
      result.createdAt = result.created_at;
    }
    if (result.updatedAt === undefined && result.updated_at) {
      result.updatedAt = result.updated_at;
    }

    return result;
  }

  /**
   * Build parameters array for save statement
   * @private
   */
  _buildSaveParams(category, id, data) {
    const stringify = (val) =>
      val && typeof val === "object" ? JSON.stringify(val) : val;

    switch (category) {
      case "documents": {
        const metaDoc = { ...data };
        delete metaDoc.content;
        if (metaDoc.manuscript && Array.isArray(metaDoc.manuscript)) {
          metaDoc.manuscript = metaDoc.manuscript.map((ch) => ({
            id: ch.id,
            title: ch.title,
            scenes: (ch.scenes || []).map((s) => {
              const cleanedScene = { ...s };
              delete cleanedScene.content;
              return cleanedScene;
            }),
          }));
        }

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
          stringify(metaDoc),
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
          stringify(data),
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
          stringify(data),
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
          stringify(data),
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
          stringify(data),
          data.created_at || data.createdAt || null,
        ];

      case "canvases":
        return [
          id,
          data.name || "Untitled Canvas",
          stringify(data.nodes),
          stringify(data.edges),
          stringify(data.viewport),
          stringify(data),
          data.createdAt || data.created_at || null,
        ];

      case "research_files":
        return [
          id,
          data.filename || data.name || "unknown",
          data.path || "",
          data.mime_type || data.mimeType || null,
          data.size || 0,
          data.createdAt || data.created_at || null,
        ];

      default:
        throw new Error(`Unknown category: ${category}`);
    }
  }
}

// Singleton instance
let instance = null;

module.exports = {
  /**
   * Get or create database instance
   * @param {string} vaultPath - Path to vault (required on first call)
   * @returns {DatabaseService}
   */
  getDatabase: (vaultPath) => {
    if (!instance && vaultPath) {
      instance = new DatabaseService().init(vaultPath);
    }
    return instance;
  },

  /**
   * Close database connection
   */
  closeDatabase: () => {
    if (instance) {
      instance.close();
      instance = null;
    }
  },
};
