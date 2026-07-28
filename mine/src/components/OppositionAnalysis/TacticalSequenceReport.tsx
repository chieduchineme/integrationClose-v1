// The primary analysis output: every detected episode broken into two
// per-team, chronological sequence lists (0s -> end), each entry labeled
// with the sequence type a coach actually thinks in (Attacking Sequence,
// Defensive Sequence, Attacking/Defensive Transition Sequence, Directional
// Flow In Possession Play, Build-up Moves), the specific players involved
// (jersey-style "No. X", or "Player A/B/..." when the tracker couldn't hold
// a stable identity for that slot), and the report itself ("Video Segment
// Tactical Insights"): a representative sample of that video segment's
// captured frames sent straight to a vision-capable Ollama model, with only
// markdown/quoting artifacts (**bold**, stray asterisks, backticks, "#"
// headers, wrapping quotes) stripped before display — the model's actual
// words and judgment are never rewritten, just cleaned of formatting noise
// that doesn't render as plain text.
//
// Every sequence appears twice (once under the possessing team's timeline,
// once under the opponent's as the defensive counterpart) but is the same
// underlying graph/frames, so the Ollama call is fired exactly once per
// sequence — keyed by episodeId, not by which team row is looking at it —
// and dispatched the moment the sequence appears rather than one at a time
// on expand, so every sequence's request is in flight concurrently instead
// of queued behind whichever one the coach happened to click first.
import { useEffect, useRef, useState } from 'react';
import type { PlayerRole, Team } from '../../types/team';
import type { EpisodeGraph, SequenceFrame } from '../../lib/videoAnalysis/tacticalGraph';
import { classifySequenceType, sequenceTypeClass } from '../../lib/videoAnalysis/sequenceClassification';
import { generateAttackingNarrative, generateDefensiveNarrative } from '../../lib/videoAnalysis/sequenceNarrative';
import { analyzeSequenceImages } from '../../lib/aiTacticsApi';
import { cleanLlmText } from '../../lib/videoAnalysis/cleanLlmText';
import { SequenceFilmstrip } from './SequenceFilmstrip';
import { SequenceVideoClip } from './SequenceVideoClip';
import { TeamKitIcon, type KitColors } from './TeamKitIcon';
import { Empty } from '../Board/TacticalSections/common';

interface Props {
  graphs: EpisodeGraph[];
  teams: [Team, Team];
  kitColors: [KitColors, KitColors];
  roles: [PlayerRole[], PlayerRole[]];
  videoUrl: string | null;
  onExpand: (graph: EpisodeGraph) => void;
}

// Asks for the same style of write-up a professional tactical analyst would
// give — chronological, naming actual patterns (third-man runs, overloads,
// rotations, half-space occupation, overlapping runs) — using playing
// positions rather than jersey numbers or names, since positions are what's
// actually readable from broadcast footage. Falls back to "Player A/B/C..."
// only for whoever's specific role genuinely can't be read from the frames,
// tracking that same identifier consistently rather than guessing.

// const VISION_QUESTION = `These frames show one continuous attacking possession from a football (soccer) match. Write a single flowing paragraph describing this sequence the way a professional tactical analyst would — chronologically, naming the actual patterns you see (third-man runs, overloads, positional rotations, half-space occupation, overlapping runs, pressing triggers, decoy movement) as they happen.

// Refer to each player by their playing position and its abbreviation — e.g. "the central midfielder (CM)", "the striker (ST)", "the left winger (LW)", "the right back (RB)", "the attacking midfielder (AM)", "the defensive midfielder (DM)" — never by a jersey number or name. If a specific player's position or role cannot be identified with reasonable confidence from the images, assign them a unique identifier instead — Player A, Player B, Player C, etc. — and refer to that same player by that identifier consistently for the rest of the description.

// Do not open with a generic statement like "This image appears to be from a soccer match" or "This is a football match" — go straight into describing the tactical action itself, in the way this example does:

// "The central midfielder (CM) initiates the attack by dropping into the build-up phase to receive from the defensive midfielder (DM), creating a temporary midfield triangle and drawing the opposition press toward the center. As the CM plays a quick bounce pass into the attacking midfielder (AM), the left winger (LW) moves inside from the wing to occupy the half-space, dragging the opposing fullback away and creating room for the right back (RB) to overlap aggressively on the outside. The striker (ST) intelligently checks toward the ball before spinning behind the defensive line, forcing the center-backs into a decision. The combination between the AM, LW, and the advancing RB creates a third-man running pattern, exploiting the gap between the opponent's midfield and defensive lines. The final pass from the AM into the channel highlights a rehearsed attacking structure: numerical overload, positional rotation, and timed off-ball movement to break the defensive block within seconds."`;

const VISION_QUESTION =
`Analyze the provided football video segment as a tactical analyst.Write an expository and explanatory tactical breakdown of the sequence. 
The analysis must be grounded ONLY in what is visible in this video segment. Do not assume a predetermined formation, tactic, or pattern before observing the play.
Identify the likely attacking intention behind the actions only when it can be reasonably inferred from visible player movements, positioning, passing choices, and defensive reactions. Separate:
1. What the players visibly do.
2. The tactical purpose those actions appear to serve.
3. The tactical consequence created by those actions.

Explain:
- how the attack develops from the initial possession,
- the positioning of players before and during the attack,
- passing decisions and their effect on the defensive shape,
- off-ball movements and their purpose,
- spaces created, occupied, or exploited,
- how defenders respond,
- why certain movements create advantages or disadvantages.

The explanation should focus on cause and effect:
- how one player's movement influences another player's positioning,
- how a pass changes the defensive structure,
- how a run creates space for another player,
- how defensive reactions open or close attacking options.

Use player roles (e.g., CM, DM, LW, RB, ST) only when their role can be confidently identified from the video. If a player's role cannot be determined, assign a temporary identifier such as Player A, Player B, Player C, and track that player consistently throughout the analysis.

Writing style:
Write naturally as a professional football analyst explaining the sequence to a coach or player. Do not use a rigid format or bullet-point report unless necessary.

Important:
- Do not invent movements, passes, tactical patterns, or player intentions that are not supported by the video.
- Do not describe what players should have done; describe what actually happened.
- Do not force labels such as "third-man run", "overload", "rotation", or "half-space occupation" unless the visible actions justify those descriptions.
- Avoid generic football terminology unless it directly explains something occurring in the clip.
- The final analysis should explain the tactical logic and consequences of the actions, not simply narrate events.`

// Sending every frame in a long sequence makes each Ollama call slow enough
// that, running several at once, only the first to finish ever seemed to
// return — a small evenly-spaced sample is fast enough per-call for the
// rest to actually complete in parallel too.
const MAX_REPORT_FRAMES = 6;

type ReportState = { status: 'loading' } | { status: 'done'; text: string } | { status: 'error'; text: string };

function fmtT(tSec: number): string {
  const m = Math.floor(tSec / 60), s = Math.floor(tSec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

function stripDataUrlPrefix(dataUrl: string): string {
  return dataUrl.replace(/^data:image\/\w+;base64,/, '');
}

function pickRepresentativeFrames(frames: SequenceFrame[], maxCount: number): string[] {
  const withThumb = frames.filter((f): f is SequenceFrame & { thumbnail: string } => !!f.thumbnail);
  if (withThumb.length <= maxCount) return withThumb.map(f => f.thumbnail);
  const step = (withThumb.length - 1) / (maxCount - 1);
  const picked: string[] = [];
  for (let i = 0; i < maxCount; i++) picked.push(withThumb[Math.round(i * step)].thumbnail);
  return picked;
}

export function TacticalSequenceReport({ graphs, teams, kitColors, roles, videoUrl, onExpand }: Props) {
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [reports, setReports] = useState<Record<string, ReportState>>({});
  const requestedRef = useRef<Set<string>>(new Set());

  // Fires every new sequence's Ollama request as soon as it shows up here,
  // all in the same pass — none of them is awaited before the next is sent,
  // so they run concurrently and each updates `reports` independently
  // whenever its own response comes back.
  useEffect(() => {
    for (const g of graphs) {
      if (requestedRef.current.has(g.episodeId)) continue;
      requestedRef.current.add(g.episodeId);

      const images = pickRepresentativeFrames(g.frames, MAX_REPORT_FRAMES).map(stripDataUrlPrefix);
      if (images.length === 0) {
        setReports(prev => ({ ...prev, [g.episodeId]: { status: 'error', text: 'No frame captures available for this sequence to analyze.' } }));
        continue;
      }
      setReports(prev => ({ ...prev, [g.episodeId]: { status: 'loading' } }));
      analyzeSequenceImages(images, VISION_QUESTION)
        .then(answer => setReports(prev => ({ ...prev, [g.episodeId]: { status: 'done', text: cleanLlmText(answer) } })))
        .catch(err => setReports(prev => ({ ...prev, [g.episodeId]: { status: 'error', text: (err as Error).message } })));
    }
  }, [graphs]);

  if (graphs.length === 0) {
    return <div className="oppo-seq-report"><Empty>Run "Begin Analysis" to detect tactical episodes — each team will get its own complete, chronological sequence-by-sequence breakdown here.</Empty></div>;
  }

  return (
    <div className="oppo-seq-report">
      {([0, 1] as const).map(team => (
        <div className="oppo-seq-team-block" key={team}>
          <div className="oppo-seq-team-heading">
            <TeamKitIcon shirtColor={kitColors[team].shirt} shortsColor={kitColors[team].shorts} title={`${teams[team].name} kit`} />
            <span>{teams[team].name} — complete sequence timeline (0:00 – {fmtT(graphs[graphs.length - 1].frames[graphs[graphs.length - 1].frames.length - 1]?.tSec ?? 0)})</span>
          </div>
          {graphs.map((g, i) => {
            const type = classifySequenceType(g, team);
            const isAttacking = team === g.possessionTeam;
            // Still used for the "players involved" chips only — the
            // report text itself comes from the vision call above.
            const involvedPlayers = (isAttacking ? generateAttackingNarrative(g, roles) : generateDefensiveNarrative(g, roles)).involvedPlayers;
            const key = `${team}-${g.episodeId}`;
            const isOpen = openKey === key;
            const startT = g.frames[0]?.tSec ?? 0;
            const endT = g.frames[g.frames.length - 1]?.tSec ?? startT;
            const report = reports[g.episodeId];
            return (
              <div className={`oppo-seq-card${isOpen ? ' open' : ''}`} key={key}>
                <div className="oppo-seq-head" onClick={() => setOpenKey(isOpen ? null : key)}>
                  <span className="oppo-segment-chevron">{isOpen ? '▾' : '▸'}</span>
                  <span className="oppo-seq-title">{`${teams[team].name} : Sequence ${i + 1}`}</span>
                  <span className="oppo-seq-time">{`(${fmtT(startT)}–${fmtT(endT)})`}</span>
                  <span className={`oppo-seq-type-badge oppo-seq-type-${sequenceTypeClass(type)}`}>{type}</span>
                  <button className="oppo-segment-expand" onClick={e => { e.stopPropagation(); onExpand(g); }} title="Open full tactical geometry view">⤢</button>
                </div>
                {isOpen && (
                  <div className="oppo-seq-body">
                    <div className="oppo-seq-players">
                      <span className="oppo-seq-players-label">Players involved:</span>
                      {involvedPlayers.length === 0
                        ? <span className="oppo-seq-players-empty">None resolved</span>
                        : involvedPlayers.map(p => <span className="oppo-seq-player-chip" key={p}>{p}</span>)}
                    </div>
                    <span className="oppo-seq-insights-label">Video Segment Tactical Insights</span>
                    {!report || report.status === 'loading' ? (
                      <p className="oppo-seq-narrative oppo-seq-narrative-loading">Analyzing this video segment with Ollama…</p>
                    ) : (
                      <p className={report.status === 'error' ? 'oppo-assist-error' : 'oppo-seq-narrative'}>{report.text}</p>
                    )}
                    <span className="oppo-seq-insights-label">Video Segment</span>
                    {videoUrl ? (
                      <SequenceVideoClip videoUrl={videoUrl} startT={startT} endT={endT} />
                    ) : (
                      <div className="oppo-filmstrip-empty">Original video unavailable for playback (e.g. a saved tracking reloaded after the video was cleared) — frames below are still there.</div>
                    )}
                    <span className="oppo-seq-players-label">{`→ Video Frames (${g.frames.length}):`}</span>
                    <SequenceFilmstrip frames={g.frames} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
