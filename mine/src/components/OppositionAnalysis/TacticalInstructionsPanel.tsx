// Once every sequence detected across the video has its match inference
// (Long Shot Taken, Possession Conceded, Well-defended Attacking Attempt,
// etc.) from "Begin Analysis", a coach doesn't want to reread the whole
// chronological log to draw a conclusion — these four buttons ask the same
// LLM used elsewhere in this feature to distill one of four brief coaching
// angles from that whole log in one pass. Button labels stay short/generic
// on purpose; the actual question sent to the model is the specific,
// detailed one.
import { useState } from 'react';
import type { Team } from '../../types/team';
import type { EpisodeGraph } from '../../lib/videoAnalysis/tacticalGraph';
import { classifySequenceType } from '../../lib/videoAnalysis/sequenceClassification';
import { analyzeMatchTactics } from '../../lib/aiTacticsApi';
import { cleanLlmText } from '../../lib/videoAnalysis/cleanLlmText';

interface Props {
  graphs: EpisodeGraph[];
  teams: [Team, Team];
}

type Kind = 'own-attack' | 'defend-vs-a' | 'attack-vs-a' | 'a-defensive-fix';

const BUTTONS: { kind: Kind; label: string; question: (a: string, b: string) => string }[] = [
  { kind: 'own-attack', label: 'Their Attack', question: (a, b) => `Based on this match, what simple, brief tactical attacking instructions does ${a} use to create chances against ${b}?` },
  { kind: 'defend-vs-a', label: 'Stop Their Attack', question: (a, b) => `Based on this match, what simple, brief tactical defensive instructions should ${b} use to defend against ${a}?` },
  { kind: 'attack-vs-a', label: 'Attack Them', question: (a, b) => `Based on this match, what simple, brief tactical attacking instructions can ${b} use to create chances against ${a}?` },
  { kind: 'a-defensive-fix', label: 'Their Fix', question: (a) => `Based on this match, what simple, brief tactical defensive instructions can ${a} add to currently defend the chances being created against it?` },
];

function fmtT(tSec: number): string {
  const m = Math.floor(tSec / 60), s = Math.floor(tSec % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}

type ResultState = { status: 'loading' } | { status: 'done'; text: string } | { status: 'error'; text: string };

export function TacticalInstructionsPanel({ graphs, teams }: Props) {
  const [open, setOpen] = useState<Kind | null>(null);
  const [results, setResults] = useState<Partial<Record<Kind, ResultState>>>({});

  if (graphs.length === 0) return null;

  function buildSequenceSummaries(): string[] {
    return graphs.map(g => {
      const startT = g.frames[0]?.tSec ?? 0;
      const endT = g.frames[g.frames.length - 1]?.tSec ?? startT;
      const type = classifySequenceType(g, g.possessionTeam);
      return `${fmtT(startT)}-${fmtT(endT)}: ${teams[g.possessionTeam].name} in possession — ${type}`;
    });
  }

  function onClick(kind: Kind) {
    if (open === kind) { setOpen(null); return; }
    setOpen(kind);
    if (results[kind]) return;

    const btn = BUTTONS.find(b => b.kind === kind)!;
    setResults(prev => ({ ...prev, [kind]: { status: 'loading' } }));
    analyzeMatchTactics({
      question: btn.question(teams[0].name, teams[1].name),
      team_a_name: teams[0].name,
      team_b_name: teams[1].name,
      sequence_summaries: buildSequenceSummaries(),
    })
      .then(answer => setResults(prev => ({ ...prev, [kind]: { status: 'done', text: cleanLlmText(answer) } })))
      .catch(err => setResults(prev => ({ ...prev, [kind]: { status: 'error', text: (err as Error).message } })));
  }

  return (
    <div className="oppo-tactics-panel">
      <div className="oppo-tactics-buttons">
        {BUTTONS.map(b => (
          <button
            key={b.kind}
            className={`oppo-btn secondary oppo-tactics-btn${open === b.kind ? ' active' : ''}`}
            onClick={() => onClick(b.kind)}
          >
            {b.label}
          </button>
        ))}
      </div>
      {open && (() => {
        const r = results[open];
        if (!r || r.status === 'loading') return <p className="oppo-seq-narrative oppo-seq-narrative-loading">Working out instructions…</p>;
        return <p className={r.status === 'error' ? 'oppo-assist-error' : 'oppo-seq-narrative'}>{r.text}</p>;
      })()}
    </div>
  );
}
