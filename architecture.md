# System Architecture (HLD)

## 1. System Overview & Tech Reality
- **System Type:** Desktop Application (Tauri v2 Desktop App with Rust Core) ออกแบบตามสถาปัตยกรรมแบบ Local-first Architecture สำหรับงานเขียน วางพล็อต และค้นคว้าข้อมูล
- **Runtime & Constraints:**
  - Tauri v2 (Rust 2021 / Webview2 on Windows / native IPC via `@tauri-apps/api/core`)
  - React 18 Frontend (Vite 5 / Tailwind CSS 3 / Zustand 5)
  - Single-user Local Environment ทำงานแบบ Offline-first 100% ไม่พึ่งพา Remote Server
  - ปลอดภัยด้วย Environment Guard แยก Dev Sandbox (`RavenStudio-Dev`) ออกจาก Production Data เด็ดขาด (ADR-002)
- **Core Architecture Style:** Pragmatic Single-Engine Modular Desktop Architecture (ADR-001):
  1. *Presentation & State:* Component-centric React 18 ร่วมกับ Zustand Stores และ Focused Hook Orchestrators
  2. *Process Boundary:* Typed Tauri Command IPC (`tauri::command`) และ Custom Streaming Protocols (`vault://`, `raven-asset://`) พร้อม CORS/CORP headers
  3. *Persistence Engine:* Rust SQLite Engine (`rusqlite` WAL mode, Schema v3) + Local File System JSON Vault (AES-256-CBC)
  4. *Safety & Resilience:* Compile-time Dev/Prod Isolation, Atomic Disaster Backup (`VACUUM INTO` + Zip 30 retention copies), และ Local SQLite Snapshots (UUIDv7, LCS line diff)
  5. *Agent Interoperability:* Localhost HTTP Bridge (Port 47821) รองรับ MCP/n8n ด้วย Bearer token และ Staging guard (ADR-004)
- **Implementation Status:** `Implemented & Validated` (Rust backend ผ่าน Cargo tests 19/19 ข้อ, Frontend ผ่าน Vitest unit tests, Production build สำเร็จ)

## 2. High-Level Architecture Diagram
```mermaid
flowchart TD
  subgraph Renderer_Process ["Renderer Process (React 18 + Vite)"]
    UI_Views["React UI Views\n(Writer, Canvas, Home, Knowledge, etc.)"]
    UI_Modals["Modal & Overlay System\n(Snapshots, Knowledge Workspace)"]
    Stores["Zustand Global Stores\n(Binder, Doc, UI, Vault)"]
    Hooks["Business Logic Hooks\n(AutoSave, Snapshots, ZenMode)"]
    StorageAdapter["Storage Adapter\n(Unified IPC Client)"]
    IPC_Bridge["Tauri Core IPC\n(@tauri-apps/api/core)"]
  end

  subgraph Native_Process ["Tauri Core Process (Rust)"]
    Tauri_Core["Tauri App Builder & Lifecycle\n(src-tauri/src/lib.rs)"]
    Env_Guard["Environment Guard\n(Dev Sandbox Isolation)"]
    Backup_Engine["Atomic Backup Engine\n(VACUUM INTO + Retention 30)"]
    IPC_Commands["Rust IPC Handlers\n(db, vault, snapshot, knowledge, bridge)"]
    SQLite_Engine["SQLite Engine\n(rusqlite + WAL + Schema v3)"]
    Vault_Engine["Vault Filesystem Engine\n(Research recursive, Trash, AES-256)"]
    Protocol_Handler["Custom Protocols\n(vault://, raven-asset://)"]
    HTTP_Bridge["Localhost HTTP Bridge\n(127.0.0.1:47821 + Bearer Token)"]
  end

  subgraph External_Agents ["Local AI Agents & Automation"]
    MCP_Client["MCP Clients / n8n Workflows\n(Localhost HTTP REST)"]
  end

  subgraph Host_System ["Host Operating System"]
    FileSystem[("Isolated Storage\n(RavenStudio-Dev or RavenVault)")]
    BackupDir[("Disaster Backups\n(raven_auto_*.db.gz + .zip)")]
  end

  UI_Views <--> Stores
  UI_Modals <--> Stores
  UI_Views --> Hooks
  Hooks --> StorageAdapter
  Hooks --> Stores
  StorageAdapter --> IPC_Bridge

  IPC_Bridge <==>|Tauri Invoke| IPC_Commands
  Tauri_Core --> Env_Guard
  Tauri_Core --> Backup_Engine
  Tauri_Core --> IPC_Commands
  Tauri_Core --> Protocol_Handler
  Tauri_Core --> HTTP_Bridge

  IPC_Commands --> SQLite_Engine
  IPC_Commands --> Vault_Engine
  Env_Guard --> SQLite_Engine
  Backup_Engine --> SQLite_Engine

  MCP_Client <==>|Bearer Auth + Staging| HTTP_Bridge
  HTTP_Bridge --> SQLite_Engine

  SQLite_Engine --> FileSystem
  Vault_Engine --> FileSystem
  Protocol_Handler --> FileSystem
  Backup_Engine --> BackupDir
```

## 3. Core Subsystems & Boundaries

### 3.1 Renderer UI & Presentation Subsystem
- **Boundary:** React 18 View Layer (`src/components/`, `src/App.jsx`)
- **Responsibility:** แสดงผลหน้าจอหลัก (Writer, Canvas, Characters, Places, Research, Tags, Trash, Settings), จัดการ Layout Shell, รับ Interaction จากผู้ใช้ และเรนเดอร์ Rich Text (TipTap) กับ Visual Node Graph (ReactFlow)
- **Depends On:** Zustand Stores (`src/stores/`), Custom Hooks (`src/hooks/`), TipTap, ReactFlow
- **Boundary Rules:** ห้ามเข้าถึง Node.js API (`fs`, `path`) หรือ native C++ modules โดยตรง ต้องสั่งงานผ่าน IPC Bridge เท่านั้น
- **Implementation Status:** `Implemented`

### 3.2 Client State & Hook Orchestration Subsystem
- **Boundary:** Business Logic & State Layer ฝั่ง Renderer (`src/stores/`, `src/hooks/`)
- **Responsibility:** ดูแล In-memory Application State (Binder Tree, Active Document, Selection, UI flags), รัน Debounce Timer สำหรับ Auto-save, รวบรวมข้อมูล Dossier และคำนวณ Metrics เชิงโครงเรื่อง
- **Depends On:** `src/utils/storageAdapter.js`, `src/utils/electronBridge.js`, Pure Utilities (`sceneMetadata.js`, `exportDossier.js`, etc.)
- **Boundary Rules:** ไม่ทำ Direct I/O เข้า Disk โดยตรง ต้องมอบหมายให้ `storageAdapter.js` หรือ `electronBridge.js` จัดการ
- **Implementation Status:** `Implemented`

### 3.3 Storage Adapter Subsystem (Dual-Backend Mediator)
- **Boundary:** Data Access Layer ฝั่ง Renderer (`src/utils/storageAdapter.js`)
- **Responsibility:** จัดสรรปลายทางการอ่าน/เขียนข้อมูลตาม Category และการตั้งค่าผู้ใช้ (สลับระหว่าง SQLite กับ Vault JSON Directory) พร้อมทั้งมีระบบ Fallback ไปยัง Vault JSON อัตโนมัติหาก SQLite ทำงานไม่สำเร็จ
- **Depends On:** `src/utils/electronBridge.js` (IPC Channels `db:*` และ `vault:*`)
- **Boundary Rules:** เป็นจุดเชื่อมต่อเดียวในระบบที่ตัดสินใจว่าจะส่งข้อมูลลง SQLite หรือ File System Vault
- **Implementation Status:** `Implemented`

### 3.4 IPC Bridge & Tauri Command Subsystem
- **Boundary:** Native IPC Boundary (`@tauri-apps/api/core`, `src/utils/electronBridge.js`, `src-tauri/src/ipc/`)
- **Responsibility:** เชื่อมโยง Frontend เข้ากับ Rust Backend Process ผ่าน `tauri::command` ด้วย Typed Payload โดยมี IPC Polyfill รองรับ Legacy naming scheme ครบทั้ง 64 Channels
- **Implementation Status:** `Implemented & Parity Validated`

### 3.5 Rust Native Engine & Service Orchestrator
- **Boundary:** Tauri Backend Services (`src-tauri/src/db/`, `src-tauri/src/vault/`, `src-tauri/src/bridge/`)
- **Responsibility:** บริหารจัดการฐานข้อมูล SQLite (WAL mode, Schema v3), Research metadata traversal, Version snapshots เข้ารหัส AES-256, Custom Protocol streaming (`vault://`, `raven-asset://`), และ Localhost HTTP Bridge
- **Implementation Status:** `Implemented`

### 3.6 Safety, Environment Guard & Disaster Backup Subsystem
- **Boundary:** `src-tauri/src/db/env_guard.rs` & `src-tauri/src/db/backup.rs`
- **Responsibility:** บังคับแยก Dev Sandbox (`RavenStudio-Dev`) ออกจาก Production Data ป้องกันความเสียหายระหว่างพัฒนา พร้อมระบบ Atomic Backup (`VACUUM INTO` + Markdown Zip) ก่อน Migration และตอนปิดแอป (Retention 30 ชุด)
- **Implementation Status:** `Implemented`

### 3.7 Knowledge Graph & Snapshots Engine
- **Boundary:** `src-tauri/src/db/snapshots.rs` & `src-tauri/src/db/knowledge.rs`
- **Responsibility:** จัดเก็บ Snapshots ทุก 10 นาที (SHA-256 Hash Dedup + Pre-restore Safety), คำนวณ LCS Line Diff, ดูแลโครงสร้าง Recursive Subpages (`/page`), Notion-like Custom Databases (`/database`), Wiki Links (`[[...]]`), และระบบ Backlinks
- **Implementation Status:** `Implemented`

### 3.8 Localhost MCP / n8n HTTP Bridge Subsystem
- **Boundary:** `src-tauri/src/bridge/mod.rs` (Port 47821)
- **Responsibility:** รับคำสั่งจาก Local AI Agents และ n8n Workflows ด้วย Bearer Token Authentication พร้อมระบบ Staging Guard (ไม่อนุญาตให้เขียนทับ `documents` โดยตรง)
- **Implementation Status:** `Implemented`

## 4. Primary Data Flows & State Lifecycle

### 4.1 Document Editing & Debounced Auto-Save Flow
- **Data Flow:**
  `TipTap Editor Input` -> `useDocumentStore` (อัปเดต in-memory content & `isDirty: true`) -> `useAutoSave` (trigger debounce 1500ms) -> `autoSaveDoc.js` -> `storageAdapter.js` -> IPC `db:save` / `vault:save` -> `database.cjs` (`better-sqlite3`) / `vault.cjs` -> Disk (`raven.db` / `.json`)
- **Description:** เมื่อผู้ใช้พิมพ์เนื้อหา ระบบจะอัปเดต State ใน Zustand ทันที (Optimistic UI) และเริ่มจับเวลา Debounce เมื่อครบกำหนดจะรวบรวม Content พร้อม Metadata ส่งผ่าน Storage Adapter ลงสู่ SQLite หรือไฟล์ Vault พร้อมระบบ Flush-before-quit เมื่อแอปถูกสั่งปิด

### 4.2 Vault Bootstrap & Fast Cache Loading Flow
- **Data Flow:**
  `App Launch (App.jsx)` -> `useVaultBootstrap.js` -> `storageAdapter.readVaultList()` -> IPC `db:list` / `vault:list` -> `database.cjs` (ตรวจสอบ In-memory List Cache -> Query Table) -> คืนค่า Array -> กระจายลง `useBinderStore`, `useCharacterStore`, `usePlaceStore`
- **Description:** ในขั้นตอนเปิดแอปหรือสลับโฟลเดอร์ Vault ระบบจะดึงรายการข้อมูลแต่ละ Category เข้าสู่ Zustand Stores โดยฝั่ง SQLite Service จะตรวจสอบ In-memory Deep-cloned Cache ก่อนเพื่อความเร็วสูงสุดในการสลับหน้าจอ

### 4.3 Dossier & Context Bundling Export Flow
- **Data Flow:**
  `User triggers Export` -> `useExportDossier.js` -> ดึงข้อมูลข้ามโมดูลจาก `useDocumentStore`, `useBinderStore`, `dbCanvases` -> รวม Character Profiles, Atmosphere, Canvas Relationship Graph, และ Scene Metrics -> แปลง Markdown เป็น HTML -> เขียนลง OS Clipboard (`ClipboardItem text/html`)
- **Description:** รวบรวมข้อมูลเรื่องทั้งหมดที่กระจายอยู่ข้าม Subsystem ออกมาเป็นแพ็กเกจบริบท (AI-Ready Context) แปลงเป็นมาร์กดาวน์และ HTML แล้วส่งตรงเข้า OS Clipboard เพื่อให้ผู้ใช้สามารถนำไปวางใน LLM หรือ Google Docs ได้ทันที

### State Ownership Matrix
- **UI / Client State:** อยู่ใน Local Component State (`useState`) และ `useUIStore` (Zustand); ขอบเขตเฉพาะ Session ปัจจุบัน (Active tab, Sidebar status, Open modals, Temporary filter inputs)
- **Application / Global State:** อยู่ใน Zustand Stores (`useBinderStore`, `useDocumentStore`, `useCharacterStore`, `usePlaceStore`, `useVaultStore`); ขอบเขตระดับ App Lifecycle ทำหน้าที่เป็น Client Cache ของ Entities ทั้งหมด
- **Persistent State:** อยู่ใน SQLite Database (`<vaultPath>/raven.db`) และไฟล์ Vault บนดิสก์ (`RavenVault/*.json`, Assets); ซิงค์ผ่าน `storageAdapter.js` แบบ Asynchronous I/O

## 5. Storage & External Integrations

### 5.1 Storage & Database Architecture
- **Embedded SQLite:** ขับเคลื่อนโดย `better-sqlite3` (v11.3.0) ตั้งค่าประสิทธิภาพสูง:
  - `PRAGMA journal_mode = WAL` (เขียนและอ่านพร้อมกันได้ ไม่บล็อก)
  - `PRAGMA synchronous = NORMAL` (สมดุลระหว่างความเร็วและความปลอดภัยของข้อมูล)
  - Memory-mapped I/O ขนาด 256MB (`mmap_size = 268435456`)
  - แคชผลลัพธ์คิวรีในหน่วยความจำ (`listCache`)
  - ตำแหน่งไฟล์: `<vaultPath>/raven.db` พร้อมโฟลเดอร์สำรอง `<vaultPath>/.backup/`
- **Local File System Vault:**
  - โครงสร้างไดเรกทอรีแยกระดับหมวดหมู่ (`documents/`, `characters/`, `places/`, `research/`)
  - สำรองเวอร์ชันประวัติใน `.history/`
  - รองรับการเข้ารหัสลับไฟล์ระดับแอททริบิวต์ด้วย AES-256 (`crypto.cjs`)
- **Data Access Boundary:** Frontend เชื่อมต่อผ่าน Storage Adapter และ Typed IPC เท่านั้น ไม่อนุญาตให้ Renderer เขียน SQL Query แบบ Arbitrary เข้าฐานข้อมูล

### 5.2 External Integrations & APIs (Reality Check)
- **Google Docs "Integration":** **ไม่มี Cloud API / OAuth จริง** โค้ดจริงใน `useExportDossier.js` ใช้วิธี Prototype Shortcut โดยแปลง Markdown เป็น HTML แล้วยัดลง OS Clipboard ผ่าน Browser `navigator.clipboard.write([new ClipboardItem({ 'text/html': blob })])` เพื่อให้ผู้ใช้ Paste ลงเบราว์เซอร์เอง
- **Media Processing:** ใช้ `exiftool-vendored` ทำงานเป็น Local binary CLI process เพื่อสกัด Metadata ของรูปภาพและสื่อในเครื่อง
- **No Cloud Services:** ระบบไม่มีการเชื่อมต่อ Supabase, Firebase, หรือ External REST APIs ใดๆ (True Local-first & Zero External Credentials)

### 5.3 Failure Considerations
- **SQLite Database Lock:** แม้จะใช้ WAL Mode แต่หากมีโปรเซสค้างหรือ I/O ขัดข้อง อาจเกิดกรณี SQLite locked
- **File System Permissions:** ความเสี่ยงจาก OS Security (เช่น Controlled Folder Access บน Windows) ปฏิเสธสิทธิ์การเขียนไฟล์ในโฟลเดอร์ Documents
- **Data Loss on Force Quit:** หากปิดโปรเซสแบบฉับพลันขณะที่ Debounced Save ยังไม่หมดเวลา (แม้ว่าจะมีระบบ `app:flush-pending-saves` ดักไว้ แต่หาก renderer แฮงค์ ข้อมูลบางส่วนอาจไม่ถูกเขียนลงดิสก์)

## 6. Technical Debt & Prototype Limitations

### 6.1 Tight Coupling & Prop Drilling
- **Container Over-Parameterization:** `App.jsx` และ `AppMainLayout.jsx` มีการส่งผ่าน Props มากกว่า 30 รายการ (Prop drilling เช่น `saveToVault`, `loadVault`, `inspectScene`, `selectChapter`) ทั้งที่โปรเจกต์มี Zustand Stores ใช้งานอยู่แล้ว
- **Cross-Entity Coupling:** Canvas Nodes มีการผูกติดกับโครงสร้าง Manuscript ลึก ทำให้การย้ายหรือแก้ไข Node ใน Canvas ต้องเรียกฟังก์ชันไปแก้ไขลึกถึงระดับ Chapter/Scene ใน Binder

### 6.2 Prototype Shortcuts & Security Compromises
- **Relaxed BrowserWindow Security:** ใน `electron/main.cjs` มีการตั้งค่า `webSecurity: false` เพื่อเปิดทางให้โหลด Local Asset และ HMR Script ได้สะดวก ซึ่งเป็นจุดเปราะบางตามมาตรฐานความปลอดภัย Electron
- **Sandbox Disabled:** มีการเพิ่ม Chrome switch `--disable-gpu-sandbox` และ `--no-sandbox` เพื่อเลี่ยงปัญหา Driver กราฟิกบน Windows
- **Unrouted Page Artifacts:** มีไฟล์ Component ใน `src/components/pages/` (เช่น `AtlasPage.jsx`, `LibraryPage.jsx`) ที่ไม่ได้ถูกเชื่อมเข้ากับ `AppPageContent.jsx` แต่ถูกใช้งานในลักษณะ Modal หรือ Tool แทน ทำให้โครงสร้างโค้ดส่วนนี้อาจสร้างความสับสนแก่นักพัฒนาใหม่

### 6.3 Missing Abstractions
- **Manual Schema Migration:** ใน `database.cjs` ระบบตรวจสอบและอัปเกรด Schema (`_upgradeSchema`) ทำงานแบบ Imperative เช็คคอลัมน์ทีละจุด แทนที่จะใช้ Declarative Migration Framework
- **Hard-Coded Category Logic:** `storageAdapter.js` มีการใช้ Set และ Conditional branch แบบ Hard-coded (`canUseSQLite`, `normalizeCategory`) ทำให้การเพิ่ม Entity ชนิดใหม่ต้องแก้ไขโค้ดหลายไฟล์

### 6.4 State Ownership & Race Conditions
- **Dual-State Divergence:** เนื้อหาเอกสารที่กำลังเขียนถูกเก็บซ้อนกัน 2 ที่ (TipTap Internal State กับ Zustand `useDocumentStore.content`) ต้องอาศัย Debounce Timer และ Flush Event เพื่อรักษาความสอดคล้องกัน เสี่ยงต่อการเกิด Race Condition หากเกิดการสลับฉากอย่างรวดเร็ว
- **Client-Side Referential Integrity:** การลบ Entity (Character / Place) ต้องอาศัยสคริปต์ Cleanup ฝั่ง Frontend (`projectEntityCleanup.js`) เพื่อล้าง Reference ใน Manuscript และ Canvas แทนที่จะพึ่งพา Database Cascade ทั้งหมด เนื่องจากเอกสารยังถูกจัดเก็บเป็นก้อน JSON Blob

## 7. High-Risk Change Zones

- **Area: `src/utils/storageAdapter.js` & `electron/ipc/sqliteHandlers.cjs`**
  - *Why Risky:* เป็นจุดเชื่อมต่อหลักของการจัดเก็บข้อมูล (Persistence Seam) ทั้งหมด หาก IPC Channel Signature หรือ Data Shape ผิดพลาด การอ่านเขียนข้อมูลของแอปจะล้มเหลวทันที
  - *Affected Components:* ระบบบันทึกเอกสาร, หน้า Home, Writer, Canvas, Tags, Trash
- **Area: `electron/services/database.cjs` (Schema & List Cache)**
  - *Why Risky:* การแก้โครงสร้างตาราง SQLite โดยไม่มี Migration รองรับ หรือการลืม Invalidate In-memory List Cache จะทำให้เกิด Error ตอนเปิด Vault เดิม หรือผู้ใช้เห็นข้อมูลเก่า (Stale State)
  - *Affected Components:* CRUD Operations ทุกตัว, SQLite Tables (`documents`, `characters`, `places`, ฯลฯ)
- **Area: `src/stores/useBinderStore.js` & `src/utils/projectEntityCleanup.js`**
  - *Why Risky:* Binder Tree ควบคุมความสัมพันธ์แม่ลูกของบทและฉาก หากลบหรือโยกย้ายโหนดผิดพลาด อาจทำให้ Canvas Graph เสียหาย หรือเกิด Dead Links ใน Inspector
  - *Affected Components:* Binder Navigation, Writer Center Pane, Timeline View, Canvas Workspace, Dossier Export
- **Area: `electron/main.cjs` (App Lifecycle & Flush-before-quit)**
  - *Why Risky:* จัดการวงจรปิดโปรแกรม หาก Renderer เกิดจังหวะ Deadlock หรือ Timeout ในระหว่างการขอ Flush ข้อมูลที่ยังไม่ได้บันทึกจะสูญหาย
  - *Affected Components:* Auto-save Subsystem, Window Close Handlers
