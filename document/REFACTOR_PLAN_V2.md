# 🔧 Raven Studio - Refactor Plan V2 (Current Snapshot)

> วันที่สร้าง: 31 มกราคม 2026  
> อัปเดตล่าสุด: 14 กุมภาพันธ์ 2026  
> สถานะโปรเจค: v11.x (refactor stabilization)  
> เป้าหมาย: ปิดงาน refactor/optimize ที่ค้างให้พร้อม merge ก่อนเริ่ม feature/upgrade10

---

## 📊 Executive Summary

### สถานะโครงสร้างหลัก (อัปเดตจริง)

| Area | สถานะปัจจุบัน | หมายเหตุ |
|------|---------------|----------|
| `App.jsx` | **750 lines** | ลดลงต่อเนื่องจากยุค God Component และเหลือหน้าที่ orchestration เป็นหลัก |
| `useVaultIO` | ✅ แตกเป็นโมดูลย่อยแล้ว | แยก `loaders`, `document ops`, `trash ops`, `global delete cleanup` + `trashUtils` |
| `CanvasWorkspace.jsx` | 🔄 กำลังแตกส่วนย่อย (**275 lines**) | แยก `workspace/*` แล้ว (palette/toolbar/modal + history/node-actions/persistence + edge/sync hooks + keyboard/initial-load + workspace-state/change-tracking/modal-handlers/flow-config hooks) |
| `CanvasPage.jsx` | ✅ ลดขนาดแล้ว (**178 lines**) | แยกส่วนหนักไปที่ `CanvasWorkspaceMode` / `CanvasListMode` / overlays |
| `useCanvasPageController` | ✅ แตกเป็น hooks ย่อยแล้ว (**154 lines**) | แยกเป็น `useCanvasData`, `useCanvasCrudActions`, `useCanvasEntityActions` |
| `HomePage.jsx` | ✅ แตกโหมดแสดงผลแล้ว (**330 lines**) | ย้าย empty/grid/corkboard/outliner ไป `pages/home/HomeDocumentViews.jsx` |
| `useResearchContextActions.js` | ✅ แตก actions แล้ว (**166 lines**) | แยกเป็น menu-auto-close + folder/file/export action hooks |
| `VocabularyManager.jsx` | ✅ แตก UI sections แล้ว (**138 lines**) | แยกเป็น header/toolbar/sidebar/results/footer components |
| `vocabularyData` loading | ✅ lazy-load แล้ว | ย้าย `CATEGORY_DEFINITIONS` ไปไฟล์เบาและโหลด dataset ผ่าน dynamic import |
| Electron IPC bridge | ✅ Baseline complete | ใช้ `src/utils/electronBridge.js` + preload exposure (`window.ravenElectron.ipcRenderer`) ครบ flow หลัก, ปิด direct `window.require` fallback ฝั่ง renderer, เปิด `contextIsolation: true` + `nodeIntegration: false`, และเพิ่ม IPC channel allow-list ใน preload |
| `AppModalSystem.jsx` | ✅ แตกแล้ว (**78 lines**) | แยกเป็น `Document/Tag/Entity/Atlas/Export` groups |
| `AppContextMenu.jsx` | ✅ แตกแล้ว (**162 lines**) | แยก section ตาม appearance/tag/status/actions |
| Page Lazy Loading | ✅ ใช้งานแล้ว | อยู่ใน `src/components/app-main-layout/AppPageContent.jsx` |
| Writer lazy split | ✅ ใช้งานแล้ว | `WriterCenterPane` lazy-load `TiptapEditor` |

### Build/Test Snapshot (14 ก.พ. 2026)

- `npm run test` ✅ ผ่าน (12 files / 44 tests)
- `npm run build` ✅ ผ่าน
- ไม่เจอ warning chunk > 500KB

**Chunk ที่ใหญ่สุดตอนนี้**

| Chunk | Size |
|------|------|
| `editor-vendor-*.js` | 378.50 kB |
| `vendor-*.js` | 339.70 kB |
| `index-*.js` | 218.67 kB |
| `vocabularyData-*.js` | 53.99 kB (async chunk) |
| `CanvasPage-*.js` | 88.04 kB |
| `WriterPage-*.js` | 73.90 kB |
| `ResearchPage-*.js` | 73.77 kB |

---

## ✅ งานที่ปิดแล้วจากรอบก่อน

### P0 - Vault I/O decomposition

ทำเสร็จแล้วโดยแยกจากไฟล์ใหญ่เป็นชุดนี้:

- `src/hooks/useVaultIO.js`
- `src/hooks/vault-io/useVaultLoaders.js`
- `src/hooks/vault-io/useVaultDocumentOps.js`
- `src/hooks/vault-io/useVaultTrashOps.js`
- `src/hooks/vault-io/useVaultGlobalDeleteCleanup.js`
- `src/hooks/vault-io/trashUtils.js`

พร้อม baseline tests:

- `src/hooks/vault-io/trashUtils.test.js`
- `src/hooks/vault-io/useVaultTrashOps.test.js`
- `src/hooks/vault-io/useVaultDocumentOps.test.js`
- `src/hooks/vault-io/useVaultGlobalDeleteCleanup.test.js`
- `src/hooks/research-context/contextActionUtils.test.js`
- `src/utils/database.test.js`
- `src/components/pages/settings/preflightUtils.test.js`
- `src/components/pages/settings/preflightRunners.test.js`
- `src/hooks/home-file-manager/deleteHotkeyActions.test.js`
- `src/components/pages/trash/trashDeleteActions.test.js`
- `src/components/pages/trash/emptyTrashActions.test.js`
- `src/components/canvas/workspace/useCanvasChangeTracking.test.js`

### P0/P1 - Component decomposition

- App shell แตกเป็น orchestrator แล้ว:
  - `src/components/AppMainLayout.jsx`
  - `src/components/AppOverlaySystem.jsx`
- Modal system แตกเป็นกลุ่มย่อย:
  - `src/components/app-modal-system/DocumentModalGroup.jsx`
  - `src/components/app-modal-system/TagModalGroup.jsx`
  - `src/components/app-modal-system/EntityModalGroup.jsx`
  - `src/components/app-modal-system/AtlasModalGroup.jsx`
  - `src/components/app-modal-system/ExportModalGroup.jsx`
- Context menu แตกเป็น section ย่อย:
  - `src/components/app-context-menu/*.jsx`

### P2 - Hygiene + UX stability

- เปลี่ยน `alert()` ใน renderer เป็น native dialog ผ่าน IPC (`dialog:alert`) พร้อม fallback
- รวมศูนย์ผ่าน `src/utils/dialogs.js`
- ลด debug noise ใน production โดยใช้ `src/utils/debug.js` (log เฉพาะ `import.meta.env.DEV`)

---

## 🔍 Hotspots ที่ยังควรเก็บก่อนเริ่ม feature/upgrade10

### P0 (แนะนำทำก่อน)

1. `src/components/canvas/CanvasWorkspace.jsx` (**275 lines**)  
   ความคืบหน้า: แตก `workspace/*` + ย้าย autosave/history/node factory/edge/sync/state-tracking/modal-handler/flow-config ออกแล้ว เหลือ orchestration เป็นหลัก

2. `src/hooks/useCanvasPageController.js` (**154 lines**)  
   แตกแล้วในรอบล่าสุด โดยย้าย logic ไป `src/hooks/canvas-page/` และคง API เดิมให้ `CanvasPage`

### P1 (ทำต่อได้หลัง P0)

3. ขยายไปสู่ UI-level integration tests สำหรับเส้นทางสำคัญที่พึ่ง IPC (Settings/Trash page action wiring)  
   ความคืบหน้า: แยกและเพิ่ม coverage ให้ Home + Trash action wiring แล้ว (confirm/delete/focus + empty-trash cleanup)

### P2 (ปรับแต่งเพิ่มเมื่อมีเวลา)

6. เติม edge-case tests เพิ่มเติม (tag descendant cycles, mixed restore/delete ordering, db preflight error branches)  
   ความคืบหน้า: ครอบคลุมเพิ่มแล้วสำหรับ cyclic tag deletion และ preflight runner init/preflight failure branches

---

## 🧪 Suggested Pre-Merge Checklist

1. `npm run test`
2. `npm run build`
3. Manual smoke:
   - เปิด/สลับโปรเจค + Save scene
   - ลอง restore/delete ใน Trash (project trash + global trash)
   - Export Dossier (success/error dialog)
   - Upload image ใน Character/Place/Image node เพื่อเช็ก dialog ใหม่

---

## 📎 Related Files

- Changelog: `document/CHANGELOG.md`
- Refactor report: `document/REFACTOR_REPORT_v1.md`
- Roadmap: `document/ROADMAP_V10.md`
