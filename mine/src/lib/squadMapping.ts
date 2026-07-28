import type { ApiSquadPlayer, ApiTeam } from '../types/football';
import type { PlayerRole, SlotPlayer, Team } from '../types/team';

// Fixed role sequence matching the T[team].pl index convention (GK,RB,CB,
// CB,LB,DM,CM,CM,RW,ST,LW) used throughout the pitch/analysis/patterns code.
export const ROLE_SEQUENCE: PlayerRole[] = ['GK', 'RB', 'CB', 'CB', 'LB', 'DM', 'CM', 'CM', 'RW', 'ST', 'LW'];

export function bucketFor(role: PlayerRole): 'GK' | 'DF' | 'MF' | 'FW' {
  if (role === 'GK') return 'GK';
  if (role === 'RB' || role === 'CB' || role === 'LB') return 'DF';
  if (role === 'DM' || role === 'CM') return 'MF';
  return 'FW';
}

export const PALETTE = [
  { bg: '#CC0000', fg: '#FFFFFF' }, { bg: '#034694', fg: '#FFFFFF' }, { bg: '#6C1D45', fg: '#FFFFFF' },
  { bg: '#DA291C', fg: '#FFFFFF' }, { bg: '#132257', fg: '#FFFFFF' }, { bg: '#FDB913', fg: '#000000' },
  { bg: '#00A650', fg: '#FFFFFF' }, { bg: '#241F20', fg: '#FFFFFF' }, { bg: '#7A263A', fg: '#FFFFFF' },
  { bg: '#0057B8', fg: '#FFFFFF' },
];

export function colorFor(teamId: number, avoidBg?: string | null) {
  let c = PALETTE[Math.abs(teamId || 0) % PALETTE.length];
  if (avoidBg && c.bg === avoidBg) c = PALETTE[(Math.abs(teamId || 0) + 1) % PALETTE.length];
  return c;
}

export function lastName(full: string | undefined): string {
  if (!full) return '?';
  const parts = full.trim().split(' ');
  return parts[parts.length - 1];
}

export function mapSquadToTeam(apiTeam: ApiTeam, players: ApiSquadPlayer[], colors: { bg: string; fg: string }): Team {
  const pool: Record<'GK' | 'DF' | 'MF' | 'FW', ApiSquadPlayer[]> = {
    GK: players.filter(p => p.position === 'GK'),
    DF: players.filter(p => p.position === 'DF'),
    MF: players.filter(p => p.position === 'MF'),
    FW: players.filter(p => p.position === 'FW'),
  };
  const rest = players.filter(p => !['GK', 'DF', 'MF', 'FW'].includes(p.position));
  const used = new Set<ApiSquadPlayer>();

  const pl: SlotPlayer[] = ROLE_SEQUENCE.map(role => {
    const bucket = bucketFor(role);
    let player = pool[bucket].shift();
    if (!player) {
      for (const p of [pool.GK, pool.DF, pool.MF, pool.FW, rest]) {
        if (p.length) { player = p.shift(); break; }
      }
    }
    if (player) used.add(player);
    return player
      ? { n: lastName(player.name), num: player.number ?? '-', pos: role }
      : { n: 'TBD', num: '-', pos: role };
  });

  const leftovers = [...pool.GK, ...pool.DF, ...pool.MF, ...pool.FW, ...rest].filter(p => !used.has(p));
  const subs: SlotPlayer[] = leftovers.slice(0, 7).map(p => ({
    n: lastName(p.name), num: p.number ?? '-', pos: (p.position as PlayerRole) || 'CM',
  }));

  return { name: apiTeam.name, bg: colors.bg, fg: colors.fg, formation: '4-3-3', pl, subs };
}
