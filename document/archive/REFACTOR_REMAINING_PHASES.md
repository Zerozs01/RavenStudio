# 🔧 RavenStudio - Refactor/Optimize Remaining Phases

> สร้าง: 21 กุมภาพันธ์ 2026
> Baseline: v11.x (refactor stabilization pass complete)
> วัตถุประสงค์: สรุปงานค้าง → แบ่ง Phase ตามความสำคัญ + ระดับความยาก → มอบหมายโมเดลให้เหมาะสม

---

## 📊 สถานะปัจจุบัน (Executive Summary)

### ✅ งานที่เสร็จแล้ว (Completed)

| Area | สถานะ | Lines |
|------|--------|-------|
| `App.jsx` orchestration | ✅ เสร็จ | ~890 lines (ลดจาก 7,219) |
| `useVaultIO` decomposition | ✅ เสร็จ | แยก 5 modules + tests |
| `AppModalSystem` split | ✅ เสร็จ | 5 groups (78 lines) |
| `AppContextMenu` split | ✅ เสร็จ | 8 sections (162 lines) |
| `VocabularyManager` split | ✅ เสร็จ | 11 sub-modules (138 lines) |
| `HomePage` decomposition | ✅ เสร็จ | banner/breadcrumbs/toolbar/views (330 lines) |
| `ResearchModals` split | ✅ เสร็จ | 6 focused modals |
| `useResearchContextActions` | ✅ เสร็จ | 4 action hooks (166 lines) |
| `CanvasWorkspace` extraction | ✅ ส่วนใหญ่เสร็จ | 25+ workspace sub-modules (~163 lines) |
| `useCanvasPageController` | ✅ เสร็จ | sections/crud/entity hooks (165 lines) |
| Electron IPC Bridge | ✅ เสร็จ | electronBridge + preload allow-list |
| Page Lazy Loading | ✅ เสร็จ | AppPageContent + WriterCenterPane |
| Native Dialogs | ✅ เสร็จ | dialog:confirm + dialog:alert |
| Debug Logging | ✅ เสร็จ | gated to DEV mode |
| Unit Tests | ✅ 23 test files / 130 tests | vault-io, canvas, trash, settings, home, sqlite params, rollback |

### 🔴 Hotspot ที่ยังใหญ่ (File Size Analysis)

| File | Lines | KB | หมายเหตุ |
|------|-------|----|----------|
| `electron/services/vault.cjs` | 1,253 | 45.7 | ❗ ใหญ่สุด - ผสม CRUD + research scan + trash + versioning |
| `electron/services/database.cjs` | 1,183 | 36.9 | ❗ schema/upgrade/prepared statements ผสมกัน |
| `electron/main.cjs` | 1,168 | 35.7 | ❗ IPC handlers ทุกอย่างอยู่ในไฟล์เดียว |
| `src/components/pages/SettingsPage.jsx` | 754 | 31.5 | ❗ UI + migration logic + preflight ผสมกัน |
| `App.jsx` | 890 | 29.8 | ⚠️ ยังมี legacy functions (delete/navigate/format) |
| `src/components/pages/TrashPage.jsx` | 447 | 28.4 | ⚠️ JSX heavy, repetitive confirm patterns |
| `src/components/CharacterProfileModal.jsx` | 331 | 22.3 | ⚠️ form + avatar + JSX ผสมกัน |
| `src/components/writing/TimelineView.jsx` | 595 | 20.1 | ⚠️ 4 components ใน 1 ไฟล์ (Card/LaneEditor/Lane/Timeline) |
| `src/components/TiptapEditor.jsx` | 539 | 18.3 | ⚠️ editor config + event handlers + JSX |
| `src/components/PlaceProfileModal.jsx` | 293 | 17.8 | ⚠️ form + cover + JSX |
| `src/components/pages/TagsPage.jsx` | 384 | 17.7 | ⚠️ tag tree + tagged items panel |
| `src/components/ResearchBrowserModal.jsx` | 410 | 16.2 | ⚠️ browser + search + selection logic |
| `src/components/pages/ResearchPage.jsx` | ~400 | 14.9 | อยู่ในระดับที่ยอมรับได้ |
| `src/components/canvas/SceneNode.jsx` | ~400 | 14.0 | node-specific, ยอมรับได้ |
| `src/components/canvas/ImageNode.jsx` | ~380 | 13.4 | node-specific, ยอมรับได้ |

### 📦 Build Snapshot

- `npm run test` ✅ ผ่าน (23 files / 130 tests)
- `npm run build` ✅ ผ่าน
- ไม่มี chunk > 500KB warning
- Chunk ใหญ่สุด: `editor-vendor` 378.50 kB, `vendor` 343.38 kB

---

## 🎯 Phase Plan (เรียงตามความสำคัญ)

---

### Phase A (P0): SQLite Cutover Hardening 🔴

**ความสำคัญ:** สูงสุด - เป็นฐานของทุกฟีเจอร์ใหม่
**ความยาก:** 🔥🔥🔥 สูง → ใช้ **Claude Opus 4.6**
**เหตุผล:** เกี่ยวข้องกับ data integrity, migration edge cases, rollback safety ที่ผิดพลาดไม่ได้

#### งานที่เหลือ

- [x] **A1.** Finalize cutover policy (new vault = SQLite default, existing = migrate-once + toggle) ✅ verified in bootstrap logic
- [x] **A2.** Migration validation edge-cases: category mapping consistency (`archive/library`), field aliases ✅ fixed createdAt alias
- [x] **A3.** SQLite/JSON rollback drills - ทดสอบ toggle กลับไป JSON ได้จริง ✅ verified + 8 tests
- [x] **A4.** Testing & Cleanup (Week 4 ของ SQLITE_MIGRATION_PLAN) ✅ 52 new tests
  - [x] Category normalization (13 tests)
  - [x] _buildSaveParams createdAt alias (31 tests)
  - [x] Rollback safety cascades (8 tests)
  - [ ] DB creates correctly on fresh install (manual/integration test)
  - [ ] FTS search end-to-end (manual/integration test)
  - [ ] WAL checkpoint works (manual test)
  - [ ] Backup/restore works (manual test)
- [x] **A5.** อัปเดต `document/CHANGELOG.md` + `REFACTOR_REMAINING_PHASES.md` ✅

#### Target Files

```
electron/main.cjs (SQLite IPC section)
electron/services/database.cjs
electron/services/vault.cjs
src/utils/storageAdapter.js
src/components/pages/SettingsPage.jsx
```

---

### Phase B (P1): Electron Backend Decomposition 🟠

**ความสำคัญ:** สูง - ไฟล์ backend ใหญ่สุด 3 ไฟล์ รวม 3,600+ lines
**ความยาก:** 🔥🔥 ปานกลาง-สูง → ใช้ **Claude Opus 4.6** (เพราะ Electron IPC + data flow ซับซ้อน)
**เหตุผล:** main.cjs/vault.cjs/database.cjs เป็น God Files ที่ใหญ่ที่สุดของโปรเจกต์

#### งานที่เหลือ

- [ ] **B1.** แยก `electron/main.cjs` (1,168 lines) เป็นโมดูล IPC:
  - `ipc/vaultHandlers.cjs` - vault CRUD/export operations
  - `ipc/sqliteHandlers.cjs` - SQLite CRUD/migrate/preflight
  - `ipc/dialogHandlers.cjs` - dialog:confirm/alert/openFiles/selectFolder
  - `ipc/exportHandlers.cjs` - vault:exportFile/exportFolder + helpers
  - `ipc/systemHandlers.cjs` - screenshot protection, content-protection, window management
  - เหลือ `main.cjs` เป็น window setup + app lifecycle เท่านั้น

- [ ] **B2.** แยก `electron/services/vault.cjs` (1,253 lines):
  - `vault/vaultCore.cjs` - init, save, load, delete, move
  - `vault/vaultResearch.cjs` - scanDirectory, research meta CRUD
  - `vault/vaultTrash.cjs` - moveToTrash, restoreFromTrash, listTrash, emptyTrash
  - `vault/vaultVersioning.cjs` - createSnapshot, listVersions, getVersion, pruneOldVersions
  - `vault/vaultCache.cjs` - isCacheValid, invalidateCache, getCachedList

- [ ] **B3.** แยก `electron/services/database.cjs` (1,183 lines):
  - `database/databaseCore.cjs` - init, close, getStats, checkpoint, backup
  - `database/databaseSchema.cjs` - _createSchema,_upgradeSchema
  - `database/databaseStatements.cjs` - _prepareStatements
  - `database/databaseCrud.cjs` - list, get, save, delete, bulkInsert, search
  - `database/databaseHelpers.cjs` - _parseJsonFields,_buildSaveParams, _capitalize,_singularize

#### Target Files

```
electron/main.cjs → แตกเป็น ipc/*.cjs
electron/services/vault.cjs → แตกเป็น vault/*.cjs
electron/services/database.cjs → แตกเป็น database/*.cjs
```

---

### Phase C (P1): Canvas Performance + Remaining Hotspots 🟠

**ความสำคัญ:** สูง - กำหนด UX เมื่อข้อมูลโต
**ความยาก:** 🔥🔥 ปานกลาง → ใช้ **Gemini 3.1 Pro** ได้ (pattern ชัดเจน, แยก file)
**เหตุผล:** Canvas decomposition ทำไปมากแล้ว เหลือ optimize + profiling

#### งานที่เหลือ

- [ ] **C1.** Render pressure optimization:
  - memoized selectors + stable callbacks ใน canvas components
  - batch updates สำหรับ node/edge operations
  - debounce/throttle autosave ให้เหมาะกับ ReactFlow
- [x] **C2.** แยก `TimelineView.jsx` (595 → ~260 lines, 4 components): ✅
  - `writing/timeline/timelineConstants.js`
  - `writing/timeline/TimelineCard.jsx`
  - `writing/timeline/LaneEditorModal.jsx`
  - `writing/timeline/TimelineLane.jsx`
  - `writing/TimelineView.jsx` (orchestrator)
- [ ] **C3.** Canvas benchmark profiling กับ 300+ node fixture (มี fixture แล้ว)
- [ ] **C4.** Canvas `useCanvasWorkspaceController.js` (192 lines) - ยังมี room สำหรับแยกเพิ่ม
- [ ] **C5.** Canvas `useCanvasPageSections.js` (249 lines) - hotspot สูงสุดใน canvas hooks

#### Target Files

```
src/components/writing/TimelineView.jsx
src/components/canvas/workspace/useCanvasWorkspaceController.js
src/hooks/canvas-page/useCanvasPageSections.js
```

---

### Phase D (P2): Large Component Decomposition 🟡

**ความสำคัญ:** ปานกลาง - ลด maintenance burden
**ความยาก:** 🔥 ต่ำ-ปานกลาง → ใช้ **Gemini 3.1 Pro** ได้ (mechanical split)
**เหตุผล:** แยก component ขนาดใหญ่ที่เป็น form/UI-heavy ออกเป็นชิ้นเล็ก

#### งานที่เหลือ

- [x] **D1.** แยก `SettingsPage.jsx` (754 → ~115 lines, 85% reduction): ✅
  - `settings/StorageEngineSection.jsx` — SQLite toggles, migration, preflight (~380 lines)
  - `settings/SettingsToggle.jsx` — Reusable toggle component (~65 lines)
  - `SettingsPage.jsx` → lean orchestrator

- [x] **D2.** แยก `CharacterProfileModal.jsx` (331 → ~215 lines, 35% reduction): ✅
  - Shared: `profile/useImageUpload.js` — reusable upload hook (~60 lines)
  - Shared: `profile/ImageUploadArea.jsx` — upload UI (~75 lines)
  - Shared: `profile/ProfileTabHeader.jsx` — tab header (~45 lines)

- [x] **D3.** แยก `PlaceProfileModal.jsx` (293 → ~215 lines, 27% reduction): ✅
  - Uses same shared profile components as D2

- [x] **D4.** แยก `ResearchBrowserModal.jsx` (410 → ~225 lines, 45% reduction): ✅
  - `research-browser/researchBrowserUtils.js` — file checks, navigation, search (~115 lines)
  - `research-browser/ResearchBrowserGrid.jsx` — folder/image/link grid (~150 lines)

- [x] **D5.** แยก `TiptapEditor.jsx` (539 → ~135 lines, 75% reduction): ✅
  - `editor/TiptapEditor.css` — ProseMirror styles (~280 lines)
  - `editor/useTiptapConfig.js` — Extension config + slash command suggestion (~145 lines)
  - `TiptapEditor.jsx` → lean orchestrator

- [x] **D6.** แยก `TrashPage.jsx` (447 → ~230 lines, 49% reduction): ✅
  - `trash/TrashItemSection.jsx` — reusable section for simple items (Ideas, Tags) (~70 lines)
  - `trash/restoreDocument.js` — smart document restore logic (~120 lines)
  - `TrashPage.jsx` → lean orchestrator

- [x] **D7.** แยก `TagsPage.jsx` (384 → ~220 lines, 43% reduction): ✅
  - `tags/TagCard.jsx` — individual tag card with DnD + context menu (~110 lines)
  - `TagsPage.jsx` → lean orchestrator

#### Target Files

```
src/components/pages/SettingsPage.jsx
src/components/CharacterProfileModal.jsx
src/components/PlaceProfileModal.jsx
src/components/ResearchBrowserModal.jsx
src/components/TiptapEditor.jsx
src/components/pages/TrashPage.jsx
src/components/pages/TagsPage.jsx
```

---

### Phase E (P2): App.jsx Final Cleanup 🟡

**ความสำคัญ:** ปานกลาง - ลด legacy code accumulation
**ความยาก:** 🔥 ต่ำ-ปานกลาง → ใช้ **Gemini 3.1 Pro** ได้
**เหตุผล:** `App.jsx` ลดลงมากแล้ว (890 lines) แต่ยังมี legacy functions ที่ควรย้ายออก

#### งานที่เหลือ

- [x] **E1.** ย้าย delete/trash functions ออกจาก App.jsx → `useDeleteHandler.js` ✅
- [x] **E2.** ย้าย `navigateToSceneFromCanvas` ไป → `useCanvasNavigation.js` ✅
- [x] **E3.** ย้าย `applyFormat` ไป → `useEditorCommands.js` ✅
- [x] **E4.** ย้าย `insertText`, `insertResearchImage` ไป → `useEditorCommands.js` ✅
- [x] **E5.** ย้าย `flattenResearchItems` ไป utils → `utils/researchUtils.js` ✅
- [x] **E6.** ย้าย `bootstrapNewVaultStorageMode` ไป → `useVaultBootstrap.js` ✅
- [x] **E7.** ย้าย `runOrphanTagCleanup` ไป → `useMaintenance.js` ✅

#### Target Files

```
src/App.jsx
src/hooks/ (new hooks)
src/utils/ (shared utilities)
```

---

### Phase F (P3): Test Coverage + Quality Gates 🟢

**ความสำคัญ:** ปานกลาง-ต่ำ - เสริมความมั่นคง
**ความยาก:** 🔥 ต่ำ → ใช้ **Gemini 3.1 Pro** ได้
**เหตุผล:** เพิ่ม test coverage ในจุดที่ขาด

#### งานที่เหลือ

- [x] **F1.** เพิ่ม unit tests สำหรับ:
  - [x] vault full-item safety rules
  - [x] sqlite migration validation (edge cases)
  - [x] canvas save/restore paths
  - [x] tag descendant cycle prevention
  - [x] mixed restore/delete ordering

- [x] **F2.** เพิ่ม integration smoke tests:
  - [x] Settings page SQLite toggle flow
  - [x] Trash destructive delete end-to-end
  - [x] Canvas create/edit/delete lifecycle

- [x] **F3.** สร้าง release checklist ที่ใช้ซ้ำได้:
  - [x] trash restore/delete all
  - [x] migrate + search + fallback
  - [x] writer autosave + snapshot restore

- [x] **F4.** เพิ่ม performance observability:
  - [x] save/migrate timing logs
  - [x] cache hit/miss metrics ในจุดสำคัญ

---

### Phase G (P4): Recovery UX + Search Expansion 🔵

**ความสำคัญ:** ต่ำ - nice-to-have features
**ความยาก:** 🔥🔥🔥 สูง → ใช้ **Claude Opus 4.6** (UX design + data architecture)
**เหตุผล:** เป็น feature ใหม่ที่ต้องออกแบบ UX + data flow ใหม่

#### งานที่เหลือ

- [ ] **G1.** Version History UX ใน Writer:
  - timeline snapshots UI
  - preview/restore แบบปลอดภัย
  - (vault versioning backend มีอยู่แล้วใน vault.cjs)

- [x] **G2.** Search quality expansion:
  - ปรับ ranking สำหรับ documents/characters/places/research
  - เพิ่ม filter UX ตาม category/status/tag
  - FTS5 tuning สำหรับ Thai text (Trigram support)

---

## 🤖 Model Delegation Matrix

| Phase | Priority | Difficulty | แนะนำ Model | เหตุผล |
|-------|----------|------------|-------------|--------|
| **A** SQLite Cutover | P0 | 🔥🔥🔥 | **Claude Opus 4.6** | Data integrity, edge cases, rollback safety |
| **B** Backend Decomposition | P1 | 🔥🔥 | **Claude Opus 4.6** | Electron IPC flow complexity, module boundaries |
| **C** Canvas Performance | P1 | 🔥🔥 | **Gemini 3.1 Pro** | Pattern ชัด, profiling + mechanical split |
| **D** Component Decomposition | P2 | 🔥 | **Gemini 3.1 Pro** | Mechanical file splitting, clear boundaries |
| **E** App.jsx Cleanup | P2 | 🔥 | **Gemini 3.1 Pro** | ย้าย functions ออก, straightforward refactor |
| **F** Test Coverage | P3 | 🔥 | **Gemini 3.1 Pro** | Write tests ตาม patterns ที่มีอยู่ |
| **G** Recovery UX + Search | P4 | 🔥🔥🔥 | **Claude Opus 4.6** | Feature design + complex data architecture |

---

## 🏎️ Suggested Sprint Plan

| Sprint | Scope | Duration | Model |
|--------|-------|----------|-------|
| Sprint 1 | Phase A (SQLite Cutover) | 1-2 สัปดาห์ | Claude Opus 4.6 |
| Sprint 2 | Phase B (Backend Decomposition) | 1-2 สัปดาห์ | Claude Opus 4.6 |
| Sprint 3 | Phase C + D (Canvas + Components) | 1-2 สัปดาห์ | Gemini 3.1 Pro |
| Sprint 4 | Phase E + F (App Cleanup + Tests) | 1 สัปดาห์ | Gemini 3.1 Pro |
| Sprint 5 | Phase G (Recovery UX + Search) | 2 สัปดาห์ | Claude Opus 4.6 |

---

## ⚡ Quick Win Queue (ทำได้เลยด้วย Gemini 3.1 Pro)

งานเหล่านี้ทำได้เลยโดยไม่ต้องพึ่ง Claude Opus:

1. **C2** - แยก `TimelineView.jsx` → 4 ไฟล์ (mechanical split)
2. **D1** - แยก `SettingsPage.jsx` → sections (largest renderer hotspot)
3. **D7** - แยก `TagsPage.jsx` → tree + panel
4. **E5** - ย้าย `flattenResearchItems` ไป utils (ลบ duplicate)
5. **F1** - เพิ่ม unit tests ตาม patterns ที่มี

---

## 📎 Related Documents

- `document/CHANGELOG.md` - ประวัติการเปลี่ยนแปลงทั้งหมด
- `document/REFACTOR_PLAN_V2.md` - แผน refactor ปัจจุบัน
- `document/ROADMAP_V10.md` - roadmap ระยะยาว
- `document/SQLITE_MIGRATION_PLAN.md` - แผน SQLite migration
- `document/FEATURES.md` - สรุปฟีเจอร์ปัจจุบัน
