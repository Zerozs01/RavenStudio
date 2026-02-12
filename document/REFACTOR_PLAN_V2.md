# 🔧 Raven Studio - Refactor Plan V2 (Progress Audit)

> วันที่สร้าง: 31 มกราคม 2026  
> อัปเดตล่าสุด: 12 กุมภาพันธ์ 2026  
> สถานะโปรเจค: v11.0.1  
> เป้าหมาย: ปรับปรุง Performance และ Stability โดยไม่เปลี่ยนแปลง Features

---

## 📊 Executive Summary

### สถานะ App.jsx (Progress Tracker)

| Metric | เดิม (v9.9) | เป้าหมาย | ปัจจุบัน (v11.0.1) | สถานะ |
|--------|-------------|-----------|-------------------|-------|
| **Lines of Code** | 7,219 | <500 | **3,938** (45% ลด) | 🟡 กำลังดำเนินการ |
| **useState hooks** | ~50+ | 0 (ใช้ Zustand) | **~16** | 🟡 ยังเหลือ |
| **useEffect hooks** | ~30+ | <5 | **~10** | 🟡 ยังเหลือ |
| **Functions** | ~100+ | <10 (routing only) | **~40+** | 🟡 ยังเหลือ |

### ปัญหาที่แก้ไขแล้ว vs ที่เหลือ

| ปัญหา | ความรุนแรง | สถานะ |
|-------|-----------|-------|
| **App.jsx ขนาดใหญ่มาก** | 🔴 Critical | 🟡 ลดได้ 45% แต่ยังเหลือ 3,938 บรรทัด |
| **State Fragmentation** | 🟠 High | 🟢 แก้ไขส่วนใหญ่แล้ว (Zustand stores 7 ตัว) |
| **Duplicate Logic** | 🟡 Medium | 🟡 ยังมีบ้าง (wrapper functions ใน App.jsx) |
| **Memory Leaks Potential** | 🟠 High | 🟢 แก้ไขส่วนใหญ่แล้ว (useEffect cleanup) |
| **No Error Boundaries** | 🟡 Medium | 🟢 สร้างแล้ว (ErrorBoundary.jsx) |

---

## 🧭 Recent Updates

- 2026-02-12: **Progress Audit** — ตรวจสอบสถานะจริง vs แผน
- 2026-02-04: Auto-save debounce 1s เพื่อรองรับการพิมพ์เร็ว
- 2026-02-04: บังคับ save เมื่อออกจาก Writer, สลับเอกสาร, สลับ scene/chapter
- 2026-02-04: ปุ่ม Save เขียนกลับลง `manuscript` เมื่อมี scene ที่เลือกอยู่
- 2026-02-03: Phase 2 Component Extraction (CharactersPage, PlacesPage, AtlasPage, LibraryPage)
- 2026-02-03: Phase 1 Component Extraction (WriterPage, HomePage, TagsPage, TrashPage)

---

## 🎯 Refactor Goals — สถานะปัจจุบัน

| # | เป้าหมาย | สถานะ | หมายเหตุ |
|---|---------|-------|---------|
| 1 | แยก App.jsx ออกเป็น Modular Components | 🟡 45% | ย้าย Pages ออกหมดแล้ว แต่ business logic ยังอยู่ |
| 2 | ย้าย State ทั้งหมดไปที่ Zustand | 🟡 70% | Stores 7 ตัวใช้งานจริง, useState เหลือ ~16 ตัว |
| 3 | เพิ่ม Code Splitting / Lazy Loading | ❌ 0% | ยังไม่มี React.lazy() หรือ dynamic import |
| 4 | เพิ่ม Error Boundaries | ✅ Done | ErrorBoundary.jsx สร้างแล้ว + import ใน App.jsx |
| 5 | Optimize Re-renders | ❌ 0% | ยังไม่มี React.memo() / useMemo ที่ component level |
| 6 | Cleanup Memory Leaks | 🟢 80% | useEffect มี cleanup แล้วเกือบหมด |

---

## 📁 Current Architecture (ณ 12 ก.พ. 2026)

### ✅ สิ่งที่สร้างแล้ว

```
App.jsx (3,938 lines) — ยังเป็น Hub แต่ลดลงมาก
├── Zustand stores ✅
├── Custom hooks ✅
├── Page routing ✅
├── Business logic (ยังเหลือ) ⚠️
└── Vault I/O functions (ยังเหลือ) ⚠️

stores/ ✅ (7 stores, ใช้งานจริงทั้งหมด)
├── useDocumentStore.js ✅ ใช้ใน App.jsx
├── useVaultStore.js ✅ มีอยู่
├── useUIStore.js ✅ ใช้ใน App.jsx (contextMenu, sidebar, viewMode)
├── useSettingsStore.js ✅ ใช้ใน App.jsx
├── useCharacterStore.js ✅ ใช้ใน App.jsx, WriterPage, CharactersPage, CanvasPage
├── usePlaceStore.js ✅ ใช้ใน App.jsx, WriterPage, PlacesPage, CanvasPage
└── useBinderStore.js ✅ ใช้ใน App.jsx, WriterPage

components/pages/ ✅ (11 pages extracted)
├── HomePage.jsx ✅ (37KB)
├── WriterPage.jsx ✅ (89KB — ใหญ่มาก ⚠️)
├── TagsPage.jsx ✅ (13KB)
├── TrashPage.jsx ✅ (28KB)
├── CharactersPage.jsx ✅ (7KB)
├── PlacesPage.jsx ✅ (5KB)
├── AtlasPage.jsx ✅ (4KB)
├── LibraryPage.jsx ✅ (2KB)
├── CanvasPage.jsx ✅ (58KB — ใหญ่มาก ⚠️)
├── ResearchPage.jsx ✅ (140KB — ใหญ่ที่สุด ⚠️)
└── SettingsPage.jsx ✅ (14KB)

components/writing/ (1 component only)
└── TimelineView.jsx ✅

components/ui/ ✅ (7 components)
├── ErrorBoundary.jsx ✅
├── DeleteConfirmModal.jsx ✅
├── GlobalSearchModal.jsx ✅
├── NavItem.jsx ✅
├── FormatBtn.jsx ✅
├── NewFolderModal.jsx ✅
└── NewTagModal.jsx ✅

hooks/ ✅ (4 hooks)
├── useAutoSave.js ✅ ใช้ใน App.jsx
├── useKeyboardShortcuts.js ✅ มีอยู่ (ยังไม่ใช้ใน App.jsx — ซ้ำกับ inline useEffect)
├── useModifierKeys.js ✅ ใช้ใน App.jsx
└── useResizablePanel.js ✅ ใช้ใน WriterPage (ยังไม่ใช้ใน App.jsx — ซ้ำกับ inline code)
```

### ❌ สิ่งที่ยังไม่ได้สร้าง

```
components/writing/ (ตาม Plan เดิม)
├── BinderSidebar.jsx ❌ (ยังอยู่ใน WriterPage.jsx)
├── WriterToolbar.jsx ❌ (อาจไม่จำเป็น — EditorToolbar.jsx มีอยู่แล้ว)
├── WriterInspector.jsx ❌ (ยังอยู่ใน WriterPage.jsx)
├── CorkboardView.jsx ❌ (ยังอยู่ใน WriterPage.jsx)
└── OutlinerView.jsx ❌ (ยังอยู่ใน WriterPage.jsx)

hooks/ (ตาม Plan เดิม)
├── useDragDrop.js ❌
└── useContextMenu.js ❌
```

---

## 📋 Detailed Task Status

### Phase 1: State Migration ✅ COMPLETED

| Task | สถานะ | หมายเหตุ |
|------|-------|---------|
| 1.1 useCharacterStore | ✅ Done | สร้างแล้ว, ใช้ใน 4 files |
| 1.2 usePlaceStore | ✅ Done | สร้างแล้ว, ใช้ใน 4 files |
| 1.3 useBinderStore | ✅ Done | สร้างแล้ว, ใช้ใน 2 files |
| 1.4 Extend useDocumentStore | ✅ Done | มี currentPath, tagPath, selection, clipboard |

**⚠️ ข้อสังเกต:** แม้จะย้ายเข้า stores แล้ว แต่ App.jsx ยังมี "wrapper functions" อีก ~20 ตัวที่เรียก store actions แล้วส่ง `currentDoc`/`setCurrentDoc` เข้าไป เช่น:
```javascript
const addChapter = async () => addChapterAction(currentDoc, setCurrentDoc);
const addScene = async (chapterIdx) => addSceneAction(currentDoc, chapterIdx, setCurrentDoc);
```
→ **แนวทางปรับปรุง:** ย้าย `currentDoc` เข้าไปใน Store โดยตรง เพื่อไม่ต้องส่ง parameter

---

### Phase 2: Component Extraction ✅ MOSTLY DONE

| Task | สถานะ | หมายเหตุ |
|------|-------|---------|
| 2.1 Extract HomePage | ✅ Done | 37KB — อาจ extract sub-components ได้อีก |
| 2.2 Extract WriterPage | ✅ Done | 89KB ⚠️ ไฟล์ใหญ่มาก ยังต้อง extract ต่อ |
| 2.3 Extract BinderSidebar | ❌ Not Done | ยังรวมอยู่ใน WriterPage |
| 2.4 Extract WriterInspector | ❌ Not Done | ยังรวมอยู่ใน WriterPage |
| 2.5 Extract TagsPage | ✅ Done | 13KB สมบูรณ์ |
| 2.6 Extract CharactersPage | ✅ Done (เพิ่มใหม่) | 7KB |
| 2.7 Extract PlacesPage | ✅ Done (เพิ่มใหม่) | 5KB |
| 2.8 Extract AtlasPage | ✅ Done (เพิ่มใหม่) | 4KB |
| 2.9 Extract LibraryPage | ✅ Done (เพิ่มใหม่) | 2KB |

**⚠️ ปัญหาใหม่ที่ไม่ได้อยู่ในแผนเดิม:**
- `WriterPage.jsx` (89KB) → ใหญ่กว่า App.jsx เดิมบางส่วน ต้อง extract ต่อ
- `ResearchPage.jsx` (140KB) → ไฟล์ใหญ่ที่สุดในโปรเจค ⚠️
- `CanvasPage.jsx` (58KB) → ค่อนข้างใหญ่

---

### Phase 3: Custom Hooks Extraction 🟡 PARTIAL

| Task | สถานะ | หมายเหตุ |
|------|-------|---------|
| 3.1 useAutoSave | ✅ Done | สร้างแล้ว ใช้ใน App.jsx |
| 3.2 useKeyboardShortcuts | 🟡 Created but Not Used | ไฟล์มีอยู่ แต่ App.jsx ยังใช้ inline useEffect แทน |
| 3.3 useResizablePanel | 🟡 Created, Partially Used | ใช้ใน WriterPage แต่ App.jsx ยังมี inline resize logic |
| 3.4 useContextMenu | ❌ Not Created | ยังไม่มี |
| 3.5 useDragDrop | ❌ Not Created | ยังไม่มี |

---

### Phase 4: Performance Optimization ❌ MOSTLY NOT DONE

| Task | สถานะ | หมายเหตุ |
|------|-------|---------|
| 4.1 React.lazy() for Pages | ❌ Not Done | ไม่มี lazy loading ใดๆ |
| 4.2 React.memo() for Heavy Components | ❌ Not Done | ไม่มี memo ใดๆ |
| 4.3 Optimize useCallback/useMemo | ❌ Not Done | มี useCallback อยู่บ้าง แต่ไม่ครอบคลุม |
| 4.4 Add Error Boundaries | ✅ Done | ErrorBoundary.jsx สร้างและ import แล้ว |

---

### Phase 5: Code Quality ❌ NOT STARTED

| Task | สถานะ |
|------|-------|
| 5.1 ลบ Dead Code | ❌ |
| 5.2 Standardize Naming | ❌ |
| 5.3 Add JSDoc Comments | ❌ |

---

## 🗓️ Updated Implementation Plan (Realistic)

### ⚡ Priority 1: Quick Wins (1-2 ชั่วโมง)

สิ่งที่ทำได้เลยโดยแทบไม่มีความเสี่ยง:

- [ ] **4.1 React.lazy() for Pages** — ทุก page ถูก extract แล้ว สามารถ wrap ด้วย `React.lazy()` ได้ทันที
  ```javascript
  const WriterPage = React.lazy(() => import('./components/pages/WriterPage'));
  const ResearchPage = React.lazy(() => import('./components/pages/ResearchPage'));
  // etc.
  ```
- [ ] **3.2 ใช้ useKeyboardShortcuts จริง** — ลบ inline useEffect แล้วใช้ hook ที่สร้างไว้แล้ว
- [ ] **3.3 ใช้ useResizablePanel ใน App.jsx** — ลบ inline resize logic (~50 บรรทัด)

### 🔧 Priority 2: ลด App.jsx อีก (2-3 ชั่วโมง)

- [ ] **ย้าย `currentDoc`/`setCurrentDoc` เข้า Zustand** — ลบ wrapper functions ทั้งหมดได้ ~80 บรรทัด
- [ ] **ย้าย Vault I/O ออกจาก App.jsx** → สร้าง `useVaultIO` hook หรือย้ายเข้า `useVaultStore`
  - `loadVault()`, `loadVaultFast()`, `loadVaultCritical()`, `loadVaultSecondary()`
  - `saveToVault()`, `openDocument()`
  - `runOrphanTagCleanup()`
  - ประมาณ ~300 บรรทัด
- [ ] **ย้าย remaining useState ออกจาก App.jsx**
  - `dbDocuments`, `dbLibrary`, `dbAtlas`, `dbIdeas`, `dbResearch`, `dbCanvases` → `useVaultStore`
  - `dbTags` → `useVaultStore` หรือ `useTagStore` ใหม่
  - `modals` → `useUIStore`
  - ประมาณ ~200 บรรทัด

### 🏗️ Priority 3: Extract WriterPage Sub-Components (3-4 ชั่วโมง)

WriterPage.jsx (89KB) ใหญ่เกินไป ควร extract:

- [ ] **BinderSidebar.jsx** — Manuscript tree + drag/drop (~400 บรรทัด)
- [ ] **WriterInspector.jsx** — Right panel metadata/notes (~300 บรรทัด)
- [ ] **CorkboardView.jsx** — Corkboard layout (~200 บรรทัด)
- [ ] **OutlinerView.jsx** — Outline table (~200 บรรทัด)

### 📦 Priority 4: Extract ResearchPage (ความเสี่ยงสูง)

ResearchPage.jsx (140KB) คือไฟล์ที่ใหญ่ที่สุด:

- [ ] **FilePreviewPane.jsx** — Preview panel logic
- [ ] **ResearchToolbar.jsx** — Search, filter, view toggles
- [ ] **ResearchGrid.jsx** — Grid/List view
- [ ] **ResearchContextMenu.jsx** — Right-click menu

### 🎨 Priority 5: Performance Polish (สุดท้าย)

- [ ] **4.2 React.memo()** — Wrap heavy components (BinderItem, DocumentCard, etc.)
- [ ] **4.3 useMemo/useCallback** — Computed values ที่ re-calculate บ่อย
- [ ] **5.1 ลบ Dead Code** — console.log, commented code
- [ ] **5.3 JSDoc** — Document complex functions

---

## 📊 Realistic Impact Analysis (Updated)

### สถานะปัจจุบัน vs เป้าหมาย

| Metric | เดิม (v9.9) | ปัจจุบัน | เป้าหมาย | Gap |
|--------|-------------|---------|-----------|-----|
| App.jsx Lines | 7,219 | 3,938 | <500 | ยังเหลือ ~3,400 บรรทัด |
| useState in App | ~50 | ~16 | 0 | ยังเหลือ ~16 ตัว |
| Page Components | 3 | 11 | 11 | ✅ ครบ |
| Zustand Stores | 3 | 7 | 7-8 | ✅ เกือบครบ |
| Custom Hooks | 0 | 4 | 5-6 | 🟡 ใกล้ครบ |
| React.lazy() | 0 | 0 | 11 pages | ❌ ยังไม่เริ่ม |
| React.memo() | 0 | 0 | 10+ | ❌ ยังไม่เริ่ม |

### ⚠️ ปัญหาใหม่ที่ไม่ได้อยู่ในแผนเดิม

1. **"God Component" Migration** — WriterPage (89KB) และ ResearchPage (140KB) กลายเป็น "God Component" ใหม่
   - แทนที่จะมี App.jsx 7,219 บรรทัด → ตอนนี้มี 3 ไฟล์ใหญ่ (App 3,938 + Writer 89KB + Research 140KB)
   - ต้องวาง plan extract ต่อเนื่อง

2. **useKeyboardShortcuts ซ้ำซ้อน** — สร้าง hook แล้วแต่ App.jsx ยังใช้ inline useEffect
   - ควรลบ inline code แล้วใช้ hook ที่มีอยู่

3. **Vault I/O ยังผูกกับ App.jsx** — loadVault, saveToVault ยังอยู่ใน component
   - ควรย้ายเข้า store/hook เพื่อให้ทุก component เข้าถึงได้

---

## 🚨 Risk Assessment (Updated)

### ✅ ความเสี่ยงที่จัดการแล้ว
1. ~~Auto-save logic~~ → useAutoSave hook ✅
2. ~~Error Boundary~~ → ErrorBoundary.jsx ✅
3. ~~State management~~ → Zustand stores ✅

### ⚠️ ความเสี่ยงที่ยังเหลือ
1. **WriterPage extraction** — มี intertwined state กับ App.jsx (currentDoc ส่งผ่าน props)
2. **ResearchPage** — ไฟล์ใหญ่ที่สุด มี complex state management ภายใน
3. **React.lazy migration** — ต้อง test ว่า Suspense fallback ไม่กระทบ UX

---

## 📝 Notes for Developer

### สิ่งที่ต้องรักษาไว้
1. **Vault data structure** - ไม่เปลี่ยน schema
2. **IPC communication patterns** - ไม่เปลี่ยน API
3. **CSS classes** - รักษา styling ทั้งหมด
4. **Keyboard shortcuts** - ทุก shortcut ต้องยังทำงาน
5. **Auto-save behavior** - debounce 1s, force save on switch

### สิ่งที่ควรทำเป็นลำดับถัดไป (Action Items)
1. ✅ ~~State Migration (Phase 1)~~
2. ✅ ~~Page Extraction (Phase 2 - core pages)~~
3. 🔴 **React.lazy() สำหรับทุก Page** — Quick win, ไม่มีความเสี่ยง
4. 🔴 **ย้าย currentDoc เข้า Store** — ลด wrapper functions
5. 🟡 **Extract WriterPage sub-components** — BinderSidebar, Inspector
6. 🟡 **ย้าย Vault I/O ออกจาก App.jsx** — สร้าง useVaultIO hook

---

## 🔗 Related Files

- Current Report: [REFACTOR_REPORT_v1.md](./REFACTOR_REPORT_v1.md)
- Roadmap: [ROADMAP_V10.md](./ROADMAP_V10.md)
- Changelog: [CHANGELOG.md](./CHANGELOG.md)
- Stores: `src/stores/`
- Components: `src/components/`
- Hooks: `src/hooks/`

---

*สร้างโดย: GitHub Copilot - 31 มกราคม 2026*  
*อัปเดตโดย: Antigravity AI - 12 กุมภาพันธ์ 2026*
