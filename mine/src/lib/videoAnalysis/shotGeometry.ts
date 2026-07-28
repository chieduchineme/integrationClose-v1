// Shared "is this ball position within realistic shooting range of goal"
// geometry — used by both possessionDetection.ts (to decide a possession
// has concluded with a shot) and eventDetection.ts (to classify the graph
// edge spanning that same moment as a 'shot'). Previously duplicated in
// both files with the same numbers; centralized so tuning one tunes both,
// and widened from the original 22m/0.12 — at ~350ms between samples the
// exact goal-bound frame is easy to miss entirely, so both callers also
// check the sample just before/after the one being judged, not only the
// single frame closest to goal.
export const SHOT_DISTANCE_M = 24;
export const SHOT_GOAL_Y_HALF_WIDTH = 0.15;
