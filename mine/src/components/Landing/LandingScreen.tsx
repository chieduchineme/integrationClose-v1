import { FeatureTile } from './FeatureTile';
import { useTeamPicker } from '../../state/TeamPickerContext';
import { usePatternPlayer } from '../../state/PatternPlayerContext';
import { useTechniqueOverlay } from '../../state/TechniqueOverlayContext';
import { useOppositionAnalysis } from '../../state/OppositionAnalysisContext';
import { usePitchExitSegments } from '../../state/PitchExitSegmentsContext';
import { PATTERNS_CENTRAL, PATTERNS_CROSSING, PATTERNS_POSSESSION, PATTERNS_HIGHPRESS } from '../../data/patterns';

const ATK_CAPTIONS: Record<string, string> = {
  central: '4-3-3 Central Attacking Patterns — Click a pattern button to switch — Press Esc to close',
  crossing: '4-3-3 Combination Crossing Attack (Right Side) — Press Esc to close',
  possession: '4-3-3 Possession Build-up — 9 Tactical Phases — Press Esc to close',
};
const ATK_SETS: Record<string, typeof PATTERNS_CENTRAL> = { central: PATTERNS_CENTRAL, crossing: PATTERNS_CROSSING, possession: PATTERNS_POSSESSION };

export function LandingScreen() {
  const teamPicker = useTeamPicker();
  const player = usePatternPlayer();
  const technique = useTechniqueOverlay();
  const oppo = useOppositionAnalysis();
  const pitchExit = usePitchExitSegments();

  return (
    <div id="landing-screen">
      <div className="ls-brand">
        <span className="ls-brand-icon">&#x2B21;</span>
        <span className="ls-brand-text"><b>Soccer</b> OS</span>
      </div>
      <div className="ls-tagline">Your tactical operating system &mdash; break down positioning, attacking and defensive patterns, then ask an on-device AI to project a scenario on the pitch.</div>
      <div className="ls-grid">
        <FeatureTile id="ls-tile-positional" icon="&#x1F4CA;" title="Positional Analysis"
          desc="Real squads on a draggable pitch — passing triangles, open lanes and attacking overloads."
          badge="Pick 2 teams to enter" onClick={() => teamPicker.requestEntry('positional')} />

        <FeatureTile id="ls-tile-attacking" icon="&#9876;&#65039;" title="Attacking Patterns"
          desc="Scripted 4-3-3 attacking sequences — central play, crossing combinations, possession build-up.">
          <div className="ls-tile-sub">
            {Object.keys(ATK_SETS).map(key => (
              <button key={key} className="ls-tile-subbtn" onClick={e => { e.stopPropagation(); player.openWithPatterns(ATK_SETS[key], ATK_CAPTIONS[key]); }}>
                {key === 'central' ? 'Central Attacks' : key === 'crossing' ? 'Crossing Attack' : 'Possession Build-up'}
              </button>
            ))}
          </div>
        </FeatureTile>

        <FeatureTile id="ls-tile-defensive" icon="&#128737;&#65039;" title="Defensive Patterns"
          desc="Scripted defensive shapes — press, bypass, win the ball back.">
          <div className="ls-tile-sub">
            <button className="ls-tile-subbtn" onClick={e => { e.stopPropagation(); player.openWithPatterns(PATTERNS_HIGHPRESS, '4-3-3 High Press — Press, Bypass, Win — Press Esc to close'); }}>High Press</button>
          </div>
        </FeatureTile>

        <FeatureTile id="ls-tile-ai" icon="&#x1F916;" title="AI Tactics Assistant"
          desc="Drag real players and the ball into a scenario, ask a question, and watch a local LLM animate its answer."
          badge="Pick 2 teams to enter" badgeVariant="llm" onClick={() => teamPicker.requestEntry('ai')} />

        <FeatureTile id="ls-tile-technique" icon="&#x1F3A5;" title="Technique Analysis"
          desc="Upload a shooting, passing or dribbling clip (or use your webcam) for a frame-by-frame skeleton breakdown and AI coaching feedback."
          onClick={technique.show} />

        <FeatureTile id="ls-tile-tactical" icon="&#x1F9E0;" title="Tactical Geometry Engine"
          desc="Football spatial intelligence — live passing-lane confidence, interception risk and closure time for every player on the pitch."
          badge="Pick 2 teams to enter" onClick={() => teamPicker.requestEntry('tactical')} />

        <FeatureTile id="ls-tile-oppo" icon="&#x1F3AC;" title="Opposition Video Analysis"
          desc="Upload match videos, digitize key moments, aggregate multiple matches, and animate patterns with full tactical-engine commentary."
          onClick={() => oppo.setOpen(true)} />

        <FeatureTile id="ls-tile-pitch-exit" icon="&#x1F4D0;" title="Pitch-Exit Video Segments"
          desc="Upload a match video and divide it into segments purely by when the ball crosses one of the pitch's four boundary lines."
          onClick={() => pitchExit.setOpen(true)} />
      </div>
      <div className="ls-footnote">Team &amp; squad data via <b>api-football</b> (v3.football.api-sports.io) &mdash; cached locally to stay within the 100 requests/day plan.</div>
    </div>
  );
}
