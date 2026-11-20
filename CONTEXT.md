# Architecture Context & Index (L1)

## 1. System High-Level
- Summary: Local-first desktop studio สำหรับงานเขียนขนาดยาว (Long-form writing), การวางพล็อตเนื้อเรื่องเชิงโครงสร้าง, และการจัดการคลังข้อมูลงานวิจัยแบบออฟไลน์
- Core Stack:
  - Frontend: React 18, Vite 5, Tailwind CSS 3
  - Backend (Desktop): Dual Runtime:
    - Electron 28 (Node.js runtime, CommonJS)
    - Tauri v2 (Rust runtime, `src-tauri/`)
  - DB / Storage: SQLite (`better-sqlite3` 11.3 in Electron / `rusqlite` with WAL mode in Tauri) + Local Vault Directory (encrypted JSON/media, AES-256-CBC)
  - State: Zustand 5
  - Auth: None (Local-first single-user desktop environment)
  - IPC: Unified IPC Adapter supporting both Electron (`contextBridge`) and Tauri (`@tauri-apps/api/core`)
- Key Entry Points:
  - Client / UI: `src/main.jsx` (Mounts `src/App.jsx`)
  - Electron Server / Main Process: `electron/main.cjs` (App lifecycle & window creation)
  - Tauri Server / Rust Process: `src-tauri/src/main.rs`, `src-tauri/src/lib.rs` (Tauri app builder & plugin initialization)
  - Models / Schemas: `electron/services/database.cjs` & `src-tauri/src/db/mod.rs` (SQLite schemas, FTS5 indexes & migrations)

## 2. Architecture & Data Flow
User Action -> React UI View (`src/components/pages/`) -> Custom Hook (`src/hooks/`) / Zustand Store (`src/stores/`) -> `storageAdapter.js` -> `window.electronAPI` (`preload.cjs`) -> IPC Main Handlers (`electron/ipc/`) -> Services (`database.cjs`, `vault.cjs`) -> Local SQLite DB / Vault Files
- Global State: `src/stores/index.js` (`useBinderStore.js`, `useDocumentStore.js`, `useCharacterStore.js`, `usePlaceStore.js`, `useSettingsStore.js`, `useVaultStore.js`, `useUIStore.js`)
- Shared Modules / Services: `electron/services/` (`database.cjs`, `vault.cjs`, `importService.cjs`, `linkService.cjs`, `protocolHandler.cjs`, `crypto.cjs`)

## 3. Directory Map (Critical Only)
- `electron/` -> Electron main process, IPC routing, SQLite engine, and native services
  - `electron/ipc/` -> IPC main handlers for SQLite queries, vault I/O, dialogs, export, and system
  - `electron/services/` -> Core backend services (database schema, vault filesystem, protocol streaming)
- `src-tauri/` -> Tauri v2 Rust backend process, native IPC commands, and database engine
  - `src-tauri/src/db/` -> Rust SQLite implementation (`rusqlite`), FTS5 search, table migrations, and row post-processing
  - `src-tauri/src/vault/` -> Rust Vault filesystem service with AES-256-CBC encryption/decryption, asset caching, and directory-based entity traversal
  - `src-tauri/src/ipc/` -> Rust IPC command router handling `db:*` and `vault:*` invocations with preflight verification
- `src/` -> React 18 renderer frontend codebase
  - `src/components/` -> UI components, layout shell, modals, and overlay managers
    - `src/components/pages/` -> Primary tab pages (Home, Writer, Canvas, Characters, Places, Research, Tags, Trash, Settings)
    - `src/components/writing/` -> Writer workspace components (Binder, Inspector, Outliner, Corkboard, Timeline)
    - `src/components/canvas/` -> Visual plotting canvas (nodes, resizers, workspace)
    - `src/components/editor/` -> TipTap editor core, toolbars, and rich text configuration
    - `src/components/app-modal-system/` -> Centralized modal manager and dialogs
    - `src/components/app-overlay-system/` -> Centralized overlay manager and toasts
  - `src/hooks/` -> Reusable React business logic hooks (vault-io, canvas-page, home-file-manager, research-import)
  - `src/stores/` -> Zustand global state stores (Binder, Document, Characters, Places, Settings, Vault, UI)
  - `src/utils/` -> Pure helper utilities (Storage adapter, dossier export, markdown parsing, entity cleanup)
  - `src/extensions/` -> Custom TipTap editor extensions (SlashCommands, Callout, GlobalDragHandle, ToggleList)
- `document/` -> Project technical specifications, feature catalogs, changelogs, and refactor plans
- `scripts/` -> Maintenance CLI utilities for SQLite inspection and dependency checks

## 4. Feature-to-File Routing
- Home & Vault Management
  - Primary: `src/components/pages/HomePage.jsx`
  - Secondary: `src/hooks/useVaultBootstrap.js`, `src/hooks/home-file-manager/homeDocumentActions.js`, `electron/ipc/vaultHandlers.cjs`
  - Scope: หน้าแรก การเลือกเปิด/สร้าง Vault และจัดการไฟล์ระดับบน
- Writer Workspace & View Modes
  - Primary: `src/components/pages/WriterPage.jsx`
  - Secondary: `src/components/writing/WriterCenterPane.jsx`, `src/components/writing/WriterViewToolbar.jsx`, `src/hooks/useWriterSelection.js`
  - Scope: ควบคุมพื้นที่เขียนงาน สลับโหมด Document, Outliner, Corkboard, Timeline
- Manuscript Binder Tree
  - Primary: `src/components/writing/BinderSidebar.jsx`
  - Secondary: `src/stores/useBinderStore.js`, `src/components/writing/BinderChapterItem.jsx`, `src/utils/binderManuscript.js`
  - Scope: จัดการโครงสร้างต้นฉบับ ลำดับบท และฉากย่อยใน Binder
- Rich Text Editor (TipTap)
  - Primary: `src/components/TiptapEditor.jsx`
  - Secondary: `src/components/editor/useTiptapConfig.js`, `src/components/EditorToolbar.jsx`, `src/extensions/SlashCommands.js`
  - Scope: ประมวลผลการพิมพ์ จัดรูปแบบข้อความ ทูลบาร์ และ slash commands
- Document Auto-Save & Manual Save
  - Primary: `src/hooks/useAutoSave.js`
  - Secondary: `src/hooks/useManualDocumentSave.js`, `src/utils/autoSaveDoc.js`, `src/stores/useDocumentStore.js`
  - Scope: ระบบบันทึกเอกสารอัตโนมัติและประสานงานสถานะ dirty/saved
- Writer Inspector & Scene Metadata
  - Primary: `src/components/writing/RightInspector.jsx`
  - Secondary: `src/components/writing/inspector/SceneInfoTab.jsx`, `src/utils/sceneMetadata.js`, `src/utils/symbolAnalytics.js`
  - Scope: แสดงและแก้ไขข้อมูล Synopsis, Status, Label, และ Metrics ของฉาก
- Timeline View
  - Primary: `src/components/writing/TimelineView.jsx`
  - Secondary: `src/hooks/useWriterTimelineLayout.js`, `src/utils/timelineMetrics.js`
  - Scope: ไทม์ไลน์เลนแสดงความต่อเนื่องของฉากและจังหวะการเล่าเรื่อง
- Visual Canvas & Plotting (ReactFlow)
  - Primary: `src/components/pages/CanvasPage.jsx`
  - Secondary: `src/components/canvas/CanvasWorkspace.jsx`, `src/hooks/canvas-page/useCanvasPageController.js`, `src/components/canvas/SceneNode.jsx`
  - Scope: ผืนผ้าใบกราฟิกเชื่อมโยงโหนดตัวละคร ฉาก สถานที่ และภาพ
- Characters Management
  - Primary: `src/components/pages/CharactersPage.jsx`
  - Secondary: `src/stores/useCharacterStore.js`, `src/components/CharacterProfileModal.jsx`, `src/utils/projectEntityCleanup.js`
  - Scope: สร้าง แก้ไข แสดงโปรไฟล์ และล้างข้อมูลอ้างอิงตัวละคร
- Places Management
  - Primary: `src/components/pages/PlacesPage.jsx`
  - Secondary: `src/stores/usePlaceStore.js`, `src/components/PlaceProfileModal.jsx`, `src/utils/projectEntityCleanup.js`
  - Scope: จัดการฐานข้อมูลสถานที่และฉากจำลองสภาพแวดล้อม
- Research & Reference Workspace
  - Primary: `src/components/pages/ResearchPage.jsx`
  - Secondary: `src/hooks/useResearchImportWorkflow.js`, `src/hooks/research-context/useResearchContextActions.js`, `src/utils/clipboardImageHelper.js`
  - Scope: นำเข้า จัดหมวดหมู่ และพรีวิวไฟล์อ้างอิงหรือรูปภาพประกอบ
- Tags System
  - Primary: `src/components/pages/TagsPage.jsx`
  - Secondary: `src/components/TagInput.jsx`, `electron/ipc/sqliteHandlers.cjs`
  - Scope: ดัชนีแท็ก ค้นหา และรวมข้อมูลที่ติดแท็กข้ามโมดูล
- Trash & Recovery System
  - Primary: `src/components/pages/TrashPage.jsx`
  - Secondary: `src/hooks/vault-io/useVaultTrashOps.js`, `src/hooks/useDeleteHandler.js`, `electron/ipc/sqliteHandlers.cjs`
  - Scope: ถังขยะสองระดับ กู้คืน และลบข้อมูลถาวรอย่างปลอดภัย
- Dossier Compilation & AI Export
  - Primary: `src/utils/exportDossier.js`
  - Secondary: `src/hooks/useExportDossier.js`, `src/components/ExportOptionsModal.jsx`, `src/utils/markdownConverter.js`
  - Scope: รวบรวมบริบทเรื่อง พล็อต และกราฟเป็นมาร์กดาวน์ส่งออก
- Storage Adapter & Local Database
  - Primary: `src/utils/storageAdapter.js`
  - Secondary: `electron/services/database.cjs`, `electron/ipc/sqliteHandlers.cjs`, `src/utils/database.js`
  - Scope: เชื่อมต่อ จัดเก็บ และคิวรีข้อมูลระหว่าง Frontend กับ SQLite
- App Shell, Navigation & Layout
  - Primary: `src/App.jsx`
  - Secondary: `src/components/AppMainLayout.jsx`, `src/components/app-main-layout/AppSidebar.jsx`, `src/stores/useUIStore.js`
  - Scope: เลย์เอาต์หลัก เมนูด้านข้าง การสลับแท็บ และคีย์ลัดระบบ
- Global Modals & Overlays
  - Primary: `src/components/AppModalSystem.jsx`
  - Secondary: `src/components/AppOverlaySystem.jsx`, `src/stores/useUIStore.js`
  - Scope: ศูนย์กลางเปิด/ปิดและเรนเดอร์ไดอะล็อก โมดัล และทาสก์โอเวอร์เลย์

## 5. High-Risk & Coupling Zones
- Shared State / Types:
  - `src/stores/useBinderStore.js` -> กระทบ: โครงสร้างเอกสารทั้งโปรเจกต์ (Binder tree, chapter/scene relationship, outliner, export)
  - `src/stores/useDocumentStore.js` -> กระทบ: เนื้อหาเอกสารปัจจุบัน, การบันทึก Auto-save, dirty state, และการสลับฉาก
  - `src/stores/useUIStore.js` -> กระทบ: การเรนเดอร์โมดัล ระบบโอเวอร์เลย์ และการสลับแท็บหน้าจอหลัก
- API Contracts / IPC Channels:
  - `electron/preload.cjs` & `src/utils/electronBridge.js` -> กระทบ: สัญญาณ IPC ระหว่าง Renderer กับ Electron หาก signature ไม่ตรงจะหลุด runtime exception
  - `electron/ipc/sqliteHandlers.cjs` & `src/utils/storageAdapter.js` -> กระทบ: การอ่าน/เขียนฐานข้อมูลทุกตาราง หากแก้ payload shape หรือคำสั่ง query
  - `electron/ipc/vaultHandlers.cjs` -> กระทบ: การโหลด Vault, bootstrap ข้อมูลเริ่มต้น และการแตกไฟล์มีเดีย
- Database Schema / Migrations:
  - `electron/services/database.cjs` -> ข้อควรระวัง: กำหนด Schema ตาราง SQLite (documents, characters, places, atlas, tags, canvases, research_files); การแก้ไขฟิลด์ต้องมี migration หรือ fallback รองรับ vault เดิม ป้องกัน crash จาก `better-sqlite3`
- Entity Deletion & Referential Integrity:
  - `src/utils/projectEntityCleanup.js` & `src/utils/currentDocMutations.js` -> ข้อควรระวัง: การลบตัวละครหรือสถานที่จะต้องทำ cascading cleanup ล้าง references ใน document content, chapter metadata, และ canvas nodes เสมอ ป้องกัน dangling pointers

## 6. Agent Navigation Rules
- เริ่มงานใหม่ด้วยการเทียบหา Feature ใน Routing Map เสมอ
- อ่านเฉพาะ Primary File ก่อน ห้ามอ่าน Secondary หรือ scan ทั้งโฟลเดอร์เว้นแต่ Primary จะมีข้อมูลไม่พอ
- Source Consistency:
  - หากพบ path ใน context.md ไม่ตรงกับ Codebase ให้ยึด Codebase เป็นหลัก และอัปเดต context.md ทันที
  - ห้ามแก้ไข โยกย้าย หรือสร้างไฟล์โค้ดใหม่ขึ้นมาเพียงเพื่อให้ตรงกับ context.md เด็ดขาด
