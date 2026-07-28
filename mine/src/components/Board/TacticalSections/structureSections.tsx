import type { Team } from '../../../types/team';
import type { computeTacticalGeometry } from '../../../lib/tacticalEngine';
import { SectionLabel, Empty, StatGrid, Chip, playerLabel } from './common';

type Bundle = ReturnType<typeof computeTacticalGeometry>;
interface Props { result: Bundle; teams: [Team, Team]; atkTeam: 0 | 1 }

export function ZoneSegmentationSection({ result }: Props) {
  const z = result.dynamicZones;
  return (
    <>
      <SectionLabel>Zone Segmentation Engine</SectionLabel>
      <StatGrid rows={[
        ['Ball-oriented zone', `${z.ballOrientedZone.third} / ${z.ballOrientedZone.lane}`],
        ['Rest-defense zone', `${z.restDefenseZone.third} / ${z.restDefenseZone.lane}`],
        ['Players behind ball', z.restDefenseZone.playersBehindBall],
        ['Transition-risk zone', `${z.transitionRiskZone.third} / ${z.transitionRiskZone.lane}`],
      ]} />
      {z.overloadZone && (
        <>
          <SectionLabel>Overload zone</SectionLabel>
          <Empty>{`${z.overloadZone.third} / ${z.overloadZone.lane} — ${z.overloadZone.atkCount}v${z.overloadZone.defCount}`}</Empty>
        </>
      )}
      {z.dangerZone && (
        <>
          <SectionLabel>Danger zone (most advanced threat)</SectionLabel>
          <Empty>{`${z.dangerZone.third} / ${z.dangerZone.lane}`}</Empty>
        </>
      )}
      <SectionLabel>Isolation zones</SectionLabel>
      <div className="tge-upcoming">
        {z.isolationZones.length === 0 && <Empty>No isolated players right now.</Empty>}
        {z.isolationZones.map((iz, k) => <Chip key={k}>{`Team ${iz.team + 1} #${iz.idx} · ${iz.nearestSupportM}m from support`}</Chip>)}
      </div>
    </>
  );
}

export function TeamShapeSection({ result }: Props) {
  const s = result.teamShape;
  return (
    <>
      <SectionLabel>Team Shape Engine</SectionLabel>
      <div className="tge-rating">{s.structureRating}%<span>Structure Rating</span></div>
      <StatGrid rows={[
        ['Width', `${s.widthM}m`], ['Depth', `${s.depthM}m`], ['Compactness', `${s.compactnessM}m avg`],
        ['Def→Mid spacing', `${s.lineSpacingM.defToMid}m`], ['Mid→Att spacing', `${s.lineSpacingM.midToAtt}m`],
        ['Vertical stagger', `${s.verticalStaggerM}m`], ['Horizontal stagger', `${s.horizontalStaggerM}m`],
        ['Rest-defense balance', `${s.restDefenseBalancePct}%`], ['Lane occupation', `${s.occupationScorePct}%`],
        ['Stretch score', s.stretchScore], ['Compression score', s.compressionScore],
      ]} />
      <SectionLabel>Weakness</SectionLabel>
      <Empty>{s.weakness}</Empty>
      <SectionLabel>Recommendation</SectionLabel>
      <Empty>{s.recommendation}</Empty>
    </>
  );
}

export function SupportStructureSection({ result, teams, atkTeam }: Props) {
  const s = result.supportStructure;
  return (
    <>
      <SectionLabel>Support Structure Engine</SectionLabel>
      <StatGrid rows={[
        ['Avg support distance', `${s.avgSupportDistanceM}m`], ['Support depth', `${s.supportDepthM}m`], ['Support width', `${s.supportWidthM}m`],
        ['Triangles found', s.triangles.length], ['Diamonds/boxes', s.quads.length], ['Support chains', s.chains.length],
      ]} />
      <SectionLabel>Best triangles</SectionLabel>
      <div className="tge-upcoming">
        {s.triangles.slice(0, 5).map((t, k) => (
          <Chip key={k}>{`${playerLabel(teams, atkTeam, t.pi)}-${playerLabel(teams, atkTeam, t.pj)}-${playerLabel(teams, atkTeam, t.pk)}`}</Chip>
        ))}
      </div>
      <SectionLabel>Diamonds &amp; boxes</SectionLabel>
      <div className="tge-upcoming">
        {s.quads.length === 0 && <Empty>No 4-player diamond/box shape detected.</Empty>}
        {s.quads.map((q, k) => <Chip key={k}>{`${q.kind}: ${q.players.map(p => playerLabel(teams, atkTeam, p)).join('-')}`}</Chip>)}
      </div>
      <SectionLabel>Support chains</SectionLabel>
      <div className="tge-upcoming">
        {s.chains.map((c, k) => <Chip key={k}>{c.players.map(p => playerLabel(teams, atkTeam, p)).join(' - ')}</Chip>)}
      </div>
    </>
  );
}

export function OccupancySection({ result }: Props) {
  const o = result.occupancy;
  return (
    <>
      <SectionLabel>Occupancy Engine</SectionLabel>
      <StatGrid rows={[
        ['Occupied cells', `${o.occupiedCount}/${o.cells.length}`], ['Unused cells', o.unusedCount], ['Contested cells', o.contestedCount],
        ['Controlled — team 1', o.controlledCount[0]], ['Controlled — team 2', o.controlledCount[1]],
      ]} />
      <SectionLabel>Grid (row/col — status)</SectionLabel>
      <div className="tge-upcoming">
        {o.cells.filter(c => c.contested || c.unused).slice(0, 12).map((c, k) => (
          <Chip key={k}>{`r${c.row}c${c.col} · ${c.contested ? 'Contested' : 'Unused'} · fut ${c.futureProbabilityPct ?? '–'}%`}</Chip>
        ))}
      </div>
    </>
  );
}
