# Raven Studio

Local-first desktop studio สำหรับงานเขียนขนาดยาว (Long-form writing), การวางพล็อตเนื้อเรื่องเชิงโครงสร้าง, และการจัดการคลังข้อมูลงานวิจัยแบบออฟไลน์

## Overview
- **What it does:** Raven Studio แก้ปัญหาของนักเขียนที่ต้องการสภาพแวดล้อมการทำงานแบบ Local-first ที่ปลอดภัย ข้อมูลงานเขียน โครงสร้างตัวละคร และโลกในจินตนาการทั้งหมดจะถูกจัดเก็บบนเครื่องผู้ใช้ (SQLite และ Vault Directory) โดยไม่ต้องพึ่งพาคลาวด์ พร้อมระบบเชื่อมโยงโครงสร้างเนื้อหา (Project > Chapter > Scene) เข้ากับมุมมองวางแผนภาพรวม เช่น Timeline, Node-based Canvas, คลังข้อมูล และเครื่องมือส่งออก Dossier ที่ออกแบบมาเพื่อทำงานร่วมกับ AI
- **Target Audience:** นักเขียนนิยาย นักเขียนบทภาพยนตร์ (Screenplay), นักออกแบบโลก (Worldbuilders), และคอนเทนต์ครีเอเตอร์ที่ต้องการพื้นที่ทำงานแบบออฟไลน์ที่มีความเสถียรและความเป็นส่วนตัวสูง

## Key Features
- **Manuscript & Binder Hierarchy:** โครงสร้างจัดหมวดหมู่งานเขียนระดับ Project, Chapter, Scene พร้อมมุมมอง Outliner, Corkboard และ Timeline
- **Rich Text Editor (TipTap):** เอดิเตอร์จัดรูปแบบข้อความขั้นสูง รองรับ Slash Commands, Drag Handle, ตาราง และระบบ Auto-save อัจฉริยะ
- **Visual Plotting Canvas:** ผืนผ้าใบแบบโหนด (ReactFlow) สำหรับวางพล็อตและเชื่อมโยงความสัมพันธ์ของตัวละคร ฉาก สถานที่ และรูปภาพ
- **Entity & World Building:** ระบบจัดการโปรไฟล์ตัวละคร (Characters), สถานที่ (Places), แผนที่โลก (Atlas) และคลังไอเดีย
- **Research Workspace:** พื้นที่จัดเก็บเอกสารอ้างอิง มีเดีย และไฟล์ภาพประกอบงานเขียนพร้อมระบบแท็กและพรีวิว
- **Dossier Export System:** รวบรวมบริบทงานเขียนพร้อมกราฟความสัมพันธ์ออกมาเป็นไฟล์ Markdown เพื่อใช้งานร่วมกับ AI
- **Two-tier Trash & Recovery:** ระบบถังขยะระดับโปรเจกต์และระดับแอปพลิเคชัน เพื่อความปลอดภัยของข้อมูลและการกู้คืนที่แม่นยำ

## Tech Stack
- **Core:** Electron 28, React 18, Vite 5, Node.js (ESM / CJS)
- **State / Storage:** Zustand 5, SQLite (`better-sqlite3` 11.3.0), Local Vault File System
- **Styling / UI:** Tailwind CSS 3.3.5, Lucide React
- **Key Libraries:** TipTap 3 (Rich Text Engine), ReactFlow 11 (Interactive Canvas), Vitest 4 (Unit Testing Runner)

## High-Level Architecture
Raven Studio ทำงานบนสถาปัตยกรรม Desktop Client-Engine:
- **Renderer Process (Frontend):** React 18 + Zustand + Vite รับผิดชอบการแสดงผล UI, โหมดการเขียน, และผืนผ้าใบโต้ตอบ
- **IPC Bridge:** สื่อสารแบบปลอดภัยและแยกสิทธิ์ผ่าน `preload.cjs` สำหรับ I/O ระบบไฟล์, ไดอะล็อก และการจัดการ Vault
- **Main Process (Backend Engine):** ประมวลผลบน Node.js จัดการฐานข้อมูล SQLite (`better-sqlite3`), ระบบไฟล์ Vault, และ Custom Protocol (`vault://`, `raven-asset://`) สำหรับโหลดไฟล์มีเดียอย่างปลอดภัย

## Project Structure
```text
RavenStudio/
├── electron/        # Main process lifecycle, IPC handlers, services & SQLite engine
├── src/             # Renderer process (React 18 UI components, pages, canvas & editor)
│   ├── components/  # Pages (Writer, Canvas, Home, etc.) and UI modal/overlay systems
│   ├── hooks/       # Custom React hooks (Vault I/O, canvas actions, shortcuts)
│   ├── stores/      # Zustand state stores (Binder, Document, Character, UI, Vault)
│   └── utils/       # Storage adapter, export dossier, markdown converter & helpers
├── document/        # Extended technical specs, feature catalog & refactoring logs
├── scripts/         # Database verification and maintenance utility scripts
├── package.json     # Project dependencies, build config, and npm/pnpm scripts
└── CONTEXT.md       # L1 architecture map & feature-to-file routing index for agents
```

## Prerequisites
- **Runtime:** Node.js >= 18.x (แนะนำ Node.js 20+ ตามมาตรฐาน Electron 28)
- **Package Manager:** `pnpm` (แนะนำเป็นหลักตามที่มีการใช้งานในสคริปต์ของโปรเจกต์) หรือ `npm` >= 9.x
- **Build Tools:** เครื่องมือ C++ Compiler ประจำระบบปฏิบัติการ (เช่น Visual Studio C++ Build Tools บน Windows หรือ Command Line Tools บน macOS) ในกรณีที่ต้องคอมไพล์ native binary ของ `better-sqlite3`

## Getting Started

### 1. Installation
ติดตั้ง Dependencies ของโปรเจกต์:
```bash
pnpm install
```
> [!NOTE]
> ระบบมีคำสั่ง `postinstall` ที่จะรัน `build-helper.cjs install-app-deps` โดยอัตโนมัติ เพื่อ rebuild native module (`better-sqlite3`) ให้ตรงกับสภาพแวดล้อมของ Electron 28

### 2. Environment Setup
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
