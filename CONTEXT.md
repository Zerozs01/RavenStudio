# AI Project Manifest & Context Map

> [!IMPORTANT]
> **คำสั่งสำหรับ AI (Self-Instruction):**
> เมื่อได้รับมอบหมายงานใหม่ ให้เริ่มจากการอ่านไฟล์นี้เพื่อหา Path ที่เกี่ยวข้องก่อนเสมอ ห้ามเดา Path เองเพื่อประหยัด Token และรักษาความแม่นยำในการระบุไฟล์

---

## 🛠️ Common Task Workflow (ทางลัดในการทำงาน)

เมื่อต้องแก้ไขปัญหาหรือพัฒนาฟีเจอร์ ให้จัดลำดับการเข้าถึงไฟล์ตามทิศทางนี้เป็นหลัก:

```mermaid
graph TD
    A[UI / หน้าจอ / หน้าหลัก] --> B[Zustand Stores / state]
    B --> C[Storage Adapter / storageAdapter.js]
    C --> D[Electron Preload / preload.cjs]
    D --> E[Electron IPC Handlers / ipc]
    E --> F[Electron Services / services / database.cjs]
```

### 1. งานแก้ไข UI, ฟีเจอร์หน้าบ้าน และการเปลี่ยนแอนิเมชัน
- **แก้ไขหน้าจอหลัก/แต่ละเมนู:** ค้นหาไฟล์ที่ตรงกันใน `[src/components/pages/](src/components/pages/)`
- **แก้ไขปุ่ม, Dialog ทั่วไป หรือ Modal ระบบ:** ค้นหาไฟล์ใน `[src/components/ui/](src/components/ui/)` และตัวจัดการหลัก `[AppModalSystem.jsx](src/components/AppModalSystem.jsx)`
- **แก้ไข Text Editor / Tiptap:** เริ่มต้นที่ `[TiptapEditor.jsx](src/components/TiptapEditor.jsx)` และ Extensions ใน `[src/extensions/](src/extensions/)`

### 2. งานจัดการข้อมูล (CRUD), SQLite และ JSON Storage
- **Zustand State Management (Frontend):** แก้ไขที่ไฟล์ใน `[src/stores/](src/stores/)`
- **Frontend Storage Logic:** ดูการทำงานที่ประสานงานการเขียนอ่านผ่าน SQLite/JSON ที่ `[storageAdapter.js](src/utils/storageAdapter.js)` และระบบหลีกเลี่ยงการ parse JSON ซ้ำซ้อนของ `localStorage`
- **Electron IPC (Backend):** การดึง Query SQL หรือการจัดการ Vault บนเครื่อง ให้ดูใน `[electron/ipc/](electron/ipc/)` โดยเฉพาะ `[sqliteHandlers.cjs](electron/ipc/sqliteHandlers.cjs)`
- **Database & Schema Service:** ดู logic การสร้าง/แก้ไขโครงสร้างตาราง SQLite และระบบ **List Cache** (อินเมโมรีแคชข้อมูลคิวรี) ได้ที่ `[database.cjs](electron/services/database.cjs)`
- **Performance Optimizations:** มีการตั้งค่าพอร์ตพัฒนาเลี่ยงชนกันที่พอร์ต `5190`, ทำ Lazy/Background Migration ข้อมูล Base64 ใน `[vault.cjs](electron/services/vault.cjs)` และมีระบบ Background Preload ข้อมูลหมวดหมู่รองใน `[App.jsx](src/App.jsx)` เพื่อรีดความเร็วตอนสลับหน้าจอ
- **Robust Modal I/O (แก้ไขบั๊กหน้าจอย่อยค้าง):** มีการปรับปรุงให้ฟังก์ชันการบันทึกข้อมูลของ Modals หลักทั้งหมดปิดตัวลงและกู้คืนหน้าจออย่างสมบูรณ์แบบหลังทำงานเสร็จ ผ่านการระบุ `closeModals()` ในทุก callbacks และครอบด้วย `try-catch-finally` ใน `saveToVault` เพื่อรับประกันความลื่นไหลในการใช้งาน ปราศจากปัญหาหน้าต่างตั้งค่าหรือฟอร์มต่างๆ ค้างบนจอภาพ (Hanging UI Modals)

---

## 🗺️ Project Structure Index

### ⚙️ Configuration & Main Files
- `[package.json](package.json)` — Dependencies & build scripts
- **Auto Rebuild Native Modules (SQLite/better-sqlite3):** มีการตั้งค่า `"postinstall"` hook ใน `[package.json](package.json)` เพื่อทำการ rebuild native dependencies (`better-sqlite3`) สำหรับเวอร์ชัน Electron โดยอัตโนมัติเมื่อทำ `pnpm install` หรือ `pnpm i`
- `[vite.config.js](vite.config.js)` — Vite configuration for React & HMR
- `[tailwind.config.js](tailwind.config.js)` — Tailwind css layout presets
- `[index.html](index.html)` — Frontend index shell

### 🖥️ Electron Backend (Node/CJS)
- **Lifecycle Orchestrator:**
  - `[electron/main.cjs](electron/main.cjs)` — หน้าต่างหลัก โฮสต์โปรโตคอล (vault://, raven-asset://) และวงจรชีวิตแอป
  - `[electron/preload.cjs](electron/preload.cjs)` — IPC Bridge (Exposes API to window)
- **IPC Handlers (`[electron/ipc/](electron/ipc/)`):**
  - `[sqliteHandlers.cjs](electron/ipc/sqliteHandlers.cjs)` — รับคำสั่ง SQL Query จาก Frontend
  - `[vaultHandlers.cjs](electron/ipc/vaultHandlers.cjs)` — จัดการ bootstrap ข้อมูล, การสร้าง vault และเปิดปิด
  - `[dialogHandlers.cjs](electron/ipc/dialogHandlers.cjs)` — Native File/Folder Open/Save dialogue window
  - `[exportHandlers.cjs](electron/ipc/exportHandlers.cjs)` — จัดการ compilation & export manuscript
  - `[systemHandlers.cjs](electron/ipc/systemHandlers.cjs)` — จัดการ auto-flush saves ก่อนออกจากระบบ
- **Services (`[electron/services/](electron/services/)`):**
  - `[database.cjs](electron/services/database.cjs)` — SQLite Engine, schema definition (documents, characters, atlas, places, archive, ideas, tags, canvases, research_files)
  - `[vault.cjs](electron/services/vault.cjs)` — โครงสร้างไฟล์ไดเรกทอรีของ Vault และ JSON backups
  - `[importService.cjs](electron/services/importService.cjs)` — บริการนำเข้าไฟล์/ข้อมูล
  - `[linkService.cjs](electron/services/linkService.cjs)` — การโยงลิงก์สัมพันธ์ของเนื้อหา
  - `[protocolHandler.cjs](electron/services/protocolHandler.cjs)` — บริการสตรีมมิ่งไฟล์ภาพและสื่อจาก Local disk อย่างปลอดภัย

### ⚛️ Frontend React Code (ESM/JSX)
- **App entrypoint:**
  - `[src/main.jsx](src/main.jsx)` — React DOM mounting
  - `[src/App.jsx](src/App.jsx)` — Router switcher & global context
  - `[src/index.css](src/index.css)` — CSS Variables, custom utility rules, Tailwind base
- **Zustand Stores (`[src/stores/](src/stores/)`):**
  - `[useBinderStore.js](src/stores/useBinderStore.js)` — จัดการโครงสร้างโฟลเดอร์และเอกสาร (Binder tree)
  - `[useDocumentStore.js](src/stores/useDocumentStore.js)` — จัดการ state ของ document ที่กำลังเขียนอยู่
  - `[useCharacterStore.js](src/stores/useCharacterStore.js)` — เพิ่ม/ลบ/แก้ไขข้อมูลตัวละคร
  - `[usePlaceStore.js](src/stores/usePlaceStore.js)` — เพิ่ม/ลบ/แก้ไขสถานที่/ฉาก
  - `[useSettingsStore.js](src/stores/useSettingsStore.js)` — จัดการตั้งค่าผู้ใช้และแอปพลิเคชัน
  - `[useVaultStore.js](src/stores/useVaultStore.js)` — จัดการ meta การเชื่อมต่อและสถานะ Vault ปัจจุบัน
  - `[useUIStore.js](src/stores/useUIStore.js)` — หน้าต่างย่อย sidebar, active tabs และ overlays
- **Pages / Views (`[src/components/pages/](src/components/pages/)`):**
  - `[HomePage.jsx](src/components/pages/HomePage.jsx)` — หน้าต้อนรับการเปิด Vault ล่าสุด
  - `[WriterPage.jsx](src/components/pages/WriterPage.jsx)` — โหมดเขียนงานและเครื่องมือช่วย
  - `[CanvasPage.jsx](src/components/pages/CanvasPage.jsx)` — Mindmapping / visual planning canvas
  - `[CharactersPage.jsx](src/components/pages/CharactersPage.jsx)` — หน้าจัดการ Profile ตัวละคร
  - `[PlacesPage.jsx](src/components/pages/PlacesPage.jsx)` — หน้าจัดการสถานที่และฉาก
  - `[ResearchPage.jsx](src/components/pages/ResearchPage.jsx)` — Reference documents / PDF / image collector
  - `[LibraryPage.jsx](src/components/pages/LibraryPage.jsx)` — จัดการคลังผลงานที่จัดเก็บ
  - `[TagsPage.jsx](src/components/pages/TagsPage.jsx)` — ดัชนีแท็ก
  - `[TrashPage.jsx](src/components/pages/TrashPage.jsx)` — ถังขยะกู้คืนข้อมูล
  - `[AtlasPage.jsx](src/components/pages/AtlasPage.jsx)` — แผนที่โลกเชิงโต้ตอบ
- **Main App Layout & Overlay Systems:**
  - `[AppMainLayout.jsx](src/components/AppMainLayout.jsx)` — โครงหลัก sidebar/tabs
  - `[AppModalSystem.jsx](src/components/AppModalSystem.jsx)` — ระบบกลางในการเรนเดอร์ Profile Modal/Settings Modal
  - `[AppContextMenu.jsx](src/components/AppContextMenu.jsx)` — Custom context menu ประจำหน้าต่าง
- **Rich Text Editor & Extensions:**
  - `[TiptapEditor.jsx](src/components/TiptapEditor.jsx)` — Tiptap text editor core
  - `[EditorToolbar.jsx](src/components/EditorToolbar.jsx)` — แถบคำสั่งและฟอนต์
  - `[SlashCommands.js](src/extensions/SlashCommands.js)` — เมนู / commands ย่อยเมื่อพิมพ์ `/`
  - `[GlobalDragHandle.js](src/extensions/GlobalDragHandle.js)` — ดึงลากย้ายย่อหน้า/บล็อก
  - `[ToggleList.js](src/extensions/ToggleList.js)` — รายการแบบพับได้ (collapsible lists)

### 🧰 Key Utilities & Helpers (`[src/utils/](src/utils/)`)
- `[storageAdapter.js](src/utils/storageAdapter.js)` — ตัวแปลงการเก็บข้อมูล รองรับ SQLite / JSON อย่างโปร่งใส
- `[electronBridge.js](src/utils/electronBridge.js)` — ฟังก์ชันเรียกใช้ `window.electronAPI` ที่ถูก expose มาจาก preload script
- `[exportDossier.js](src/utils/exportDossier.js)` — ฟังก์ชันรวบรวมข้อมูล dossier ส่งออก
- `[projectEntityCleanup.js](src/utils/projectEntityCleanup.js)` — ฟังก์ชันจัดการล้างอ้างอิงของ Entity (Character/Place) เมื่อถูกลบ
- `[sceneMetadata.js](src/utils/sceneMetadata.js)` — ระบบประมวลผล Metadata และโครงสร้างของฉาก
- `[ScenarioGenerator.js](src/utils/ScenarioGenerator.js)` — เครื่องมือสร้างสถานการณ์และพล็อตเรื่องแบบสุ่ม/AI
- `[somaticCuePrompt.js](src/utils/somaticCuePrompt.js)` — Prompt helper สำหรับคำอธิบายทางอารมณ์และภาษากาย
- `[symbolAnalytics.js](src/utils/symbolAnalytics.js)` — ระบบวิเคราะห์สัญลักษณ์และธีมในเนื้อเรื่อง
- `[symbolRegistry.js](src/utils/symbolRegistry.js)` — คลังลงทะเบียนสัญลักษณ์หลักของโปรเจกต์
- `[binderManuscript.js](src/utils/binderManuscript.js)` — ตัวประมวลผล Binder Tree แปลงเป็น Manuscript
- `[chapterMetrics.js](src/utils/chapterMetrics.js)` — ฟังก์ชันคำนวณสถิติคำและความยาวรายบท
- `[currentDocMutations.js](src/utils/currentDocMutations.js)` — Helper ช่วยในการปรับแต่ง Mutation ของเอกสารที่เปิดอยู่
- `[markdownConverter.js](src/utils/markdownConverter.js)` — ตัวแปลงรูปแบบระหว่าง HTML, Tiptap JSON และ Markdown
- `[timelineMetrics.js](src/utils/timelineMetrics.js)` — ฟังก์ชันคำนวณลำดับเวลาและ Timeline

### 📜 Helper Scripts (`[scripts/](scripts/)`)
- `[check_db.cjs](scripts/check_db.cjs)` — สคริปต์ตรวจสอบสถานะ SQLite Database และจำนวน Row ในตารางต่างๆ
- `[find-phantoms.js](scripts/find-phantoms.js)` — สคริปต์สแกน Dependencies ที่ใช้งานจริงเทียบกับ `package.json`
