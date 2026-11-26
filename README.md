# Raven Studio

Local-first desktop studio สำหรับงานเขียนขนาดยาว (Long-form writing), การวางพล็อตเนื้อเรื่องเชิงโครงสร้าง, และการจัดการคลังข้อมูลงานวิจัยแบบออฟไลน์

## Overview
- **What it does:** Raven Studio แก้ปัญหาของนักเขียนที่ต้องการสภาพแวดล้อมการทำงานแบบ Local-first ที่ปลอดภัย ข้อมูลงานเขียน โครงสร้างตัวละคร และโลกในจินตนาการทั้งหมดจะถูกจัดเก็บบนเครื่องผู้ใช้ (SQLite และ Vault Directory) โดยไม่ต้องพึ่งพาคลาวด์ พร้อมระบบเชื่อมโยงโครงสร้างเนื้อหา (Project > Chapter > Scene) เข้ากับมุมมองวางแผนภาพรวม เช่น Timeline, Node-based Canvas, คลังข้อมูล และเครื่องมือส่งออก Dossier ที่ออกแบบมาเพื่อทำงานร่วมกับ AI
- **Target Audience:** นักเขียนนิยาย นักเขียนบทภาพยนตร์ (Screenplay), นักออกแบบโลก (Worldbuilders), และคอนเทนต์ครีเอเตอร์ที่ต้องการพื้นที่ทำงานแบบออฟไลน์ที่มีความเสถียรและความเป็นส่วนตัวสูง

## Key Features
- **Manuscript & Binder Hierarchy:** โครงสร้างจัดหมวดหมู่งานเขียนระดับ Project, Chapter, Scene พร้อมมุมมอง Outliner, Corkboard และ Timeline
- **Rich Text Editor (TipTap) & Zen Mode:** เอดิเตอร์จัดรูปแบบข้อความขั้นสูง รองรับ Slash Commands, Drag Handle และ Zen Writing Mode ซ่อนสิ่งรบกวนสายตาทั้งหมด (`Ctrl+Shift+Z`)
- **Knowledge Subpages & Notion-like Database:** คำสั่ง `/page` เพื่อสร้าง Recursive Subpages และ `/database` สร้างตารางข้อมูลย่อย พร้อมระบบ `[[Wiki Links]]` และ Backlinks
- **Document Snapshots & Diff Restore:** ระบบบันทึกประวัติ Snapshot อัตโนมัติทุก 10 นาทีลง SQLite (SHA-256 Hash Dedup) สามารถดูความต่าง (Text Diff) และกู้คืนได้ทันที
- **Visual Plotting Canvas & One-Click Structure Export:** ผืนผ้าใบแบบโหนด (ReactFlow) พร้อมปุ่มแปลงโครงสร้างบท/ฉาก/ความรู้เป็นกราฟ Canvas โดยอัตโนมัติ
- **Localhost MCP & n8n HTTP Bridge:** เปิด Local API (พอร์ต 47821) รองรับการเชื่อมต่อกับ AI Agents ภายนอก ด้วย Bearer Token และ Staging Guard ที่ปลอดภัย
- **Hard Dev/Prod Isolation & Atomic Backup:** ระบบกักบริเวณ Dev Sandbox (`RavenStudio-Dev`) และทำ Atomic SQLite Backup (`VACUUM INTO` + Zip retention 30 copies)
- **Entity & World Building:** ระบบจัดการโปรไฟล์ตัวละคร (Characters), สถานที่ (Places), แผนที่โลก (Atlas) และคลังไอเดีย
- **Research Workspace:** พื้นที่จัดเก็บเอกสารอ้างอิง มีเดีย และไฟล์ภาพประกอบงานเขียนพร้อมระบบแท็กและพรีวิว
- **Two-tier Trash & Recovery:** ระบบถังขยะระดับโปรเจกต์และระดับแอปพลิเคชัน เพื่อความปลอดภัยของข้อมูลและการกู้คืนที่แม่นยำ

## Tech Stack
- **Core Engine:** Tauri v2 (Rust 2021), React 18, Vite 5
- **State / Storage:** Zustand 5, SQLite (`rusqlite` WAL mode, Schema v3), Local Vault File System (AES-256-CBC)
- **Styling / UI:** Tailwind CSS 3.3.5, Lucide React
- **Key Libraries:** TipTap 3 (Rich Text Engine), ReactFlow 11 (Interactive Canvas), Vitest 4 & Cargo test

## High-Level Architecture
Raven Studio ทำงานบนสถาปัตยกรรม Local-first Desktop Engine:
- **Renderer Process (Frontend):** React 18 + Zustand + Vite รับผิดชอบการแสดงผล UI, เอดิเตอร์งานเขียน, ผืนผ้าใบ Canvas, และหน้าต่าง Knowledge Graph
- **Native Process (Tauri / Rust):** ขับเคลื่อนด้วย Rust จัดการฐานข้อมูล SQLite (WAL), ระบบไฟล์วิจัยแบบ Recursive, ถังขยะและประวัติเวอร์ชัน, Custom Protocols (`vault://`, `raven-asset://`), และ Localhost HTTP Bridge สำหรับ AI Agents
- **Safety Boundary:** ควบคุมระดับ Compile-time ป้องกันไม่ให้โหมดทดลองเข้าถึงข้อมูลจริงใน Production และมีระบบ Snapshot/Backup คุ้มครองต้นฉบับเสมอ

## Project Structure
```text
RavenStudio/
├── src-tauri/       # Tauri v2 Rust backend process, native IPC handlers, SQLite engine & HTTP bridge
├── src/             # Renderer process (React 18 UI components, pages, canvas, editor & knowledge)
│   ├── components/  # Pages (Writer, Canvas, Home, etc.), Knowledge modal & UI modal/overlay systems
│   ├── hooks/       # Custom React hooks (Snapshots, subpages, auto-save, shortcuts)
│   ├── stores/      # Zustand state stores (Binder, Document, Character, UI, Vault)
│   └── utils/       # Storage adapter, export dossier, markdown converter & helpers
├── scripts/         # Dev Sandbox seeding and database maintenance scripts
├── document/        # Technical specifications and architectural records (ADR)
├── electron/        # Archived legacy Electron backend (Reference only)
├── package.json     # Project dependencies and pnpm scripts
├── CONTEXT.md       # L1 architecture map & feature-to-file routing index for agents
└── architecture.md  # High-level architecture and subsystem boundary definitions
```

## Prerequisites
- **Runtime:** Node.js >= 18.x และ Rust toolchain (`rustc`, `cargo`)
- **Package Manager:** `pnpm` (แนะนำเป็นหลัก)
- **OS Tools:** Visual Studio C++ Build Tools (Windows) สำหรับคอมไพล์ Rust และ Tauri v2

## Getting Started

### 1. Installation
ติดตั้ง Dependencies ของโปรเจกต์:
```bash
pnpm install
```

### 2. Running Development
เริ่มต้นรันแอปพลิเคชันในโหมด Development (รัน Vite Dev Server พร้อมเปิดหน้าต่าง Tauri Sandbox):
```bash
pnpm dev
# หรือ pnpm run tauri:dev
```
> [!NOTE]
> ในโหมด Development ระบบจะทำงานบนไดเรกทอรี `RavenStudio-Dev` โดยอัตโนมัติ เพื่อแยกขาดจากข้อมูลจริงของคุณ หากต้องการคัดลอกข้อมูลตัวละคร/สถานที่จาก Production มาทดสอบใน Dev สามารถรัน:
> `pwsh -File scripts/seed-dev-from-prod.ps1`
โปรเจกต์นี้ทำงานในรูปแบบ **100% Local-first** และอ่านเขียนข้อมูลบน Local Disk / SQLite โดยตรง:
- **ไม่มีการใช้งานไฟล์ `.env`:** ไม่จำเป็นต้องตั้งค่า API Keys หรือ Secrets ภายนอกสำหรับการใช้งานพื้นฐาน
- **Development Port:** Vite Dev Server ถูกกำหนดค่าแบบตายตัวไว้ที่พอร์ต `5190` (ตรวจสอบได้ที่ `vite.config.js`)

### 3. Running Development
เริ่มต้นรันแอปพลิเคชันในโหมด Development (เปิด Vite Dev Server พร้อมหน้าต่าง Electron):
```bash
pnpm run dev
```
*(เทียบเท่ากับคำสั่ง `pnpm run electron:dev`)*

คำสั่งเพิ่มเติมสำหรับการตรวจสอบคุณภาพและ UI Component Explorer:
```bash
# รัน Unit Tests ทั้งหมดด้วย Vitest
pnpm run test

# รัน Storybook Component Sandbox (พอร์ต 6006)
pnpm run storybook
```

### 4. Build & Package
คอมไพล์ Frontend และสร้างตัวติดตั้ง Desktop Application สำหรับระบบปฏิบัติการปัจจุบัน:
```bash
# บิลด์สำหรับระบบปฏิบัติการปัจจุบัน
pnpm run electron:build

# บิลด์สำหรับ Windows (NSIS Installer ในโฟลเดอร์ release/)
pnpm run build:win

# บิลด์สำหรับ macOS (DMG ในโฟลเดอร์ release/)
pnpm run build:mac
```

## Documentation
- [CONTEXT.md](file:///e:/CODE/Personal%20project/%5B0%5D%20Work_Area/%5B1%5D%20Electron/2026/RavenStudio/CONTEXT.md) — L1 Architecture & Feature Routing Index สำหรับ AI Coding Agents
- [document/Readme.md](file:///e:/CODE/Personal%20project/%5B0%5D%20Work_Area/%5B1%5D%20Electron/2026/RavenStudio/document/Readme.md) — ภาพรวมผลิตภัณฑ์และสถานะของ v11.x
- [document/FEATURES.md](file:///e:/CODE/Personal%20project/%5B0%5D%20Work_Area/%5B1%5D%20Electron/2026/RavenStudio/document/FEATURES.md) — แคตตาล็อกฟีเจอร์และรายละเอียดพฤติกรรมแต่ละระบบ
- [document/CHANGELOG.md](file:///e:/CODE/Personal%20project/%5B0%5D%20Work_Area/%5B1%5D%20Electron/2026/RavenStudio/document/CHANGELOG.md) — ประวัติการอัปเดตและการแก้ไขในแต่ละเวอร์ชัน
