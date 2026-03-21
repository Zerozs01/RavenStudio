# Raven Studio - Refactor Plan V2

> Updated: 2026-03-21  
> Scope: pre-feature hardening based on the current codebase, before starting the GemCodePartner feature batch

---

## Why This Plan Exists

`document/GemCodePartnerSugguest.md` proposes strong feature ideas, but the current codebase still has a few structural gaps that should be tightened first so new feature work lands on stable data paths.

The goal of this plan is not to restart a giant refactor. It is to finish the small set of cleanup work that materially lowers risk for:

- scene-level metadata expansion (tension / BPM / symbolic setup-payoff)
- character-centric workflow in Writer + Inspector
- cross-surface references between Binder, Canvas, profile modals, and exported project data

---

## Current Snapshot

The codebase is already far better segmented than earlier versions:

- `App.jsx` is orchestration-heavy but no longer a single god component.
- Canvas logic is split across `components/canvas/workspace/*` and `hooks/canvas-page/*`.
- Writer page is decomposed into Binder, Center pane, and Inspector.
- Vault/document operations are already centralized in `useVaultIO` and `vault-io/*`.

The main remaining issues before feature work are not "component size" problems anymore. They are mostly data integrity and ownership problems.

---

## Main Findings

### Priority 0: entity cleanup and cross-document integrity

This was the most important gap.

Before this pass:

- deleting a project character removed it from `currentDoc.characters` but could leave stale ids in `chapter.characters`
- deleting a global character/place only soft-deleted the global record
- imported copies inside projects were not cleaned up even though the UI warning said the delete would affect every project
- relationship timeline entries for deleted project characters could remain orphaned

This directly blocks future character-driven and scene-driven features.

### Priority 1: duplicated document mutation paths

Character, place, binder, canvas-side entity creation, and some writer flows still save document mutations through repeated local patterns:

- read `currentDoc`
- patch nested arrays
- set `updatedAt`
- call `saveItem("documents", ...)`

The code works, but it increases drift risk when schema rules change.

### Priority 2: feature schema readiness

The Gem suggestions mostly depend on richer scene metadata and more explicit character schema:

- Tension / BPM tracker needs a stable scene-metrics payload
- Symbolic Bomb Manager needs durable cross-reference ids and setup/payoff metadata
- Core Lie checklist needs a normalized character schema that is reused by profile modal, inspector, and mentions

### Priority 3: app-level orchestration and performance follow-up

The code no longer needs broad decomposition first. What still matters is targeted cleanup:

- `src/App.jsx`
- `src/utils/storageAdapter.js`
- `src/stores/useBinderStore.js`
- `src/components/pages/WriterPage.jsx`
- `src/components/canvas/workspace/useCanvasWorkspaceController.js`

---

## Phase Plan

### Phase 1: Data Integrity Hardening

Status: completed, priority highest

Goals:

- make delete flows match the UI warnings
- remove imported global entity copies from projects when their source is deleted
- clean chapter-level character references when project characters are removed
- remove relationship timeline rows for deleted project characters

Completed in this pass:

- added `src/utils/projectEntityCleanup.js`
- wired cleanup into `useCharacterStore`
- wired cleanup into `usePlaceStore`
- extended `useVaultGlobalDeleteCleanup` to apply the same imported-entity cleanup path
- added focused tests for cleanup behavior

Exit criteria:

- no stale imported character/place copies survive a global delete
- no stale `chapter.characters` ids survive a project character delete

### Phase 2: Consolidate Document Mutation Helpers

Status: completed

Goals:

- reduce repeated `currentDoc` patch/save boilerplate across stores and feature hooks
- move recurring document mutation patterns behind shared helpers
- make schema migrations safer because fewer call sites manually patch nested document data

Completed in this pass:

- added `src/utils/currentDocMutations.js`
- moved `useBinderStore` manuscript persistence onto the shared mutation helper
- moved `useCharacterStore` and `usePlaceStore` project-document patch paths onto the shared mutation helper
- moved `useDocumentStore.updateManuscript()` onto the same helper
- moved `useCanvasEntityActions` project character/place create-save paths onto the same helper

Primary targets:

- `src/stores/useBinderStore.js`
- `src/stores/useCharacterStore.js`
- `src/stores/usePlaceStore.js`
- `src/hooks/canvas-page/useCanvasEntityActions.js`

### Phase 3: Writer Schema Preparation

Status: completed

Goals:

- define scene metadata fields needed for feature work
- keep the first feature batch additive, not invasive

Recommended schema prep:

- `scene.metrics.tension`
- `scene.metrics.infoPressure`
- `scene.metrics.timePressure`
- `scene.metrics.physicalPressure`
- `scene.metrics.emotionBeat`
- `scene.symbols`
- `character.coreLie`, `character.coreTruth`, `character.need`

Primary targets:

- `src/components/writing/inspector/SceneInfoTab.jsx`
- `src/components/writing/RightInspector.jsx`
- `src/components/CharacterProfileModal.jsx`
- `src/stores/useBinderStore.js`

Completed in this pass:

- added `src/utils/sceneMetadata.js` to centralize scene metrics/symbol normalization
- initialized new scene defaults with `metrics` and `symbols` in binder/document scene creation paths
- expanded `SceneInfoTab` with additive metrics controls and symbol tracking
- added `character.need`, `character.coreLie`, and `character.coreTruth` to `CharacterProfileModal`
- extended `generateCharacterDossier()` so export bundles include the new character schema fields

### Phase 4: Canvas and Autosave Follow-up

Status: after schema prep

Goals:

- confirm canvas update pressure stays reasonable with larger projects
- keep writer/canvas save behavior predictable as metadata grows

Primary targets:

- `src/components/canvas/workspace/useCanvasWorkspaceController.js`
- `src/components/canvas/workspace/useCanvasPersistence.js`
- `src/hooks/useAutoSave.js`

### Phase 5: Gem Feature Batch

Recommended implementation order:

1. Scene tension tracker
2. Character core-lie checklist
3. Symbolic bomb manager
4. Atlas world-builder template
5. Somatic cue prompt

Reason:

- the first two reuse existing Writer + Inspector surfaces with the least architectural risk
- symbolic tracking should wait until entity/reference cleanup is stable
- atlas and editor lint/prompt features can come after the scene/character schema settles

---

## Hotspots Still Worth Watching

- `src/App.jsx`: still the main coordination hub
- `src/utils/storageAdapter.js`: high leverage and easy to accidentally overgrow
- `src/stores/useBinderStore.js`: much of the manuscript mutation surface still lives here
- `src/components/pages/WriterPage.jsx`: orchestration-heavy prop hub for the writing workspace
- `src/components/canvas/workspace/useCanvasWorkspaceController.js`: canvas behavior still converges here

These are not blockers by themselves, but they should not absorb feature logic blindly.

---

## Documentation Status

Current source-of-truth docs in `document/`:

- `Readme.md`
- `FEATURES.md`
- `CHANGELOG.md`
- `REFACTOR_PLAN_V2.md`
- `QA_RELEASE_CHECKLIST.md`
- `SQLITE_MIGRATION_PLAN.md`
- `GemCodePartnerSugguest.md`

Archived docs were moved to `document/archive/` when they became historical rather than operational.
