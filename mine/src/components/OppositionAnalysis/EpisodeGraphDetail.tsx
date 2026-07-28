// The actual content of one analyzed episode — event timeline, detected
// sequence patterns, movement-based roles, per-player table, and the LLM
// Q&A box. Shared between the full-screen EpisodeGraphPanel modal and the
// inline TacticalSequenceReport accordion so both stay in sync with one
// implementation.
import { useState } from 'react';
import type { PlayerRole, Team } from '../../types/team';
import type { EpisodeGraph } from '../../lib/videoAnalysis/tacticalGraph';
import { detectSequencePatterns } from '../../lib/videoAnalysis/sequencePatterns';
import { inferPlayerRoles } from '../../lib/videoAnalysis/roleInference';
import { computePlayerSummaries } from '../../lib/videoAnalysis/playerSummary';
import { analyzeSequence } from '../../lib/aiTacticsApi';
import { SequenceFilmstrip } from './SequenceFilmstrip';
import { SequenceVideoClip } from './SequenceVideoClip';
import { StatGrid, Chip, SectionLabel, Empty, playerLabel } from '../Board/TacticalSections/common';

interface Props {
  graph: EpisodeGraph;
  teams: [Team, Team];
  roles: [PlayerRole[], PlayerRole[]];
  videoUrl: string | null;
}

export function EpisodeGraphDetail({ graph, teams, roles, videoUrl }: Props) {
  const [question, setQuestion] = useState('Explain the attacking sequence.');
  const [answer, setAnswer] = useState<string | null>(null);
  const [asking, setAsking] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);

  const patterns = detectSequencePatterns(graph);
  const roleInferences = inferPlayerRoles(graph, roles);
  const playerSummaries = computePlayerSummaries(graph, roles);
  const defTeam = (1 - graph.possessionTeam) as 0 | 1;

  async function onAsk() {
    setAsking(true); setAskError(null); setAnswer(null);
    try {
      const result = await analyzeSequence({
        question,
        possession_team_name: teams[graph.possessionTeam].name || 'Attacking side',
        atk_formation: graph.formations[graph.possessionTeam].formation,
        def_formation: graph.formations[defTeam].formation,
        phase: graph.phase,
        nodes: graph.nodes.map(n => ({ t: n.tSec, phase: graph.phase, summary: n.insights.oneLineSummary })),
        events: graph.edges.map(e => e.event.detail),
        sequence_patterns: patterns.map(p => `${p.label}: ${p.detail}`),
        triggers: graph.nodes.flatMap(n => n.insights.triggers.map(t => t.detail)),
        player_summaries: playerSummaries.map(p => `${playerLabel(teams, p.team, p.idx)} (${p.nominalRole}${p.situationalRole ? `, ${p.situationalRole}` : ''}): ${p.touches} touches, ${p.passesPlayed} passes — ${p.contribution}`),
      });
      setAnswer(result);
    } catch (err) {
      setAskError((err as Error).message);
    } finally {
      setAsking(false);
    }
  }

  return (
    <div className="oppo-agg-body">
      <StatGrid rows={[
        ['Possessing side', teams[graph.possessionTeam].name],
        ['Formation (poss.)', graph.formations[graph.possessionTeam].formation],
        ['Formation (opp.)', graph.formations[defTeam].formation],
        ['Phase', graph.phase],
        ['Snapshots', graph.nodes.length],
        ['Events', graph.edges.length],
      ]} />

      <SectionLabel>Video Segment</SectionLabel>
      {videoUrl ? (
        <SequenceVideoClip videoUrl={videoUrl} startT={graph.frames[0]?.tSec ?? 0} endT={graph.frames[graph.frames.length - 1]?.tSec ?? 0} />
      ) : (
        <Empty>Original video unavailable for playback.</Empty>
      )}

      <SectionLabel>{`→ Video Frames (${graph.frames.length})`}</SectionLabel>
      <SequenceFilmstrip frames={graph.frames} />

      <SectionLabel>Event timeline</SectionLabel>
      <div className="tge-upcoming">
        {graph.edges.length === 0 && <Empty>No transitions detected between snapshots in this episode.</Empty>}
        {graph.edges.map((e, k) => <Chip key={k}>{`${e.event.kind}: ${e.event.detail}`}</Chip>)}
      </div>

      <SectionLabel>Sequence patterns detected</SectionLabel>
      <div className="tge-upcoming">
        {patterns.length === 0 && <Empty>No multi-frame pattern crossed its confidence threshold for this episode.</Empty>}
        {patterns.map((p, k) => <Chip key={k}>{`${p.label} (${p.confidencePct}%): ${p.detail}`}</Chip>)}
      </div>

      <SectionLabel>Situational roles (from movement, not formation slot)</SectionLabel>
      <div className="tge-upcoming">
        {roleInferences.length === 0 && <Empty>No distinctive movement-based role detected.</Empty>}
        {roleInferences.map((r, k) => <Chip key={k}>{`${playerLabel(teams, graph.possessionTeam, r.idx)}: ${r.inferredRole} — ${r.detail}`}</Chip>)}
      </div>

      <SectionLabel>Per-player summary</SectionLabel>
      <div className="oppo-agg-list">
        {playerSummaries.map(p => (
          <div className="oppo-agg-row" key={`${p.team}-${p.idx}`}>
            <span className="oppo-agg-row-label">{`${playerLabel(teams, p.team, p.idx)} (${p.nominalRole}${p.situationalRole ? ` — ${p.situationalRole}` : ''})`}</span>
            <span className="oppo-agg-row-meta">{`${p.touches} touches · ${p.passesPlayed} passes · ${p.carries} carries`}</span>
          </div>
        ))}
      </div>

      <SectionLabel>Ask the Tactical Analyst (local LLM, reasons over this whole episode)</SectionLabel>
      <input className="oppo-text-input" value={question} onChange={e => setQuestion(e.target.value)} placeholder="e.g. Why did the press succeed?" />
      <button className="oppo-btn" disabled={asking} onClick={onAsk}>{asking ? 'Thinking (qwen3:8b via Ollama)...' : 'Ask'}</button>
      {askError && <div className="oppo-assist-error">{askError}</div>}
      {answer && <div className="oppo-insight-detail" style={{ padding: '8px 0' }}>{answer}</div>}
    </div>
  );
}
