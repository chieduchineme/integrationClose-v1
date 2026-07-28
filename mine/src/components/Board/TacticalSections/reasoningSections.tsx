import type { Team } from '../../../types/team';
import type { computeTacticalGeometry } from '../../../lib/tacticalEngine';
import type { TacticalEngineState } from '../../../state/TacticalEngineContext';
import type { BoardState } from '../../../state/BoardContext';
import { compareSnapshots } from '../../../lib/tacticalEngine/tacticalMemory';
import { SectionLabel, Empty, StatGrid, playerLabel } from './common';

type Bundle = ReturnType<typeof computeTacticalGeometry>;
interface Props { result: Bundle; teams: [Team, Team]; atkTeam: 0 | 1 }

export function DecisionQualitySection({ result, teams }: Props) {
  const d = result.decisionQuality;
  const carrierTeam = result.carrier.team;
  return (
    <>
      <SectionLabel>Decision Quality Engine &mdash; {playerLabel(teams, carrierTeam, d.carrierIdx)} on the ball</SectionLabel>
      <StatGrid rows={[['Decision clarity', `${d.decisionClarityPct}%`]]} />
      {d.bestOption ? (
        <>
          <SectionLabel>Best option</SectionLabel>
          <Empty>{`${playerLabel(teams, carrierTeam, d.bestOption.from)} → ${playerLabel(teams, carrierTeam, d.bestOption.to)} (${d.bestOption.confidence}%, ${d.bestOption.kind})`}</Empty>
        </>
      ) : <Empty>No viable option for the current carrier.</Empty>}
      {d.secondOption && (
        <>
          <SectionLabel>Next-best alternative</SectionLabel>
          <Empty>{`${playerLabel(teams, carrierTeam, d.secondOption.from)} → ${playerLabel(teams, carrierTeam, d.secondOption.to)} (${d.secondOption.confidence}%, ${d.secondOption.kind})`}</Empty>
        </>
      )}
      <SectionLabel>Note</SectionLabel>
      <Empty>{d.note}</Empty>
    </>
  );
}

export function CognitiveLoadSection({ result, teams }: Props) {
  const c = result.cognitiveLoad;
  const carrierTeam = result.carrier.team;
  return (
    <>
      <SectionLabel>Cognitive Load Engine &mdash; {playerLabel(teams, carrierTeam, c.carrierIdx)} on the ball</SectionLabel>
      <div className="tge-rating">{c.loadScore}%<span>{c.label} load</span></div>
      <StatGrid rows={[
        ['Viable options', c.viableOptions], ['Time available', `${c.timeAvailableS.toFixed(1)}s`],
        ['Pressure intensity', `${c.pressureIntensity}%`], ['Opponents in view', c.visualComplexity],
      ]} />
    </>
  );
}

interface MemoryProps extends Props {
  tge: TacticalEngineState;
  board: BoardState;
  roles: [import('../../../types/team').PlayerRole[], import('../../../types/team').PlayerRole[]];
}

export function TacticalMemorySection({ tge, board, roles, atkTeam }: MemoryProps) {
  return (
    <>
      <SectionLabel>Tactical Memory Engine</SectionLabel>
      <button className="tge-save-btn" onClick={() => tge.saveSnapshot(`State ${tge.history.length + 1}`, board.positions, board.ball)}>
        Save current state
      </button>
      <div className="tge-lane-list">
        {tge.history.length === 0 && <Empty>No saved states yet.</Empty>}
        {tge.history.map((snap, k) => {
          const prev = tge.history[k - 1];
          const diff = prev ? compareSnapshots(prev, snap, roles, atkTeam) : null;
          return (
            <div className="tge-lane-row" key={snap.id}>
              <div className="tge-lane-top">
                <span className="tge-lane-players">{snap.label}</span>
                <span className="tge-role">{new Date(snap.timestamp).toLocaleTimeString()}</span>
              </div>
              {diff && <div className="tge-lane-meta"><span>{`Structure ${diff.structureRatingDelta >= 0 ? '+' : ''}${diff.structureRatingDelta}`}</span><span>{`Width ${diff.widthDeltaM >= 0 ? '+' : ''}${diff.widthDeltaM}m`}</span><span>{`Depth ${diff.depthDeltaM >= 0 ? '+' : ''}${diff.depthDeltaM}m`}</span></div>}
              <input className="tge-note-input" placeholder="Annotate..." defaultValue={snap.note}
                onBlur={e => tge.annotateSnapshot(snap.id, e.target.value)} />
              <div className="tge-memory-actions">
                <button onClick={() => {
                  for (const team of [0, 1] as const) for (let i = 0; i < 11; i++) board.setPlayerPosition(team, i, snap.positions[team][i]);
                  board.setBall(snap.ball);
                }}>Restore</button>
                <button onClick={() => tge.removeSnapshot(snap.id)}>Delete</button>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}

export function RecommendationSection({ result, teams, atkTeam }: Props) {
  const r = result.recommendation;
  const defTeam = (1 - atkTeam) as 0 | 1;
  return (
    <>
      <SectionLabel>Tactical Recommendation Engine</SectionLabel>
      <div className="tge-lane-list">
        <div className="tge-lane-row">
          <div className="tge-lane-top"><span className="tge-lane-players">Most valuable lane</span></div>
          <div className="tge-recommendation">{r.mostValuableLane ? `${playerLabel(teams, atkTeam, r.mostValuableLane.from)} → ${playerLabel(teams, atkTeam, r.mostValuableLane.to)}` : 'None available'}</div>
        </div>
        <div className="tge-lane-row">
          <div className="tge-lane-top"><span className="tge-lane-players">Best progressive action</span></div>
          <div className="tge-recommendation">{r.bestProgressiveAction ? `${playerLabel(teams, atkTeam, r.bestProgressiveAction.from)} → ${playerLabel(teams, atkTeam, r.bestProgressiveAction.to)}` : 'None available'}</div>
        </div>
        <div className="tge-lane-row">
          <div className="tge-lane-top"><span className="tge-lane-players">Defender who should press</span></div>
          <div className="tge-recommendation">{r.defenderWhoShouldPress !== null ? playerLabel(teams, defTeam, r.defenderWhoShouldPress) : '—'}</div>
        </div>
        <div className="tge-lane-row">
          <div className="tge-lane-top"><span className="tge-lane-players">Free man to find</span></div>
          <div className="tge-recommendation">{r.freeMan ? `${playerLabel(teams, atkTeam, r.freeMan.idx)} (${r.freeMan.status})` : '—'}</div>
        </div>
        <div className="tge-lane-row">
          <div className="tge-lane-top"><span className="tge-lane-players">Zone to overload</span></div>
          <div className="tge-recommendation">{r.zoneToOverload ? `${r.zoneToOverload.third} / ${r.zoneToOverload.lane}` : 'No underload zone found'}</div>
        </div>
        <div className="tge-lane-row">
          <div className="tge-lane-top"><span className="tge-lane-players">Side to switch</span></div>
          <div className="tge-recommendation">{r.sideToSwitch ? `${playerLabel(teams, atkTeam, r.sideToSwitch.from)} → ${playerLabel(teams, atkTeam, r.sideToSwitch.to)}` : 'No switch opportunity found'}</div>
        </div>
        <div className="tge-lane-row">
          <div className="tge-lane-top"><span className="tge-lane-players">Best off-ball value creator</span></div>
          <div className="tge-recommendation">{r.bestOffBallValueIdx !== null ? playerLabel(teams, atkTeam, r.bestOffBallValueIdx) : '—'}</div>
        </div>
        <div className="tge-lane-row">
          <div className="tge-lane-top"><span className="tge-lane-players">Structural improvement</span></div>
          <div className="tge-recommendation">{r.structuralImprovement}</div>
        </div>
      </div>
    </>
  );
}
