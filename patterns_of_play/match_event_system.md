# Football Match Event System
## Hierarchical Physics-Driven Simulation — Full 90 Minutes

---

## COORDINATE SYSTEM

```
Pitch: 105m × 68m
x-axis: 0 (Team A goal line) → 105 (Team B goal line)
y-axis: 0 (South touchline) → 68 (North touchline)
Centre circle: (52.5, 34)
Team A attacks: left → right (x increases)
Team B attacks: right → left (x decreases)

Goals:
  Team A goal: x=0,  y=27.8–40.2  (post width 7.32m, centred at y=34)
  Team B goal: x=105, y=27.8–40.2

Penalty spots:
  Team A box: (11, 34)
  Team B box: (94, 34)

Zone bands:
  Own Third    : x=0–35  (Team A) / x=70–105 (Team B)
  Middle Third : x=35–70 (both)
  Attack Third : x=70–105 (Team A) / x=0–35  (Team B)
```

---

## PHYSICS SPECIFICATION

### Ball Physics

| Property                  | Value                                  | Notes                                   |
|---------------------------|----------------------------------------|-----------------------------------------|
| Mass                      | 0.43 kg                                | FIFA regulation                         |
| Rolling friction (grass)  | μ = 0.40   → decel 1.9 m/s²           | Dry grass; wet = 0.28 → 1.3 m/s²       |
| Air drag (flight)         | Cd = 0.47, A = 0.038 m²               | Knuckleball ≈ 0.52                      |
| Coefficient of restitution| e = 0.65 (grass), 0.72 (goal post)    | Energy retained on bounce               |
| Short pass speed          | v₀ = 12–18 m/s                        | ≤ 15m distance                          |
| Long pass / switch speed  | v₀ = 18–26 m/s                        | 15–45m                                  |
| Through ball speed        | v₀ = 16–22 m/s                        | Weighted, rolling                       |
| Cross speed               | v₀ = 20–28 m/s                        | Driven cross; lofted = 14–20 m/s        |
| Shot on target (foot)     | v₀ = 25–38 m/s                        | 28–32 m/s typical                       |
| Penalty                   | v₀ = 28–36 m/s                        |                                         |
| Clearance / punt          | v₀ = 22–32 m/s, angle 30–45°         | Lofted, high arc                        |
| Header (attacking)        | v₀ = 8–14 m/s                         |                                         |
| Header (defensive)        | v₀ = 10–18 m/s, angle 35–50°         |                                         |
| Deceleration formula      | v(t) = v₀ – μg·t  (rolling)          | v(t) = v₀·e^(–κt) (airborne)           |
| Time to stop (short pass) | ≈ 6–9 s at 15 m/s on dry grass        |                                         |
| Spin / curl               | Magnus force: F = k·ω×v               | Affects aerial trajectory               |

### Player Physics

| Property            | Position            | Value                             |
|---------------------|---------------------|-----------------------------------|
| Sprint speed        | Forward / Winger    | 9.0–10.5 m/s                     |
| Sprint speed        | Midfielder          | 8.0–9.5 m/s                      |
| Sprint speed        | Defender            | 7.5–9.0 m/s                      |
| Sprint speed        | Goalkeeper          | 6.0–8.0 m/s                      |
| Jog / press speed   | All outfield        | 4.0–5.5 m/s                      |
| Walk / shape hold   | All outfield        | 1.5–2.5 m/s                      |
| Acceleration        | All outfield        | 4.0–6.5 m/s²  (0→max in 1.5–2 s)|
| Deceleration        | All outfield        | 5.0–7.0 m/s²  (stop from sprint) |
| Jump height         | All outfield        | 0.4–0.9 m above ground           |
| Turning radius      | Sprint → direction  | 2.0–4.0 m (speed dependent)      |
| Stamina depletion   | Sprint (per second) | Condition –0.25%/s at max sprint |

### Ball-Carrying (Dribble) Physics

```
Ball stays within 0.3–0.8 m of carrier foot
Touch interval    : 0.4–0.8 s between touches at jog; 0.25–0.45 s at sprint
Carrier speed     : 85–92% of sprint max (ball control penalty)
Direction change  : Ball momentum carries 0.15–0.35 s after body turn
Dispossession zone: Any defender within 0.8 m lateral, < 1.5 m ahead
```

---

## FORMATION DEFINITIONS

### Formation: Own Half (Pre-kickoff / Deep Defensive Shape)
All 11 players inside own half (x < 52.5 for Team A).

```
Team A — 4-3-3 — Own Half
GK  : ( 5, 34)
RB  : (18, 56)  CB  : (16, 42)  CB  : (16, 26)  LB  : (18, 12)
RCM : (28, 54)  CM  : (26, 34)  LCM : (28, 14)
RW  : (40, 62)  ST  : (38, 34)  LW  : (40,  6)

Team B — 4-4-2 — Own Half
GK  : (100, 34)
LB  : ( 87, 56)  CB  : ( 89, 42)  CB  : ( 89, 26)  RB  : ( 87, 12)
LM  : ( 77, 60)  LCM : ( 76, 44)  RCM : ( 76, 24)  RM  : ( 77,  8)
ST  : ( 68, 42)  ST  : ( 68, 26)
```

### Formation: Both Halves (Attacking Build-Up Spread)
Team in possession pushes into both halves.

```
Team A — 4-3-3 — Both Halves (attacking)
GK  : (  5, 34)
RB  : ( 28, 62)  CB  : ( 22, 44)  CB  : ( 22, 24)  LB  : ( 28,  6)
RCM : ( 45, 58)  CM  : ( 40, 34)  LCM : ( 45, 10)
RW  : ( 68, 66)  ST  : ( 62, 34)  LW  : ( 68,  2)

Team B — 4-4-2 — Both Halves (defensive block while A attacks)
GK  : (100, 34)
LB  : ( 80, 56)  CB  : ( 82, 42)  CB  : ( 82, 26)  RB  : ( 80, 12)
LM  : ( 70, 58)  LCM : ( 68, 44)  RCM : ( 68, 24)  RM  : ( 70, 10)
ST  : ( 60, 40)  ST  : ( 60, 28)
```

---

## HIERARCHICAL EVENT TAXONOMY

```
MATCH
│
├── PHASE EVENTS  (trigger full team state changes)
│   ├── PreMatch
│   ├── KickOff
│   ├── HalfTime
│   ├── SecondHalfKickOff
│   └── FullTime
│
├── MACRO EVENTS  (trigger both teams' patterns)
│   ├── BuildUp        → Attacking team: BuildUp pattern
│   │                    Defending team: Defensive shape
│   ├── PressHigh      → Pressing team: HighPress pattern
│   │                    Pressed team:  BuildUpUnderPressure
│   ├── AttackSequence → Attacking team: chosen attacking pattern
│   │                    Defending team: chosen defensive pattern
│   ├── CounterAttack  → Transitioning team: Counter pattern (3–5 players)
│   │                    Other team:         TransitionDefense
│   ├── SetPiece       → Specific set-piece formation (Corner/FK/Penalty)
│   ├── PossessionLoss → Triggers TransitionDefense + CounterAttack
│   └── Goal           → Scorer team celebration; conceding team reset
│
├── MID EVENTS  (trigger 2–5 players)
│   ├── Pass (short / long / through / switch)
│   ├── Dribble
│   ├── Cross
│   ├── Shot (foot / header)
│   ├── Tackle (standing / sliding)
│   ├── Interception
│   ├── Clearance
│   ├── Foul
│   ├── Header (attacking / defensive)
│   └── GKDistribution (kick / throw / roll)
│
└── MICRO EVENTS  (single player)
    ├── FirstTouch
    ├── BallControl
    ├── BodyShapeAdjust
    ├── PositionRun (forward / lateral / dropping)
    ├── PressureTrap
    └── Recover (sprint back to position)
```

### Event → Action → Physics Chain

```
EVENT triggers:
  1. Pattern activation for both teams (player TARGET POSITIONS update)
  2. Each player begins moving from current → target (own speed, own acceleration)
  3. Ball physics execute (if event involves ball)

ACTION triggers:
  1. 1–5 players directly involved
  2. Their physics execute immediately
  3. Teammates adjust positions reactively (within 0.5–1.5 s)

Ball Physics execute:
  1. v₀ set from action type
  2. Direction vector computed from origin → target
  3. Ball decelerates per friction/drag each timestep (Δt = 0.016 s)
  4. Bounce computed if ball hits ground at angle < 30°
  5. GK / defender intercept window computed (ball trajectory vs player sprint)
```

---

## 90-MINUTE MATCH SIMULATION

**Teams:**
- **Team A** (Home): 4-3-3 | Attacking play style | Red
  - GK: Reyes | RB: Diaz | CB: Santos | CB: Ferreira | LB: Novak
  - RCM: Müller | CM: Costa | LCM: Ito
  - RW: Okafor | ST: Dembélé | LW: Traoré

- **Team B** (Away): 4-4-2 | Defensive play style | Blue
  - GK: Wagner | RB: Park | CB: Mbaye | CB: Hristov | LB: Ekuban
  - RM: Saleh | RCM: Varga | LCM: Ortiz | LM: Petrov
  - ST: Jørgensen | ST: Alves

---

### 00:00 — PRE-MATCH — EVENT 1: Formation Set

**PreMatch Activated:**
Both teams occupy their own halves. Zero ball velocity. Zero player velocity.

```
TEAM A — Own Half Formation (4-3-3)
  GK  Reyes     → (  5, 34)  [stationary]
  RB  Diaz      → ( 18, 56)  [stationary]
  CB  Santos    → ( 16, 42)  [stationary]
  CB  Ferreira  → ( 16, 26)  [stationary]
  LB  Novak     → ( 18, 12)  [stationary]
  RCM Müller    → ( 28, 54)  [stationary]
  CM  Costa     → ( 26, 34)  [stationary]
  LCM Ito       → ( 28, 14)  [stationary]
  RW  Okafor    → ( 40, 62)  [stationary]
  ST  Dembélé   → ( 38, 34)  [stationary]
  LW  Traoré    → ( 40,  6)  [stationary]

TEAM B — Own Half Formation (4-4-2)
  GK  Wagner    → (100, 34)  [stationary]
  LB  Ekuban    → ( 87, 56)  [stationary]
  CB  Mbaye     → ( 89, 42)  [stationary]
  CB  Hristov   → ( 89, 26)  [stationary]
  RB  Park      → ( 87, 12)  [stationary]
  LM  Petrov    → ( 77, 60)  [stationary]
  LCM Ortiz     → ( 76, 44)  [stationary]
  RCM Varga     → ( 76, 24)  [stationary]
  RM  Saleh     → ( 77,  8)  [stationary]
  ST  Jørgensen → ( 68, 42)  [stationary]
  ST  Alves     → ( 68, 26)  [stationary]

BALL: (52.5, 34)  |  v=0 m/s
```

---

### 00:01–00:03 — KICK-OFF — EVENT 2

**Referee whistle → KickOff Activated (Team A wins toss)**

```
ACTION 2a: Dembélé taps ball to Costa
  PLAYERS : ST Dembélé, CM Costa
  POSITIONS: Dembélé (52.5, 34) → Costa (50.5, 34)
  BALL PHYSICS:
    v₀ = 8 m/s  |  direction = (−1.0, 0.0)  |  distance = 2.0 m
    decel = 1.9 m/s²  |  rolling time = 4.2 s
    Ball arrives Costa in 0.25 s  |  v_arrive = 7.5 m/s

ACTION 2b: Both teams spread to Both-Halves formation
  TEAM A — transition: Own Half → Both Halves (possession build-up)
    All players begin walking/jogging to target positions
    Transition duration: ~4–8 s (back line walks, forwards sprint)

    GK  Reyes     : (  5, 34) → (  5, 34)  [holds]
    RB  Diaz      : ( 18, 56) → ( 28, 62)  jog 3.5 m/s  |  ETA 3.5 s
    CB  Santos    : ( 16, 42) → ( 22, 44)  walk 2.0 m/s |  ETA 3.2 s
    CB  Ferreira  : ( 16, 26) → ( 22, 24)  walk 2.0 m/s |  ETA 3.2 s
    LB  Novak     : ( 18, 12) → ( 28,  6)  jog 3.5 m/s  |  ETA 3.2 s
    RCM Müller    : ( 28, 54) → ( 45, 58)  jog 4.0 m/s  |  ETA 4.5 s
    CM  Costa     : ball at (50.5,34)       [holds ball, scans]
    LCM Ito       : ( 28, 14) → ( 45, 10)  jog 4.0 m/s  |  ETA 4.4 s
    RW  Okafor    : ( 40, 62) → ( 68, 66)  sprint 9.5 m/s| ETA 2.9 s
    ST  Dembélé   : ( 52, 34) → ( 62, 34)  jog 5.0 m/s  |  ETA 2.0 s
    LW  Traoré    : ( 40,  6) → ( 68,  2)  sprint 9.8 m/s| ETA 2.9 s

  TEAM B — transition: Own Half → Both Halves (defensive organisation)
    B closes midfield gap, does NOT push past halfway

    GK  Wagner    : (100, 34)              [holds]
    LB  Ekuban    : ( 87, 56) → ( 80, 56)  walk 2.0 m/s |  ETA 3.5 s
    CB  Mbaye     : ( 89, 42) → ( 82, 42)  walk 2.0 m/s |  ETA 3.5 s
    CB  Hristov   : ( 89, 26) → ( 82, 26)  walk 2.0 m/s |  ETA 3.5 s
    RB  Park      : ( 87, 12) → ( 80, 12)  walk 2.0 m/s |  ETA 3.5 s
    LM  Petrov    : ( 77, 60) → ( 70, 58)  jog 3.5 m/s  |  ETA 2.0 s
    LCM Ortiz     : ( 76, 44) → ( 68, 44)  jog 3.5 m/s  |  ETA 2.3 s
    RCM Varga     : ( 76, 24) → ( 68, 24)  jog 3.5 m/s  |  ETA 2.3 s
    RM  Saleh     : ( 77,  8) → ( 70, 10)  jog 3.5 m/s  |  ETA 2.1 s
    ST  Jørgensen : ( 68, 42) → ( 60, 40)  jog 4.5 m/s  |  ETA 1.8 s
    ST  Alves     : ( 68, 26) → ( 60, 28)  jog 4.5 m/s  |  ETA 1.8 s

CONSEQUENT EVENTS:
  → EVENT 3: Costa receives, scans, initiates build-up
```

---

### 00:04–00:08 — BUILD-UP — EVENT 3

**Team A activates: Possession Build-Up Pattern**
**Team B activates: Compact Mid-Block Defensive Pattern**

```
ACTION 3a: Costa receives ball at (50.5, 34), first touch controls south
  PLAYER  : CM Costa
  POSITION: (50.5, 34) → body turns 15° southward
  PHYSICS :
    Ball v = 7.5 m/s on arrival → foot trap; ball v = 0 m/s
    Costa body rotation: 90°/s angular velocity; settles in 0.17 s

ACTION 3b: Costa scans left, passes to LCM Ito
  PLAYER  : CM Costa → LCM Ito
  POSITIONS: Costa (50.5, 34) → Ito arriving at (45, 10)
  BALL PHYSICS:
    v₀ = 14 m/s  |  direction vector = (−0.36, −0.93)  |  distance = 26 m
    decel = 1.9 m/s²  |  travel time = 2.0 s  |  v_arrive = 10.2 m/s
    Ito positions himself at (45, 10), takes first touch

  TEAM A — Possession Build-Up (triggers on ball moved to left flank):
    RB  Diaz      : ( 28, 62) → holds width, edges to (30, 64)  walk
    CB  Santos    : ( 22, 44) → (20, 45)  minimal shift, hold shape
    CB  Ferreira  : ( 22, 24) → (20, 22)  holds
    LB  Novak     : ( 28,  6) → overlapping run begins → (42, 4)  jog 4.5 m/s | ETA 3.1 s
    RCM Müller    : ( 45, 58) → (48, 56)  shifts right slightly
    CM  Costa     : ( 50, 34) → (46, 30)  drops to support  walk
    LCM Ito       : receives ball at (45, 10)
    RW  Okafor    : ( 68, 66) → holds wide, edges (70, 65)
    ST  Dembélé   : ( 62, 34) → (58, 36)  links left, holds penalty area edge
    LW  Traoré    : ( 68,  2) → (64,  4)  tucks inside to create space for Novak

  TEAM B — Compact Mid-Block (triggered by A reaching B's half):
    ST  Jørgensen : ( 60, 40) → (56, 38)  screens Costa's passing lane
    ST  Alves     : ( 60, 28) → (56, 26)  mirrors Jørgensen
    LM  Petrov    : ( 70, 58) → (65, 56)  tracks LB Novak's run
    LCM Ortiz     : ( 68, 44) → (62, 42)  closes left half-space
    RCM Varga     : ( 68, 24) → (62, 22)  closes right half-space  
    RM  Saleh     : ( 70, 10) → (66, 10)  monitors Traoré
    LB  Ekuban    : ( 80, 56) → (75, 58)  holds defensive line
    CB  Mbaye     : ( 82, 42) → (82, 42)  holds
    CB  Hristov   : ( 82, 26) → (82, 26)  holds
    RB  Park      : ( 80, 12) → (78, 10)  tighter on Traoré
    GK  Wagner    : (100, 34) → (100, 34) reads ball position

CONSEQUENT EVENTS:
  → EVENT 4: Ito on ball, Novak overlapping
```

---

### 00:09–00:14 — EVENT 4: Left Flank Attack Begins

**Team A activates: Wing Play (Left) Pattern**
**Team B activates: Funnel Defend (Force Wide) Pattern**

```
ACTION 4a: Ito carries ball from (45, 10) → (52, 8)
  PLAYER : LCM Ito
  PHYSICS: Dribble at 6.5 m/s; ball touches at 0.4 s interval
           Ball stays 0.5 m south of Ito's right foot
           Body lean 8° southward into open space

ACTION 4b: Novak overlap run reaches (52, 3)
  PLAYER : LB Novak
  PHYSICS: Sprint 8.2 m/s | acceleration phase 0–1.5 s at 5 m/s²
           Angle of run: 15° inward from touchline

ACTION 4c: Petrov (B's LM) closes Ito
  PLAYER : LM Petrov → (55, 11)  sprint intercept
  PHYSICS: Sprint 8.8 m/s | closing distance 13 m | ETA 1.5 s
           Approach angle: 35° to deny inside pass

ACTION 4d: Ito plays wall-pass to Novak
  PLAYERS: Ito → Novak
  BALL PHYSICS:
    v₀ = 16 m/s | direction (−0.1, −0.99) | distance = 5 m
    travel time = 0.32 s | v_arrive = 15.4 m/s
    Novak one-touch at (52, 3)

ACTION 4e: Novak receives at (52, 3), cuts inside at sprint
  PLAYER : LB Novak
  PHYSICS: First touch redirects ball east; 45° inside cut
           Speed drop: 8.2 m/s → 6.0 m/s during touch | recover 0.8 s
           Novak at (54, 5) heading toward (64, 10)

  TEAM A — Wing Play Left (Novak carries into B's third):
    LW  Traoré    : (64, 4) → (70, 12)  diagonal run, inside channel  sprint 9.8 m/s
    ST  Dembélé   : (58, 36) → (64, 38)  diagonal near post run       sprint 9.2 m/s
    RW  Okafor    : (70, 65) → (72, 62)  stays wide for switch option
    RCM Müller    : (48, 56) → (56, 50)  supports right channel
    CM  Costa     : (46, 30) → (52, 34)  box-to-box, enters midfield
    LCM Ito       : (52, 10) → (58, 14)  follows overlap, supports
    CB  Santos    : (20, 44) → (22, 44)  holds high line
    CB  Ferreira  : (20, 22) → (22, 24)  holds
    RB  Diaz      : (30, 64) → (32, 62)  holds opposite flank
    GK  Reyes     : ( 5, 34)              holds

  TEAM B — Funnel Defend (Novak inside B's third):
    RB  Park      : (78, 10) → (72,  8)  sprint to close Novak   8.5 m/s
    CB  Hristov   : (82, 26) → (78, 20)  diagonal cover behind Park
    CB  Mbaye     : (82, 42) → (80, 38)  centrally compact
    RM  Saleh     : (66, 10) → (68, 10)  doubles on Novak with Park
    RCM Varga     : (62, 22) → (65, 24)  seals central lane
    LCM Ortiz     : (62, 42) → (64, 40)  blocks Dembélé channel
    ST  Alves     : (56, 26) → (60, 28)  screens backward pass
    ST  Jørgensen : (56, 38) → (60, 36)  screens backward pass

CONSEQUENT EVENTS:
  → EVENT 5: Novak trapped wide; attempts cross
```

---

### 00:15–00:20 — EVENT 5: First Cross Attempt

**Team A: Cross Pattern activated**
**Team B: Defensive Header / Box Clearance activated**

```
ACTION 5a: Novak crosses from (64, 8) — driven low cross
  PLAYER : LB Novak
  BALL PHYSICS:
    v₀ = 26 m/s | angle = 22° above horizontal | spin = backspin 4 rev/s
    Direction vector = (0.82, 0.57) — targets near-post zone (80, 35)
    Flight arc: peak at (72, 20), h=3.8 m | lands (80, 35) at t=1.2 s

ACTION 5b: Dembélé near-post run — times arrival at (79, 36)
  PLAYER : ST Dembélé
  PHYSICS: Sprint begun at 00:13 | covers 15 m in 1.6 s = 9.4 m/s
           Arrives (79, 36) at t=00:16.6 | contact height = 1.2 m (jump 0.5 m)
           Mbaye arrives same zone at 00:16.8 — 0.2 s late

ACTION 5c: Dembélé header — near post flick
  PLAYER : ST Dembélé → header toward (105, 34)
  BALL PHYSICS:
    v₀ = 11 m/s | direction (0.97, −0.24) — near-post driven
    Height off ground: 1.7 m at contact; descending arc
    Trajectory: (79, 36) → (95, 32) → bounces at (98, 31)
    Bounce: ground contact angle 18° | e=0.65 | v_post = 7.2 m/s
    Heading toward (105, 30)

ACTION 5d: GK Wagner dives right
  PLAYER : GK Wagner
  PHYSICS: Wagner starts (100, 34); reads header at 00:16.7
           Dive direction: (1.0, −0.4) | dive speed = 6.5 m/s
           Reaches (104, 32) at t=00:17.3 — ball arrives (105, 30) at 00:17.4
           SAVE: ball deflected over bar; hand contact at (104.8, 31.2)

  TEAM A — Cross Box Entry:
    RW  Okafor    : (72, 62) → (76, 60)  angles in from far post
    RCM Müller    : (56, 50) → (64, 48)  attacks second ball edge of box
    CM  Costa     : (52, 34) → (60, 34)  penalty spot support
    LCM Ito       : (58, 14) → (64, 20)  arrives late box

  TEAM B — Box Defence:
    CB  Mbaye     : (80, 38) → (79, 37)  attempted block (0.2 s late)
    CB  Hristov   : (78, 20) → (80, 28)  holds back post
    LB  Ekuban    : (75, 58) → (76, 56)  front post cover
    RCM Varga     : (65, 24) → (68, 26)  second ball position
    LCM Ortiz     : (64, 40) → (66, 38)  second ball position

CONSEQUENT EVENTS:
  → EVENT 6: Corner kick — Team A
```

---

### 00:20–00:26 — EVENT 6: Corner Kick

**Team A: Corner Set Piece Pattern**
**Team B: Zonal Corner Defence**

```
CORNER KICK: Ball placed at (105, 68) — left/south corner flag
  Kicker: LW Traoré

ACTION 6a: Traoré inswing corner
  BALL PHYSICS:
    v₀ = 24 m/s | angle = 28° | inswing spin = 8 rev/s clockwise
    Magnus force bends ball left (toward goal)
    Peak height: 5.2 m at (98, 58) | t=0.6 s
    Target zone: (90, 36) | arrival t=1.7 s | v_arrive = 18 m/s

TEAM A — Near-Post Run / Far-Post Run / Penalty Spot:
  RW  Okafor    : (76, 60) → runs near post (88, 42) sprint 9.5 m/s | ETA 1.3 s
  ST  Dembélé   : (79, 36) → (89, 34) penalty spot diagonal  sprint 9.2 m/s
  RCM Müller    : (64, 48) → (89, 42)  attacking far corner  sprint 8.8 m/s
  CM  Costa     : (60, 34) → (84, 34)  edge of area second ball
  LCM Ito       : (64, 20) → (84, 28)  far post  jog 5.0 m/s
  RB  Diaz      : (32, 62) → (76, 60)  edge of box left  jog
  LB  Novak     : (64,  8) → (78, 14)  joins attack, guards switch
  CB  Santos    : (22, 44) → (80, 46)  set piece run       jog
  CB  Ferreira  : (22, 24) → (78, 26)  hold back (cover counter)
  GK  Reyes     : ( 5, 34) → (24, 34)  guards long counter

TEAM B — Zonal Marking:
  CB  Mbaye     : defends (88, 36) zone  [front post]
  CB  Hristov   : defends (91, 32) zone  [back post]
  LB  Ekuban    : defends (89, 42) zone  [near post]
  RB  Park      : defends (87, 28) zone  [gap zone]
  LM  Petrov    : (84, 58) [blocks near-post crossing angle]
  RCM Varga     : (83, 44) second ball zone
  LCM Ortiz     : (83, 28) second ball zone
  RM  Saleh     : (80, 14) counter threat / edge of area
  ST  Jørgensen : (78, 40) edge of box blocker
  ST  Alves     : (78, 26) counter-attack runner (hangs back)
  GK  Wagner    : (96, 34) [line position for inswing]

ACTION 6b: Okafor flick near post — deflects wide
  COLLISION: Ball (88, 42) | Okafor head contact | Mbaye blocks body
  PHYSICS: Ball v = 18 m/s | Okafor head adds +2 m/s redirect
            Deflection angle: 25° | v_post = 12 m/s | goes wide (100, 28)
  RESULT: Goal kick — Team B

CONSEQUENT EVENTS:
  → EVENT 7: GK Wagner distribution — Team B
```

---

### 00:27–00:33 — EVENT 7: GK Distribution — Team B Counter Seed

**Team B activates: GK Build-Up Long Distribution**
**Team A activates: High Press Response**

```
ACTION 7a: Wagner takes long kick to ST Jørgensen
  PLAYER : GK Wagner
  BALL PHYSICS:
    v₀ = 28 m/s | angle = 38° | direction (−0.82, +0.12)
    Peak height: 18 m at (80, 36) | t=1.8 s
    Lands: (55, 37) at t=3.6 s | v_land = 21 m/s
    First bounce: angle 38° | e=0.65 | v_post_bounce = 13.7 m/s
    Rolling toward (48, 37) | stops at t=5.2 s

ACTION 7b: Aerial duel — CB Santos vs ST Jørgensen at (55, 37)
  PLAYERS : Santos (heading south), Jørgensen (heading north)
  PHYSICS:
    Santos jump height: 0.75 m | contact h = 2.3 m  
    Jørgensen jump: 0.68 m | contact h = 2.1 m  
    Santos wins header | redirects ball south: v₀=11 m/s direction (−0.5, −0.5)
    Ball → (50, 32)

  TEAM A — High Press (triggers when B has ball in A's half):
    ST  Dembélé   : (89, 34) → (75, 34)  presses Wagner immediately sprint 9.2 m/s
    LW  Traoré    : (105, 68) → (80, 58) sprint back toward B's line
    RW  Okafor    : (88, 42) → (75, 42)  press B's defenders
    RCM Müller    : (84, 34) → (70, 40)  screens B midfield
    CM  Costa     : (84, 34) → (68, 34)  press Varga/Ortiz
    LCM Ito       : (84, 28) → (68, 28)  press right side of midfield
    [Back four hold high defensive line at x=22]

  TEAM B — Long Ball Escape (bypass press):
    ST  Alves     : (78, 26) → (55, 30)  target man run for long ball
    LM  Petrov    : (84, 58) → (60, 54)  supports left flank recovery
    RCM Varga     : (83, 44) → (60, 40)  tracks back into space
    LCM Ortiz     : (83, 28) → (60, 24)  tracks back

ACTION 7c: Loose ball at (50, 32) — CM Costa arrives first
  PLAYER : CM Costa | sprint 5.0 m/s | arrives (50, 32) in 0.4 s
  Ball control: first touch east; carries to (53, 34)

CONSEQUENT EVENTS:
  → EVENT 8: Team A attacks from midfield — 55/45 transition
```

---

### 00:34–00:42 — EVENT 8: Midfield Combination Play

**Team A activates: Central Combination / Positional Play Pattern**
**Team B activates: Mid-Block Compactness Pattern**

```
ACTION 8a: Costa → Müller (right half-space)
  BALL PHYSICS:
    v₀ = 15 m/s | direction (0.38, 0.92) | distance = 18 m
    decel = 1.9 m/s² | travel = 1.3 s | v_arrive = 12.5 m/s
    Müller at (56, 50) — receives in stride

ACTION 8b: Müller carries east, draws LCM Ortiz pressure
  PLAYER : Müller dribble (56, 50) → (61, 52)
  PHYSICS: 6.8 m/s ball carry | Ortiz closes from (64, 40) at 7.5 m/s
           Pressure cone 2.5 m → Müller touch interval 0.35 s
           Ortiz arrives at Müller in 1.8 s → Müller plays off early

ACTION 8c: Müller plays first-time to Okafor (right wing)
  BALL PHYSICS:
    v₀ = 19 m/s | direction (0.2, 0.98) | distance = 15 m
    travel = 0.85 s | v_arrive = 17.4 m/s
    Okafor (72, 65) — receives, running south → north

  TEAM A — Combination Play (B's midfield breached right side):
    RW  Okafor    : (72, 65) → carries along right flank toward (78, 66)
    ST  Dembélé   : (62, 34) → (72, 38) diagonal penalty area run
    LW  Traoré    : (68, 4)  → (72, 14) inside diagonal
    RCM Müller    : (61, 52) → (66, 50) continues overlap run
    CM  Costa     : (53, 34) → (60, 34) box entry
    LCM Ito       : (52, 14) → (58, 18) support right
    LB  Novak     : (38, 8)  → (48, 10) pushes into play

  TEAM B — Compact Block (Okafor on right):
    LB  Ekuban    : (80, 56) → (75, 62) tracks Okafor width
    CB  Mbaye     : (82, 42) → (80, 46) shifts right
    LM  Petrov    : (65, 56) → (70, 60) cuts Okafor inside lane
    LCM Ortiz     : (68, 42) → (70, 44) holds right block

ACTION 8d: Okafor 1v1 vs Ekuban — dribble attempt
  PLAYER : Okafor vs Ekuban
  PHYSICS:
    Okafor speed: 9.0 m/s | touch at 0.3 s interval | body feint 60°
    Ekuban reactive distance: 0.9 m | sprint pursuit 8.4 m/s
    Okafor knocks ball (80, 64) past Ekuban's right side at 8 m/s
    Okafor sprint: 10.2 m/s | body turns 25° in 0.4 s
    Gap created: 1.3 m | Okafor clear

ACTION 8e: Okafor crosses from (82, 66) — near-post driven
  BALL PHYSICS:
    v₀ = 27 m/s | angle = 12° | topspin 6 rev/s
    Low driven cross: flight arc flat | peak h=1.4 m
    Target: (92, 38) | travel time = 1.1 s | v_arrive = 24.8 m/s

ACTION 8f: Dembélé near-post run times it perfectly
  PLAYER : ST Dembélé (72, 38) → (91, 38) sprint 9.2 m/s | ETA 2.1 s
  Contact: (91, 38) at t=00:41.1 | ball arrives t=00:41.3 — 0.2 s late
  CB Hristov arrives (91, 32): intercepts at (91, 34) at t=00:41.2
  CLEARANCE: Hristov shin block | ball deflects (0.68, −0.73) at 14 m/s
             Ball lands (96, 24) | rolls toward (100, 18)

CONSEQUENT EVENTS:
  → EVENT 9: Team B clears and launches counter
```

---

### 00:42–00:50 — EVENT 9: Counter Attack — Team B

**Team B activates: Counter Attack Pattern (Rapid Transition)**
**Team A activates: Transition Defence (Sprint Back)**

```
ACTION 9a: RB Park picks up loose ball at (99, 20)
  PLAYER : Park sprint from (80, 12) → (99, 20) | 8.8 m/s | arrives in 2.2 s
  Ball control: first touch redirects ball forward (west); carries (99, 20) → (95, 22)

ACTION 9b: Park plays quick through to ST Alves
  BALL PHYSICS:
    v₀ = 20 m/s | direction (−0.95, 0.31) | distance = 34 m
    travel = 2.1 s | decel = 1.9 m/s² | v_arrive = 16 m/s
    Alves target: (65, 32) — sprint run from (60, 28) heading northeast
    Alves speed: 9.3 m/s | arrives (65, 32) at t=00:44.6 — in stride

  TEAM B — Counter Attack (Alves receives, 3v3 situation):
    ST  Alves     : (65, 32) → sprints toward (52, 34) carrying ball
    ST  Jørgensen : (58, 38) → (52, 42) overlaps Alves left
    LM  Petrov    : (68, 58) → (56, 52) left channel sprint 9.0 m/s
    [Rest of B hold shape — counter security]

  TEAM A — Transition Defence (triggered by losing ball high):
    RCM Müller    : (66, 50) → SPRINT BACK → (52, 48) | 9.5 m/s | ETA 1.5 s
    CM  Costa     : (60, 34) → SPRINT BACK → (50, 34) | 9.2 m/s | ETA 1.1 s
    LCM Ito       : (58, 18) → SPRINT BACK → (48, 22) | 9.0 m/s | ETA 1.1 s
    CB  Santos    : (22, 44) → (30, 40) quick advance to cover  jog 5.0 m/s
    CB  Ferreira  : (22, 24) → (30, 28) quick advance to cover
    RB  Diaz      : (32, 62) → SPRINT BACK → (28, 54) | 8.8 m/s
    LB  Novak     : (48, 10) → SPRINT BACK → (30, 14) | 8.5 m/s
    ST  Dembélé   : (72, 38) → (60, 36) jog back (conserves energy)
    RW  Okafor    : (82, 66) → (70, 56) jog back
    LW  Traoré    : (72, 14) → (62, 16) jog back

ACTION 9c: Alves 1v1 vs Costa at centre circle (52, 34)
  PLAYERS: Alves vs Costa
  PHYSICS:
    Alves approach: 8.2 m/s dribble south of Costa
    Costa slide tackle from (50, 34): slide at 7.0 m/s | angle 38°
    Tackle: Costa trips Alves — FOUL
    Alves falls: momentum 8.2 m/s → tumbles 2.1 m → stops (54, 36)
    Ball: knocked west by Costa's foot | v = 3.5 m/s | rolls to (47, 34)

CONSEQUENT EVENTS:
  → EVENT 10: Free Kick — Team B (centre circle, 52, 34)
```

---

### 00:50–00:58 — EVENT 10: Free Kick Team B (Own Half)

```
ACTION 10a: Free kick quick tap — Alves to Jørgensen
  BALL PHYSICS:
    v₀ = 12 m/s | short pass north | direction (0.0, 1.0) | distance = 8 m
    travel = 0.68 s | v_arrive = 10.7 m/s

ACTION 10b: Jørgensen carries north, plays to Petrov wide left
  BALL PHYSICS:
    v₀ = 17 m/s | direction (0.26, 0.97) | distance = 18 m
    Petrov at (56, 52) — receives in stride
  
  TEAM B — Left Flank Build-Up (Petrov carries):
    LM  Petrov    : (56, 52) → (65, 58) carry | 6.5 m/s
    ST  Jørgensen : (52, 42) → (60, 44) support
    LCM Ortiz     : (62, 42) → (62, 38) holds central
    LB  Ekuban    : (80, 56) → (72, 58) advances left side
    GK  Wagner    : (100, 34) → (100, 34) watches

  TEAM A — Reorganised Shape (press middle, keep structure):
    RW  Okafor    : (70, 56) → (62, 58) closes Petrov
    RCM Müller    : (52, 48) → (55, 52) supports press
    CM  Costa     : (50, 34) → (52, 36) holds
    CB  Santos    : (30, 40) → (26, 42) resets
    CB  Ferreira  : (30, 28) → (26, 26) resets

ACTION 10c: Müller intercepts Petrov's through pass
  Petrov attempts through ball to Ekuban (68, 60)
  BALL PHYSICS:
    v₀ = 18 m/s | direction (0.47, 0.88) | distance = 12 m
    Müller at (55, 52) reads trajectory → sprint intercept (60, 56) 
    INTERCEPTION: Müller reaches (60, 56) at same time as ball | t=0.67 s

CONSEQUENT EVENTS:
  → EVENT 11: Team A counter from left (Müller with ball at 60, 56)
```

---

### 01:00–01:08 — EVENT 11: Team A Quick Counter Left

```
ACTION 11a: Müller passes first-time to Traoré
  BALL PHYSICS:
    v₀ = 22 m/s | direction (0.62, −0.78) | distance = 28 m
    travel = 1.5 s | v_arrive = 19.1 m/s
    Traoré (68, 18) receives in stride — running east

ACTION 11b: Traoré 1v1 vs RB Park at (72, 16)
  PHYSICS:
    Traoré: 10.1 m/s sprint carrying ball | first touch pushes ball east 1.2 m
    Park: 8.8 m/s closing | arrives from (80, 12) in 1.2 s
    Traoré feints inside (body angle 30°) then accelerates outside
    RESULT: Traoré past Park | clear at (78, 14) heading east

ACTION 11c: Traoré cutback from byline
  Traoré runs to (84, 6) — too tight angle | decides cutback
  BALL PHYSICS (cutback):
    v₀ = 20 m/s | direction (−0.57, 0.82) — diagonal back-cross
    Target zone: (78, 22) | travel = 0.9 s | v_arrive = 18.3 m/s

ACTION 11d: Dembélé runs in at (78, 22) — SHOT
  PLAYER : ST Dembélé
  PHYSICS:
    Approach: 8.5 m/s | ball arrives as Dembélé strikes
    Foot contact: right foot | contact angle = 18° off-ground
    SHOT v₀ = 32 m/s | direction (0.99, 0.14) | height 0.5 m at contact
    Target: low right corner (105, 29)
    Travel time = 0.65 s
    CB Hristov attempts block: 1.8 m away | dive covers 0.6 m in 0.65 s — MISSES
    SAVE: Wagner right-handed dive (100, 34) → (104, 29) in 0.65 s
          Reach: exactly 4.7 m — ball deflects off fingertips
    Ball deflection: (0.52, 0.85) at 8 m/s | hits post at (105, 32)
    POST rebound: e=0.72 | v_rebound = 5.8 m/s | direction (−0.9, 0.44)
    Ball rolls to (101, 35)

ACTION 11e: Ito follows up at (101, 35)
  Ito arrives at (100, 34) in 0.4 s | ball at (101, 35) v=3.2 m/s
  Ito slide shot: v₀ = 18 m/s | direction (1.0, 0.0)
  CB Mbaye clears from line: standing at (103, 36) | toe-kick clearance
  CLEARANCE: v₀ = 24 m/s | direction (−0.85, 0.52) | high punt
  Ball lands: (80, 48) at t=2.1 s

CONSEQUENT EVENTS:
  → EVENT 12: Team B build-up from CB clearance (12th minute begins)
```

---

### 01:10–05:00 — MINUTES 3–5: Sustained Possession Phase

*(Abbreviated summary — same event chain logic applies)*

```
Team B — Controlled Possession in Own Third (Mid-Block Shape)
  Multiple short passes: Wagner → Hristov → Mbaye → Varga → Ortiz → Alves
  Each pass: v₀ 10–14 m/s | distances 8–18 m | short triangles

  Team A — Reactive Press (presses above 60m line)
    Dembélé: screens CB-to-CB pass lane
    Traoré: press LB Ekuban
    Okafor: press RB Park

  RESULT: B circulates without penetration for 90 s
         Team A drops into mid-block after failed press

Minute 4: Varga plays long switch to RM Saleh (right wing)
  BALL PHYSICS: v₀ = 24 m/s | direction (−0.38, −0.93) | distance = 46 m
                travel = 2.3 s | v_arrive = 19.6 m/s | Saleh (72, 10) receives

Minute 4:30: Saleh cross → Jørgensen header — wide
  BALL PHYSICS (cross): v₀ = 22 m/s | inswing
  HEADER: Jørgensen (82, 34) | contact 1.9 m | v₀=9 m/s | wide right (110, 50)
  RESULT: Goal kick Team A (GK Reyes)

Minute 5: Reyes goal kick — long to Santos
  BALL PHYSICS: v₀ = 29 m/s | angle = 42° | distance = 55 m | lands (55, 38)
  Aerial: Santos wins vs Alves — possession back to Team A
```

---

### 05:00–12:00 — MINUTES 5–12: Team A Pressure / First Major Chance

```
Minute 6: Costa → Müller → Okafor flank combination
  PATTERN: Wing Play Right
  Okafor takes on Ekuban for second time | RESULT: wins, crosses low
  Cross deflects off CB Mbaye → corner (second corner, 6')

  CORNER 6': Traoré in-swinger → Costa far post header
  Costa header: v₀=8 m/s | blocked by Wagner | corner again
  
  SECOND CORNER: Cleared by Hristov header → Alves flick → B counter seed

Minute 7: B counter seed — Alves to Jørgensen to Petrov
  PETROV wide left | crosses toward Alves at far post
  CB Ferreira aerial duel | wins | clears to midfield (Ito)

Minute 8: Ito carries into B half | PATTERN: Central Attack
  Through ball attempt → intercepted Varga | B in possession

Minute 9: B possession — Ortiz fouls Traoré at (70, 18)
  FOUL: sliding tackle from behind | v_collision = 4.2 m/s
  RESULT: Yellow card Ortiz | Free kick Team A (70, 18)

Minute 9:30: FREE KICK (70, 18) — short routine
  Ito → Costa | Costa shoots from (68, 26)
  SHOT: v₀ = 28 m/s | direction (0.95, 0.31) | height = 0.8 m
  B wall (4 players) at (76, 24) — BLOCKED
  Ball deflects to (68, 40) | Müller second ball
  Müller shoots: v₀ = 25 m/s | deflected by Varga over bar
  CORNER: Team A — (3rd corner)

Minutes 10–12: Sustained A attack — multiple clearances
  Team A stats: 7 corners, 4 shots, 72% possession
  Team B sits compact, no counter threat
  
Minute 12: First substitution signal from dugout (ignored — no sub yet)
```

---

### 12:00–20:00 — MINUTES 12–20: Phase Shift / Team B Emerge

```
Minute 12: Wagner distributes to Park (right flank build-up)
  PATTERN: B activates Compact Build → Right Side Width

  Park carries (80, 12) → (72, 14) | Saleh overlaps (72, 8)
  Ito tracks Saleh but angle opened to Alves in midfield
  
Minute 13: Park → Alves (55, 28) — first-time lay-off to Jørgensen
  BALL PHYSICS: short 12m pass | v₀=14 m/s | Jørgensen at (58, 36)
  Jørgensen first touch east | carries (60, 36)
  
Minute 14: PATTERN CHANGE — B counter (Jørgensen breaks through)
  Jørgensen past Ito (poor positioning) | 1v1 vs Ferreira at (50, 30)
  PHYSICS: Jørgensen 8.8 m/s | Ferreira intercept angle = 25°
  Ferreira slides: TACKLE SUCCESS | ball out for throw-in (50, 0)

Minute 15: Throw-in Team A (near south touchline)
  Novak long throw toward Costa | B wins header | Second ball Varga

Minute 16: B build again — Varga → Petrov switch (45m pass)
  BALL PHYSICS: v₀=24 m/s | diagonal 45m | travel=2.3s | Petrov (58, 58)
  Petrov carries left | Müller press | Petrov plays back to Ortiz

Minute 18: YELLOW CARD — Dembélé pressures Wagner, late
  FOUL: shirt pull in B penalty area — no penalty (not in box)
  Free kick B, (105, 34) zone — GK restart

Minutes 18–20: B possession 65% in this window
  A reorganises into 4-5-1 defensive shape temporarily
  Traoré drops to LM position, Dembélé lone striker
```

---

### 20:00–25:00 — MINUTES 20–25: First Goal

```
Minute 21: Team A free kick in midfield (71, 42)
  Ito plays short to Traoré at (68, 18)

Minute 21:30: PATTERN — Team A: Left Side Overload Attack
  Traoré carries (68, 18) → (75, 14)
  Novak overlaps to (72, 8) 
  Ito supports (70, 18)
  B PATTERN — Funnel Right (force Traoré inside)
    Park + Saleh double team (72, 10)

  Traoré knocks ball inside to Ito (70, 22)
  ITO first touch: carries one step | SHOOTS
  
MINUTE 22:18 — GOAL — Team A 1–0
  PLAYER : LCM Ito
  POSITION: (70, 22)
  SHOT PHYSICS:
    v₀ = 31 m/s | right foot | direction (0.97, 0.24) | height = 0.3 m (driven)
    Curl: slight fade — right to left at goal (Magnus: 3 rev/s sidespin)
    Distance = 35 m | travel time = 1.18 s
    Wagner positioning: (100, 34) — dives right (toward 30) in 0.85 s
    Ball reaches (105, 28) — Wagner's dive covers (100,34)→(105,30)
    Ball → bottom left corner (105, 28) — GOAL  ✓
    Reyes: 0.33 s reaction → dive → 1.7 m reach insufficient

  GOAL CELEBRATION — 15 s:
    All Team A players converge on Ito at (70, 22) → (80, 22) cluster
    Team B: Jørgensen and Alves jog back, heads down
    Team B GK: retrieves ball from net

  ALL PLAYERS RESET TO KICKOFF FORMATION:
    Team A: Own Half Formation (both sides)
    Team B: Kickoff Position (their turn to kick)
    Ball: (52.5, 34)
```

---

### 25:00–35:00 — MINUTES 25–35: B Responds

```
Minute 25: Team B Kickoff — activates: High Press to Win Ball Back
  Jørgensen taps to Alves | both make aggressive press on A's midfield
  
Minute 25:30: PATTERN — B: High Intensity Press
  Alves presses Costa immediately after kickoff
  All B midfielders push up 10m from own positions
  A: Build Under Pressure pattern — GK Reyes brought into play

Minute 26: Under pressure — Costa back-pass to Reyes
  BALL PHYSICS: v₀=12 m/s | direction (−1.0, 0.0) | distance=45m | lands (5,34)
  Jørgensen closes fast (8.8 m/s) | arrives Reyes area in 4.5 s
  Reyes clears long to Santos at (28, 44)

Minute 27: Santos plays wide to RB Diaz (32, 62)
  Diaz under pressure from LM Petrov — plays long to Okafor (68, 64)
  PATTERN shifts: A — Wing Play Right | B — Funnel Defend Left

Minute 28: Okafor vs Ekuban 1v1 — FOUL
  Ekuban brings down Okafor from behind | YELLOW CARD Ekuban
  Free kick: (68, 64) — wide right

Minute 29: WIDE FREE KICK — Diaz squares to Müller (60, 54)
  Müller half-volley cross — CB Hristov heads clear (high, 55m)
  Ball lands (40, 34) — contested

Minutes 30–33: B regain possession through Varga midfield battle
  Varga wins 2 duels vs Costa | B have 3-minute possession phase
  Costa foul on Varga (30:12): yellow card Costa (1st yellow)
  B free kick (54, 38): shot by Varga — WIDE (v₀=26 m/s, direction misses)

Minute 34: A build-up resumes after B's miss
  Back four + Costa re-establish shape | circulate for 45 seconds
  Testing B's right side through Traoré-Novak combination

Minute 35: End of high-press phase — B drops into mid-block 4-4-2
```

---

### 35:00–45:00 — MINUTES 35–45: Late First Half

```
Minute 35:30: Team A switch play — Santos plays long to Okafor (38m switch)
  BALL PHYSICS: v₀=26 m/s | high switch | travel=2.2s | Okafor (74, 64)

Minute 36: Okafor isolated 1v1 vs Petrov wide right
  DRIBBLE: Okafor feint + sprint | beats Petrov (9.6 m/s) outside
  Okafor cross (78, 66): LOW DRIVEN v₀=25 m/s | target (88, 36)
  Dembélé anticipates: sprint (76, 36)→(88, 36) | 9.0 m/s | ETA 1.3 s
  HEADER (on target): v₀=10 m/s | direction (0.98, −0.06)
  SAVE: Wagner full stretch | ball punched over bar | CORNER

Minute 36:30: CORNER — Team A (4th corner)
  In-swinger Traoré | CB Santos rises | HEADER → POST → rebounds out
  Müller follow-up blocked | B clear

Minute 37: B quick counter — Alves long sprint
  Alves from (56, 38) → sprint (45, 36) 9.3 m/s | through ball from Jørgensen
  CB Ferreira: running angle cuts Alves off at (44, 34)
  Ferreira sliding tackle: CLEAN — ball won, Alves goes down
  Alves stays down 40 seconds (minor knock, continues)

Minute 38: Ito plays through to Traoré (73, 10) — SHOT from tight angle
  SHOT: v₀=24 m/s | direction (0.97, 0.24) | height=0.6 m
  Wagner body blocks — deflected off shoulder → corner (5th corner)

Minutes 39–41: Three consecutive corners — all cleared
  Team B defensive set piece work: Hristov + Mbaye aerial dominance

Minute 42: PENALTY APPEAL — Dembélé vs Hristov in box
  Contact: Hristov's arm brushes Dembélé shoulder
  Referee: no penalty — play continues

Minute 43: Costa long shot from distance (48, 36)
  SHOT: v₀=29 m/s | direction (0.98, 0.2) | long range (57m)
  Wagner comfortable: positions centrally | catches at (100, 38) waist height

Minute 44: HALF TIME APPROACH — both teams drop tempo
  B: maintain possession, kill clock
  A: press lighter to conserve energy

Minute 45: STOPPAGE — 2 minutes indicated (+2)

Minute 45+1: B free kick (36, 12) — B goalkeeper kick
  Long throw Wagner → Alves (62, 28) | Santos heads away

Minute 45+2: HALF TIME — Score 1–0 Team A
  ALL PLAYERS → CENTRE CIRCLE / TUNNEL WALK
  Ball: (52.5, 34) | v=0 m/s
```

---

### HALF TIME — 45:00–46:00

```
HALF TIME EVENT:
  All 22 players exit pitch
  Tactical adjustments:
    Team A: Maintain 4-3-3, slightly deeper defensive line
    Team B: Manager changes to 4-3-3 (Saleh → Kovač) — remove RM, add RCM
  New positions defined for second-half shapes
```

---

### 46:00–48:00 — SECOND HALF KICK-OFF — EVENT 20

**Team B Kicks Off with new 4-3-3 shape**

```
SECOND HALF KICKOFF FORMATION:
Team B — 4-3-3 (after tactical change)
  GK  Wagner    : (100, 34)
  LB  Ekuban    : ( 87, 56)
  CB  Mbaye     : ( 89, 42)
  CB  Hristov   : ( 89, 26)
  RB  Park      : ( 87, 12)
  LCM Ortiz     : ( 77, 50)
  CM  Kovač     : ( 76, 34)  [SUBSTITUTED ON]
  RCM Varga     : ( 77, 18)
  LW  Petrov    : ( 68, 58)
  ST  Jørgensen : ( 68, 42)
  RW  Alves     : ( 68, 26)

Team A — resumes 4-3-3 (defensive half first)
  [same positions as own-half defensive formation]

ACTION: Jørgensen taps to Kovač | Kovač forward to Petrov immediately
  PATTERN B: High Tempo Attack (respond to 1-goal deficit)
  Petrov carries left (68, 58) → (62, 55) | presses space

ACTION: Ito presses Petrov — dispossessed
  Ito 8.5 m/s close | Petrov touch heavy → Ito steals at (60, 54)
  
ACTION: Ito to Okafor — A counter 2v2
  BALL PHYSICS: v₀=21 m/s | distance=28m | diagonal
  Okafor (74, 64) in stride | carries east
  
Minute 47: Okafor cross — Dembélé stretches — headers wide (2-0 chance missed)
```

---

### 48:00–58:00 — MINUTES 48–58: Team B Pressure Phase

```
Minute 48: B reorganise — press from front in waves
  PATTERN B: High Press Recovery System

Minute 49: Petrov wins ball vs Santos (high press success)
  Santos → Petrov pressure trap | loses ball at (22, 44)
  B immediate: Petrov → Jørgensen (14m pass) | Jørgensen shoots from (28, 40)
  SHOT: v₀=27 m/s | Reyes saves diving left | CORNER

Minute 50: CORNER Team B — Park in-swinger
  Jørgensen rises | header (88, 36) | on target | REYES SAVE palmed away

Minute 51: Second corner — Mbaye runs to near post | CLEARS by Santos

Minutes 52–54: B sustained right flank attacks
  Varga-Park-Alves triangle on right side
  LB Novak defending 1v2 | fouled (24, 12) | B free kick

Minute 54: FREE KICK (24, 12) — B lofted in
  BALL PHYSICS: v₀=26 m/s | angle=35° | inswing
  Jørgensen far post header: v₀=11 m/s | direction (−0.95, 0.31)
  Reyes tips over bar | CORNER (B's 3rd)

Minute 55: SUBSTITUTION — Team B: Alves OFF | Brennan ON
  Brennan (fresh legs, pace) → replaces Alves as RW in new 4-3-3
  All B players shift 2-3m — tactical shape recalibrates

Minute 56: Brennan immediately presses RB Diaz
  Diaz under pressure | plays back to Santos | Santos to Reyes

Minute 57: PATTERN — B: High Press + Pressing Trap (right flank)
  Park → Brennan double press on Reyes
  Reyes clears long | Hristov (!) heads own side

Minute 58: Ito carries (48, 18) — CENTRAL PLAY
  Ito → Costa link → Dembélé (62, 32)
  Dembélé turns on Hristov | DRIBBLE attempt

MINUTE 58:40: DEMBÉLÉ 1v1 ON GOAL — SECOND GOAL
  Dembélé (64, 32) past Hristov | 1v1 Wagner
  DRIBBLE: 8.8 m/s | ball 0.4 m ahead | Hristov lunges — MISS
  SHOT (lob attempt): v₀=19 m/s | angle=28° | direction (0.88, 0.0)
  Wagner rushes out: (100,34) → (94, 34) at 7.5 m/s
  Ball peak h=3.8m | Passes over Wagner at (96,34) height 2.9m
  Ball lands: (103, 33) | bounces (e=0.65) | rolls into goal net
  GOAL ✓ — Team A 2–0

  CELEBRATION: 15 s pause | Team B: heads visibly down
  RESET TO KICKOFF POSITIONS
```

---

### 60:00–70:00 — MINUTES 60–70: B Chase the Game

```
Minute 60: B KICKOFF — Kovač → Petrov immediately switches play
  PATTERN B: Direct Attack / Width Overload

Minute 61: SUBSTITUTION Team A — Ito OUT | Ferencz IN (defensive CM)
  Formation shift: 4-3-3 → 4-5-1 effectively (Ferencz screens)
  Ferencz position: (44, 32) — deepens midfield block

Minute 62: B: Kovač lofted ball to Jørgensen (68, 36)
  CB Santos aerial duel — WINS | headed to Ferreira
  Ferreira → Costa (52, 34)

Minute 63: B push high — OVERCOMMIT
  ST Jørgensen and 3 midfielders all above halfway (x<60)
  A long ball: Santos → Traoré (74, 10) — 2v1 counter

Minute 63:30: Traoré 2v1 with Dembélé vs Hristov
  CARRY: Traoré (74,10) → (82, 12) | 9.5 m/s
  DECISION: Dembélé at (80, 30) | 18m inside
  PASS: Traoré → Dembélé | v₀=16 m/s | direction (0.0, 1.0) | distance=18m
  Dembélé first touch turns east | SHOOTS from (80, 30)
  SHOT: v₀=30 m/s | direction (0.98, 0.2) | height=0.7m
  SAVE: Wagner diving right | good save | Corner

Minutes 64–67: A comfortable, recycling possession
  PATTERN A: Possession Based (5-6 passes before progressing)
  B FRUSTRATED — Brennan picks up yellow (67:20) shirt pull on Novak

Minute 68: SUBSTITUTION Team B — Petrov OUT | Romão ON (attacking CM)
  Team B shape: 3-4-3 (Romão adds box-to-box aggressiveness)

Minute 69: B RIGHT BACK Park overlapping run
  Park (80, 12) → (72, 8) | Brennan occupies Novak | 2v1 right
  B through ball → Park cross: v₀=23 m/s | inswing | target (88,34)
  Ferreira heads away | B corner (4th corner)

Minute 70: B corner — Romão runs to near post
  Mbaye attacked far post | HEADER from Mbaye (88, 26)
  GOAL? No — Santos heads off the line (100% clearance, 70:58)
  B second ball — Kovač SHOT from (82, 28)
  SHOT: v₀=24 m/s | BLOCKED by Ferencz | out for corner (5th B corner)
```

---

### 70:00–80:00 — MINUTES 70–80: B Pull One Back

```
Minute 71: B 5th corner — Romão crosses near post
  Jørgensen back-flick at (88, 42) | reaches Kovač (84, 28)
  Kovač volley: v₀=28 m/s | on target low left | REYES SAVE at right side
  Rebound: Brennan (82, 30) | SHOOTS at loose ball
  Reyes scrambles | CB Ferreira BLOCKS ON LINE
  Ball bounces to Varga (80, 22)
  VARGA SHOT: v₀=22 m/s | direction (0.97, 0.24) | height=0.4m
  GOAL ✓ — Team B 2–1 (Minute 71:30)

  Team B CELEBRATION: All B players rush to Varga
  Team A: heads down briefly | reset to kickoff
  RESET: Ball (52.5, 34)

Minute 72: KICKOFF Team A
  Costa passes back to Ferreira | slow circulation
  PATTERN A: Time management / Possession Based

Minutes 72–75: A circulate safely — B high press increases urgency
  B burning energy to press; A plays through with 4 CBs + GK
  Reyes long ball to Dembélé (3rd substitute target)

Minute 73: SUBSTITUTION Team A — Dembélé OUT | Suarez IN (striker, fresher)
  Suarez position: (64, 34) as lone striker

Minute 74: B: Jørgensen FOULS Santos (frustration) — yellow card Jørgensen
  Free kick A: (28, 44)
  Costa long ball to Suarez | B clear

Minute 75: B counter after clearance — Romão to Jørgensen (near yellow)
  Jørgensen 1v1 vs Ferreira | FOUL from behind — SECOND YELLOW CARD Jørgensen
  RED CARD — Jørgensen OFF | Team B reduced to 10 men

  TEAM B REORGANISE: 10-man 4-4-1 shape
  Brennan drops to right mid | Kovač holds centre | Romão wide left
  Alves... wait — Alves was subbed off (55') | Suarez replaces Brennan in B
  
  B 10-man shape:
    GK  Wagner  : (100, 34)
    LB  Ekuban  : ( 85, 54)
    CB  Mbaye   : ( 87, 40)
    CB  Hristov : ( 87, 28)
    RB  Park    : ( 85, 14)
    LM  Romão   : ( 73, 56)
    LCM Ortiz   : ( 72, 44)  
    RCM Kovač   : ( 72, 24)
    RM  Brennan : ( 73, 12)
    ST  Alves   : ( 62, 34)  [Lone striker]

  TEAM A — Attack vs 10 men:
    All players push 10–15m forward
    Full Width + Both Flanks + Box Entries
```

---

### 75:00–85:00 — MINUTES 75–85: A Press Numerical Advantage

```
Minute 76: PATTERN A — Overload Attack (vs 10 men)
  LB Novak + LW Traoré left-side 2v1 vs Brennan
  RB Diaz + RW Okafor right-side 2v1 vs Romão
  Both CMs pushing into box constantly

Minute 77: Okafor cross (84, 62) — Suarez (A) header
  HEADER: v₀=10 m/s | direction (0.98, 0.24) | height=1.9m
  SAVE: Wagner tips over bar | corner (6th A corner)

Minute 78: CORNER — inswinger Traoré
  Müller near post | FLICK → Costa at far post
  Costa left-foot volley: v₀=22 m/s | on target | SAVE Wagner
  Second ball — Ferencz long shot (76, 38)
  SHOT: v₀=27 m/s | strikes post | rebounds to Novak (75, 6)
  Novak driven low cross: v₀=24 m/s | Suarez near post
  SUAREZ HEADER: v₀=12 m/s | direction (0.96, 0.0) | height=1.5m
  GOAL ✓ — Team A 3–1 (Minute 78:40)

Minute 79: KICKOFF Team B — desperate
  Quick combinations | A win ball immediately (high block)
  B 10 men struggling to build

Minute 80: SUBSTITUTION Team A — Okafor OUT | Mensah IN (holding CM)
  A now: 4-5-1 | safely compact

Minute 81: B longest passing sequence — 11 passes without A pressing
  A drop into deep 4-5-1 block (x=18 defensive line)
  B's 11-pass sequence: ends with Park cross | heads clear

Minutes 82–84: B attempts multiple long shots (desperation)
  Kovač: v₀=29 m/s | BLOCKED Ferencz
  Brennan: v₀=26 m/s | OVER the bar
  Park: v₀=24 m/s | Reyes comfortable catch
```

---

### 85:00–90:00 — MINUTES 85–90: Game Management

```
Minute 85: SUBSTITUTION Team A — Suarez OUT | Keller IN (defensive player)
  A: 4-5-1 / 5-4-1 hybrid | very compact

Minute 86: B last throw — 3-4-3 ultra attacking push
  Mbaye + Hristov push into midfield | GK Wagner only sweeper
  Wagner takes position at (88, 34) — sweeper-keeper mode

Minute 87: A WIN BALL — Ferencz intercepts Ortiz pass (48, 38)
  Ferencz to Traoré (50, 12) | B defence stretched
  Traoré 1v1 — CLEAR ON GOAL | SHOOTS from (68, 16)
  SHOT: v₀=28 m/s | direction (0.98, 0.12) | 
  Wagner charge-out: 88 → 94 at 7.0 m/s
  Ball hits Wagner's knee | deflects wide
  CORNER Team A (7th)

Minute 88: A corner time-wasting | slow routine
  B: players returning | A plays short corner
  B: Mbaye rushes out → A play square | 45-second possession
  Referee: play on

Minute 89: B Romão last ditch overhead kick (artistic) — wide
Minute 89:30: FOUL — Ortiz on Traoré | free kick A near B penalty area (68, 42)
  Costa places ball slowly | B wall (4 men) at (74, 38)

Minute 90: Stoppage time announced: +5 minutes

Minute 90+1: COSTA FREE KICK — SHOT v₀=30 m/s | over wall
  Dips: Magnus force (topspin 6 rev/s) brings ball down
  PHYSICS: dip trajectory | peak h=4.2m | falls to (104, 32) at h=0.8m
  Wagner fingertip | SAVE | CORNER

Minute 90+2: CORNER — tapped short to Müller
  Müller into box | FOULED by Kovač (90+2:40) | PENALTY
  PENALTY KICK: Costa steps up
  BALL PHYSICS:
    v₀=33 m/s | direction (1.0, −0.22) | height=0.3m
    Target: low left of goal (105, 29)
    Wagner dives: RIGHT (opposite direction) | committed early
    GOAL ✓ — Team A 4–1 (90+2:58)

Minutes 90+3–90+5: Pure time management
  A keep possession (7 straight passes)
  B attempts high press — exhausted (10 men, 90+ minutes)
  Final tackle: Brennan vs Costa (92') | Final pass by Costa back to Reyes

MINUTE 90+5: FINAL WHISTLE
  Score: Team A 4–1 Team B
  Ball: last controlled at (18, 30) | Reyes holding | match ends

  ALL PLAYERS:
    Team A: walk toward centre, handshakes
    Team B: some collapse on pitch, some walk
    Velocity of all players: → 0 m/s
    Ball: placed at (52.5, 34) by referee
```

---

## EVENT TAXONOMY REFERENCE

### Event Categories with Trigger Conditions

```
EVENT               TRIGGER                         PATTERN ACTIVATION
─────────────────────────────────────────────────────────────────────────
KickOff             Match start / Goal restart       → Both teams: Formation Both Halves
BuildUp             Ball in own third, possession    → Possessing: Possession Build-Up
                                                       Defending: Mid-Block or High-Press
HighPress           Opponent in their own third      → Pressing team: HighPress Recovery
                    Ball at GK/CB                      Pressed team: Build Under Pressure
AttackTransition    Ball crosses halfway              → Attacking: chosen attacking pattern
                                                       Defending: chosen defensive pattern
Cross               Carrier in final third, wide     → Attacking: Cross Box Entry
                                                       Defending: Box Defence / Zone Corner
Shot                Attacker in penalty area          → Attackers: Box Penetration
                                                       Defenders: Shot Blocking Shape
Counter             Possession won in own half        → Winning: Counter Attack
                    Opposition overcommitted           Losing: Emergency Transition Defence
SetPiece_FreeKick   Foul anywhere on pitch           → Attacking: FK routine
                    Direct / indirect                  Defending: Wall + Zonal Coverage
SetPiece_Corner     Ball over byline by defender     → Attacking: Corner delivery targets
                                                       Defending: Zonal / Man marking
SetPiece_Penalty    Foul in penalty area             → All: Pre-kick positions
                                                         Penalty spot / GK line
PossessionLoss      Tackle/intercept/mistake         → Losing team: all sprint to shape
                                                       Winning team: counter or hold
GoalEvent           Ball crosses goal line            → All: reset to kickoff
                                                         Celebrate / recover morale
Substitution        Manager decision                 → Team reshuffles formation
                                                         New player takes designated position
RedCard             Second yellow / dangerous foul   → Reduced team: compact 10-man shape
                                                         Opposition: overload system
EndHalf             Minute 45/90 reached             → All: walk off / tunnel
```

### Ball Physics Quick Reference

```
ACTION              v₀ (m/s)    ANGLE    FRICTION      ETA (20m pass)
──────────────────────────────────────────────────────────────────────
Short pass          12–16       flat     μ=0.40        1.3–1.7 s
Medium pass         16–22       flat     μ=0.40        1.0–1.3 s
Long pass           22–28       12–25°   μ=0.40        1.8–2.4 s
Switch pass         24–28       15–30°   drag+friction  2.0–2.6 s
Through ball        18–24       flat     μ=0.40        1.2–1.6 s
Driven cross        22–28        8–18°   drag           1.0–1.4 s
Lofted cross        16–22       28–42°   drag           1.8–2.8 s
Header (att)         8–14       varies   drag           variable
Header (def)        10–18       35–50°   drag           variable
Shot (foot)         25–38        0–20°   n/a (flight)  0.6–1.0 s
Shot (header)        8–14        5–25°   n/a           1.2–2.0 s
Clearance           22–32       30–45°   drag           2.5–4.0 s
GK punt             26–32       40–50°   drag           3.5–5.0 s
Corner kick         20–26       25–35°   drag+spin      1.6–2.2 s
Free kick (shot)    24–34       5–20°    drag+spin      0.7–1.2 s
Penalty             28–36       flat     n/a           0.5–0.7 s
Throw-in            14–20       30–45°   drag           1.2–2.0 s
```

### Player Movement Quick Reference

```
MOVEMENT TYPE       SPEED       ACCELERATION   TYPICAL USE
──────────────────────────────────────────────────────────────────────
Sprint              8.5–10.5    4.5–6.5 m/s²  Runs in behind, chasing
Press run            7.5– 9.0   4.0–6.0       High press, closing down
Box-to-box run       6.5– 8.5   3.5–5.5       Midfield attacking runs
Jog (support)        4.0– 5.5   3.0–4.5       Width, positioning
Tactical walk        1.5– 2.5   2.0–3.0       Shape holding, adjusting
Jump (header)        0.4– 0.9m  vertical       Set pieces, crosses
Dive (GK)            5.5– 7.5   instant        Shot-stopping
Slide tackle         4.0– 7.0   instant        Ball recovery
```

---

## EMERGENT GENERATION RULES

To generate 90 minutes **dynamically** (not scripted), the engine evaluates these conditions every tick:

```
RULE 1 — POSSESSION ZONE → PATTERN
  IF ball_zone == OWN_THIRD AND possession == A:
    → A: "BuildUp" pattern; B: "HighPress" or "MidBlock" based on B's play_style

  IF ball_zone == MIDFIELD AND possession == A:
    → A: "PossessionBased" or "CentralAttack"; B: "CompactBlock"

  IF ball_zone == ATTACK_THIRD AND possession == A:
    → A: randomly select from [WingPlay, Overload, IsolationAttack, Crossing]
       weighting by play_style
    → B: randomly select from [LowBlock, ManMarking, HighLine, ZonalDefense]
       weighting by B's play_style + score situation

RULE 2 — SCORE SITUATION MODIFIES PATTERNS
  IF leading_by >= 2 AND minute > 70:
    → Leading team: "PossessionBased" | "TimeWasting" (prob 0.7)
    → Chasing team: "HighPressAttack" | "WidthOverload" (prob 0.8)

  IF drawing AND minute > 80:
    → Both teams: increased shot frequency (modifier +35%)
    → Both teams: reduced possession patience (pass after 2.5 s avg, not 4 s)

RULE 3 — MAN ADVANTAGE TRIGGERS PATTERN CHANGE
  IF team has 10 men:
    → 10-man team: "CompactLowBlock" | "DeepDefense5-4-0"
    → 11-man team: "OverloadWide" | "BoxBombardment"

RULE 4 — FATIGUE MODIFIES PHYSICS
  IF minute > 70:
    player.max_speed *= (1.0 - (fatigue_pct / 100) * 0.15)
    pass_accuracy -= fatigue_modifier (up to −12%)
    press_distance reduced by 2–4m per player

RULE 5 — CHAINED EVENTS
  PassCompleted     → triggers: ReceiverFirstTouch → CarryOrPass → NextEvent
  Tackle (success)  → triggers: PossessionLoss → CounterAttack (if in right zone)
  Tackle (fail)     → triggers: Foul? (p=0.12) → SetPiece OR Continue
  Shot (on target)  → triggers: Save → Distribution OR Save → Corner
  Shot (off target) → triggers: Goal kick OR Throw-in (if wide)
  Goal              → triggers: Celebration → KickOff reset
  Foul (in box)     → triggers: Penalty (p=0.08 base; higher near post)
  YellowCard #2     → triggers: RedCard → 10-man reorganise
  Substitution      → triggers: Formation recalculate → All players re-target positions
  Corner            → triggers: Aerial duel → Header OR Clear → new possession
  FreeKick          → triggers: Shot attempt OR Short routine OR Long ball

RULE 6 — CARRIER ADVANCES PAST HALFWAY → PATTERN SWITCH
  IF carrier.x crosses 52.5 (for Team A):
    Team A: CURRENT_ATTACK_PATTERN.activate()  [all 11 player targets update]
    Team B: CURRENT_DEFENSIVE_PATTERN.activate() [all 11 player targets update]
    Each player begins moving current_pos → target_pos at their role speed
    Ball carrier continues dribble until:
      (a) plays a pass → next player receives ball
      (b) fouled → SetPiece event
      (c) tackled → PossessionLoss event
      (d) shoots → Shot event
```

---

*This document defines the complete event hierarchy, ball physics, player physics, formation rules, and 90-minute simulation log for the OpenFootManager match engine. The system is emergent by design: events chain into each other via conditional rules, patterns activate dynamically based on game state, and physics execute per-tick without scripted paths.*
