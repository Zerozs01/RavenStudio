# 🚀 RavenStudio v10 → v11 - Performance & Stability Roadmap

> Implementation Plan สำหรับการอัปเกรด RavenStudio ให้รองรับ 100+ Scenes อย่างลื่นไหล

---

## ✅ Phase 10.1: Quick Win Optimizations (COMPLETED)

### Completed Tasks:

| Task | Status | Description |
|------|--------|-------------|
| Fire-and-Forget Pattern | ✅ | Parallel Promise.all, UI แสดงเร็วขึ้น |
| Metadata Cache (vault.cjs) | ✅ | Smart TTL cache, invalidation on save/delete |
| Protocol Caching | ✅ | In-memory cache for images (50MB, 10min TTL) |
| SQLite Foundation | ✅ | better-sqlite3 + WAL Mode + FTS5 |
| Debounced Auto-Save | ✅ | 2-second debounce + Snapshot ทุก 10 นาที |
| Storage Adapter | ✅ | `storageAdapter.js` auto-switch SQLite/JSON |
| Global Search UI | ✅ | `GlobalSearchModal` + Ctrl+K shortcut + FTS5 |

### Key Changes (v10.1 → v11.0):
- `App.jsx`: `loadVaultFast()` แทน `loadVault()` - Fire-and-Forget pattern
- `App.jsx`: `autoSaveTimerRef` with 2s debounce + snapshot every 10 min
- `App.jsx`: `Ctrl+K` opens Global Search modal
- `vault.cjs`: `cacheTimestamps`, `CACHE_TTL`, `invalidateCache()` helpers
- `protocolHandler.cjs`: Image caching (2MB limit, LRU eviction)
- `database.cjs`: NEW - SQLite service with prepared statements
- `src/utils/database.js`: NEW - Frontend API for SQLite
- `src/utils/storageAdapter.js`: NEW - Auto-switch between SQLite/JSON
- `src/components/ui/GlobalSearchModal.jsx`: NEW - Full-text search UI
 - `database.cjs`: FTS5 expanded to Characters/Places + schema upgrade to 1.1.1
 - `storageAdapter.js`: Research search fallback (JSON tree scan)
 - `App.jsx`: Global search opens Character/Place modals + opens research file path

---

## ✅ Phase 1: Critical Stability (COMPLETED)

### 1.1 Debounced Auto-Save
**เป้าหมาย:** บันทึกอัตโนมัติทุก 2 วินาทีหลังหยุดพิมพ์ (ไม่ใช่เมื่อสลับ Tab เท่านั้น)

**ไฟล์ที่แก้:**
- `src/App.jsx` - เพิ่ม useEffect + debounce logic

**โค้ดตัวอย่าง:**
```javascript
// เพิ่ม debounce timer
const saveTimerRef = useRef(null);

useEffect(() => {
  if (!selectedScene || !currentDoc) return;
  
  // Clear previous timer
  if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
  
  // Set new timer (2 seconds after stop typing)
  saveTimerRef.current = setTimeout(async () => {
    await saveSceneContent();
    setHasUnsavedChanges(false);
    console.log('Auto-saved at', new Date().toLocaleTimeString());
  }, 2000);
  
  return () => {
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
  };
}, [content]);
```

**ผลลัพธ์:** ข้อมูลไม่หายแม้ไฟดับหรือแอปค้าง ✅

---

### 1.2 Metadata-Only Vault Listing
**เป้าหมาย:** โหลด Home/Sidebar โดยไม่ต้อง decrypt เนื้อหาทั้งหมด

**ไฟล์ที่แก้:**
- `electron/services/vault.cjs` - แยก metadata จาก content

**แนวทาง:**
1. เปลี่ยนโครงสร้างการเก็บข้อมูล:
   ```
   vault/documents/
   ├── doc_001.meta.json   ← ข้อมูลเบา (title, updatedAt, icon, tags)
   └── doc_001.content.enc ← เนื้อหาเข้ารหัส (โหลดเมื่อเปิด)
   ```

2. หรือ **วิธีง่ายกว่า** - เก็บ metadata ใน memory cache:
   ```javascript
   // vault.cjs
   let metadataCache = {};
   
   function listItems(category) {
     // Return cached metadata (ไม่ decrypt content)
     return Object.values(metadataCache[category] || {});
   }
   
   function getItem(category, id) {
     // Decrypt full content only when needed
     return decryptFile(path.join(vaultPath, category, id));
   }
   ```

**ผลลัพธ์:** Home page โหลดจาก 3s → 0.3s (เมื่อมี 100+ docs) ✅

---

## 🎯 Phase 2: Performance Optimization

### 2.1 Zustand State Management
**เป้าหมาย:** แยก State ออกจาก App.jsx ป้องกัน Re-render ทั้งแอป

**ไฟล์ใหม่:**
```
src/stores/
├── useDocumentStore.js   ← เอกสารและ Manuscript
├── useUIStore.js         ← UI state (tabs, modals, sidebar)
├── useVaultStore.js      ← ข้อมูลจาก Vault (docs, tags, ideas)
└── useWriterStore.js     ← Editor state (content, selection)
```

**ติดตั้ง:**
```bash
npm install zustand
```

**ตัวอย่าง Store:**
```javascript
// src/stores/useDocumentStore.js
import { create } from 'zustand';

export const useDocumentStore = create((set, get) => ({
  currentDoc: null,
  manuscript: [],
  selectedScene: null,
  selectedChapter: null,
  
  setCurrentDoc: (doc) => set({ 
    currentDoc: doc, 
    manuscript: doc?.manuscript || [] 
  }),
  
  selectScene: (chapterIdx, sceneIdx) => set({
    selectedScene: { chapterIdx, sceneIdx },
    selectedChapter: null
  }),
  
  updateSceneContent: (content) => {
    const { manuscript, selectedScene } = get();
    if (!selectedScene) return;
    
    const newManuscript = [...manuscript];
    newManuscript[selectedScene.chapterIdx].scenes[selectedScene.sceneIdx].content = content;
    set({ manuscript: newManuscript });
  }
}));
```

**Migration Strategy:**
1. สร้าง stores ทีละตัว
2. แทนที่ useState ใน App.jsx ทีละกลุ่ม
3. Test ว่า feature ยังทำงานปกติ

**ผลลัพธ์:** พิมพ์ใน Editor ไม่ทำให้ Sidebar re-render ✅

---

## 🎯 Phase 3: Recovery Features

### 3.1 Local Version History
**เป้าหมาย:** Time Machine สำหรับกู้คืนเนื้อหาที่ลบ/แก้ไขผิด

**โครงสร้าง:**
```
vault/
├── documents/
├── versions/
│   └── doc_001/
│       ├── 2024-12-27_00-30-00.snapshot
│       ├── 2024-12-27_01-00-00.snapshot
│       └── 2024-12-27_01-30-00.snapshot
```

**Logic:**
```javascript
// เก็บ snapshot ทุก 30 นาที หรือก่อน major save
async function createSnapshot(docId, content) {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const snapshotPath = path.join(vaultPath, 'versions', docId, `${timestamp}.snapshot`);
  await fs.promises.writeFile(snapshotPath, encrypt(JSON.stringify(content)));
  
  // Keep only last 20 snapshots
  await pruneOldSnapshots(docId, 20);
}
```

**UI:**
- เพิ่มปุ่ม "Version History" ใน Inspector
- แสดง Timeline ของ snapshots
- Preview และ Restore ได้

**ผลลัพธ์:** กู้คืนเนื้อหาจากจุดใดก็ได้ใน 30 วันที่ผ่านมา ✅

---

## 🎯 Phase 4: Architecture Cleanup

### 4.1 Component Splitting
**เป้าหมาย:** แยก App.jsx (4700+ บรรทัด) เป็น Components ย่อย

**โครงสร้างใหม่:**
```
src/
├── App.jsx                    ← Router + Top-level layout
├── components/
│   ├── layout/
│   │   ├── Sidebar.jsx        ← Navigation sidebar
│   │   ├── Header.jsx         ← Top header bar
│   │   └── Inspector.jsx      ← Right panel
│   ├── pages/
│   │   ├── HomePage.jsx
│   │   ├── WriterPage.jsx
│   │   ├── TagsPage.jsx
│   │   ├── TrashPage.jsx
│   │   └── SettingsPage.jsx
│   ├── writer/
│   │   ├── Binder.jsx         ← Left tree view
│   │   ├── EditorPane.jsx     ← Center content
│   │   ├── Corkboard.jsx
│   │   └── Outliner.jsx
│   └── modals/
│       ├── DeleteConfirm.jsx
│       ├── ExportModal.jsx
│       └── NewDocModal.jsx
├── stores/                    ← Zustand stores
├── hooks/                     ← Custom hooks
│   ├── useAutoSave.js
│   ├── useVault.js
│   └── useKeyboardShortcuts.js
└── utils/                     ← Helper functions
    ├── encryption.js
    └── formatting.js
```

---

## 📅 Timeline แนะนำ

| Phase | Duration | Deliverable |
|-------|----------|-------------|
| **Phase 1** | 1-2 วัน | Auto-save + Metadata caching |
| **Phase 2** | 3-5 วัน | Zustand migration complete |
| **Phase 3** | 2-3 วัน | Version history working |
| **Phase 4** | 5-7 วัน | Full component refactor |

**Total: ~2-3 สัปดาห์** สำหรับ v10.0.0

---

## ✅ Checklist ก่อนเริ่ม Phase 1

- [ ] Commit และ push โค้ดปัจจุบันทั้งหมด (v9.1.0 stable)
- [ ] สร้าง branch ใหม่: `git checkout -b feature/v10-performance`
- [ ] Backup vault data
- [ ] ทดสอบว่า dev server รันได้ปกติ

---

*Document Version: 1.0*
*Last Updated: 2024-12-27*
*Target Version: RavenStudio v10.0.0*
