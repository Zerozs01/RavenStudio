# Engineering Post-Mortem: SQLite Cutover, In-Memory Auto-Save Overwrite & Preflight Discrepancy

- **Date:** 2026-10-19
- **Status:** Resolved & Validated
- **Impact Area:** Data Integrity, Storage Engine (`documents`, `places`), Tauri Rust IPC, Auto-Save Lifecycle
- **Author/Owner:** RavenStudio Engineering

---

## 1. Summary
During the SQLite cutover and migration verification, the primary manuscript `zombz` (`doc_1768453312792`) inside `[03] zombie` was overwritten with a truncated 1.5 KB stub ("ท่ามกลางความมืดจู่ๆ... ZXZXZX") instead of the genuine 22.5 KB manuscript (2 chapters, 5 scenes, green callout blocks, 8-character MBTI table, and toggle items). Concurrently, the SQLite Preflight check flagged `Places` as mismatched (`SQLite 5 / Vault 1`). Both issues were resolved by: (1) extracting and restoring the complete manuscript from the AES-256 encrypted snapshot `2026-09-21T23-39-56-338Z.snapshot` across SQLite, encrypted `.raven`, encrypted `.json`, and `.metadata_cache.json` followed by a WAL truncation checkpoint; (2) upgrading `VaultService` in `src-tauri/src/vault/mod.rs` to support directory-based entities (`places/<id>/data.json`); and (3) syncing `place_1766682232316` into SQLite. All 239 Vitest tests and Rust tests now pass, and preflight parity is 100% across all 8 entity categories.

## 2. Symptom
1. **Manuscript Overwrite:**
   - In Writer Mode, opening `zombz` displayed an old 3-chapter stub (`Architecture`, `Chapter 1`, `Chapter2`) containing 420 characters of text instead of the actual 2-chapter structure (`Architecture` [3 scenes] and `บทที่1 หายนะ` [2 scenes]).
   - Rich TipTap elements (custom green `blockquote.quote-block`, MBTI table, and `div[data-type="toggle-item"]`) were missing.
   - When external recovery was attempted while the app was running, newly written files were reverted back to the truncated stub within seconds.
2. **Preflight Discrepancy on Places:**
   - The Preflight snapshot in Settings reported:
     ```
     Places: missing 1
     SQLite 5 / Vault 1
     missing IDs: place_1766682232316 | extra IDs: place_002, place_003
     ```

## 3. Root Cause

### 3.1 The In-Memory Auto-Save Overwrite Loop
The root cause of the document reverting to the corrupted state was a race condition between external disk/database repair and the client-side auto-save lifecycle in `src/hooks/useAutoSave.js` and `src/hooks/vault-io/useVaultDocumentOps.js`:
- In the active Tauri desktop session (`raven-studio-desktop.exe`), `useDocumentStore` held the corrupted document in React memory (`currentDoc`).
- When the user interacted with the editor (typing "ZXZXZX" to test it), `useAutoSave.js::triggerAutoSave` was invoked. After a 1000ms debounce, it executed `saveItem("documents", doc.id, updatedDoc)`.
- Furthermore, `useVaultDocumentOps.js::flushPendingSave` is hooked into tab transitions (`handleTabSwitch` in `App.jsx`) and document changes.
- Because `storageAdapter::saveItem` writes directly to both SQLite (`documents` table) and encrypted filesystem (`documents/<id>.json`), any out-of-band file or database updates were immediately clobbered by the stale in-memory state serialized from `currentDocRef.current`.

### 3.2 Places Directory Format Unhandled by Tauri Rust `VaultService`
- Legacy Vault storage in `electron/services/vault.cjs` stored `places` as directories containing `data.json` and `image.png` (e.g. `RavenVault/places/place_001/data.json`).
- When `VaultService::list_items` and `load_item` were implemented in Rust (`src-tauri/src/vault/mod.rs`), the file scanner strictly checked `if path.is_file()` with extension `.raven` or `.json`.
- All directory-based places (`place_001`, `place_002`, `place_003`, `place_004`, `place_1788778395082_xpqwc2rx3`) were skipped.
- The scanner only saw the single standalone file `place_1766682232316.raven`, creating a false discrepancy where Vault appeared to only have 1 active item against SQLite's 5 items.

## 4. Why it Produced the Symptom
1. `getItem("documents", "doc_1768453312792")` in `src/utils/storageAdapter.js` delegates to `ipcRenderer.invoke("db:get", ...)` when SQLite is enabled.
2. Because `useAutoSave` had written the in-memory stub (1,580 bytes) back into SQLite `documents` table at timestamp `2026-10-18 23:42:53` (06:42:53 AM local time), subsequent app launches directly loaded the truncated 1,580-byte record from SQLite.
3. Preflight compared `vault.list_items("places")` against `db.list("places")`. Because `VaultService` ignored directories, `active_vault_ids` contained only `{place_1766682232316}`, while `active_sqlite_ids` contained `{place_001, place_002, place_003, place_004, place_1788778395082_xpqwc2rx3}`. This produced 1 missing ID and 2 sample extra IDs.

## 5. Fix

### 5.1 Comprehensive Document Restoration Across All Storage Points
The genuine manuscript was extracted from `RavenVault/versions/doc_1768453312792/2026-09-21T23-39-56-338Z.snapshot` (decrypted via AES-256-CBC key `f502eeb3...`).
To ensure atomic consistency and prevent stale caches from serving outdated data, 4 storage targets were synchronized simultaneously:
1. **SQLite (`raven.db`):**
   ```sql
   UPDATE documents
   SET title = 'zombz',
       content = '',
       type = 'document',
       manuscript = ?, -- 24,724 chars (2 chapters, 5 scenes)
       meta = ?,       -- 26,935 chars full JSON
       updated_at = '2026-09-21 23:39:56'
   WHERE id = 'doc_1768453312792';
   PRAGMA wal_checkpoint(TRUNCATE);
   ```
2. **Encrypted Files:** Re-encrypted and saved to both `RavenVault/documents/doc_1768453312792.raven` (76,543 bytes) and `RavenVault/documents/doc_1768453312792.json` (76,543 bytes).
3. **Metadata Cache:** Synchronized `RavenVault/.metadata_cache.json` under `categories.documents["doc_1768453312792"]` and `metadataCache.documents["doc_1768453312792"]`.
4. **Client State Reload:** Refreshed webview client state (`Ctrl+R` / `F5`) to wipe corrupted in-memory React state (`currentDoc`), forcing `openDocument` to re-fetch pristine data from SQLite.

### 5.2 Directory Entity Traversal in `src-tauri/src/vault/mod.rs`
Updated `load_item`, `delete_item`, and `list_items`:
```rust
// load_item: Added fallback to directory/data.json
let folder_data_path = cat_dir.join(id).join("data.json");
let file_path = if raven_path.exists() {
    raven_path
} else if json_path.exists() {
    json_path
} else if folder_data_path.exists() {
    folder_data_path
} else {
    return Ok(None);
};

// list_items: Check directory entries
else if path.is_dir() {
    let stem = path.file_name().and_then(|s| s.to_str()).unwrap_or_default();
    if !stem.is_empty() && path.join("data.json").exists() {
        if seen_ids.insert(stem.to_string()) {
            if let Ok(Some(item)) = self.load_item(category, stem) {
                items.push(item);
            }
        }
    }
}
```

### 5.3 Places Synchronization
- Decrypted `place_1766682232316.raven` and inserted into SQLite `places` table (`THAILAND`, type `park`).
- Both SQLite and Vault now report exactly 6 active places (with 5 trashed places correctly excluded via `is_soft_deleted`).

## 6. How it was Found
1. **Timestamp Correlation:** Inspected `os.path.getmtime` on `doc_1768453312792.json` (timestamp `1792366973`, matching 06:42:53 AM) against user prompt screenshot showing "ZXZXZX" typed in the active editor. This confirmed that client-side `useAutoSave` was overwriting the file.
2. **Snapshot Forensic Inspection:** Decrypted all snapshots in `RavenVault/versions/doc_1768453312792/` using Node.js `crypto`. Isolated snapshot `2026-09-21T23-39-56-338Z.snapshot` containing the complete 22,504-character manuscript with the user's specific formatting.
3. **Filesystem vs SQLite Audit:** Ran directory listings against `RavenVault/places/`, revealing that `place_001` through `place_004` were folders containing `data.json`, explaining why `path.is_file()` in Rust missed them.

## 7. Why it Slipped Through
- **Out-of-Band Modification vs In-Memory State:** In modern desktop applications (React + Zustand + TipTap), the client application is the authoritative writer. Modifying persistent stores (SQLite, disk) while the client is active in the same view without triggering a client-side reload causes the client to silently overwrite changes on its next auto-save tick or blur event.
- **Heterogeneous Storage Formats:** Places were historical outliers using folder-based assets (`places/<id>/data.json`) while all other entities used single `.raven`/`.json` files. The initial Rust port only handled the standard flat file layout.

## 8. Validation
- **Vitest Suite:** All 48 test files passed (239/239 tests green).
- **Rust Unit Tests:** `cargo test` in `src-tauri` passed (2/2 tests green).
- **Compilation:** `cargo check` clean in 10.36s.
- **Preflight Parity Audit (`audit_preflight.py`):**
  - `DOCUMENTS`: SQLite 8 / Vault 8 (OK)
  - `CHARACTERS`: SQLite 3 / Vault 3 (OK)
  - `ATLAS`: SQLite 6 / Vault 6 (OK)
  - `PLACES`: SQLite 6 / Vault 6 (OK)
  - `TAGS`: SQLite 3 / Vault 3 (OK)
  - `CANVASES`: SQLite 2 / Vault 2 (OK)
  - `ARCHIVE`: SQLite 2 / Vault 2 (OK)
  - `IDEAS`: SQLite 1 / Vault 1 (OK)
- **Visual & UI Verification:** `zombz` renders all 2 chapters (`Architecture` [3 scenes] and `บทที่1 หายนะ` [2 scenes]), with Callout blockquotes, 8-character table, and toggle items intact.

## 9. Use Cases & Rules: What NEVER to Touch / Modify Unnecessarily in the Future

> [!CAUTION]
> ### 🛑 กฎเหล็กและข้อห้ามสำหรับการพัฒนาในอนาคต (Do NOT Touch / Modify)

1. **ห้ามแก้ไขฐานข้อมูลหรือไฟล์ Document นอกแอปขณะที่หน้าต่างแอปยังเปิดค้างอยู่ที่เอกสารนั้น (Never Patch Storage While Document is Open in Memory):**
   - React state (`currentDocRef`) ใน `useAutoSave` มีวงรอบ Debounce และ Flush on Unload/Switch.
   - หากจำเป็นต้องกู้คืนหรือ Migrate ข้อมูล **ต้องปิดหน้าต่างแอป หรือสั่งปิดเอกสาร (`closeDocument()`) ในหน้า UI ก่อนเสมอ** มิฉะนั้น Auto-save จะ Re-serialize ข้อมูลเก่าใน RAM ทับข้อมูลใหม่ทันที
2. **ห้ามแตะต้องหรือเปลี่ยนโครงสร้าง Folder ของ `places/` โดยไม่จำเป็น:**
   - โฟลเดอร์ `places/<id>/data.json` และ `image.png` เป็นโครงสร้าง Legacy ที่ผูกกับทั้ง Electron และ Tauri หากแปลงเป็นไฟล์เดี่ยวแบบสุ่มสี่สุ่มห้า Asset รูปภาพและ Metadata จะหลุดการเชื่อมโยง
3. **ห้ามบายพาส `PRAGMA wal_checkpoint(TRUNCATE)` เมื่อมีการแก้ SQLite นอกแอป:**
   - SQLite รันในโหมด WAL (`raven.db-wal`). การรัน `UPDATE` จากภายนอกโดยไม่สั่ง Checkpoint อาจทำให้แอปหลักอ่านจาก WAL เดิมและไม่เห็นการเปลี่ยนแปลง
4. **ห้ามลบโฟลเดอร์ `RavenVault/versions/` เด็ดขาด:**
   - เป็น Safety Net สุดท้ายที่เก็บประวัติ Snapshot เข้ารหัส หากเกิดกรณีเผลอเขียนทับ ข้อมูลต้นฉบับจะยังคงอยู่ใน Snapshot เสมอ
