# Tactical Geometry Engine — full 20-engine implementation

## Context

We already shipped the landing tile + one real sub-engine (Line-of-Sight) as a proof of concept, wired into a small floating panel. The user now wants **all 20 sub-engines from the original spec implemented for real** (not stubs), not just the one slice.

Key constraint discovered during exploration: this app (`mine/`) is a **static drag-and-drop tactics board**, not a live match simulator — there is no continuous player/ball movement, no event stream, no recorded pass actions, and no possession model (the ball is just a free `NormPoint`). Several of the 20 engines in the spec assume that kind of live data (Movement Prediction, Decision Quality, Cognitive Load, Transition, Tactical Memory). Per the user's answers, these will be implemented as honest **model-based / on-demand analogs** computed from the current snapshot (positions, roles, ball, formation), not faked with random numbers, and labeled accordingly in the UI copy.

User decisions locked in:
- **Ball carrier**: effective carrier = nearest player to the ball, auto-recomputed whenever the ball moves; a manual click on a player overrides it ("last touched") until the ball is moved again.
- **Panel layout**: widen the existing floating `TacticalGeometryPanel` (currently 320px) to ~420px, add an internal engine picker (grouped chips), and a scrollable detail pane for whichever engine is selected — reuse `DraggablePanel`, no new full-screen view.
- **Execution**: implement myself, sequentially, in staged batches, verifying (typecheck/build/preview) after each batch.

## Architecture

All new pure computation lives under a new folder `mine/src/lib/tacticalEngine/`:
- `shared.ts` — constants moved out of `lineOfSightEngine.ts` (`PITCH_LENGTH_M`, `DEFENDER_CLOSING_SPEED_MPS`), plus new shared helpers: the static zone grid (thirds × 5 vertical lanes), a ball-carrier resolver, and shared types (`Snapshot`, `EngineResult` base shapes).
- One file per engine (see batches below), each exporting a single `computeX(snapshot, ...) => XResult` pure function. Reuse existing helpers rather than reimplementing: `pitchDist`, `ptSegDist`, `isLaneClear`, `convexHull`, `inAttackingBox` from `pitchAnalysisCore.ts`; `detectOverloadArea` from `pitchAnalysisOverload.ts`; `findPassingLanes`/`findPassingTriangles` from `pitchAnalysisPassing.ts`.
- `index.ts` — `computeTacticalGeometry(snapshot, selection)` aggregator that runs engines in dependency order and returns one typed bundle, consumed by the panel.
- Existing `src/lib/lineOfSightEngine.ts` moves into this folder as `lineOfSight.ts` and gains shooting-corridor / crossing-corridor variants (only two lane kinds from the spec not yet covered). The one existing import site (`TacticalGeometryPanel.tsx`) updates accordingly.

State: extend `TacticalEngineContext.tsx` with:
- `selectedEngine` (which of the 20 sections is showing)
- `manualCarrier: {team, idx} | null` + effective-carrier resolution (auto-clears on `setBall`)
- `history: SnapshotEntry[]` and save/restore/remove/annotate actions — this **is** the Tactical Memory Engine (#19), living in state since it's board-history, not a pure function of one snapshot.

UI: `TacticalGeometryPanel.tsx` grows to ~420px, gets a grouped engine picker (6 categories: Vision, Movement, Space & Structure, Prediction & Networks, Reasoning, Memory) styled like the existing `tsb-subitem` sidebar pattern, and a detail pane rendering one of 20 small presentational section components under a new `src/components/Board/TacticalSections/` folder (e.g. `LineOfSightSection.tsx`, `TeamShapeSection.tsx`, ...). Canvas visuals for engines where a picture adds value (zones, pressure, team shape hull, support shapes, occupancy grid, passing network graph) are added via a new `drawTacticalEngineOverlay()` hooked into `PitchCanvas.tsx` right after the existing `drawAnalysisOverlay()` call, gated on `tge.open` + `selectedEngine`. Purely numeric/text engines (Cognitive Load, Decision Quality, Recommendation, Tactical Memory) skip canvas art.

## Batches

**Batch 1 — foundational geometry (no cross-engine dependencies)**
1. Line-of-Sight Engine — extend existing module with shooting/crossing corridors
5. Zone Segmentation Engine — static thirds + 5 vertical lanes, plus dynamic ball-oriented/danger/transition/rest-defense/isolation/overload zone classification (the last reuses `detectOverloadArea`)
8. Team Shape Engine — width/depth/compactness/line-spacing/staggering/rest-defense-balance/occupation/stretch/compression → single 0–100 "Structure Rating" + weakness text + recommendation, matching the spec's example output shape
6. Pressure Mapping Engine — per-player intensity/direction/source/angle/time-to-arrival/escape routes
11. Numerical Superiority Engine — generalizes `detectOverloadArea` across every zone from #5, classifies overload/underload/equal/stable/temporary/positional/functional per zone

**Batch 2 — second layer (build on batch 1)**
7. Support Structure Engine — triangles (extends `findPassingTriangles`), diamonds/boxes, chains, support distance/depth/width stats
12. Free Man Engine — Free / Usable / Dangerous / Useful classification per player, using Line-of-Sight + Pressure results
13. Passing Network Engine — graph over all 11 outfield players with Line-of-Sight confidence as edge weight; strong/weak/broken links, switch opportunities, density, connectivity score
14. Defensive Cover Engine — cover shadow, 2nd/3rd defender, balance player, recovery paths, chain integrity
9. Occupancy Engine — grid cells (occupied/unused/contested/controlled/reachable), future-occupied cells fed from Batch 3's Movement Prediction

**Batch 3 — movement & recognition**
2. Space Navigation Engine — role+zone rule table → per-attacker recommendation (stay wide / attack half-space / pin fullback / drop short / stretch line for wingers, etc.)
3. Defensive Navigation Engine — mirror rule table for defenders (recover/cover/press/delay/screen/trap/force-play)
10. Movement Prediction Engine — projects each player's #2/#3 recommendation vector forward at a fixed sprint-speed constant to get t+2s / t+5s positions (explicitly labeled as a role-based projection, not sensor data)
15. Transition Engine — on-demand "if possession flipped right now" analysis: counterattack routes (Line-of-Sight for the newly-attacking side), counterpress candidates, recovery-shape score, safe-pass/clearance suggestion
16. Tactical Pattern Recognition Engine — rule-based classifier against role/position templates (back-3 vs back-4, 2-3/3-2 rest-defense, false-nine, inverted fullback, overlap/underlap, weak-side switch, wall-pass/third-man via triangle geometry)

**Batch 4 — player cognition & memory (needs ball-carrier resolution)**
4. Spatial Awareness Engine — composite danger/opportunity scores per player, built from Batch 1–3 outputs (pressure, zones, team shape, overloads)
17. Decision Quality Engine — for the effective ball carrier: best available option (from Line-of-Sight/Space Navigation) vs. the next-best option, scored as a decision-quality gap (explicitly scoped as "quality of the current choice set", since there's no recorded actual pass to grade against)
18. Cognitive Load Engine — for the effective ball carrier: option count, time available (Pressure Engine), visual complexity (opponents in view radius) → 0–100 load score with label
19. Tactical Memory Engine — snapshot save/restore/remove/annotate, implemented as real state in `TacticalEngineContext` (not a pure computation)
20. Tactical Recommendation Engine — aggregator that answers the spec's coaching questions by ranking/arg-max over the already-computed Batch 1–4 results (no new geometry)

**Batch 5 — UI integration**
- Extend `TacticalEngineContext` (selectedEngine, carrier resolution, history)
- Widen `TacticalGeometryPanel`, add engine picker + 20 section components
- Add `drawTacticalEngineOverlay` and wire into `PitchCanvas.tsx`
- Add click-to-set-carrier interaction (reuses existing player click/drag plumbing in `usePitchDrag.ts` — add a lightweight secondary click handler, not a full drag mode change)

**Batch 6 — verification**
- `tsc --noEmit` and `vite build` after each batch (fast feedback), full pass at the end
- Preview walkthrough: open the widened panel, click through all 6 engine categories / 20 sections, confirm each renders without console errors, drag a player to confirm recomputation, drag the ball to confirm carrier auto-switches, screenshot Line-of-Sight, Team Shape, Passing Network, and Tactical Recommendation as representative proof

## Verification plan
1. After each batch: `npx tsc --noEmit -p tsconfig.json` and `npx vite build` in `mine/`.
2. Final: start `tactics-frontend` (and `tactics-backend` if a team needs loading) via the preview tools, load two teams, open the Tactical Geometry Engine panel, exercise every engine tab, drag players/ball to confirm live recomputation, and capture screenshots of representative engines as done for the first slice.