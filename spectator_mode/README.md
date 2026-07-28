# Spectator Mode 2D Match Visualization

This folder contains the spectator-mode integration pieces that turn a live match
session into a 2D, scrub-able pitch visualization. The frontend owns orchestration,
timing, panels, and SVG rendering. The Rust command module owns the live match
session lifecycle and exposes Tauri commands that the frontend calls.

The files work together in this order:

1. `MatchSimulation.tsx` starts or restores a live match session and decides
   whether the user is a participant or spectator.
2. `MatchLive.tsx` advances the backend match minute by minute, keeps the latest
   `MatchSnapshot` in sync, and renders `SpectatorReplay` when `isSpectator` is
   true.
3. `SpectatorReplay.tsx` loads replay metadata/chunks, interpolates frame data,
   and draws the pitch, players, ball, score, events, and tactical indicators as
   a 2D SVG.
4. `live_match.rs` provides the Tauri commands used by the frontend to start,
   step, inspect, command, and finish the live match session.

## Folder Contents

| File | Role |
| --- | --- |
| `MatchSimulation.tsx` | Match-day route orchestrator. Owns match stage, snapshot state, spectator detection, and finalization. |
| `MatchLive.tsx` | Live-match screen. Advances match time, fetches snapshots, routes spectator users into `SpectatorReplay`, and provides controls/sidebar UI. |
| `SpectatorReplay.tsx` | The actual 2D visualization. Loads replay chunks, interpolates frames, animates movement, and renders the pitch SVG. |
| `live_match.rs` | Backend Tauri command handlers for the live match lifecycle. Bridges frontend invokes to `ofm_core` live match state. |

## Runtime Flow

```text
Route enters match screen
        |
        v
MatchSimulation.tsx
  - reads route state: fixtureIndex, mode, optional snapshot
  - loads/restores active backend match via get_match_snapshot or start_live_match
  - detects user side from manager.team_id
  - forces spectator view when mode === "spectator" or manager is not one of the teams
        |
        v
MatchLive.tsx
  - receives current MatchSnapshot
  - ticks step_live_match every SPEED_MS[speed]
  - fetches get_match_snapshot after each backend step
  - forwards updated snapshots to MatchSimulation
  - if spectator: renders SpectatorReplay instead of manager control tabs
        |
        v
SpectatorReplay.tsx
  - fetches get_spectator_replay_metadata
  - fetches get_spectator_replay_chunk for the selected minute range
  - interpolates frames for second-level scrubbing and smooth animation
  - renders a 100x100 SVG pitch with players, ball, event markers, and tactical context
        |
        v
live_match.rs
  - owns start/step/snapshot/command/finish Tauri command handlers
  - delegates simulation state to ofm_core::live_match_manager and StateManager
```

## Data Contracts

These files depend on shared types and commands defined outside this folder in
the full application. The important contracts are:

| Contract | Used By | Expected Shape/Purpose |
| --- | --- | --- |
| `MatchSnapshot` | All React files | Current match state: minute, phase, teams, score, possession, ball zone, events, substitutions, formations, play style. |
| `MinuteResult` | `MatchLive.tsx` | Per-minute simulation output returned by `step_live_match`; contains events, phase, minute, and finish status. |
| `MatchEvent` | `MatchSimulation.tsx`, `MatchLive.tsx`, `SpectatorReplay.tsx` | Match event data used for important event tracking, timeline markers, and event feed rendering. |
| `SpectatorReplayMetadata` | `SpectatorReplay.tsx` | Replay setup data, especially `chunk_duration_minutes` and player identity/side/shirt data. |
| `SpectatorReplayChunk` | `SpectatorReplay.tsx` | A numbered replay segment with an array of replay frames. |
| `SpectatorReplayFrame` | `SpectatorReplay.tsx` | Renderable 2D state for one match minute: phase, possession, ball zone, ball coordinates, player coordinates, events, score. |
| `SpectatorReplayPlayer` | `SpectatorReplay.tsx` | Player metadata keyed by id: side, shirt number, and display name. |
| `get_spectator_replay_metadata` | `SpectatorReplay.tsx` | Tauri command that returns replay metadata. Its implementation is not present in this folder. |
| `get_spectator_replay_chunk` | `SpectatorReplay.tsx` | Tauri command that returns a replay chunk by `chunkNumber`. Its implementation is not present in this folder. |
| `start_live_match` | `MatchSimulation.tsx`, `live_match.rs` | Starts/restores a live match session for a fixture and mode. |
| `step_live_match` | `MatchLive.tsx`, `live_match.rs` | Advances the active backend match by one or more minutes. |
| `get_match_snapshot` | `MatchSimulation.tsx`, `MatchLive.tsx`, `live_match.rs` | Returns the latest backend snapshot. |
| `apply_match_command` | `MatchLive.tsx`, `live_match.rs` | Applies manager commands such as substitution, formation change, or play-style change. |
| `finish_live_match` | `MatchSimulation.tsx`, `live_match.rs` | Converts the live session into a final report, applies it to game state, and returns updated game data. |

## `MatchSimulation.tsx`

`MatchSimulation` is the top-level route component for a match day. It does not
draw the 2D pitch directly; its job is to create the conditions under which
`MatchLive` and then `SpectatorReplay` can render the correct view.

Main responsibilities:

- Reads route state from React Router:
  - `fixtureIndex`
  - `mode`
  - optional preloaded `snapshot`
- Reads and updates global game state through `useGameStore`.
- Maintains the current `MatchSnapshot` in local state.
- Tracks match-day stage:
  - `prematch`
  - `first_half`
  - `halftime`
  - `second_half`
  - `postmatch`
  - `press`
- Determines whether the user controls the home team, away team, or neither.
- Forces spectator mode when:
  - route mode is `"spectator"`
  - the manager has no `team_id`
  - the manager team is not the home or away team
- Skips pre-match setup for spectators and moves straight into `first_half`.
- Finalizes the match through `finish_live_match` and writes the returned game
  state back into the global store.

Important state:

| State | Purpose |
| --- | --- |
| `snapshot` | Latest full match snapshot used by every downstream screen. |
| `stage` | Current match-day phase used to choose which component to render. |
| `importantEvents` | Accumulated important match events passed into `MatchLive` and post-match screens. |
| `userSide` | `"Home"`, `"Away"`, or `null`; controls whether manager-only controls are available. |
| `isSpectator` | Switch that ultimately causes `MatchLive` to render `SpectatorReplay`. |
| `roundSummary` | Optional post-match summary returned by `finish_live_match`. |
| `hasFinalizedMatch` | Prevents duplicate finalization calls. |

How it starts a match:

1. It first tries `invoke("get_match_snapshot")`.
2. If there is no active snapshot and a `fixtureIndex` exists, it calls
   `invoke("start_live_match", { fixtureIndex, mode, allowsExtraTime: false })`.
3. If both paths fail, it navigates back to `/dashboard`.

How it connects to the 2D visualization:

- It renders `MatchLive` for the `first_half` and `second_half` stages.
- It passes `isSpectator` into `MatchLive`.
- `MatchLive` uses that boolean to choose the spectator replay UI.

## `MatchLive.tsx`

`MatchLive` is the live match screen. It handles match progression, speed,
manager controls, event accumulation, and the branching point between normal
manager panels and spectator visualization.

Main responsibilities:

- Receives the latest `MatchSnapshot` from `MatchSimulation`.
- Advances the backend match by calling `step_live_match`.
- Fetches a fresh `MatchSnapshot` after each step with `get_match_snapshot`.
- Detects halftime, extra-time halftime, and full-time transitions.
- Pauses ticking when a modal sub-panel is open or the match is finished.
- Displays the shared header: live/paused state, teams, score, phase, minute,
  formations, and possession bar.
- If `isSpectator` is true, renders `SpectatorReplay`.
- If `isSpectator` is false, renders manager tabs for events, tactics, stats,
  lineups, plus tactical/substitution controls.

The match ticking loop:

```text
timer fires according to SPEED_MS[speed]
        |
        v
stepMatch()
  invoke("step_live_match", { minutes: 1 })
        |
        v
for each MinuteResult:
  collect important events
        |
        v
invoke("get_match_snapshot")
        |
        v
onSnapshotUpdate(snapshot)
        |
        v
MatchSimulation updates its snapshot state
        |
        v
React re-renders MatchLive and SpectatorReplay with the new snapshot
```

Speed control:

| State | Meaning |
| --- | --- |
| `paused` | Stops automatic stepping; user can step one minute manually. |
| `slow` | Uses slow timing from `SPEED_MS`. |
| `normal` | Default pacing unless settings request another supported speed. |
| `fast` | Faster automatic stepping. |
| `instant` | Maximum configured pacing. |

Spectator branch:

```tsx
{isSpectator ? (
  <SpectatorReplay
    snapshot={snapshot}
    homeTeamColor={homeTeamColor}
    awayTeamColor={awayTeamColor}
  />
) : (
  /* manager tabs and controls */
)}
```

The spectator replay receives team colors, but the current `SpectatorReplay`
implementation intentionally uses fixed replay colors:

- home: `#2563eb`
- away: `#dc2626`

Manager-only commands:

- `apply_match_command` with `Substitute`
- `apply_match_command` with `ChangeFormation`
- `apply_match_command` with `ChangePlayStyle`

Those paths are disabled when `isSpectator` is true.

## `SpectatorReplay.tsx`

`SpectatorReplay` is the 2D visualization layer. It turns snapshots plus replay
frame data into an animated SVG pitch.

### Coordinate System

The pitch is rendered with:

```tsx
viewBox="0 0 100 100"
```

All renderable positions are normalized into a 100 by 100 coordinate space:

- `x = 0` is the left edge of the pitch.
- `x = 100` is the right edge of the pitch.
- `y = 0` is the top edge.
- `y = 100` is the bottom edge.
- player points use `{ x, y, active }`.
- ball position uses `ball_x` and `ball_y`.

This makes the visualization responsive: the SVG scales to the available panel
while all positions remain proportional.

### Replay Loading

Replay data is loaded in two layers:

1. Metadata:
   - command: `get_spectator_replay_metadata`
   - stored in `metadata`
   - provides player metadata and `chunk_duration_minutes`
2. Chunks:
   - command: `get_spectator_replay_chunk`
   - stored in `chunks` keyed by `chunk_number`
   - each chunk contains minute-level `frames`

Chunk selection:

```text
selectedSecond -> selectedMinute -> chunkNumber
```

The component also preloads the next chunk when the current selection is near a
chunk boundary:

```text
current chunk = floor(selectedMinute / chunkDuration)
next chunk    = current chunk + 1
```

### Timeline and Scrubbing

`selectedSecond` is the replay cursor. It starts at:

```text
snapshot.current_minute * 60
```

The timeline supports:

- mouse click/touch scrubbing
- left/right arrow nudging by one second
- a live-follow toggle that jumps back to the latest snapshot minute
- goal markers based on `snapshot.events`

Important derived values:

| Value | Purpose |
| --- | --- |
| `displayedMaxSecond` | Current live match minute converted to seconds. |
| `maxSecond` | Timeline upper bound, never below `1`. |
| `selectedSecondClamped` | Cursor clamped into the valid range. |
| `selectedMinute` | Minute used to pick replay frames. |
| `chunkNumber` | Chunk used to load frames for the selected minute. |
| `displayedTime` | Human-readable `m:ss` label. |

### Frame Selection

The component builds a `targetFrame` from loaded chunk data:

1. Look for a frame whose `minute` equals `selectedMinute`.
2. If missing, use the last frame in the current chunk.
3. If no chunk data exists yet, use `buildFallbackFrame(snapshot)`.
4. If the cursor is between minute boundaries, interpolate between the current
   minute frame and the next minute frame.

Fallback frames keep the UI renderable before replay data arrives:

- ball starts at midfield `(50, 50)`
- players are empty
- phase, possession, ball zone, score, and same-minute events come from
  `MatchSnapshot`

### Animation

There are two interpolation passes:

1. **Replay-time interpolation**
   - Converts a second-level scrub position into a frame between two minute
     frames.
   - Example: minute 14 plus 30 seconds becomes 50% between minute 14 and 15.
2. **Visual easing**
   - Uses `requestAnimationFrame` over `ANIMATION_MS = 700`.
   - Eases from the current displayed frame to the new target frame.

The interpolation function blends:

- `ball_x`
- `ball_y`
- every player `x`
- every player `y`

It preserves the destination frame's non-positional data, such as phase, score,
events, possession, and ball zone.

### SVG Rendering Pipeline

The SVG is layered in this order:

1. `PitchMarkings`
   - green base
   - alternating vertical grass stripes
   - outer boundary
   - halfway line
   - center circle
   - penalty boxes
   - six-yard boxes
2. `ReplayBallTrail`
   - two translucent circles behind the ball
   - gives a simple motion cue
3. `ReplayPlayers`
   - renders active players only
   - sorts home players before away players
   - limits each side to 11 visible players
   - draws a white outer disc, colored inner disc, shirt number, and surname
4. Ball
   - white filled circle at `visualFrame.ball_x / visualFrame.ball_y`
   - dark stroke for contrast
   - larger translucent ring for visibility

### Player Rendering

`ReplayPlayers` combines frame positions with metadata:

```text
frame.players[playerId] gives live x/y/active state
metadata.players[playerId] gives side, shirt number, and name
```

Players are hidden when:

- the frame point is not active
- metadata for the player id is missing

Home and away colors are fixed in this file:

| Side | Color |
| --- | --- |
| Home | `#2563eb` |
| Away | `#dc2626` |

### Overlays and Sidebar

The pitch overlay shows:

- current score
- current ball zone
- tactical indicator based on possession and ball zone

The right sidebar shows:

- a tactical analysis panel generated from `analyzePrimaryPattern`
- the last four replay-frame events

The tactical panel uses:

- home/away play styles
- possession side
- ball zone
- possession percentages
- formations

It displays a short textual pattern summary plus pressure and compactness badges
for each team.

## `live_match.rs`

`live_match.rs` is the backend command bridge. It does not render anything, but
it provides the live match state transitions consumed by the React components.

### `start_live_match`

Starts a live match session for a fixture.

Inputs:

- `fixture_index`
- `mode`
- `allows_extra_time`

Mode mapping:

| Frontend Mode | Backend `MatchMode` |
| --- | --- |
| `"spectator"` | `MatchMode::Spectator` |
| `"instant"` | `MatchMode::Instant` |
| anything else | `MatchMode::Live` |

Flow:

1. Clones the active `Game` from `StateManager`.
2. Creates a live session with
   `live_match_manager::create_live_match`.
3. Gets the initial `session.snapshot()`.
4. Stores the session in `StateManager`.
5. Returns the snapshot to the frontend.

### `step_live_match`

Advances the active live match.

Inputs:

- `minutes`

Behavior:

- if `minutes <= 1`, calls `session.step()`
- otherwise calls `session.step_many(minutes)`
- returns a `Vec<engine::MinuteResult>`

The frontend normally calls this with `{ minutes: 1 }` so each UI tick advances
one simulated match minute.

### `get_match_snapshot`

Returns the latest snapshot from the active live match session.

This is the command that keeps React synchronized after every simulation step.
`MatchLive` calls it immediately after `step_live_match`.

### `apply_match_command`

Applies a manager command to the active match and returns the updated snapshot.

Used by `MatchLive` for:

- substitutions
- formation changes
- play-style changes

This is mostly relevant for non-spectator users, because spectator mode disables
manager controls.

### `finish_live_match`

Finalizes the active match and applies the result to the persistent game state.

Flow:

1. Takes the active live match session from `StateManager`.
2. Converts `session.match_state` into a final report.
3. Clones the current `Game`.
4. Applies the report with `apply_match_report_with_capture`.
5. Appends captured stats into state.
6. Builds a round summary.
7. Calls `finish_live_match_day`.
8. Stores the updated game in `StateManager`.
9. Returns `FinishLiveMatchResponse`.

The response contains:

- updated `Game`
- optional `RoundSummaryDto`

## How The 2D Visualization Is Produced

The visualization is not rendered directly from the backend `MatchSnapshot`.
Instead, it uses the snapshot as live context and replay chunks as positional
truth.

```text
Backend live match session
        |
        | step_live_match
        v
MinuteResult events and phase
        |
        | get_match_snapshot
        v
MatchSnapshot
        |
        | passed through MatchSimulation -> MatchLive
        v
SpectatorReplay
        |
        | get_spectator_replay_metadata
        | get_spectator_replay_chunk
        v
SpectatorReplayFrame
        |
        | interpolate minute frames into second-level positions
        | ease current visual frame toward target frame
        v
SVG pitch at 100x100 coordinates
        |
        v
2D match view: pitch, players, ball, score, event feed, timeline, tactics
```

The key design choice is that `MatchSnapshot` controls the current live state and
match progression, while `SpectatorReplayFrame` controls the on-pitch positions.
That separation lets the app keep the match simulation authoritative in Rust
while letting the frontend smoothly animate between normalized positional frames.

## External Dependencies Not Present In This Folder

These imports and commands must exist in the full app for this folder to compile
and run:

- `./types`
- `./helpers`
- `../components/match/*`
- `../store/gameStore`
- `../../store/gameStore`
- `../../store/settingsStore`
- `../ui`
- `../../utils/patternAnalyzer`
- `PreMatchSetup`
- `HalfTimeBreak`
- `PostMatchScreen`
- `PressConference`
- `MatchPanels`
- `MatchScreenLayout`
- `SubPanel`
- `TacticalAnalysis`
- Tauri command registration for every command in `live_match.rs`
- backend implementations for:
  - `get_spectator_replay_metadata`
  - `get_spectator_replay_chunk`

## Integration Notes

- `MatchSimulation.tsx` imports `MatchLive` from
  `../components/match/MatchLive`, while this folder also contains
  `MatchLive.tsx`. In the full app, ensure the file is placed at the path the
  imports expect, or update imports consistently.
- `MatchLive.tsx` imports `SpectatorReplay` from `./SpectatorReplay`, so those
  two files are expected to live in the same frontend match component directory.
- `live_match.rs` must be registered with Tauri's command handler for frontend
  `invoke(...)` calls to work.
- The spectator replay commands are referenced by `SpectatorReplay.tsx`, but
  their Rust implementations are not included here. Without them, the pitch can
  still fall back to a centered ball and snapshot-derived score/context, but the
  player movement replay will not load.
- `homeTeamColor` and `awayTeamColor` are passed into `SpectatorReplay`, but the
  component currently ignores them through `_homeTeamColor` and `_awayTeamColor`.
  Use those props inside `ReplayPlayers` if team-specific colors should appear
  on the 2D pitch.

## Practical Debug Checklist

When the spectator view is blank or not moving, check these points in order:

1. `start_live_match` has created and stored an active live session.
2. `get_match_snapshot` returns a non-null `MatchSnapshot`.
3. `MatchSimulation` sets `isSpectator` to true.
4. `MatchLive` renders `SpectatorReplay`.
5. `get_spectator_replay_metadata` returns player metadata.
6. `get_spectator_replay_chunk` returns frames for the selected chunk number.
7. Frame coordinates are normalized for the `0..100` SVG viewBox.
8. Player ids in `frame.players` match ids in `metadata.players`.
9. `active` is true for players that should be visible.
10. The current selected minute exists in loaded chunk data, or fallback rendering
    is expected.

