// Phase segmentation + key-metric math ported verbatim from technique-analysis.js
// (segmentPhases + segmentDribbling merged into one function, computeKickingSide,
// phaseMetrics, computeKeyMetrics). No DOM/module-level state — everything is
// passed in and returned explicitly.
import { dist } from './techniqueGeometry';
import type { KickingSide, PoseFrame, TechniqueKeyMetrics, TechniquePhase, TechniqueType } from '../types/technique';

export function computeKickingSide(frames: PoseFrame[]): KickingSide {
  let lSpeed = 0, rSpeed = 0;
  for (let i = 1; i < frames.length; i++) {
    lSpeed += dist(frames[i].micro.lAnkle, frames[i - 1].micro.lAnkle);
    rSpeed += dist(frames[i].micro.rAnkle, frames[i - 1].micro.rAnkle);
  }
  return rSpeed >= lSpeed ? 'right' : 'left';
}

export function round1(v: number): number {
  return Math.round(v * 10) / 10;
}

export function phaseMetrics(frames: PoseFrame[], i0: number, i1: number, kneeKey: 'lKnee' | 'rKnee') {
  const f0 = frames[i0], f1 = frames[Math.max(i0, i1)];
  return {
    torsoLean: round1(f1.micro.torsoLean),
    hipRotationRange: round1(Math.abs(f1.micro.hipRotation - f0.micro.hipRotation)),
    kneeFlexion: round1(f1.micro[kneeKey]),
    durationS: Math.round((f1.t - f0.t) * 100) / 100,
  };
}

export function segmentPhases(
  frames: PoseFrame[],
  technique: TechniqueType,
  kickingSide: KickingSide
): { phases: TechniquePhase[]; touches: number[] } {
  const kneeKey = kickingSide === 'right' ? 'rKnee' : 'lKnee';
  const ankleKey = kickingSide === 'right' ? 'rAnkle' : 'lAnkle';

  if (technique === 'dribbling') {
    const touches: number[] = [];
    const speeds = [0];
    for (let i = 1; i < frames.length; i++) speeds.push(dist(frames[i].micro[ankleKey], frames[i - 1].micro[ankleKey]));
    const maxS = Math.max(...speeds);
    const thresh = maxS * 0.4;
    for (let i = 2; i < frames.length - 2; i++) {
      if (speeds[i] > thresh && speeds[i] >= speeds[i - 1] && speeds[i] >= speeds[i + 1]) touches.push(frames[i].t);
    }
    const phases: TechniquePhase[] = [
      { name: 'dribble sequence', start_t: frames[0].t, end_t: frames[frames.length - 1].t, metrics: { touchCount: touches.length } },
    ];
    return { phases, touches };
  }

  const speeds = [0];
  for (let i = 1; i < frames.length; i++) speeds.push(dist(frames[i].micro[ankleKey], frames[i - 1].micro[ankleKey]));
  let contactIdx = 1, maxSpeed = -1;
  for (let i = 1; i < frames.length; i++) { if (speeds[i] > maxSpeed) { maxSpeed = speeds[i]; contactIdx = i; } }

  let backswingIdx = 0, minAngle = 999;
  for (let i = 0; i <= contactIdx; i++) { if (frames[i].micro[kneeKey] < minAngle) { minAngle = frames[i].micro[kneeKey]; backswingIdx = i; } }

  const contactEndIdx = Math.min(frames.length - 1, contactIdx + 2);

  const phases: TechniquePhase[] = [
    { name: 'backswing', start_t: frames[0].t, end_t: frames[backswingIdx].t, metrics: phaseMetrics(frames, 0, backswingIdx, kneeKey) },
    { name: 'contact', start_t: frames[backswingIdx].t, end_t: frames[contactEndIdx].t, metrics: phaseMetrics(frames, backswingIdx, contactEndIdx, kneeKey) },
    { name: 'follow-through', start_t: frames[contactEndIdx].t, end_t: frames[frames.length - 1].t, metrics: phaseMetrics(frames, contactEndIdx, frames.length - 1, kneeKey) },
  ];
  return { phases, touches: [] };
}

export function computeKeyMetrics(
  frames: PoseFrame[],
  phases: TechniquePhase[],
  touches: number[],
  kickingSide: KickingSide
): TechniqueKeyMetrics {
  const kneeKey = kickingSide === 'right' ? 'rKnee' : 'lKnee';
  let minKnee = 999, maxTorso = 0, hipMin = 999, hipMax = -999;
  frames.forEach(f => {
    if (f.micro[kneeKey] < minKnee) minKnee = f.micro[kneeKey];
    if (f.micro.torsoLean > maxTorso) maxTorso = f.micro.torsoLean;
    if (f.micro.hipRotation < hipMin) hipMin = f.micro.hipRotation;
    if (f.micro.hipRotation > hipMax) hipMax = f.micro.hipRotation;
  });
  const followThrough = phases.find(p => p.name === 'follow-through');
  return {
    peakKneeFlexionDeg: round1(minKnee),
    peakTorsoLeanDeg: round1(maxTorso),
    hipRotationRangeDeg: round1(hipMax - hipMin),
    followThroughDurationS: followThrough ? Math.round((followThrough.end_t - followThrough.start_t) * 100) / 100 : 0,
    touchCount: touches.length,
  };
}
