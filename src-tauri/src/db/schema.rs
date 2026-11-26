pub const INITIAL_SCHEMA: &str = r#"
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

CREATE TABLE IF NOT EXISTS ideas (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  desc TEXT,
  heat INTEGER DEFAULT 50,
  tags TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS tags (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  parent_id TEXT,
  color TEXT,
  meta TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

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

CREATE TABLE IF NOT EXISTS research_files (
  id TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  path TEXT NOT NULL,
  mime_type TEXT,
  size INTEGER,
  created_at TEXT DEFAULT (datetime('now')),
  updated_at TEXT DEFAULT (datetime('now'))
);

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

CREATE TABLE IF NOT EXISTS _meta (
  key TEXT PRIMARY KEY,
  value TEXT
);

CREATE TABLE IF NOT EXISTS document_snapshots (
  id TEXT PRIMARY KEY,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  label TEXT,
  trigger_source TEXT NOT NULL,
  content_hash TEXT NOT NULL,
  content_snapshot TEXT NOT NULL,
  word_count INTEGER DEFAULT 0,
  created_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_snapshots_target ON document_snapshots(target_type, target_id, created_at DESC);

CREATE TABLE IF NOT EXISTS knowledge_nodes (
  id TEXT PRIMARY KEY,
  project_id TEXT,
  parent_id TEXT REFERENCES knowledge_nodes(id) ON DELETE CASCADE,
  node_type TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT 'Untitled',
  icon TEXT,
  cover_color TEXT,
  content_json TEXT,
  schema_json TEXT,
  properties_json TEXT,
  updated_by TEXT NOT NULL DEFAULT 'user',
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  deleted_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_knowledge_parent ON knowledge_nodes(parent_id);
CREATE INDEX IF NOT EXISTS idx_knowledge_project ON knowledge_nodes(project_id);

CREATE TABLE IF NOT EXISTS cross_links (
  id TEXT PRIMARY KEY,
  source_type TEXT NOT NULL,
  source_id TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  link_label TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE(source_type, source_id, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS idx_crosslinks_source ON cross_links(source_type, source_id);
CREATE INDEX IF NOT EXISTS idx_crosslinks_target ON cross_links(target_type, target_id);

-- Core indexes
CREATE INDEX IF NOT EXISTS idx_documents_updated ON documents(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_characters_name ON characters(name);
CREATE INDEX IF NOT EXISTS idx_places_updated ON places(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_atlas_updated ON atlas(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_archive_updated ON archive(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_canvases_updated ON canvases(updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_tags_name ON tags(name);
CREATE INDEX IF NOT EXISTS idx_ideas_heat ON ideas(heat DESC);

-- FTS5 Full-Text Search Virtual Tables
CREATE VIRTUAL TABLE IF NOT EXISTS documents_fts USING fts5(
  title, content, content='documents', content_rowid='rowid'
);

CREATE TRIGGER IF NOT EXISTS documents_ai AFTER INSERT ON documents BEGIN
  INSERT INTO documents_fts(rowid, title, content) VALUES (NEW.rowid, NEW.title, NEW.content);
END;

CREATE TRIGGER IF NOT EXISTS documents_ad AFTER DELETE ON documents BEGIN
  INSERT INTO documents_fts(documents_fts, rowid, title, content) VALUES('delete', OLD.rowid, OLD.title, OLD.content);
END;

CREATE TRIGGER IF NOT EXISTS documents_au AFTER UPDATE ON documents BEGIN
  INSERT INTO documents_fts(documents_fts, rowid, title, content) VALUES('delete', OLD.rowid, OLD.title, OLD.content);
  INSERT INTO documents_fts(rowid, title, content) VALUES (NEW.rowid, NEW.title, NEW.content);
END;

CREATE VIRTUAL TABLE IF NOT EXISTS characters_fts USING fts5(
  name, role, desc, relationship, content='characters', content_rowid='rowid'
);

CREATE TRIGGER IF NOT EXISTS characters_ai AFTER INSERT ON characters BEGIN
  INSERT INTO characters_fts(rowid, name, role, desc, relationship) VALUES (NEW.rowid, NEW.name, NEW.role, NEW.desc, NEW.relationship);
END;

CREATE TRIGGER IF NOT EXISTS characters_ad AFTER DELETE ON characters BEGIN
  INSERT INTO characters_fts(characters_fts, rowid, name, role, desc, relationship) VALUES('delete', OLD.rowid, OLD.name, OLD.role, OLD.desc, OLD.relationship);
END;

CREATE TRIGGER IF NOT EXISTS characters_au AFTER UPDATE ON characters BEGIN
  INSERT INTO characters_fts(characters_fts, rowid, name, role, desc, relationship) VALUES('delete', OLD.rowid, OLD.name, OLD.role, OLD.desc, OLD.relationship);
  INSERT INTO characters_fts(rowid, name, role, desc, relationship) VALUES (NEW.rowid, NEW.name, NEW.role, NEW.desc, NEW.relationship);
END;

CREATE VIRTUAL TABLE IF NOT EXISTS places_fts USING fts5(
  name, type, sensory, hidden_features, content='places', content_rowid='rowid'
);

CREATE TRIGGER IF NOT EXISTS places_ai AFTER INSERT ON places BEGIN
  INSERT INTO places_fts(rowid, name, type, sensory, hidden_features) VALUES (NEW.rowid, NEW.name, NEW.type, NEW.sensory, NEW.hidden_features);
END;

CREATE TRIGGER IF NOT EXISTS places_ad AFTER DELETE ON places BEGIN
  INSERT INTO places_fts(places_fts, rowid, name, type, sensory, hidden_features) VALUES('delete', OLD.rowid, OLD.name, OLD.type, OLD.sensory, OLD.hidden_features);
END;

CREATE TRIGGER IF NOT EXISTS places_au AFTER UPDATE ON places BEGIN
  INSERT INTO places_fts(places_fts, rowid, name, type, sensory, hidden_features) VALUES('delete', OLD.rowid, OLD.name, OLD.type, OLD.sensory, OLD.hidden_features);
  INSERT INTO places_fts(rowid, name, type, sensory, hidden_features) VALUES (NEW.rowid, NEW.name, NEW.type, NEW.sensory, NEW.hidden_features);
END;
"#;
