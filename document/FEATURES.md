# Features Overview - RavenStudio v11.x

This document summarizes the current feature set and architecture after the recent refactor stabilization pass.

---

## Core Product Areas

### Writing Workspace

- Project structure: chapter/scene manuscript hierarchy.
- Binder navigation for manuscript and related project references.
- Home page document browser now includes a lightweight filter panel (sort-only: `A→Z`, `Z→A`, `New`, `Old`; default `A→Z`).
- Home page rendering now uses memoized maps for folder child-count and tag lookup to reduce repeated `filter/find` work per card.
- Scene metadata support:
  - synopsis
  - status
  - label/color
  - notes fields used by inspector/views
- View modes:
  - Document (rich text)
  - Outliner
  - Corkboard
  - Timeline

### Editor Capabilities

- TipTap-based rich text editor.
- Common formatting controls (headings, emphasis, alignment, color, highlight).
- Slash commands and editor-side insertion workflows.
- Manual save + auto-save integration.
- Writer editor lazy-load fallback uses a visual skeleton + writing quote (instead of plain text).

### Planning & Visualization

- Timeline view for scene-level planning in lanes.
- Canvas view (ReactFlow) with node-based plotting:
  - character nodes
  - place nodes
  - scene nodes
  - text nodes
  - image nodes
- Dev benchmark scenario generator for heavy-canvas profiling (`320 nodes / 480 edges`) via Canvas list action in development mode.

### Entity & Knowledge Modules

- Characters page and profile workflows.
- Places page and profile workflows.
- Atlas page for reference assets.
- Library page for archived material.
- Ideas management.
- Tag system with hierarchy and color.
- Tags page tagged-items panel now aggregates tagged results across Home documents, Research items, and Canvases (not documents-only).

### Research Workspace

- Reference import and organization.
- Preview and metadata tooling.
- Context actions for using research assets in writing/canvas.

### Trash & Recovery

- Project trash (inside documents/manuscript context).
- Main trash page for global restore/delete operations.
- Bulk restore/delete flows.

### Export

- Dossier export workflows:
  - focus export (scene-centered)
  - full narrative export
- Canvas relationship graph is converted into text context and appended to dossier bundles with contextual truncation notices when nodes or edges exceed safe prompt limits.
- Markdown conversion and O(1) memory metadata extraction utilities designed for multi-megabyte manuscripts.
- Type-safe dossier generator pipeline supporting numeric character profile values, safe sensory/props parsing, and intensity 0 preservation.
- Prompt injection and formatting sanitization preventing multiline notes from breaking markdown blockquote structure.

---

## UX and System Behavior (Current)

- Native confirmation dialogs for destructive actions (`dialog:confirm`).
- Native informational/error dialogs for notices (`dialog:alert`).
- Debug logging is gated to development mode.
- Home banner now uses a configurable cover-settings workflow:
  - upload custom image
  - switch back to default image
  - history list with per-item reuse/delete
  - adjustable dark-mask intensity (`0-60%`, persisted)
  - adjustable picture focal position (`x/y`) with drag-to-pan preview + slider controls (persisted)
- Sidebar navigation now uses clearer visual states:
  - hover = orange/yellow accent for icon + label
  - active page = purple highlight background/border with yellow icon + text
- Keyboard shortcut handling is centralized through reusable hooks.
- Home delete hotkey flow is centralized via helper actions (`home-file-manager/deleteHotkeyActions`) for safer confirm/delete/focus wiring.
- Home drag/drop + selection state transitions are centralized via helper actions (`home-file-manager/homeDocumentActions`) for better testability and safer folder move behavior.
- Trash destructive delete actions now share confirm/focus helper wiring (`pages/trash/trashDeleteActions`).
- Empty Trash data cleanup now runs via dedicated helper (`pages/trash/emptyTrashActions`) to keep delete/clear flow testable.
- Global flush-before-quit now includes writer timeline layout pending debounce saves.
- Banner settings modal store subscription now uses shallow-stable selection to avoid React/Zustand snapshot update-loop risk in modal render path.

---

## Architecture Snapshot (v11.x)

### App Composition

- `src/App.jsx` is now orchestration-focused (significantly reduced from legacy size).
- Main shell split:
  - `src/components/AppMainLayout.jsx`
  - `src/components/AppOverlaySystem.jsx`

### Modal Decomposition

- `src/components/AppModalSystem.jsx` delegates to grouped modal modules:
  - `app-modal-system/DocumentModalGroup.jsx`
  - `app-modal-system/TagModalGroup.jsx`
  - `app-modal-system/EntityModalGroup.jsx`
  - `app-modal-system/AtlasModalGroup.jsx`
  - `app-modal-system/ExportModalGroup.jsx`
- `src/components/research/ResearchModals.jsx` now delegates to focused modal components:
  - `src/components/research/modals/ResearchFolderRenameModal.jsx`
  - `src/components/research/modals/ResearchFolderPropertiesModal.jsx`
  - `src/components/research/modals/ResearchSubFolderModal.jsx`
  - `src/components/research/modals/ResearchTagEditorModal.jsx`
  - `src/components/research/modals/ResearchFolderColorModal.jsx`
  - `src/components/research/modals/ResearchNewFolderModal.jsx`
  - existing file/export/property modals remain in `src/components/research/modals/`

### Context Menu Decomposition

- `src/components/AppContextMenu.jsx` split by sections under:
  - `src/components/app-context-menu/`

### Research Content Decomposition

- `src/components/research/ResearchContentArea.jsx` now orchestrates smaller view components:
  - `src/components/research/content-area/ResearchContentEmptyState.jsx`
  - `src/components/research/content-area/ResearchGridItem.jsx`
  - `src/components/research/content-area/ResearchListItem.jsx`
- Tag lookup in grid cards now uses memoized `tagById` map (instead of repeated `dbTags.find(...)` per tag chip render).
- Research import workflow now reuses extracted helpers from:
  - `src/hooks/research-import/importWorkflowUtils.js`
  - `src/hooks/research-import/externalDropHandlers.js`
  - This consolidates drag/file/url normalization and image URL heuristics to reduce duplication.
- Research context actions now share modular helpers from:
  - `src/hooks/research-context/useResearchContextModals.js`
  - `src/hooks/research-context/contextActionUtils.js`
  - This consolidates modal state defaults and metadata/export helper logic.
- `src/hooks/useResearchContextActions.js` now focuses on orchestration and delegates to:
  - `src/hooks/research-context/useResearchContextMenuAutoClose.js`
  - `src/hooks/research-context/useResearchContextFolderActions.js`
  - `src/hooks/research-context/useResearchContextFileActions.js`
  - `src/hooks/research-context/useResearchContextExportActions.js`

### Home Content Decomposition

- `src/components/pages/HomePage.jsx` now focuses on page orchestration and toolbar/filter controls.
- Home hero/navigation controls were extracted into focused modules:
  - `src/components/pages/home/HomeBanner.jsx`
  - `src/components/pages/home/HomeBreadcrumbs.jsx`
  - `src/components/pages/home/HomeToolbar.jsx`
- Document rendering modes were extracted to:
  - `src/components/pages/home/HomeDocumentViews.jsx`
  - This centralizes empty/grid/corkboard/outliner view rendering and keeps drag/drop + selection behavior unchanged.
- Home banner presentation is now intentionally image-first (removed title/subtitle overlay text on banner surface).
- Home banner top-right action now opens `Cover Settings` (image source/history + mask + focal-position controls) instead of image-only switching.

### Vocabulary Module Decomposition

- `src/components/VocabularyManager.jsx` now focuses on orchestration.
- Supporting modules extracted under:
  - `src/components/vocabulary/AddWordModal.jsx`
  - `src/components/vocabulary/VocabularyHeader.jsx`
  - `src/components/vocabulary/VocabularyToolbar.jsx`
  - `src/components/vocabulary/VocabularyCategorySidebar.jsx`
  - `src/components/vocabulary/VocabularyResultsPanel.jsx`
  - `src/components/vocabulary/VocabularyFooter.jsx`
  - `src/components/vocabulary/VocabWordCard.jsx`
  - `src/components/vocabulary/useFilteredVocabulary.js`
  - `src/components/vocabulary/useCustomVocabulary.js`
  - `src/components/vocabulary/useCopyWord.js`
  - `src/components/vocabulary/vocabularyConstants.js`
- Vocabulary dataset now uses on-demand loading:
  - lightweight definitions: `src/data/vocabularyDefinitions.js`
  - dynamic loader: `src/data/vocabularyLoader.js`
  - heavy dataset (`src/data/vocabularyData.js`) is loaded as a separate async chunk only when vocabulary features are used.

### Canvas Hook Decomposition

- `src/components/canvas/CanvasWorkspace.jsx` now delegates initialization/shortcut/state-tracking concerns to:
  - `src/components/canvas/workspace/useCanvasWorkspaceController.js`
  - `src/components/canvas/workspace/useCanvasInitialLoadGuard.js`
  - `src/components/canvas/workspace/useCanvasKeyboardShortcuts.js`
  - `src/components/canvas/workspace/useCanvasWorkspaceState.js`
  - `src/components/canvas/workspace/useCanvasChangeTracking.js`
  - `src/components/canvas/workspace/useCanvasModalHandlers.js`
  - `src/components/canvas/workspace/canvasFlowConfig.js`
  - `src/components/canvas/workspace/CanvasFlowSurface.jsx`
  - `src/components/canvas/workspace/CanvasWorkspaceModals.jsx`
  - `src/components/canvas/workspace/canvasBenchmarkScenario.js`
  - This keeps workspace-level orchestration cleaner while preserving existing keyboard behavior.
- `src/hooks/useCanvasPageController.js` now focuses on orchestration and delegates section view-model grouping to:
  - `src/hooks/canvas-page/useCanvasPageSections.js`
  - This keeps grouped list/workspace/overlay/action contracts stable while reducing controller-level prop coupling.
- Canvas CRUD payload shaping/guard rules for delete-confirm, rename/tag updates, and settings modal normalization are centralized in:
  - `src/hooks/canvas-page/canvasCrudUtils.js`
- Canvas creation payloads (blank canvas, benchmark canvas) and tag payload/color generation are also centralized in `canvasCrudUtils` for deterministic test coverage.
- Canvas save/rename/tag/settings/delete actions now update local canvas list state (upsert/remove) instead of reloading the full list after each save, reducing autosave overhead in heavy canvases.
- Canvas project source loading now resolves candidate documents in parallel and skips re-fetch when manuscript scenes are already present in list rows.
- Canvas list/tag overlays now use memoized `tagById` lookup maps to avoid repeated `dbTags.find(...)` scans during card/tag rendering.
- Canvas nodes (`character/place/scene/note`) now support direct resize on selection and expose bidirectional connection handles on all four sides (top/bottom/left/right).
- Canvas resize hit-area now supports edge-based resize interaction (not corner-only), and node drag/resize dimension changes are tracked as unsaved state for auto-save on page leave/quit.

### Vault I/O Decomposition

- Central orchestrator: `src/hooks/useVaultIO.js`
- Specialized modules:
  - `src/hooks/vault-io/useVaultLoaders.js`
  - `src/hooks/vault-io/useVaultDocumentOps.js`
  - `src/hooks/vault-io/useVaultTrashOps.js`
  - `src/hooks/vault-io/useVaultGlobalDeleteCleanup.js`
  - `src/hooks/vault-io/trashUtils.js`
- Storage adapter (`src/utils/storageAdapter.js`) now includes SQLite read-path fallback to vault JSON (dual-read safety net).
- SQLite save/delete operations for supported categories are mirrored to vault JSON as rollback safety (dual-write).
- SQLite documents table now carries a `meta` JSON payload for metadata parity groundwork, while documents remain JSON-first at adapter level.
- Documents-on-SQLite rollout is now guarded by explicit setting flag (`sqliteDocumentsEnabled`) in Settings.
- Enabling core SQLite engine now runs a category-level preflight (counts across documents/characters/atlas/places/archive/ideas/tags/canvases) before final confirmation.
- SQLite preflight validation is now centralized in main process (`db:preflight`) using ID-level coverage checks (missing/extra) against JSON vault source-of-truth.
- Preflight active-scope now excludes SQLite rows whose IDs are soft-deleted in JSON vault (inferred soft-delete exclusion), reducing false extra-ID mismatches for categories without trash flags (e.g., canvases).
- Settings now runs preflight checks (SQLite init + document count comparison) before enabling `sqliteDocumentsEnabled`.
- Settings now includes a preflight snapshot panel (category-level SQLite vs vault counts, missing/extra indicators, last checked time).
- Preflight snapshot now compares active records by default (soft-deleted excluded); one-time purge for soft-deleted `characters/places` remains available via maintenance IPC.
- SQLite migration now migrates active records by default (soft-deleted records are excluded from source scope).
- Settings migration report now includes per-category validation details with failed/missing/extra ID previews.
- SQLite migration now writes a timestamped JSON artifact report to `.backup` and surfaces its path in Settings.
- Settings migration card now includes quick actions to open backup/report artifacts directly.
- First-run bootstrap now enables SQLite by default for brand-new empty vaults (while preserving existing persisted settings for existing users).
- Disabling core SQLite engine now automatically resets `sqliteDocumentsEnabled` to prevent stale mixed-state config.

### Electron Bridge Migration (Baseline Complete)

- Added unified renderer IPC bridge utility:
  - `src/utils/electronBridge.js`
- Preload now exposes a renderer-safe bridge entrypoint:
  - `electron/preload.cjs` (`window.ravenElectron.ipcRenderer`)
- Preload bridge now enforces IPC channel allow-lists for `invoke`/`send`/`on` to reduce renderer attack surface.
- Renderer IPC usage now routes through bridge utilities (no direct `window.require('electron')` fallback in renderer):
  - `src/App.jsx`
  - `src/utils/database.js`
  - `src/utils/storageAdapter.js`
  - `src/utils/dialogs.js`
  - `src/components/pages/ResearchPage.jsx`
  - `src/components/pages/SettingsPage.jsx`
  - `src/components/pages/TrashPage.jsx`
  - `src/components/ResearchBrowserModal.jsx`
  - `src/components/MediaPreviewModal.jsx`
- Browser window hardening is enabled for renderer isolation:
  - `electron/main.cjs` now uses `nodeIntegration: false` and `contextIsolation: true`

### Lazy Loading

- Major page-level lazy loading is enabled in:
  - `src/components/app-main-layout/AppPageContent.jsx`
- Writer editor-heavy area uses lazy loading in:
  - `src/components/writing/WriterCenterPane.jsx`

---

## Quality Gates

Available scripts:

- `npm run test` -> `vitest run`
- `npm run build` -> production build

Baseline test coverage includes:
- `src/hooks/vault-io/trashUtils.test.js`
- `src/hooks/vault-io/useVaultTrashOps.test.js`
- `src/hooks/vault-io/useVaultDocumentOps.test.js`
- `src/hooks/vault-io/useVaultGlobalDeleteCleanup.test.js`
- `src/hooks/research-context/contextActionUtils.test.js`
- `src/utils/database.test.js`
- `src/components/pages/settings/preflightUtils.test.js`
- `src/components/pages/settings/preflightRunners.test.js`
- `src/hooks/home-file-manager/deleteHotkeyActions.test.js`
- `src/hooks/home-file-manager/homeDocumentActions.test.js`
- `src/hooks/canvas-page/useCanvasPageSections.test.js`
- `src/hooks/canvas-page/canvasCrudUtils.test.js`
- `src/components/pages/trash/trashDeleteActions.test.js`
- `src/components/pages/trash/emptyTrashActions.test.js`
- `src/components/canvas/workspace/useCanvasChangeTracking.test.js`

---

## Known Hotspots (Before Next Major Feature Batch)

Priority hotspots still worth further decomposition:

1. `src/components/canvas/workspace/useCanvasWorkspaceController.js`
2. `src/hooks/canvas-page/useCanvasPageSections.js`
3. UI-level integration tests for Settings/Trash/Canvas destructive flows

For the detailed refactor queue and latest measurements, see:
- `document/REFACTOR_PLAN_V2.md`

---

## Related Docs

- Changelog: `document/CHANGELOG.md`
- Refactor plan: `document/REFACTOR_PLAN_V2.md`
- Historical archive: `document/archive/`
