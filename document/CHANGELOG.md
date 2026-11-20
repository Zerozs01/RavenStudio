<!-- @format -->

# 📜 Changelog - RavenStudio

All notable changes to this project will be documented in this file.

---

## [2026-10-19] - Tauri SQLite & Preflight Hardening, Manuscript Restoration

### 🛡️ Security & Data Integrity
- Restored complete 22,504-character manuscript for `zombz` (`doc_1768453312792`) with full formatting (2 chapters, 5 scenes, green `blockquote.quote-block` callout boxes, 8-character MBTI table, and toggle items) across SQLite, encrypted `.raven`, encrypted `.json`, and `.metadata_cache.json`.
- Executed `PRAGMA wal_checkpoint(TRUNCATE)` to guarantee clean synchronization between WAL log and persistent SQLite storage.
- Documented in-memory Auto-Save lifecycle race conditions and established strict guidelines against out-of-band persistent storage patching while documents are active in client memory.

### ✨ Added
- Added directory-based entity traversal (`places/<id>/data.json`) to Rust `VaultService` in `src-tauri/src/vault/mod.rs` (`load_item`, `delete_item`, and `list_items`), matching legacy Electron directory structures.
- Added `place_1766682232316` (THAILAND) to SQLite `places` table, achieving 100% Preflight parity across all 8 categories (`documents`, `characters`, `atlas`, `places`, `archive`, `ideas`, `tags`, `canvases`).
- Added Rust Tauri IPC handlers for `db:preflight` and `db:migrate` with active-record scope and soft-delete filtering.
- Created canonical engineering post-mortem: `document/POSTMORTEM_2026-10-19_SQLITE_AUTOSAVE_AND_PREFLIGHT.md`.

### 🏗️ Refactored
- Updated `storageAdapter.js` to seamlessly bridge between Electron `window.electronAPI` and Tauri `window.__TAURI__.core.invoke`.
- Synchronized SQLite `documents` and `places` schemas across both Node.js (`better-sqlite3`) and Rust (`rusqlite`) engines.
- Validated test suite: 48/48 Vitest test files passing (239/239 tests) and Cargo unit tests passing (2/2 tests).

## [2026-03-22] - Phase 4 Rescope Kickoff

### 🛡️ Security & Performance Hardening

- Hardened `exportDossier.js` with O(1) memory metadata extraction (`indexOf('\n')` + `slice`) replacing expensive multi-megabyte `.split('\n')` memory bursts.
- Added Buffer Chunks pattern (`chunks.push(...)` + `.join('')`) across all dossier generators to eliminate GC string concatenation overhead.
- Fixed character dossier field dropping for numeric values (e.g. `age`, `libido`) by accepting all valid non-null primitive representations.
- Added type-safe guards for `place.props` handling (supporting array, string, and null) to prevent runtime `TypeError`.
- Fixed alchemy intensity bug where `0` intensity was erroneously overridden by default `3` due to falsy evaluation (`??` nullish check).
- Added contextual truncation notices for Canvas graphs when nodes exceed 120 or edges exceed 180.
- Sanitized multiline notes in scene metrics to prevent Markdown blockquote formatting leakage.
- Added explicit `.js` extension to `sceneMetadata.js` import for native Node.js ESM compatibility.

### ✨ Added

- Timeline single-click now inspects a scene in place while keeping timeline view open, and double-click remains the explicit open-in-editor action.
- Timeline cards now show a compact scene-metrics snapshot when selected.
- Dossier export now includes inline scene metrics and symbols for both single-scene and full-manuscript markdown output.
- Timeline view now has a collapsible metrics ribbon that plots scene-metric flow by manuscript order and lets you inspect scenes directly from the chart.
- Outliner rows now show compact scene-metrics scans so scene pulse can be reviewed without leaving outline mode.
- Corkboard chapters now render a chapter-local metrics pulse ribbon plus compact card-level scene metrics, giving chapter review a different role from the global timeline graph.
- Outliner scene rows were simplified again so metrics stay chapter-level only there, while corkboard metrics were redesigned into progress rails and one-line histogram ribbons to reduce visual noise.
- Outliner and corkboard metrics UI were re-polished again to restore clearer information hierarchy: outliner now keeps pulse only in a dedicated chapter column, while corkboard folds chapter pulse into the chapter header and keeps scene cards on a simpler rail-based layout.
- Atlas Manager now includes a writer-native `6-layer world builder` surface so The Trap, dilemma, constraint loop, and all six pressure layers can live beside the pose library.
- Atlas add/edit flow now supports dedicated world-template records without polluting pose categories inside the writer inspector.
- The writer editor now includes a `Somatic Cue Prompt` pass that underlines direct tell-emotion wording and offers vocabulary-backed body-response suggestions inline.
- Knowledge Archive now includes a `Somatic Cue Bank` for custom suggestion phrases that are prioritized ahead of the default vocabulary-backed somatic prompt pool.
- Symbolic beat tracking now syncs a document-level `symbolId` registry so motifs can keep durable cross-scene references even when scene-local labels move around.
- Symbolic Bombs now show cross-manuscript analytics in the writer inspector, including unresolved payoff warnings, stage counts, and latest scene trail per motif.

### 🏗️ Refactored

- `Phase 4` in `REFACTOR_PLAN_V2.md` was rescoped around scene-metrics activation first, then canvas/autosave follow-up.
- Added shared metric presentation helpers in `src/utils/sceneMetadata.js` so export and timeline surfaces read the same scene-metrics source of truth.
- Scene selection no longer forces `document` view automatically; view changes now happen only from explicit open-in-editor actions.
- Writer autosave scene-content document assembly now uses immutable helper paths instead of mutating nested manuscript references during save.
- Canvas persistence now builds save payloads through shared helpers and deduplicates overlapping manual/autosave/flush saves to reduce redundant write pressure.

## [2026-03-21] - Pre-Feature Hardening

### ✅ Fixed

- Global character delete now also cleans imported project copies instead of only soft-deleting the global record.
- Global place delete now also cleans imported project copies instead of leaving stale project-local references behind.
- Project character delete now clears matching `chapter.characters` ids and removes orphaned relationship timeline entries.

### 🏗️ Refactored

- Added `src/utils/projectEntityCleanup.js` as a shared cleanup path for project/global entity deletion flows.
- Extended `src/hooks/vault-io/useVaultGlobalDeleteCleanup.js` to apply the same imported-entity cleanup logic as the store-level delete flows.
- Added `src/utils/currentDocMutations.js` to consolidate `currentDoc` patch/save flows across Binder, document, character, place, and canvas-side entity mutations.
- Added `src/utils/sceneMetadata.js` so scene metrics and symbol fields are normalized from one place before feature work lands.

### ✨ Added

- Writer Inspector now stores additive scene metrics (`tension`, `infoPressure`, `timePressure`, `physicalPressure`, `emotionBeat`) plus lightweight `symbols` tracking per scene.
- Character profiles now include `need`, `coreLie`, and `coreTruth`, and those fields are included in dossier exports.

### 🧹 Docs

- Refreshed `document/REFACTOR_PLAN_V2.md` to reflect the actual pre-feature priorities from the current codebase.
- Moved historical refactor/roadmap/prototype files into `document/archive/` to keep `document/` focused on active docs.

---

## [Unreleased] - 2026-02-21 (Phase A + B1 + C2 + D1: Refactoring Sprint)

### ✅ Fixed

- **[Data Integrity]** `_buildSaveParams` in `database.cjs` now accepts both `createdAt` (camelCase) and `created_at` (snake_case) for **all categories** (characters, atlas, places, archive, ideas, canvases). Previously only snake_case was accepted, causing timestamp loss during JSON→SQLite migration.
- **[Data Integrity]** `_parseJsonFields` now outputs `createdAt`/`updatedAt` camelCase aliases for **all categories** generically. Previously only documents and tags received these aliases.
- Removed duplicate timestamp alias logic from documents-specific block (now handled generically).
- **[Dead Code]** Removed duplicate `return` statement in `vault.cjs` `loadData()`.

### 🏗️ Refactored (Phase B1: main.cjs Decomposition)

- **`electron/main.cjs`** reduced from **1,168 → ~160 lines** (86% reduction).
- Extracted 5 focused IPC handler modules:
  - `electron/ipc/vaultHandlers.cjs` — vault CRUD, trash, versions, import, links (~200 lines)
  - `electron/ipc/sqliteHandlers.cjs` — SQLite init/CRUD/search/preflight/migrate (~400 lines)
  - `electron/ipc/dialogHandlers.cjs` — native dialog wrappers (~100 lines)
  - `electron/ipc/exportHandlers.cjs` — file/folder export + tag embed + timestamps (~240 lines)
  - `electron/ipc/systemHandlers.cjs` — content protection, window focus, flush (~100 lines)
- `main.cjs` now purely orchestrates: protocol registration, window creation, module registration, app lifecycle.

### 🏗️ Refactored (Phase C2: TimelineView Decomposition)

- **`TimelineView.jsx`** reduced from **595 → ~260 lines** (56% reduction).
- Extracted 4 sub-components to `writing/timeline/`:
  - `timelineConstants.js`, `TimelineCard.jsx`, `LaneEditorModal.jsx`, `TimelineLane.jsx`

### 🏗️ Refactored (Phase D1: SettingsPage Decomposition)

- **`SettingsPage.jsx`** reduced from **754 → ~115 lines** (85% reduction).
- Extracted 2 components to `pages/settings/`:
  - `StorageEngineSection.jsx` — Full SQLite management UI (~380 lines)
  - `SettingsToggle.jsx` — Reusable toggle switch component (~65 lines)

### 🏗️ Refactored (Phase D5: TiptapEditor Decomposition)

- **`TiptapEditor.jsx`** reduced from **539 → ~135 lines** (75% reduction).
- Extracted 2 modules to `components/editor/`:
  - `TiptapEditor.css` — ProseMirror styles (~280 lines, was inline `<style>`)
  - `useTiptapConfig.js` — Extension config + slash command suggestion (~145 lines)

### 🏗️ Refactored (Phase D4: ResearchBrowserModal Decomposition)

- **`ResearchBrowserModal.jsx`** reduced from **410 → ~225 lines** (45% reduction).
- Extracted 2 modules to `components/research-browser/`:
  - `researchBrowserUtils.js` — file checks, navigation, search (~115 lines)
  - `ResearchBrowserGrid.jsx` — folder/image/link grid (~150 lines)

### 🏗️ Refactored (Phase D2+D3: Profile Modal Decomposition)

- **`CharacterProfileModal.jsx`** reduced from **331 → ~215 lines** (35% reduction).
- **`PlaceProfileModal.jsx`** reduced from **293 → ~215 lines** (27% reduction).
- Created 3 shared components in `components/profile/`:
  - `useImageUpload.js` — reusable upload hook with validation (~60 lines)
  - `ImageUploadArea.jsx` — upload drop zone UI (~75 lines)
  - `ProfileTabHeader.jsx` — data-driven tab header (~45 lines)

### 🗑️ Refactored (Phase D6: Trash Page Decomposition)

- **`TrashPage.jsx`** reduced from **447 → ~230 lines** (49% reduction).
- Extracted to `components/pages/trash/`:
  - `TrashItemSection.jsx` — reusable Ideas/Tags section (~70 lines).
  - `restoreDocument.js` — complex document smart-restore logic (~120 lines).

### 🏷️ Refactored (Phase D7: Tags Page Decomposition)

- **`TagsPage.jsx`** reduced from **384 → ~220 lines** (43% reduction).
- Extracted to `components/pages/tags/`:
  - `TagCard.jsx` — handles DnD, Context Menu, and rendering single tag (~110 lines).

### 🧹 Cleaned Up (Phase E: App.jsx Legacy Cleanup)

- **`App.jsx`** reduced from **890 → 764 lines** (14% reduction, legacy free).
- Extracted logic to hooks and utilities:
  - `useDeleteHandler.js` — centralized trash & delete logic.
  - `useCanvasNavigation.js` — canvas to document atomic navigation.
  - `useEditorCommands.js` — TipTap text/image formatting.
  - `useVaultBootstrap.js` — startup and database heuristic logic.
  - `useMaintenance.js` — utility for orphan tag cleanup operations.

### 🧪 Test Coverage (Phase F: Quality Gates)

- **Unit Tests Added (F1):**
  - **Vault Safety:** `useVaultDocumentOps.test.js` prevents wipe on missing full-doc load.
  - **SQLite Preflight Edge-cases:** `preflightUtils.test.js` validates null and malformed missing count objects.
  - **Tag Circularity Prevention:** `tagModalUtils.test.js` with `isDescendantTag` algorithm to ensure DnD trees.
  - **Mixed Deletions:** `trashUtils.test.js` verifying ordering of multi-level cascade restorations.
  - **Canvas Save Paths:** `useCanvasPersistence.test.js` handles explicit generic payloads.
  - `useMaintenance.js` — utility for orphan tag cleanup operations.

- **Integration Smoke Tests (F2 - Completed):**
  - Settings page SQLite toggle flow (`StorageEngineSection.test.jsx`).
  - Trash destructive delete end-to-end (`TrashPage.test.jsx`).
  - Canvas create/edit/delete lifecycle (`CanvasLifecycle.test.jsx`).

- **Observability & QA Tools (F3, F4 - Completed):**
  - Created reusable release checklist (`document/QA_RELEASE_CHECKLIST.md`).
  - Added `measureTime` and `logMetric` to `src/utils/debug.js` to log timings for SQLite calls (`saveItem`, `listItems`, `getItem`).

### 🧪 Added Tests (Phase A)

- `src/utils/storageAdapter.test.js` — 13 tests: category normalization, `canUseSQLite` gating, pipeline.
- `src/utils/databaseParams.test.js` — 31 tests: `_buildSaveParams` createdAt alias for all 8 categories + timestamp output.
- `src/stores/settingsRollback.test.js` — 8 tests: SQLite rollback safety cascades.
- Total: **23 files / 130 tests** ✅ (up from 20/78)

### 📋 Added

- `document/REFACTOR_REMAINING_PHASES.md` — 7-phase refactor tracking with model delegation matrix.

---

## [Unreleased] - 2026-02-19 (Refactor Stabilization + Home UX Pass)

### ✅ Fixed

- Resolved React/Zustand modal update-loop risk in banner settings flow by using shallow-stable store selection in `DocumentModalGroup`.
- Replaced renderer `alert()` usage with native Electron message dialogs (`dialog:alert`) to keep focus/UX consistent.
- Reduced noisy runtime logs by moving debug-only logs behind `import.meta.env.DEV`.

### ✨ Added

- Home banner cover settings controls:
  - mask darkness tuning (`0-60%`, persisted)
  - picture focal position (`x/y`) with drag-to-pan preview + slider controls (persisted)
- Home banner cover-management modal now supports upload/default/history workflow with reusable history entries.
- **Global Search Expansion (G2):**
  - Unified search result ranking across all categories using SQLite FTS5 BM25 `rank`.
  - Upgraded SQLite database schema (`1.3.0`) to dynamically utilize `trigram` tokenizer for FTS5, drastically improving Thai and CJK symbol substring searches.
  - Added tag filtering dropdown UI in the Global Search modal.
- `src/utils/dialogs.js` for centralized info/warning/error dialogs in renderer code.
- `src/utils/debug.js` as shared debug logger utility.
- Baseline unit tests for vault trash restore logic:
  - `src/hooks/vault-io/trashUtils.test.js`
- `npm run test` script (`vitest run`) in `package.json`.

### 🔧 Changed

- Home banner surface is now image-first (removed title/subtitle overlay text) and uses `Cover Settings` action label.
- Sidebar navigation visual states were tuned:
  - hover intent = orange/yellow accents
  - active route = purple highlight with yellow icon/text
- `useExportDossier` now reports success/failure via native dialogs.
- `App`, `TrashPage`, `TimelineView`, `CharacterProfileModal`, `PlaceProfileModal`, and `ImageNode` migrated away from direct `alert()` calls.
- `VocabularyManager` custom-word save flow now persists to local storage (`raven:vocabulary:custom_words`).
- Updated `document/REFACTOR_PLAN_V2.md` to reflect real current architecture and remaining hotspots.
- Refreshed `document/Readme.md` and `document/FEATURES.md` to match current v11.x architecture and scripts.

---

## [11.0.1] - 2026-02-04 (Auto-Save Responsiveness)

### ✅ Fixed

- Save button now writes scene content back into `manuscript` when a scene is selected
- Opening a document restores `content` for non-manuscript documents (no more blank editor on reopen)

### 🔧 Changed

- Auto-save debounce reduced to 1 second
- Force-save on writer exit, document switch, and scene/chapter switch to prevent loss before cooldown

---

## [11.0.0] - 2026-02-04 (SQLite + Global Search Stabilization)

### ✅ Fixed

- Global Search now returns **Characters** and **Places** via FTS5 (SQLite)
- Schema upgrade path added for existing SQLite databases (v1.1.1)
- Search result routing opens Character/Place edit modals correctly
- Research files searchable via fallback scan when SQLite is enabled

### ✨ Added

- FTS5 tables for `characters_fts` and `places_fts`
- FTS rebuild/upgrade logic to support older DBs

### 🔧 Changed

- Global Search category mapping preserves `_category`
- Research search uses vault tree scan when SQLite is active

---

## [10.1.0] - 2026-02-04 (Phase 2 Component Extraction)

### 🏗️ Continued Component Extraction

#### ✨ New Page Components

**Extracted from App.jsx:**

- **CharactersPage.jsx** (~160 lines) - Global character profiles management
  - Character grid with avatar, role, tags, sensory info
  - Integrated with delete confirmation modal
  
- **PlacesPage.jsx** (~115 lines) - World setting/locations management
  - Place cards with cover image, type badge
  - Hover reveal description effect
  
- **AtlasPage.jsx** (~100 lines) - Physicality atlas/pose library
  - Categorized pose display with icons
  - Apply to editor functionality
  
- **LibraryPage.jsx** (~75 lines) - Knowledge archive/documents
  - Document cards with tags and descriptions

#### 🔧 New Reusable UI Components

**DeleteConfirmModal.jsx** - Generic type-to-confirm delete modal

- Supports character, place, document types
- Configurable title, warning, placeholder
- Reusable across all delete confirmations

#### 🪝 New Custom Hooks

**src/hooks/** - New hooks folder for reusable logic

- **useModifierKeys.js** (~55 lines) - Track Ctrl/Shift/Alt key states globally
  - Used for drag-and-drop modifiers
  - Auto-resets on window blur
  
- **useKeyboardShortcuts.js** (~195 lines) - Centralized keyboard shortcut handler
  - Configurable shortcuts with conditions
  - Pre-built factory for common shortcuts (save, delete, rename, etc.)
  - Supports Ctrl/Shift/Alt combinations

#### 📊 App.jsx Line Count Progress

| Version | Lines | Reduction |
|---------|-------|-----------|
| Original | 7,219 | - |
| v10.0.0 | 4,632 | 36% |
| **v10.1.0** | **4,569** | **37%** |

#### 📁 New File Structure

```
src/components/pages/
├── CharactersPage.jsx   NEW
├── PlacesPage.jsx       NEW
├── AtlasPage.jsx        NEW
├── LibraryPage.jsx      NEW
├── HomePage.jsx
├── TagsPage.jsx
├── TrashPage.jsx
├── WriterPage.jsx
├── CanvasPage.jsx
└── ResearchPage.jsx

src/components/ui/
├── DeleteConfirmModal.jsx   NEW
├── NavItem.jsx
├── FormatBtn.jsx
├── NewFolderModal.jsx
└── NewTagModal.jsx

src/hooks/               NEW FOLDER
├── index.js
├── useModifierKeys.js   NEW
└── useKeyboardShortcuts.js   NEW
```

---

## [10.0.0] - 2026-02-03 (Major Refactor & Architecture Improvements)

### 🏗️ Code Architecture Refactoring

Major restructuring to improve maintainability and prepare for component library.

#### ✨ Component Extraction (Phase 1)

**Extracted Page Components from App.jsx**

- **WriterPage.jsx** (~1,900 lines) - Main writing interface with Binder, Editor, Inspector
- **HomePage.jsx** (~623 lines) - Document browser with grid/corkboard/list views
- **TagsPage.jsx** (~232 lines) - Tag management interface
- **TrashPage.jsx** (~422 lines) - Trash management with restore/delete functions

**App.jsx Reduction**

- Reduced from **7,219 lines → 4,632 lines** (36% reduction)
- Improved code organization and separation of concerns

#### 🎨 UI/UX Improvements

**View Mode Tabs (Writer Page)**

- Simplified to icon-only buttons (Document/Outline/Corkboard/Timeline)
- Saves horizontal space, cleaner appearance

**OutlineView Enhancements**

- Added **Chapter column** showing folder name for each scene
- Fixed **status color mapping** for all statuses:
  - `todo` → gray
  - `in_progress` → purple  
  - `first_draft` → yellow
  - `revised_draft` → blue
  - `final_draft`/`done` → emerald/green
- Table layout with columns: Title, Label, Status, Chapter, Target, Words, Progress

**CorkboardView Improvements**

- Grouped by chapter with collapsible sections
- Scene cards show: label color bar, title, synopsis, progress, status
- Corrected status badge colors to match OutlineView

**HomePage Grid View Fixes**

- Added **label color bar** at top of cards
- Added **status badge** display
- Added **margin-bottom** to tags section
- Fixed outliner view button icon (List)
- Centered tags in grid view

#### 🔧 Technical Changes

**Removed Duplicate UI Elements**

- Removed duplicate View Mode Switcher from App.jsx header
- Removed redundant Info button (WriterPage has PanelRight toggle)

**New State Management**

- `expandedOutlineChapters` state for OutlineView
- `viewExpandedChapters` state for CorkboardView

#### 📦 Development Tools

**Storybook Integration**

- Initialized Storybook 10.2.4 for React/Vite
- Added story templates in `.storybook/` folder
- Ready for component documentation and testing

**Updated .gitignore**

- Added `storybook-static/` build output
- Added `*storybook.log` log files

---

## [9.9.0] - 2026-01-18 (Research Import & File Rename)

### 🎯 Canvas Integration with Research

Major feature addition: Ability to import images from Research vault directly into Canvas.

#### ✨ Research Import to Canvas

**New Import Button**

- **Research Button**: New cyan button in Canvas Entity Palette opens Research Browser
- **ResearchBrowserModal**: Modal to browse and select images from Research vault
- **One-Click Import**: Select image → creates ImageNode on Canvas with proper dimensions

**Smart Image Handling**

- `addImageNodeFromResearch(imageSrc, imageName)` - Creates ImageNode with:
  - Auto-calculates image dimensions for proper aspect ratio
  - Centers new node on current viewport
  - Applies selected image with label

#### ✏️ Research File Rename System

**Display Name Feature**

- **Right-click → Rename**: Available for files and links in Research Page
- **Metadata-based Rename**: Changes display name stored in `.meta.json` sidecar
- **Physical File Unchanged**: Original filename stays the same (preserves paths & links)
- **Creation Date Preserved**: `createdAt` timestamp from filesystem remains intact

**Export with New Name**

- When exporting, files use `displayName` from metadata (if set)
- `originalName` field added to track physical filename

#### 🖥️ UI Improvements

**Canvas Page Optimization**

- **Removed Padding Border**: Canvas now uses full screen space (like Research page)
- **Removed Delete Selected Button**: Use keyboard Delete key instead (saves space)

#### 🔧 Technical Changes

**New State/Functions (CanvasWorkspace.jsx)**

- `showResearchBrowser` state
- `addImageNodeFromResearch(imageSrc, imageName)` function
- `FolderSearch` icon imported

**New State/Functions (ResearchPage.jsx)**

- `fileRenameModal` state
- `openFileRenameModal()` - Opens rename modal with current display name
- `handleFileRename()` - Saves new displayName to metadata

**Data Structure Updates (vault.cjs)**

```javascript
// Research file item now includes:
{
  name: meta.displayName || file,  // Use displayName if set
  originalName: file,               // Physical filename
  displayName: meta.displayName || null,
  // ...other properties
}
```

**Files Modified**

- `src/components/canvas/CanvasWorkspace.jsx` - Research import feature
- `src/components/pages/ResearchPage.jsx` - File rename feature
- `electron/services/vault.cjs` - displayName support
- `src/App.jsx` - Canvas full-width layout

---

## [9.8.0] - 2026-01-14 (Multi-Selection & Intelligent Import)

### 🎯 Multi-Selection System

Major feature addition: Full multi-file selection for Research Page with keyboard modifiers and bulk operations.

#### ✨ Selection Features

**Keyboard Modifiers**

- **Click**: Single file selection
- **Ctrl+Click**: Toggle individual file selection (add/remove from selection)
- **Shift+Click**: Range selection (select all files between last clicked and current)
- **ESC**: Clear all selections

**Visual Feedback**

- Selected files show **Indigo border with ring effect**
- Selection persists across Grid and List view modes
- **Ghost Selection Prevention**: Automatically removes hidden items from selection when filtering

**Bulk Operations**

- **Drag & Drop Multiple Files**: Drag any selected file to move ALL selected files at once
- **Bulk Export**: Right-click any selected file → Export moves all selected files
- **Bulk Move**: Drop on folder or breadcrumb to move entire selection

#### 🚀 Intelligent Import System

**Replaced Base64 Import with File Path-Based Import**

- **No More RAM Overflow**: Sends file paths instead of Base64 data through IPC
- **Partition-Aware Move**: Uses `fs.rename` when same drive (preserves all timestamps), `copyFile + utimes` when cross-drive
- **Auto-Tag Extraction**: Reads IPTC/XMP/Windows Keywords from imported files automatically
- **Sidecar Metadata**: Stores `birthtime`, `originalName`, and extracted tags in `.meta.json`

**Import Dialog**

- New `dialog:openFiles` IPC handler with file type filters (Images, Documents, Videos)
- Supports multi-file selection from native OS dialog

#### 🐛 Bug Fixes & Improvements

- **Removed Export Popup**: No more confirmation dialog after successful export
- **Silent Export**: Export operation completes without interrupting workflow

#### 🔧 Technical Changes

**New State Variables**

- `selectedIds` (Set) - For O(1) lookup of selected items
- `lastClickedIndex` - For Shift+Click range calculation

**New Functions**

- `handleItemClick(e, item, index)` - Unified click handler with modifier support
- `handleDragStart(e, item)` - Multi-selection aware drag initiator
- `getSelectedItems()` - Returns array of currently selected item objects
- `clearSelection()` - Clears all selection state

**Files Modified**

- `src/components/pages/ResearchPage.jsx` - Multi-selection system
- `electron/main.cjs` - `dialog:openFiles` IPC handler
- `electron/services/importService.cjs` - Already had intelligent import (now connected)

---

## [9.7.0] - 2026-01-11 (Research Preview Panel Overhaul)

### 🔬 Research Page Refinement

Major overhaul of the Research Page's preview panel and data persistence logic to ensure a seamless and robust user experience.

#### ✨ Features & Improvements

**Unified Preview Panel**

- **New `FilePreviewPane` Component**: Standardized UI for both single-file view and comparison mode.
- **Responsive Compare Mode**:
  - **50:50 Split**: Equal size distribution for comparing two files.
  - **Auto-Expand**: Panel automatically expands (min 600px) when entering compare mode to ensure visibility.
  - **Independent Controls**: Separate Zoom, Pan, and reset controls for each pane.
- **Correct Pinning Logic**:
  - **Left**: Currently Selected File (Active)
  - **Right**: Pinned File (Reference)

**Data Persistence & state Sync**

- **Rating & Tag Persistence**: Fixed a critical bug where ratings and new tags were not saved to disk after a restart.
- **Sidecar Metadata**: Updated `vault.cjs` to correctly load `rating` and `urlNote` from `.meta.json`.
- **Live State Sync**: Ratings and Tags now update immediately across the app (including Pinned items) without needing a refresh.

**UI/UX Polish**

- **Maximized Screen Space**: Removed unnecessary padding (`p-12` -> `p-0`) from the main container for the Research tab.
- **Better Grid Spacing**: Adjusted grid margins to prevent content from touching the sidebar.

#### 🔧 Technical Changes

**Files Modified**

- `src/components/pages/ResearchPage.jsx` - Component refactor & logic fixes
- `src/App.jsx` - Layout container padding logic
- `electron/services/vault.cjs` - Metadata loading logic (`rating`, `urlNote`)

---

## [9.6.0] - 2026-01-10 (Timeline View & Code Refactoring)

### 🎬 Timeline View - Visual Scene Management

Major feature addition: A new view mode for managing scenes on a timeline, integrated into the Writer mode.

#### ✨ Timeline View Features

**Visual Timeline**

- **Lane-Based Layout**: Scenes organized into customizable lanes (e.g., "Storyline A", "Subplot B")
- **Drag-and-Drop Scenes**: Move scenes between lanes or reorder within lanes
- **Scene Cards**: Each card shows title, status badge, and preview

**Lane Management**

- **Add/Remove Lanes**: Dynamic lane creation and deletion
- **Lane Editor Modal**: Double-click lane header to edit name and color
- **Lane Reordering**: Drag lanes to reorder (top-to-bottom)

**Scene Interaction**

- **Double-Click to Open**: Navigate directly to scene in Document view
- **Status Colors**: Visual status indicators (TODO, Draft, Done, etc.)
- **Create New Scenes**: Add scenes directly from Timeline view

**UI/UX**

- **Horizontal Scrolling**: Pan across long timelines
- **View Mode Toggle**: Switch between Document, Corkboard, Outliner, and Timeline
- **Integrated with Manuscript**: Changes sync with Binder and other views

#### 🔧 Technical Changes

**New Components**

- `src/components/timeline/TimelineView.jsx` - Main timeline container
- `src/components/timeline/TimelineLane.jsx` - Individual lane component
- `src/components/timeline/TimelineSceneCard.jsx` - Scene card component
- `src/components/timeline/LaneEditorModal.jsx` - Lane editing modal

**Files Modified**

- `src/App.jsx` - Added Timeline view mode integration

---

### 🔨 Code Refactoring - Component Extraction

Improved code maintainability by extracting reusable UI components from the monolithic `App.jsx`.

#### ✨ Extracted Components

**Pure UI Components (No Data Logic)**

- `src/components/ui/NavItem.jsx` - Sidebar navigation item
- `src/components/ui/FormatBtn.jsx` - Text formatting toolbar button
- `src/components/ui/NewFolderModal.jsx` - Folder creation modal
- `src/components/ui/NewTagModal.jsx` - Tag creation modal
- `src/components/ui/index.js` - Barrel export file

#### 📊 Impact

- **App.jsx Reduction**: ~150 lines moved to separate files
- **Maintainability**: Components can be tested and modified independently
- **Reusability**: UI components can be reused across pages

#### 🔧 Technical Notes

- All components are "Pure UI" - receive data/callbacks via props
- No vault/data logic in extracted components
- JSDoc comments added for documentation

---

### 🐛 Critical Bug Fix: Electron Focus Lost

Fixed a critical bug where all input fields became unresponsive after moving items to trash.

#### 🔍 Root Cause Analysis

- **Pattern**: Delete folder → item goes to trash → ALL input fields stop working
- **Cause**: Browser native `confirm()` dialog causes Electron window to lose focus permanently
- **Why it persisted**: Focus was lost but not properly restored, and workarounds like `window:focus` weren't sufficient because the original `confirm()` dialog was the core issue

#### ✅ Solution

Changed all browser native `confirm()` calls to Electron's native dialog:

```javascript
// Before (breaks focus)
if (confirm("Delete this item?")) { ... }

// After (preserves focus)
if (await ipcRenderer.invoke('dialog:confirm', { message: "Delete this item?" })) { ... }
```

#### 📁 Files Modified

- `src/App.jsx`:
  - Line ~1700: Delete key handler (Del key)
  - Line ~3128: Character context menu
  - Line ~5891: Document/Tag delete button
- `electron/main.cjs`: `dialog:confirm` IPC handler (already existed)

#### 🧪 Verification

- Delete folder → item moves to trash
- Open any modal (New Folder, New Tag, New Idea, etc.)
- Input fields now work correctly without needing to click outside the app

---

### 🐛 Other Bug Fixes

**Folder Status Badge**

- Fixed: Folders now display TODO status badge (was hidden by condition `!== 'todo'`)
- All 6 status options now visible for folders: TODO, In Progress, 1st Draft, Revised, Final, Done

---

## [9.5.0] - 2026-01-02 (The Plotting Canvas)

### 🕸️ The Conspiracy Board - Infinite Canvas for Plot Mapping

Major feature addition: A ReactFlow-based infinite canvas system for mapping relationships, visualizing plots, mood boarding, and integrating live data from characters and places.

#### ✨ New Features

**Plotting Canvas System**

- **Infinite Canvas**: Pan/Zoom กระดานไร้ขอบเขตสำหรับวางแผนเนื้อเรื่อง
- **Canvas Management**: สร้าง, แก้ไข, ลบ Canvas ได้ไม่จำกัด
- **Auto-Save**: บันทึกอัตโนมัติเมื่อมีการเปลี่ยนแปลง

**Custom Node Types**

- 🎭 **Character Node**: แสดง Avatar, Name, Role, Status (alive/dead/broken)
- 🏛️ **Place Node**: แสดง Cover Image, Name, Type (Public/Private/Forbidden)
- 📝 **Text Node**: Sticky Note สำหรับจดไอเดีย พร้อมเปลี่ยนสีได้ 7 สี
- 🎬 **Scene Node**: แสดงฉากพร้อม Title, Summary, Status (Draft/Writing/Done)
- 🖼️ **Image Node**: Mood Board สำหรับอัปโหลดรูปภาพ

**The Red String (Edge System)**

- **16 Edge Colors**: เลือกสีเส้นเชื่อมได้หลากหลาย (Red, Blue, Pink, Purple, etc.)
- **Edge Labels**: ใส่ข้อความบนเส้นได้ (เช่น "รัก", "เกลียด", "ฆ่า")
- **Dashed Lines**: เลือกเส้นทึบหรือเส้นประ
- **Click to Edit**: คลิกเส้นเพื่อแก้ไขสี/Label ได้ทันที

**Quick Summoning Protocol**

- **Quick Create Character**: สร้างตัวละครใหม่จาก Canvas ด้วยการกรอกแค่ชื่อ
- **Quick Create Place**: สร้างสถานที่ใหม่จาก Canvas ด้วยการกรอกแค่ชื่อ
- **Export to Global**: ข้อมูลถูกบันทึกลง Global Database ทันที

**Real-time Data Sync**

- **Live Updates**: แก้ไขชื่อในหน้า Characters/Places → Canvas อัปเดตตามทันที
- **Double-click to Edit**: Double-click ที่ Node เพื่อเปิด Full Profile Modal
- **Reference Linking**: Nodes เชื่อมโยงกับ Database ผ่าน `refId`

**Entity Palette Sidebar**

- **Character List**: แสดงตัวละครทั้งหมด พร้อม Avatar
- **Place List**: แสดงสถานที่ทั้งหมด พร้อม Cover
- **Click to Add**: คลิกเพื่อเพิ่ม Node ลง Canvas
- **Quick Add Buttons**: Note, Scene, Image, Delete

**UI/UX Features**

- **MiniMap**: แผนที่ย่อมุมขวาล่าง
- **Controls**: Zoom In/Out, Fit View, Reset View
- **Grid Background**: พื้นหลังตาราง Dots
- **Save Indicator**: แสดงสถานะ Saved/Unsaved

#### 🔧 Technical Changes

**New Dependencies**

- `reactflow` - Library สำหรับสร้าง Node-based Canvas

**New Components**

- `src/components/canvas/CharacterNode.jsx` - Custom Character Node
- `src/components/canvas/PlaceNode.jsx` - Custom Place Node
- `src/components/canvas/TextNode.jsx` - Sticky Note Node
- `src/components/canvas/SceneNode.jsx` - Scene/Chapter Node
- `src/components/canvas/ImageNode.jsx` - Image/Mood Board Node
- `src/components/canvas/CanvasWorkspace.jsx` - Main Canvas Component
- `src/components/canvas/index.js` - Node Types Export
- `src/components/pages/CanvasPage.jsx` - Canvas Management Page

**Files Modified**

- `src/App.jsx` - Added Canvas navigation and page rendering
- `electron/services/vault.cjs` - Added `canvases` directory initialization

**Data Structure (`.canvas` files)**

```json
{
  "id": "canvas_xxx",
  "name": "แผนผังความสัมพันธ์",
  "projectId": null,
  "nodes": [...],
  "edges": [...],
  "viewport": { "x": 0, "y": 0, "zoom": 1 },
  "createdAt": "...",
  "updatedAt": "..."
}
```

---

## [9.4.0] - 2026-01-01 (The Places Management System)

### 🏛️ Places System Overhaul

Major enhancement to the Places database with full CRUD operations, import/export functionality, and synchronized state management.

#### ✨ New Features

**Places Data Management**

- **Project-Specific Places**: Places created in Writer mode are stored in `currentDoc.places` (not Global)
- **Global Places Page**: Standalone page for managing universal location database
- **Import from Global**: Import Global Places into any project with one click
- **Export to Global**: Export project Places to Global database for reuse

**Export/Import Status Sync**

- **`isExportedPlaceStillExists()`**: New helper checks if exported Place still exists in Global
- **`canExportPlace()`**: Smart logic to determine if a Place can be exported or re-exported
- **Visual Indicators**:
  - ✓ Green = Exported and Global copy exists
  - ⚠ Orange = Exported but Global copy was deleted
  - 🔵 Blue = Imported from Global
- **Re-export Capability**: If Global copy is deleted, export button reappears

**Delete Confirmation Modals (Type Name to Confirm)**

- **Global Places Page**: Delete button shows confirmation modal requiring exact name match
- **Project Places (Sidebar)**: Delete button (when no Global backup) shows confirmation modal
- **Safety First**: Prevents accidental deletion of important data

**Unique ID Generation**

- **PlaceProfileModal**: Now generates unique ID immediately (`place_timestamp_random`)
- **No More Overwrites**: Fixed bug where new Places replaced existing ones

#### 🐛 Bug Fixes

- **Fixed Place Overwrite Bug**: New Places no longer replace previous ones (ID matching only, not name)
- **Fixed Global/Project Save Mix**: Project Places no longer accidentally saved to Global DB
- **Fixed Export State Sync**: Deleting Global copy now properly shows warning and re-export option

#### 🔧 Technical Changes

**New State Variables**

- `deleteGlobalPlaceConfirm` - Confirmation modal for Global Place deletion
- `deleteProjectPlaceConfirm` - Confirmation modal for Project Place deletion

**New Helper Functions**

- `isExportedPlaceStillExists(place)` - Check if Global copy still exists
- `canExportPlace(place)` - Determine if export/re-export is available
- `deleteGlobalPlace(placeId)` - Delete from Global Places database

**Files Modified**

- `src/App.jsx` - Added all Place management logic, modals, and UI
- `src/components/PlaceProfileModal.jsx` - Fixed ID generation for new Places

---

## [9.3.0] - 2024-12-30 (The Raven Dossier Protocol)

### 🦅 Raven Dossier Protocol - Clean Export System

Introduced a robust export system designed for sharing content with AI Agents and human readers, featuring specific "Prompt Engineering" logic baked into the output.

#### ✨ Features

- **Focus Beam Export**: Export only the _currently selected scene_ with context-aware metadata (Project, Export Type, Date) and Character Dossier. Perfect for "Scenario Gacha" sharing.
- **Grand Narrative Export**: Full project export structured by chapters and scenes, including a Master Cast List.
- **Clean Markdown Conversion**: New custom parser (`markdownConverter.js`) that strips raw HTML from the editor and converts it to pristine Markdown.
- **Metadata Extraction**: Intelligent extraction of `[Time: XX:XX]` or `[Location: ...]` tags from the start of scenes into proper Markdown metadata blocks.
- **Character Dossier Generation**: Automatically compiles a "Project Cast" list from the characters database, filtering out 'Atlas' and 'Library' to keep the context focused.

#### 🔧 Technical Updates

- **`ExportOptionsModal`**: Specialized UI for selecting export scope.
- **Regex Parser**: Implemented a dependency-free HTML-to-Markdown converter to handle Tiptap's output without heavy libraries.
- **App Integration**: Seamlessly integrated export trigger into the main App logic.

---

## [9.2.0] - 2024-12-29 (Feature Update)

### 🦅 Major Feature: RavenVault - The Ultimate Weapon

Significant expansion of the vocabulary database to 20 categories, designed to be the ultimate weapon for psychological and dark romance writing.

#### 📚 20 Categories Complete

- **Core (1-7)**: Anatomy, Sensory, Actions, Dialogue, Atmosphere, Response, Power Dynamics 🫀👂⚡💬🌙💫👑
- **Advanced (8-10)**: Kinks, Metaphors, Tools 🔞🖋️🛠️
- **Extreme (11-13)**: Extreme Degradation, Visceral Carnality, Mind Break ⛓️🔥🧠
- **Forbidden (14-16)**: Body Treason, Sensory Overload, Sacred Profanity 💔🌊🌑
- **Ultimate (17-20)**: Unveiling, Chemical Signals, Aftercare, Taboo Nuance 👗🧪❤️🥀

#### ✨ New Features

- **Categorized Lexicon**: Browse vocabulary by specific emotional impact or scene purpose.
- **Tone Filtering**: Filter by 'Gold' (Poetic/Elevated) or 'Iron' (Raw/Explicit) tones.
- **Paradox & Contrast**: Specific vocabulary sets designed to create psychological tension (e.g., Sacred Profanity).

---

### 🔴 Critical Bug Fixes - Data Loss Prevention

#### 🛡️ Trash Page Data Loss Fix

- **Root Cause**: ใช้ `dbDocuments` (cached metadata) แทน `vault:getFullItem` (full data) ก่อน save
- **Fixed Functions**:
  - `deleteFromMainTrash()` - ใช้ `vault:getFullItem` ก่อน save
  - `restoreFromMainTrash()` - ใช้ `vault:getFullItem` ก่อน save
  - `restoreAllFromProject()` - **NEW** single operation restore ป้องกัน stale data
  - `deleteAllFromProject()` - **NEW** single operation delete ป้องกัน stale data
  - **Empty Trash button** - ใช้ `vault:getFullItem` สำหรับทุก project ก่อน clear trash

#### 🎯 Focus Loss Fix (Electron)

- **Root Cause**: Browser `confirm()` dialog ทำให้ Electron window blur
- **Solution**:
  - เพิ่ม IPC handler `dialog:confirm` ใน `main.cjs` ใช้ `dialog.showMessageBoxSync()`
  - Electron native dialog รักษา focus ได้ถูกต้อง
- **Files Changed**:
  - `electron/main.cjs` - เพิ่ม `dialog:confirm` และ `window:focus` IPC handlers
  - `src/App.jsx` - เปลี่ยน `confirm()` เป็น `ipcRenderer.invoke('dialog:confirm', ...)`
  - `src/components/pages/TrashPage.jsx` - เปลี่ยน `confirm()` เป็น `ipcRenderer.invoke('dialog:confirm', ...)`

### 🐛 Bug Fixes

- **Fixed Binder Rename Focus**: เปลี่ยน `autoFocus` เป็น `ref={(el) => el?.focus()}` callback
- **Fixed Renaming State Cleanup**: เพิ่ม `useEffect` reset `isRenamingBinder` เมื่อเปลี่ยน tab
- **Fixed Restore All Loop Bug**: Loop เรียก restore หลายครั้งทำให้ data stale → ใช้ single operation แทน
- **Fixed Delete All Loop Bug**: Loop เรียก delete หลายครั้งทำให้ data stale → ใช้ single operation แทน

### 🔧 Technical Notes

> ⚠️ **กฎสำคัญ**: เมื่อจะ save document กลับไป ต้องใช้ `vault:getFullItem` เพื่อดึงข้อมูลเต็มก่อนเสมอ!
> `dbDocuments` เป็นแค่ cached metadata ไม่มี content/manuscript

---

## [9.1.0] - 2024-12-27

### 🎉 Major Features

#### 🗑️ Project-Specific Trash System

- **Moved away from Global Trash**: Each project now has its own trash bin (`project.trash` array)
- **Instant Delete**: Deleting Chapters/Scenes no longer shows confirmation dialog (moves to trash immediately)
- **Binder Trash Section**: Sidebar now displays trash items with hover actions (Restore/Delete)
- **Restore All / Delete All**: Bulk actions for project trash in both Binder sidebar and Main Trash Page
- **Smart Restore**: Restores chapters/scenes back to their original position in manuscript

#### 🏠 Main Trash Page Enhancement

- **Project Trash Cards**: Displays trash from all projects grouped by project with icons
- **Restore All / Delete All per Project**: Bulk actions for each project's trash
- **Empty Trash**: Clears both global trash and all project-specific trash arrays
- **Auto-Refresh**: Trash page auto-syncs when opened (no more Ctrl+R needed)

#### 💾 Auto-Save System

- **Tab Switch Auto-Save**: Content is automatically saved when switching away from Writer tab
- **`contentRef` for Latest Data**: Uses React ref to ensure latest content is saved, not stale state
- **Vault Refresh After Save**: Calls `loadVault()` after auto-save to ensure data consistency

#### 📂 Folder Restore Fix (Home Page)

- **`originalParentId` Preservation**: When trashing from Home page, original folder path is saved
- **Smart Path Restore**: Restoring returns item to original folder if it still exists
- **Fallback to Root**: If original folder was deleted, item is restored to Home root with notification

#### 🖼️ Writer Page Improvements

- **No Raw JSON Display**: Opening a project no longer shows raw JSON in editor
- **Clean State on Document Open**: Clears editor and resets selection when opening from Home
- **Manuscript Property Fix**: All manuscript operations now use `currentDoc.manuscript` consistently

### 🐛 Bug Fixes

- **Fixed `isDeletingRef` ReferenceError**: Added missing `useRef` declaration
- **Fixed Focus Loss After Delete**: Added `window.focus()` after deletion operations
- **Fixed Rename Input Freeze**: Simplified rename logic with `autoFocus` instead of complex refs
- **Fixed Tab Switch Not Saving**: Auto-save now properly persists content before tab change

### 🔧 Technical Improvements

- **`confirmDeleteDirect` Function**: Direct delete without popup confirmation
- **`restoreFromMainTrash` / `deleteFromMainTrash`**: Functions to operate on any project's trash
- **`getAllProjectsTrash` Helper**: Aggregates trash from all projects for Main Trash Page
- **Manuscript Consistency**: Fixed inconsistency between `content` (JSON string) and `manuscript` (object)

---

## [9.0.0] - 2024-12-XX (Base Version)

### Core Features

- **Local-First Writing Tool**: Works 100% offline on user's machine
- **AES-256 Encryption**: All data stored locally with encryption
- **Electron + Vite + React**: Modern desktop app stack
- **Tailwind CSS**: Premium dark theme UI

### Writing Features

- **Manuscript Structure**: Chapters → Scenes hierarchy
- **Tiptap Editor**: Rich text editing with formatting toolbar
- **View Modes**: Document, Corkboard, Outliner
- **Scene Metadata**: Synopsis, Status (TODO → DONE), Color Labels

### Binder Sidebar

- **Drag & Drop**: Reorder chapters and scenes
- **Inline Rename**: Double-click or F2 to rename
- **Context Menu**: Add/Rename/Delete actions
- **Collapsible Sections**: Manuscript, Characters, Places, Notes, Research, Trash

### Database Systems

- **Documents Vault**: Projects/Folders/Files with hierarchical structure
- **Characters Database**: Store character profiles
- **Places/Atlas Database**: Location and pose reference data
- **Ideas Database**: Capture creative ideas with tags
- **Tags System**: Hierarchical tags with colors

### Navigation

- **Home**: File explorer with folders and documents
- **Writer**: Main writing interface with binder
- **Tags/Ideas**: Organize and filter by tags
- **Library**: Knowledge archive
- **Atlas**: Physicality reference database
- **Characters**: Character profiles
- **Research**: External references
- **Settings**: Maintenance and app info
- **Trash**: Deleted items management

### Utility Features

- **Export to Markdown**: Bundle project for AI context
- **Incognito Mode**: Hide sensitive content
- **Raw Mode**: View HTML source
- **Color Picker**: Text coloring
- **Word Count**: Live word counter

---

## Roadmap Status

| Phase   | Description                | Status               |
| ------- | -------------------------- | -------------------- |
| Phase 1 | The Shell - Electron Setup | ✅ Complete          |
| Phase 2 | The Vault - Database CRUD  | ✅ Complete          |
| Phase 3 | Intelligent Editor         | ✅ Complete          |
| Phase 4 | The Bridge - Export .md    | ✅ Complete          |
| Phase 5 | Polish - UX & Incognito    | ✅ Complete          |
| Phase 6 | Trash System Revamp        | ✅ Complete (v9.1.0) |
| Phase 7 | Timeline View & Refactor   | ✅ Complete (v9.6.0) |

---

_Last Updated: 2026-01-18_
# 2026-03-22

- Writer: added scene-level Character Arc Check in the inspector, driven by chapter cast assignments and character `need/coreLie/coreTruth`
- Writer/Export: scene exports now include character arc checklist beats and scene notes beside metrics/symbols
- Writer: scene metrics tab now includes Symbolic Bomb tracking with `setup / trigger / payoff / echo` stages and per-symbol notes
- Export: symbol lines now preserve stage labels and symbolic beat notes when present
