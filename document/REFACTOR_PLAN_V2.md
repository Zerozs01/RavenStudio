# 🔧 Raven Studio - Refactor Plan V2

> วันที่สร้าง: 31 มกราคม 2026  
> สถานะโปรเจค: v9.9.0  
> เป้าหมาย: ปรับปรุง Performance และ Stability โดยไม่เปลี่ยนแปลง Features

---

## 📊 Executive Summary

### ปัญหาหลักที่พบ

| ปัญหา | ความรุนแรง | ผลกระทบ |
|-------|-----------|---------|
| **App.jsx ขนาดใหญ่มาก (7,219 บรรทัด)** | 🔴 Critical | Re-render ไม่จำเป็น, Load time ช้า, Maintain ยาก |
| **State Fragmentation** | 🟠 High | มี Zustand stores แต่ยังมี useState หลายตัวใน App.jsx |
| **Duplicate Logic** | 🟡 Medium | Functions ซ้ำซ้อนระหว่าง App.jsx กับ Stores |
| **Memory Leaks Potential** | 🟠 High | Event listeners หลายตัวไม่มี cleanup ที่สมบูรณ์ |
| **No Error Boundaries** | 🟡 Medium | ถ้า component ตัวใดตัวหนึ่ง crash แอปทั้งหมด crash |

---

## 🧭 Recent Updates

- 2026-02-04: Auto-save debounce 1s เพื่อรองรับการพิมพ์เร็ว
- 2026-02-04: บังคับ save เมื่อออกจาก Writer, สลับเอกสาร, และสลับ scene/chapter
- 2026-02-04: ปุ่ม Save เขียนกลับลง `manuscript` เมื่อมี scene ที่เลือกอยู่

---

## 🎯 Refactor Goals

1. **แยก App.jsx ออกเป็น Modular Components** - ลดขนาดจาก 7,219 → <500 บรรทัด
2. **ย้าย State ทั้งหมดไปที่ Zustand Stores** - Single Source of Truth
3. **เพิ่ม Code Splitting / Lazy Loading** - เร่งความเร็วในการเปิดแอป
4. **เพิ่ม Error Boundaries** - ป้องกัน Crash ทั้งแอป
5. **Optimize Re-renders** - ใช้ `useMemo`, `useCallback`, `React.memo`
6. **Cleanup Memory Leaks** - ตรวจสอบ Event listeners และ useEffect

---

## 📁 Current Architecture vs Target Architecture

### ปัจจุบัน (Monolithic)
```
App.jsx (7,219 lines)
├── 50+ useState hooks
├── 30+ useEffect hooks  
├── 100+ functions
├── Inline JSX สำหรับทุก Tab
└── Business logic ผสมกับ UI
```

### เป้าหมาย (Modular)
```
App.jsx (~300 lines)
├── Layout Shell เท่านั้น
├── Route/Tab switching
└── Top-level providers

stores/
├── useDocumentStore.js ✅ มีอยู่แล้ว (ต้อง extend)
├── useVaultStore.js ✅ มีอยู่แล้ว (ต้อง extend)
├── useUIStore.js ✅ มีอยู่แล้ว (ต้อง extend)
├── useSettingsStore.js ✅ มีอยู่แล้ว
├── useCharacterStore.js 🆕 ใหม่
├── usePlaceStore.js 🆕 ใหม่
└── useBinderStore.js 🆕 ใหม่

components/pages/
├── HomePage.jsx (extract from App.jsx)
├── WriterPage.jsx 🆕 (extract from App.jsx)
├── TagsPage.jsx (extract from App.jsx)
├── TrashPage.jsx (extract from App.jsx)
├── CharactersPage.jsx 🆕 (extract from App.jsx)
├── PlacesPage.jsx 🆕 (extract from App.jsx)
├── AtlasPage.jsx 🆕 (extract from App.jsx)
├── LibraryPage.jsx 🆕 (extract from App.jsx)
├── CanvasPage.jsx ✅ มีอยู่แล้ว
├── ResearchPage.jsx ✅ มีอยู่แล้ว
└── SettingsPage.jsx ✅ มีอยู่แล้ว

components/writing/
├── BinderSidebar.jsx 🆕
├── WriterToolbar.jsx 🆕
├── WriterInspector.jsx 🆕
├── CorkboardView.jsx 🆕
├── OutlinerView.jsx 🆕
└── TimelineView.jsx ✅ มีอยู่แล้ว

hooks/ 🆕
├── useAutoSave.js
├── useKeyboardShortcuts.js
├── useDragDrop.js
├── useContextMenu.js
└── useResizablePanel.js
```

---

## 📋 Detailed Refactor Tasks

### Phase 1: State Migration (ความเสี่ยงต่ำ)
**เวลาประมาณ: 2-3 ชั่วโมง**

#### 1.1 ย้าย Character State → useCharacterStore
```javascript
// สร้างไฟล์ใหม่: src/stores/useCharacterStore.js
// ย้ายจาก App.jsx:
// - dbCharacters, setDbCharacters
// - editingProjectChar, setEditingProjectChar
// - deleteCharConfirm, setDeleteCharConfirm
// - showImportCharModal, setShowImportCharModal
// - Functions: addProjectCharacter, editProjectCharacter, deleteProjectCharacter, etc.
```

#### 1.2 ย้าย Place State → usePlaceStore
```javascript
// สร้างไฟล์ใหม่: src/stores/usePlaceStore.js
// ย้ายจาก App.jsx:
// - quickViewPlace, setQuickViewPlace
// - deleteProjectPlaceConfirm, setDeleteProjectPlaceConfirm
// - showImportPlaceModal, setShowImportPlaceModal
// - Functions: importGlobalPlace, removePlaceFromProject, exportPlaceToGlobal, etc.
```

#### 1.3 ย้าย Binder State → useBinderStore
```javascript
// สร้างไฟล์ใหม่: src/stores/useBinderStore.js
// ย้ายจาก App.jsx:
// - selectedScene, selectedChapter
// - isRenamingBinder, renameValue
// - expandedChapters, viewExpandedChapters
// - deleteConfirm
// - Functions: selectScene, selectChapter, addChapter, addScene, etc.
```

#### 1.4 Extend useDocumentStore
```javascript
// เพิ่มไปที่ useDocumentStore:
// - currentPath, tagPath (ย้ายจาก App.jsx)
// - selection, clipboard (ย้ายจาก App.jsx)
// - Project-specific trash functions
```

---

### Phase 2: Component Extraction (ความเสี่ยงกลาง)
**เวลาประมาณ: 4-6 ชั่วโมง**

#### 2.1 Extract HomePage (Priority: High)
```
ขนาดโค้ดประมาณ: ~600 บรรทัด
Features:
- Banner Area
- Breadcrumbs
- Document Grid (Grid/Corkboard/List views)
- Context menu handlers
- Drag & drop
```

#### 2.2 Extract WriterPage (Priority: Critical)
```
ขนาดโค้ดประมาณ: ~1,500 บรรทัด
Features:
- Binder Sidebar
- View mode switching (Document/Corkboard/Outliner/Timeline)
- TiptapEditor integration
- Right Sidebar (Inspector)
- Character/Place management sidebar
```

#### 2.3 Extract BinderSidebar (Priority: High)
```
ขนาดโค้ดประมาณ: ~400 บรรทัด
Features:
- Manuscript tree
- Characters section
- Places section
- Trash section
- Drag & drop reordering
```

#### 2.4 Extract WriterInspector (Priority: Medium)
```
ขนาดโค้ดประมาณ: ~300 บรรทัด
Features:
- Scene metadata
- Notes panel
- Vocab toolkit
- Atlas poses
```

#### 2.5 Extract TagsPage (Priority: Medium)
```
Features อยู่ใน App.jsx แล้วบางส่วน
ต้องแยกออกมาให้สมบูรณ์
```

---

### Phase 3: Custom Hooks Extraction (ความเสี่ยงต่ำ)
**เวลาประมาณ: 2-3 ชั่วโมง**

#### 3.1 useAutoSave Hook
```javascript
// Extract จาก App.jsx useEffect ที่จัดการ auto-save
// รวม:
// - autoSaveTimerRef
// - lastSavedContentRef
// - SNAPSHOT_INTERVAL
// - hasUnsavedChanges logic
```

#### 3.2 useKeyboardShortcuts Hook
```javascript
// Extract keyboard event listeners ทั้งหมด:
// - Ctrl+S (Save)
// - Delete (Delete selected)
// - F2 (Rename)
// - Ctrl+A (Select all)
// - Ctrl+X/V (Cut/Paste)
```

#### 3.3 useResizablePanel Hook
```javascript
// Extract resize logic ที่ซ้ำกัน:
// - notesPanelHeight logic
// - rightSidebarWidth logic
// - Mouse event handlers
```

#### 3.4 useContextMenu Hook
```javascript
// Extract context menu logic:
// - showContextMenu / hideContextMenu
// - binderContextMenu handlers
// - Icon submenu logic
```

---

### Phase 4: Performance Optimization (ความเสี่ยงต่ำ)
**เวลาประมาณ: 2-3 ชั่วโมง**

#### 4.1 Add React.lazy() for Pages
```javascript
// App.jsx
const HomePage = React.lazy(() => import('./components/pages/HomePage'));
const WriterPage = React.lazy(() => import('./components/pages/WriterPage'));
const CanvasPage = React.lazy(() => import('./components/pages/CanvasPage'));
// etc.
```

#### 4.2 Add React.memo() for Heavy Components
```javascript
// Wrap components ที่ re-render บ่อย:
// - Document cards
// - Binder items
// - Tag cards
```

#### 4.3 Optimize useCallback/useMemo
```javascript
// ใส่ useCallback สำหรับ:
// - Event handlers ที่ pass ลง children
// - Functions ที่ใช้ใน dependency arrays

// ใส่ useMemo สำหรับ:
// - Computed values (getVisibleDocs, getManuscript)
// - Filtered/sorted arrays
```

#### 4.4 Add Error Boundaries
```javascript
// สร้าง ErrorBoundary component
// Wrap แต่ละ Page เพื่อป้องกัน full app crash
```

---

### Phase 5: Code Quality (ความเสี่ยงต่ำ)
**เวลาประมาณ: 1-2 ชั่วโมง**

#### 5.1 ลบ Dead Code
- ลบ functions ที่ไม่ได้ใช้
- ลบ commented code เก่า
- ลบ console.log ที่ไม่จำเป็น

#### 5.2 Standardize Naming
- Consistent naming convention
- Consistent file structure

#### 5.3 Add JSDoc Comments
- Document complex functions
- Document store actions

---

## 🚨 Risk Assessment

### High Risk Areas (ต้องระวังมาก)
1. **WriterPage extraction** - มี state ผูกกันหลายตัว
2. **Binder drag & drop** - มี DOM manipulation ที่ซับซ้อน
3. **Auto-save logic** - ต้องไม่ทำให้ data loss

### Mitigation Strategies
1. **Incremental Migration** - ทำทีละ component/store
2. **Keep Old Code** - ไม่ลบจนกว่าจะ test เสร็จ
3. **Feature Flags** - สลับระหว่าง old/new code ได้
4. **Comprehensive Testing** - ทดสอบทุก feature หลัง refactor

---

## 📊 Impact Analysis

### Performance Improvements Expected
| Metric | ก่อน | หลัง (คาดการณ์) |
|--------|-----|----------------|
| Initial Bundle Size | ~2MB | ~1.2MB (-40%) |
| Time to Interactive | ~3s | ~1.5s (-50%) |
| Re-render Count (tab switch) | ~50 | ~5 (-90%) |
| Memory Usage | ~150MB | ~100MB (-33%) |

### Maintenance Benefits
- Code readability: ⬆️ 80%
- Bug fix speed: ⬆️ 60%
- New feature development: ⬆️ 50%
- Test coverage possibility: ⬆️ 90%

---

## 🗓️ Implementation Timeline

### Week 1: Foundation
- [ ] Phase 1: State Migration (1.1 - 1.4)
- [ ] Phase 3.1: useAutoSave Hook
- [ ] Phase 3.2: useKeyboardShortcuts Hook

### Week 2: Component Extraction
- [ ] Phase 2.1: Extract HomePage
- [ ] Phase 2.5: Complete TagsPage extraction
- [ ] Phase 4.4: Add Error Boundaries

### Week 3: Writer Module
- [ ] Phase 2.2: Extract WriterPage
- [ ] Phase 2.3: Extract BinderSidebar
- [ ] Phase 2.4: Extract WriterInspector

### Week 4: Polish & Optimize
- [ ] Phase 3.3: useResizablePanel Hook
- [ ] Phase 3.4: useContextMenu Hook
- [ ] Phase 4.1-4.3: Lazy loading & memoization
- [ ] Phase 5: Code Quality

---

## ✅ Pre-Refactor Checklist

- [ ] Backup current working version
- [ ] Create new git branch: `refactor/modular-architecture`
- [ ] Document all current features
- [ ] Write down all keyboard shortcuts
- [ ] Note all edge cases in current implementation
- [ ] Set up testing environment

---

## 📝 Notes for Developer

### สิ่งที่ต้องรักษาไว้
1. **Vault data structure** - ไม่เปลี่ยน schema
2. **IPC communication patterns** - ไม่เปลี่ยน API
3. **CSS classes** - รักษา styling ทั้งหมด
4. **Keyboard shortcuts** - ทุก shortcut ต้องยังทำงาน
5. **Auto-save behavior** - snapshot interval เดิม

### สิ่งที่สามารถปรับปรุงได้
1. State management patterns
2. Component structure
3. Code organization
4. Performance optimizations
5. Error handling

---

## 🔗 Related Files

- Current Report: [REFACTOR_REPORT_v1.md](./REFACTOR_REPORT_v1.md)
- Stores: [src/stores/](./src/stores/)
- Components: [src/components/](./src/components/)

---

*สร้างโดย: GitHub Copilot - 31 มกราคม 2026*
