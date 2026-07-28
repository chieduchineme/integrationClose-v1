import { useEffect, useMemo, useRef } from 'react';
import { DraggablePanel } from '../DraggablePanel';
import { useTacticalEngine, type EngineId } from '../../state/TacticalEngineContext';
import { useBoardState } from '../../state/BoardContext';
import { computeTacticalGeometry } from '../../lib/tacticalEngine';
import type { PlayerRole, TeamIndex } from '../../types/team';
import { playerLabel } from './TacticalSections/common';
import { LineOfSightSection, FreeManSection, PassingNetworkSection } from './TacticalSections/visionSections';
import { SpaceNavigationSection, DefensiveNavigationSection, MovementPredictionSection } from './TacticalSections/movementSections';
import { ZoneSegmentationSection, TeamShapeSection, SupportStructureSection, OccupancySection } from './TacticalSections/structureSections';
import { PressureMappingSection, NumericalSuperioritySection, DefensiveCoverSection, TransitionSection } from './TacticalSections/pressureSections';
import { PatternRecognitionSection, SpatialAwarenessSection } from './TacticalSections/recognitionSections';
import { DecisionQualitySection, CognitiveLoadSection, TacticalMemorySection, RecommendationSection } from './TacticalSections/reasoningSections';

const ENGINE_GROUPS: { name: string; items: { id: EngineId; label: string }[] }[] = [
  { name: 'Vision & Access', items: [
    { id: 'lineOfSight', label: 'Line-of-Sight' },
    { id: 'freeMan', label: 'Free Man' },
    { id: 'passingNetwork', label: 'Passing Network' },
  ] },
  { name: 'Movement', items: [
    { id: 'spaceNavigation', label: 'Space Navigation' },
    { id: 'defensiveNavigation', label: 'Defensive Navigation' },
    { id: 'movementPrediction', label: 'Movement Prediction' },
  ] },
  { name: 'Team Structure', items: [
    { id: 'zoneSegmentation', label: 'Zone Segmentation' },
    { id: 'teamShape', label: 'Team Shape' },
    { id: 'supportStructure', label: 'Support Structure' },
    { id: 'occupancy', label: 'Occupancy' },
  ] },
  { name: 'Pressure & Numbers', items: [
    { id: 'pressureMapping', label: 'Pressure Mapping' },
    { id: 'numericalSuperiority', label: 'Numerical Superiority' },
    { id: 'defensiveCover', label: 'Defensive Cover' },
    { id: 'transition', label: 'Transition' },
  ] },
  { name: 'Recognition', items: [
    { id: 'patternRecognition', label: 'Pattern Recognition' },
    { id: 'spatialAwareness', label: 'Spatial Awareness' },
  ] },
  { name: 'Reasoning & Memory', items: [
    { id: 'decisionQuality', label: 'Decision Quality' },
    { id: 'cognitiveLoad', label: 'Cognitive Load' },
    { id: 'tacticalMemory', label: 'Tactical Memory' },
    { id: 'recommendation', label: 'Recommendation' },
  ] },
];

export function TacticalGeometryPanel() {
  const tge = useTacticalEngine();
  const board = useBoardState();
  const { teams, positions, ball } = board;
  const roles: [PlayerRole[], PlayerRole[]] = [teams[0].pl.map(p => p.pos), teams[1].pl.map(p => p.pos)];

  const lastBall = useRef(ball);
  useEffect(() => {
    if (lastBall.current.x !== ball.x || lastBall.current.y !== ball.y) {
      tge.setManualCarrier(null);
      lastBall.current = ball;
    }
  }, [ball, tge]);

  const result = useMemo(
    () => computeTacticalGeometry(positions, roles, ball, tge.atkTeam, tge.manualCarrier),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [positions, ball, tge.atkTeam, tge.manualCarrier, teams],
  );

  const carrierValue = tge.manualCarrier ? `${tge.manualCarrier.team}:${tge.manualCarrier.idx}` : 'auto';
  const currentGroup = ENGINE_GROUPS.find(g => g.items.some(i => i.id === tge.selectedEngine)) ?? ENGINE_GROUPS[0];

  const sectionProps = { result, teams, atkTeam: tge.atkTeam };

  function renderSection() {
    switch (tge.selectedEngine) {
      case 'lineOfSight': return <LineOfSightSection {...sectionProps} />;
      case 'freeMan': return <FreeManSection {...sectionProps} />;
      case 'passingNetwork': return <PassingNetworkSection {...sectionProps} />;
      case 'spaceNavigation': return <SpaceNavigationSection {...sectionProps} />;
      case 'defensiveNavigation': return <DefensiveNavigationSection {...sectionProps} />;
      case 'movementPrediction': return <MovementPredictionSection {...sectionProps} />;
      case 'zoneSegmentation': return <ZoneSegmentationSection {...sectionProps} />;
      case 'teamShape': return <TeamShapeSection {...sectionProps} />;
      case 'supportStructure': return <SupportStructureSection {...sectionProps} />;
      case 'occupancy': return <OccupancySection {...sectionProps} />;
      case 'pressureMapping': return <PressureMappingSection {...sectionProps} />;
      case 'numericalSuperiority': return <NumericalSuperioritySection {...sectionProps} />;
      case 'defensiveCover': return <DefensiveCoverSection {...sectionProps} />;
      case 'transition': return <TransitionSection {...sectionProps} />;
      case 'patternRecognition': return <PatternRecognitionSection {...sectionProps} />;
      case 'spatialAwareness': return <SpatialAwarenessSection {...sectionProps} />;
      case 'decisionQuality': return <DecisionQualitySection {...sectionProps} />;
      case 'cognitiveLoad': return <CognitiveLoadSection {...sectionProps} />;
      case 'tacticalMemory': return <TacticalMemorySection {...sectionProps} tge={tge} board={board} roles={roles} />;
      case 'recommendation': return <RecommendationSection {...sectionProps} />;
      default: return null;
    }
  }

  return (
    <DraggablePanel
      id="tge-panel" headId="tge-panel-head" headClassName="ana-panel-head" panelClassName="ana-panel tge-panel"
      open={tge.open}
      head={<>
        <span className="ana-panel-title">🧠 Tactical Geometry Engine</span>
        <button className="ana-save" onClick={() => tge.setOpen(false)}>Close</button>
      </>}
    >
      <div className="ana-team-row">
        <span className="ana-team-label">Attacking team</span>
        <select className="ana-select" style={{ flex: 1 }} value={tge.atkTeam} onChange={e => tge.setAtkTeam(Number(e.target.value) as TeamIndex)}>
          <option value={0}>{teams[0].name || 'Home'}</option>
          <option value={1}>{teams[1].name || 'Away'}</option>
        </select>
      </div>
      <div className="ana-team-row">
        <span className="ana-team-label">Ball carrier</span>
        <select className="ana-select" style={{ flex: 1 }} value={carrierValue} onChange={e => {
          if (e.target.value === 'auto') tge.setManualCarrier(null);
          else {
            const [t, i] = e.target.value.split(':').map(Number);
            tge.setManualCarrier({ team: t as TeamIndex, idx: i });
          }
        }}>
          <option value="auto">{`Auto — nearest to ball (${playerLabel(teams, result.carrier.team, result.carrier.idx)})`}</option>
          {([0, 1] as const).map(t => Array.from({ length: 10 }, (_, k) => k + 1).map(i => (
            <option key={`${t}:${i}`} value={`${t}:${i}`}>{`${teams[t].name || (t === 0 ? 'Home' : 'Away')} — ${playerLabel(teams, t, i)}`}</option>
          )))}
        </select>
      </div>

      <div className="tge-group-tabs">
        {ENGINE_GROUPS.map(group => (
          <button
            key={group.name}
            className={`tge-group-tab${currentGroup.name === group.name ? ' active' : ''}`}
            onClick={() => tge.setSelectedEngine(group.items[0].id)}
          >
            {group.name}
          </button>
        ))}
      </div>
      <div className="tge-engine-chips-row">
        {currentGroup.items.map(item => (
          <button key={item.id} className={`tge-engine-chip${tge.selectedEngine === item.id ? ' active' : ''}`} onClick={() => tge.setSelectedEngine(item.id)}>
            {item.label}
          </button>
        ))}
      </div>

      <div className="tge-detail-pane">
        {renderSection()}
      </div>
    </DraggablePanel>
  );
}
