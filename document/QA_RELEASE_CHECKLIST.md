# 🚀 RavenStudio Release QA Checklist

Use this checklist to verify application stability before a new release. These are core flows that must not break.

## 1. Storage & Database Migration 🗄️

*Verify that the dual-engine (JSON/SQLite) system and migrations operate flawlessly.*

- [ ] **Fresh Install (JSON):** Open app with an empty vault. Ensure files save as JSON.
- [ ] **Initial Migration to SQLite:** Go to Settings -> Storage Engine. Toggle SQLite on.
  - [ ] Migration modal appears and completes without error.
  - [ ] App restarts/reloads successfully.
  - [ ] Existing documents, characters, places, and canvases load correctly.
- [ ] **Fallback (SQLite -> JSON):** Toggle SQLite off.
  - [ ] Changes made in SQLite are flushed to JSON.
  - [ ] App restarts/reloads successfully.
  - [ ] Data remains intact.

## 2. Global Search & Fallback 🔍

*Verify search acts accurately under both engines.*

- [ ] **SQLite Active:**
  - [ ] Search for a Character or Place (uses FTS5). Check that results are immediate.
  - [ ] Search for a fragment of text inside a Document.
  - [ ] Click a search result and ensure it routes to the correct item/modal.
- [ ] **JSON Active (Fallback):**
  - [ ] Search for the same terms. Check that vault tree scan returns the correct results.
  - [ ] Ensure no crash on large vaults during the raw scan.

## 3. Data Destruction & Recovery (Trash) 🗑️

*Verify that users can safely recover items and that destructive deletes work as intended.*

- [ ] **Trash to Restore:**
  - [ ] Delete a Document, a Character, and a Tag.
  - [ ] Go to Trash page.
  - [ ] Restore the Document. Check that it reappears in its original folder.
  - [ ] Restore the Character and Tag. Check they reappear correctly.
- [ ] **Destructive Delete:**
  - [ ] Delete a Document.
  - [ ] Go to Trash page.
  - [ ] Click "Delete Permanently" on the document. Ensure it's removed from disk.
  - [ ] Click "Empty Trash". Ensure all remaining items in the trash are wiped.

## 4. Writer Autosave & Snapshots ✍️

*Verify the core writing experience is safe from data loss.*

- [ ] **Autosave Debounce:**
  - [ ] Open a manuscript scene.
  - [ ] Type rapidly.
  - [ ] Stop typing and wait ~1 second. Verify the "Saved" indicator appears.
- [ ] **Force Save on Exit:**
  - [ ] Type something and immediately switch to another scene or document before the 1s debounce.
  - [ ] Return to the original scene. Verify the text was saved.
- [ ] **Snapshot / Versioning (If applicable):**
  - [ ] Verify that saving creates a version in the `.versions` folder.

## 5. Performance & Observability ⏱️

*Check Developer Tools / Console to ensure the app is performing within limits.*

- [ ] View DevTools Console (in DEV mode).
- [ ] Look for `[Performance]` logs.
- [ ] Check `saveItem` times (should typically be < 50ms).
- [ ] Check migration and load times on startup.
- [ ] Report any unusual cache miss rates.
