# Raven Studio - Refactor Plan V2

> Updated: 2026-03-22  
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

### Phase 4: Scene Metrics Activation + Save Follow-up

Status: completed

Reason for rescope:

- scene metrics now exist in schema, but were still mostly passive data
- timeline click behavior still forced document view, which blocked an inspect-first workflow
- export output still ignored the new scene metrics payload

#### Phase 4A: Metrics Interaction Foundation

Status: completed

Goals:

- separate "inspect scene" from "open scene in editor"
- let timeline single-click sync the selected scene into the right inspector without leaving timeline view
- keep double-click as the explicit transition into document editing

Completed in this pass:

- added an `inspectScene()` path in `useWriterSelection`
- wired timeline single-click to inspect + keep timeline open
- kept timeline double-click as open-in-editor
- added shared metric presentation helpers for downstream timeline/export reuse

Primary targets:

- `src/hooks/useWriterSelection.js`
- `src/components/writing/WriterCenterPane.jsx`
- `src/components/writing/TimelineView.jsx`
- `src/components/writing/timeline/TimelineCard.jsx`

#### Phase 4B: Timeline Metrics Ribbon

Status: completed

Goals:

- add a collapsible metrics ribbon above timeline view
- chart scene-metric movement by manuscript order, not by freeform card position
- allow scene selection from metric points without forcing document mode

Primary targets:

- `src/components/writing/TimelineView.jsx`
- `src/components/writing/timeline/*`
- `src/utils/sceneMetadata.js`

Completed in this pass:

- added a collapsible timeline metrics ribbon above timeline view
- plotted metric movement by manuscript order instead of freeform card coordinates
- made ribbon scene points inspect the scene while keeping timeline open
- routed ribbon-driven inspect actions to the metrics inspector tab automatically

#### Phase 4C: Export Metrics Sync

Status: completed

Goals:

- include scene metrics inline for single-scene export
- include scene metrics inline for every scene in full-manuscript export
- keep symbols export adjacent to metrics so setup/payoff context travels with the scene

Completed in this pass:

- added inline metrics + symbols export formatting
- wired scene metrics into single-scene export output
- wired scene metrics into every scene block of full-manuscript export

Primary targets:

- `src/hooks/useExportDossier.js`
- `src/utils/exportDossier.js`
- `src/utils/sceneMetadata.js`

#### Phase 4D: Canvas and Autosave Follow-up

Status: completed

Goals:

- confirm canvas update pressure stays reasonable with larger projects
- keep writer/canvas save behavior predictable as metadata usage grows

Primary targets:

- `src/components/canvas/workspace/useCanvasWorkspaceController.js`
- `src/components/canvas/workspace/useCanvasPersistence.js`
- `src/hooks/useAutoSave.js`

Completed in this pass:

- selection changes no longer force document view unless the caller explicitly requests it
- timeline scene cards now honor click-to-inspect separately from drag-to-move
- writer autosave scene-content document building was moved onto immutable helper paths to avoid nested manuscript mutation during save
- canvas save payload/fingerprint logic was centralized for more predictable persistence behavior
- canvas persistence now deduplicates overlapping saves and keeps cleanup saves scoped to real unmount/flush paths instead of rerender churn

### Phase 5: Gem Feature Batch

Status: completed

Current slice:

- scene tension tracker surfaces are now expanding beyond the inspector so each writer view can carry a distinct metrics role without duplicating timeline

Completed in this pass:

- added compact scene-metrics scan rows to `Outliner` for fast scene-by-scene review
- added chapter-level `Corkboard` pulse ribbons so each expanded chapter has its own local metrics read
- kept `Timeline` as the full-project metrics overview surface instead of repeating that same job in every writer mode
- added a scene-level character arc checklist driven by each chapter's pinned cast
- persisted additive `scene.characterArcBeats` data so Writer can track need/lie/truth/somatic pressure per character
- extended export output so scene bundles can carry character arc notes alongside metrics/symbols
- upgraded `scene.symbols` into scene-level symbolic beat tracking with setup / trigger / payoff / echo stages
- added structured symbolic notes in the inspector while keeping legacy `symbols` export-compatible
- added writer-native `6-layer world builder` templates on top of Atlas so world pressure can be stored without reviving the old global Atlas page flow
- separated pose-only Atlas categories from world-builder templates so `Poses` stays clean while Atlas Manager handles both reference surfaces
- added a writer-side `Somatic cue prompt` that underlines direct tell-emotion wording, suppresses itself when body markers already exist, and surfaces vocabulary-backed somatic suggestions inline inside the editor
- added a `Somatic Cue Bank` in writer tools so custom somatic suggestion phrases can be configured on top of the default prompt pool
- hardened symbolic beat tracking with document-level durable `symbolId` registry sync so recurring motifs can keep stable cross-scene references
- added cross-manuscript symbolic bomb analytics in the inspector so motifs can warn when they are still awaiting payoff and show their latest scene trail

Recommended implementation order:

1. Scene tension tracker
2. Character core-lie checklist
3. Symbolic bomb manager
4. Atlas world-builder template
5. Somatic cue prompt

Recommended follow-up after Phase 5:

1. inline editorial filters for Outline / Corkboard
2. chapter/scene QA dashboards built on top of the new symbol + metrics analytics

Reason:

- the core Gem feature batch is now live across Writer, export, Atlas, and editor-side prompting
- the next gains come from cross-surface polish and analytics depth more than another schema expansion pass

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
