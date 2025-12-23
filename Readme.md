# RavenStudio🪽

## 1. วัตถุประสงค์(Objectives)

> สร้างเครื่องมือเขียนนิยายแบบ Local-First ที่ออกแบบมาเพื่อรองรับเนื้อหาประเภท NSFW, Dark Romance และ Creative Content ที่มีความซับซ้อน โดยเน้นไปที่ความเป็นส่วนตัวสูงสุด (Privacy) และการทำงานร่วมกับ AI (Context-Awareness) โดยไม่มีการ Censorship จาก Server

## 2. Requirement โครงการ (Project Requirements)

### Core Specs:

- Local Autonomy: ทำงานบนเครื่องผู้ใช้ 100% (Electron/Vite/React)

- Privacy First: เข้ารหัสข้อมูลแบบ AES-256 (Local Storage/IndexedDB)

- Context Awareness: ระบบ Relational Database ที่ AI สามารถอ่านและทำความเข้าใจความสัมพันธ์ของตัวละครได้ทันที

- Flexible Lexicon: ระบบสลับชุดคำศัพท์ระหว่าง Poetic (Gold) และ Explicit (Iron)

- Physicality Database: คลังข้อมูลท่วงท่าที่อ้างอิงตามสรีระศาสตร์และผลกระทบ (Aftermath)

## 3. สถาปัตยกรรมระบบ (System Architecture)

- Shell: Electron (เพื่อเข้าถึง File System และความปลอดภัยระดับ OS)

- Build Tool: Vite (เพื่อความเร็วในการ Development และ Hot Reload)

- Frontend: React + Tailwind CSS (UI ที่พรีเมียมและลื่นไหล)

- Data Layer: - CHARACTER_DATABASE: เก็บ Profile ตัวละครแบบ Relational

  - ATLAS_DATABASE: เก็บข้อมูลท่าทางและจุดกระตุ้น (Triggers)

  - KNOWLEDGE_ARCHIVE: เก็บหลักการและทฤษฎีการเขียน

- Integration Path: Export ข้อมูลเป็นรูปแบบ Markdown (.md) เพื่อส่งต่อ Context ให้กับ LLMs (เช่น Claude, GPT, Gemini) ได้อย่างสมบูรณ์แบบ

## 4. แผนการดำเนินงาน (Execution Roadmap)

- Phase 1 (The Shell): Setup Electron Environment และระบบเข้ารหัสไฟล์เบื้องต้น

- Phase 2 (The Vault): พัฒนาระบบ Database สำหรับ Characters และ Atlas ให้รองรับการ CRUD (Create, Read, Update, Delete) เต็มรูปแบบ

- Phase 3 (Intelligent Editor): พัฒนา Editor ให้รองรับ Markdown Rendering และระบบ Detect Character Mention (Live Tracking)

- Phase 4 (The Bridge): สร้างระบบ Export .md ที่รวบรวม Metadata ของทั้งโปรเจกต์ลงในไฟล์เดียวเพื่อให้ AI อ่านง่าย

- Phase 5 (Polish): ปรับจูน UI/UX ให้รองรับ Keyboard Shortcuts และโหมด Incognito ขั้นสูง

Status: Prototype v.9.0 Ready for Sovereign Implementation.