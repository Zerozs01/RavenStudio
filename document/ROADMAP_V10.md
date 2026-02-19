# RavenStudio feature/upgrade10 Roadmap (Priority-Driven)

> Updated: 2026-02-19  
> Scope: แผนงานถัดไปหลัง v11.x stabilization  
> Goal: Production scale จริง (100+ scenes, heavy canvas, data integrity-first)

---

## Current Baseline (Already Done)

- Refactor stabilization สำคัญเสร็จแล้ว (`App` orchestration, modal/context split, vault I/O split)
- ปิด bug ข้อมูลหายจาก Trash ด้วยกฎ `vault:getFullItem` ก่อน save/restore
- แก้ focus loss โดยเลิกใช้ browser `confirm()` ไป native dialog (`dialog:confirm`, `dialog:alert`)
- มี SQLite foundation + FTS5 + storage adapter + migration flow จากหน้า Settings
- Known hotspots ที่ยังหนัก:  
  `src/hooks/canvas-page/useCanvasPageSections.js` (249),  
  `src/components/canvas/workspace/useCanvasWorkspaceController.js` (192),  
  `src/components/canvas/CanvasWorkspace.jsx` (163),  
  `src/components/pages/HomePage.jsx` (197),  
  `src/hooks/useCanvasPageController.js` (165),  
  `src/components/VocabularyManager.jsx` (121),  
  `src/components/research/ResearchModals.jsx` (120)

---

## Priority Order (High -> Low)

| Priority | Phase | Focus | Status |
|---|---|---|---|
| P0 | Phase 10.2 | SQLite Cutover + Data Integrity Gates | In Progress |
| P1 | Phase 10.3 | Canvas Performance Refactor | In Progress |
| P2 | Phase 10.4 | Home/Research Hotspot Refactor | In Progress |
| P3 | Phase 10.5 | Reliability, Test Coverage, Observability | In Progress |
| P4 | Phase 10.6 | Recovery UX + Search Quality Expansion | Planned |

---

## Phase 10.2 (P0): SQLite Cutover + Data Integrity Gates

**Why first:** เป็นคอขวดหลักเรื่อง scale/memory/query ตามข้อเสนอแนะ และเป็นฐานของทุกฟีเจอร์รอบถัดไป

### Progress Snapshot (2026-02-14)

- Added centralized SQLite preflight IPC (`db:preflight`) in main process for ID-level coverage checks (missing/extra) against JSON vault.
- Settings preflight now consumes centralized preflight result instead of recomputing category counts in renderer.
- Settings migration result now surfaces per-category validation details (failed/missing/extra ID previews) for faster recovery/debug during cutover.
- SQLite migration now emits timestamped JSON artifact reports in `.backup` (summary + per-category validation details) for audit and rollback troubleshooting.
- Active-scope preflight now infers soft-deleted exclusions from vault IDs for SQLite categories that do not carry trash flags, preventing false extra-ID mismatch noise.
- Settings now provides one-click open actions for migration backup/report artifacts to speed up verification and rollback workflows.

### Work Items

1. ทำ Cutover policy ให้ชัดเจน:
- New vault = SQLite by default
- Existing vault = migrate-once + toggle fallback ชั่วคราว

2. ยกระดับ migration ให้เป็น “safe by default”:
- backup อัตโนมัติก่อน migrate (`.backup/raven_*.db`)
- migration summary ต่อ category (count + failed ids)
- validate จำนวน record หลัง migrate เทียบต้นทาง

3. ล็อกกฎ Data Integrity เป็นมาตรฐาน:
- เขียนกลับเอกสารต้องใช้ full payload ไม่ใช้ cached metadata
- เพิ่ม guard/helper กลางสำหรับ flow trash/restore/delete-all

4. ปิดช่องว่าง schema/adapter:
- mapping ชื่อ category ให้ตรงกันทั้งหมด (`archive/library`, field aliases)
- เพิ่ม migration/version notes ใน `document/SQLITE_MIGRATION_PLAN.md`

### Definition of Done

- เปิดโปรเจกต์ขนาดใหญ่ด้วย SQLite ได้โดยไม่ regression หลัก
- Migrate/re-sync ผ่านจากหน้า Settings และผลลัพธ์ตรวจสอบย้อนหลังได้
- ทดสอบ `npm run test` และ `npm run build` ผ่าน
- มี rollback path ชัดเจน (toggle JSON + backup restore)

### Target Files

- `electron/main.cjs`
- `electron/services/database.cjs`
- `electron/services/vault.cjs`
- `src/utils/storageAdapter.js`
- `src/components/pages/SettingsPage.jsx`
- `document/SQLITE_MIGRATION_PLAN.md`

---

## Phase 10.3 (P1): Canvas Performance Refactor

**Why second:** Canvas เป็น hotspot สูงสุดและเป็นตัวกำหนด UX เมื่อข้อมูลโต

### Progress Snapshot (2026-02-14)

- แยก `CanvasWorkspace` บางส่วนแล้ว: `CanvasEntityPalette`, `CanvasTopToolbar`, `CanvasViewControls`, `EdgeEditorModal`, `ScenePickerModal`
- ย้าย constants กลางไป `src/components/canvas/workspace/canvasConstants.js`
- แยก hooks เพิ่ม: `useCanvasHistory`, `useCanvasNodeActions`, `useCanvasPersistence`, `canvasSerialization`
- แยก hooks เพิ่มอีก: `useCanvasEdgeActions`, `useCanvasNodeSync`
- เพิ่ม deterministic benchmark fixture generator (`320 nodes / 480 edges`) สำหรับโหลด stress canvas ได้ทันทีใน dev mode
- แยก ReactFlow surface + modal layer เพิ่ม (`CanvasFlowSurface`, `CanvasWorkspaceModals`) เพื่อลดความบวมของ `CanvasWorkspace`
- Canvas workspace orchestration was extracted to `useCanvasWorkspaceController`, keeping `CanvasWorkspace.jsx` focused on layout wiring.
- Canvas CRUD path now uses local upsert/remove state updates for save/rename/tag/settings/delete flows (avoids full canvas list re-fetch on autosave).
- Canvas project loading now hydrates documents in parallel and reuses docs that already include manuscript scenes (reduces Canvas page initial load latency).
- `useCanvasPageController` now returns grouped concern blocks (`listView`, `workspaceView`, `listOverlays`, `workspaceOverlays`, `listActions`, `workspaceActions`) to reduce page-level prop coupling.
- `useCanvasPageController` now delegates section grouping to `useCanvasPageSections`, reducing controller complexity and keeping list/workspace contracts explicit.
- Canvas list and tag-edit overlays now use memoized tag lookup maps instead of repeated `dbTags.find(...)` scans for each rendered tag chip.
- Added shared canvas node resize/handle primitives and enabled resize + 4-direction bidirectional connectors for `character/place/scene/note` nodes.
- Canvas node-change tracking now marks unsaved state for resize/position/dimension mutations from ReactFlow change events, improving auto-save reliability on abrupt page switches.
- Added dedicated section-mapping test coverage (`useCanvasPageSections.test.js`) to guard Canvas page controller grouping contracts.
- คง behavior เดิมและผ่าน `npm run test` + `npm run build`

### Work Items

1. แตก `CanvasWorkspace` เป็นโมดูลย่อย:
- `CanvasToolbar`
- `CanvasEntityPalette`
- `CanvasAutosaveController`
- `CanvasNodeActions`
- `CanvasEdgeActions`

2. แตก `useCanvasPageController` ตาม concern:
- selection logic
- persistence/save orchestration
- layout/viewport helpers

3. ลด render pressure:
- memoized selectors + stable callbacks
- batch updates สำหรับ node/edge operations
- debounce/throttle autosave ให้เหมาะกับ ReactFlow

4. ตั้ง benchmark scenario กลาง:
- project ตัวอย่าง 100+ scenes
- canvas หนัก (เช่น 300+ nodes/edges) เพื่อตรวจ latency ตอน pan/zoom/edit

### Definition of Done

- เปิด/แก้ไข canvas หนักได้ลื่นขึ้นอย่างเห็นได้ชัด
- โค้ด canvas แยกส่วนและอ่านง่ายขึ้น (ไฟล์หลักไม่เป็น mega-file)
- ไม่มี data loss จาก autosave หรือ close canvas

### Target Files

- `src/components/canvas/CanvasWorkspace.jsx`
- `src/hooks/useCanvasPageController.js`
- `src/components/pages/canvas/CanvasWorkspaceMode.jsx`

---

## Phase 10.4 (P2): Home/Research Hotspot Refactor

**Why third:** ลดภาระ maintenance และลด coupling ในหน้าที่ใช้งานบ่อย

### Progress Snapshot (2026-02-19)

- `HomePage` was further split into focused sections (`HomeBanner`, `HomeBreadcrumbs`, `HomeToolbar`) while preserving drag/drop, filter panel, and view-toggle behavior.
- Home drag/drop and selection transitions were extracted into reusable helpers (`homeDocumentActions`) and covered by dedicated unit tests.
- `ResearchModals` has already been decomposed into focused modal components under `src/components/research/modals/`.
- Current hotspot pressure shifted away from Home/Research mega-files; remaining higher-coupling surface is now Canvas section grouping (`useCanvasPageSections`) and workspace surface orchestration.
- Home banner customization moved from static card to full `Cover Settings` flow:
  - upload/default/history selection
  - persisted dark-mask intensity control
  - persisted focal-position control with drag-to-pan preview
- Sidebar nav visual language was standardized for clarity in dark theme:
  - hover intent (orange/yellow accent)
  - active-page confirmation (purple highlight + yellow text)

### Work Items

1. แยก `HomePage` เป็น section components:
- header/actions
- view switcher + filters
- grid/list renderer

2. แยก `ResearchModals` ตามชนิดงาน:
- import modal
- preview modal
- metadata/tag modal

3. เก็บ performance hygiene:
- จำกัด re-render จาก state ที่ไม่เกี่ยวข้อง
- lazy/memo สำหรับ panel ที่หนัก

### Definition of Done

- หน้า Home/Research มีโครงสร้างอ่านง่ายขึ้นและ testable มากขึ้น
- ไม่เกิด regression ใน flow import/export/rename/filter

### Target Files

- `src/components/pages/HomePage.jsx`
- `src/components/research/ResearchModals.jsx`
- `src/components/research/*.jsx`

---

## Phase 10.5 (P3): Reliability + Test Coverage + Observability

### Progress Snapshot (2026-02-19)

- Added `canvasCrudUtils` to centralize destructive-path guard logic and payload shaping for Canvas CRUD flows (delete confirmation, rename/tag update payloads, settings payload normalization).
- Expanded `canvasCrudUtils` coverage to include new-canvas/benchmark payload builders and deterministic tag payload/color helpers.
- Added dedicated unit coverage for these Canvas CRUD helpers (`canvasCrudUtils.test.js`) to reduce regression risk around delete/rename/settings behavior.
- Test/build gates remain green after reliability updates (`npm run test`, `npm run build`).

### Work Items

1. เพิ่ม unit tests สำหรับ flow สำคัญ:
- vault full-item safety rules
- sqlite migration validation
- canvas save/restore paths

2. เพิ่ม smoke checklist สำหรับ release:
- trash restore/delete all
- migrate + search + fallback
- writer autosave + snapshot restore

3. ปรับ log/metrics ในระดับ debug:
- save/migrate timing
- cache hit/miss จุดสำคัญ

### Definition of Done

- มี test เพิ่มในจุดที่เคยเป็น incident-prone
- มี release checklist ที่ใช้ซ้ำได้ทุกรอบ

---

## Phase 10.6 (P4): Recovery UX + Search Quality Expansion

### Work Items

1. ทำ Version History UX ให้ใช้งานจริงใน Writer:
- timeline snapshots
- preview/restore แบบปลอดภัย

2. ขยาย search quality:
- ปรับ ranking สำหรับ documents/characters/places/research
- เพิ่ม filter UX ตาม category/status/tag

### Definition of Done

- ผู้ใช้สามารถย้อนเวอร์ชันได้จาก UI โดยไม่เสี่ยงข้อมูลเสีย
- search ให้ผลลัพธ์ที่แม่นยำขึ้นในโปรเจกต์ขนาดใหญ่

---

## Suggested Delivery Rhythm

| Sprint | Primary Scope |
|---|---|
| Sprint A (1-2 weeks) | Phase 10.2 (P0) |
| Sprint B (1-2 weeks) | Phase 10.3 (P1) |
| Sprint C (1 week) | Phase 10.4 (P2) |
| Sprint D (1 week) | Phase 10.5 + 10.6 kickoff |

---

## Immediate Start Queue (Next Actions)

1. Freeze current Home/Sidebar UX baseline + capture screenshots for cross-machine QA parity.
2. Continue Phase 10.2 hardening:
   - migrate validation edge-cases
   - sqlite/json rollback drills
3. Continue Phase 10.3 Canvas hotspot pass:
   - workspace controller split follow-up
   - render-pressure profiling on heavy benchmark data.

---

## Related Documents

- `document/SQLITE_MIGRATION_PLAN.md`
- `document/REFACTOR_PLAN_V2.md`
- `document/FEATURES.md`
- `document/CHANGELOG.md`
