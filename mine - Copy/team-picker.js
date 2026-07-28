// Team Picker: browse a league/national competition or search by name via the
// backend's cached api-football proxy, pick a real home + away team, map their
// squads onto the fixed 11-role convention the rest of the app assumes (see
// BOARD_TO_PATTERN_ORDER in positional-analysis.js), then hand off to
// window.initBoardWithTeams() to reveal the pitch/squads/AI assistant.
//
// Entry point: window.openTeamDrawer(entry) where entry is 'positional' or
// 'ai' — identifies which panel to auto-open once both teams are picked and
// the board is revealed. Wired from the landing-page tiles in index_att.html.
(function(){
'use strict';

const AI_API_BASE = window.location.origin.startsWith('file') ? 'http://localhost:8000' : '';

// Fixed role sequence matching the existing T[team].pl index convention
// (GK,RB,CB,CB,LB,DM,CM,CM,RW,ST,LW) used throughout positional-analysis.js,
// attacking/defensive-patterns.js and the backend's ATK_LBL/DEF_LBL.
const ROLE_SEQUENCE = ['GK','RB','CB','CB','LB','DM','CM','CM','RW','ST','LW'];
function bucketFor(role){
  if(role==='GK') return 'GK';
  if(role==='RB'||role==='CB'||role==='LB') return 'DF';
  if(role==='DM'||role==='CM') return 'MF';
  return 'FW';
}

const PALETTE = [
  {bg:'#CC0000',fg:'#FFFFFF'},{bg:'#034694',fg:'#FFFFFF'},{bg:'#6C1D45',fg:'#FFFFFF'},
  {bg:'#DA291C',fg:'#FFFFFF'},{bg:'#132257',fg:'#FFFFFF'},{bg:'#FDB913',fg:'#000000'},
  {bg:'#00A650',fg:'#FFFFFF'},{bg:'#241F20',fg:'#FFFFFF'},{bg:'#7A263A',fg:'#FFFFFF'},
  {bg:'#0057B8',fg:'#FFFFFF'},
];
function colorFor(teamId, avoidBg){
  let c = PALETTE[Math.abs(teamId||0) % PALETTE.length];
  if(avoidBg && c.bg===avoidBg) c = PALETTE[(Math.abs(teamId||0)+1) % PALETTE.length];
  return c;
}

function lastName(full){
  if(!full) return '?';
  const parts = full.trim().split(' ');
  return parts[parts.length-1];
}

function mapSquadToTeam(apiTeam, players, colors){
  const pool = {
    GK: players.filter(p=>p.position==='GK'),
    DF: players.filter(p=>p.position==='DF'),
    MF: players.filter(p=>p.position==='MF'),
    FW: players.filter(p=>p.position==='FW'),
  };
  const rest = players.filter(p=>!['GK','DF','MF','FW'].includes(p.position));
  const used = new Set();

  const pl = ROLE_SEQUENCE.map(role=>{
    const bucket = bucketFor(role);
    let player = pool[bucket].shift();
    if(!player){
      const fallbacks=[pool.GK,pool.DF,pool.MF,pool.FW,rest];
      for(const p of fallbacks){ if(p.length){ player=p.shift(); break; } }
    }
    if(player) used.add(player);
    return player
      ? { n: lastName(player.name), num: player.number ?? '-', pos: role }
      : { n: 'TBD', num: '-', pos: role };
  });

  const leftovers = [...pool.GK,...pool.DF,...pool.MF,...pool.FW,...rest].filter(p=>!used.has(p));
  const subs = leftovers.slice(0,7).map(p=>({ n: lastName(p.name), num: p.number ?? '-', pos: p.position || '?' }));

  return { name: apiTeam.name, bg: colors.bg, fg: colors.fg, formation:'4-3-3', pl, subs };
}

function escapeHtml(s){ const d=document.createElement('div'); d.textContent=s??''; return d.innerHTML; }
function escapeAttr(s){ return escapeHtml(s).replace(/"/g,'&quot;'); }

// ── state ──
const picked = { home:null, away:null }; // {id,name,logo}
let squadCache = {};   // teamId -> mapped team object shape
let leagueCache = {};  // leagueId -> team[]
let leaguesList = null;
let pendingEntry = null; // 'positional' | 'ai' | null

// ── leagues ──
async function ensureLeagues(){
  if(leaguesList) return leaguesList;
  const res = await fetch(AI_API_BASE + '/api/football/leagues');
  if(!res.ok) throw new Error('leagues fetch failed: ' + res.status);
  const data = await res.json();
  leaguesList = data.leagues || [];
  populateLeagueSelects();
  return leaguesList;
}

function populateLeagueSelects(){
  ['home','away'].forEach(side=>{
    const sel = document.getElementById('drawer-league-'+side);
    if(!sel || sel.dataset.populated) return;
    const clubs = leaguesList.filter(l=>l.type==='league');
    const nats = leaguesList.filter(l=>l.type==='national');
    const optGroup = (label, items) => {
      const g = document.createElement('optgroup');
      g.label = label;
      items.forEach(l=>{
        const o = document.createElement('option');
        o.value = l.id; o.textContent = l.name + (l.country ? ' (' + l.country + ')' : '');
        g.appendChild(o);
      });
      return g;
    };
    sel.appendChild(optGroup('Leagues', clubs));
    sel.appendChild(optGroup('National Teams', nats));
    sel.dataset.populated = '1';
  });
}

async function loadLeagueTeams(side, leagueId){
  const list = document.getElementById('drawer-team-list-'+side);
  list.innerHTML = '<div class="drawer-list-empty">Loading teams&hellip;</div>';
  try{
    if(!leagueCache[leagueId]){
      const res = await fetch(AI_API_BASE + '/api/football/leagues/' + leagueId + '/teams');
      if(!res.ok){
        const body = await res.text();
        throw new Error(`${res.status}: ${body.slice(0,150)}`);
      }
      const data = await res.json();
      leagueCache[leagueId] = data.teams || [];
    }
    renderTeamList(side, leagueCache[leagueId]);
    refreshUsage();
  }catch(err){
    list.innerHTML = `<div class="drawer-list-empty">Failed to load teams: ${escapeHtml(err.message)}</div>`;
  }
}

function renderTeamList(side, teams){
  const list = document.getElementById('drawer-team-list-'+side);
  if(!teams.length){
    list.innerHTML = '<div class="drawer-list-empty">No teams found</div>';
    return;
  }
  list.innerHTML = teams.map(t=>
    `<div class="drawer-team-item" data-id="${t.id}" data-name="${escapeAttr(t.name)}" data-logo="${escapeAttr(t.logo||'')}">`
    + (t.logo ? `<img src="${t.logo}" alt="">` : '')
    + `<span>${escapeHtml(t.name)}</span>`
    + (t.country ? `<span class="dti-country">${escapeHtml(t.country)}</span>` : '')
    + `</div>`
  ).join('');
  list.querySelectorAll('.drawer-team-item').forEach(el=>{
    el.addEventListener('click', ()=> selectTeam(side, {
      id: parseInt(el.dataset.id), name: el.dataset.name, logo: el.dataset.logo,
    }));
  });
}

// ── search (alternative to league browsing) ──
function wireSearch(side){
  const input = document.getElementById('drawer-search-'+side);
  let debounceId = null, activeReq = 0;

  input.addEventListener('input', ()=>{
    const q = input.value.trim();
    clearTimeout(debounceId);
    if(q.length < 3) return;
    debounceId = setTimeout(()=>doSearch(q), 300);
  });

  async function doSearch(q){
    const reqId = ++activeReq;
    const list = document.getElementById('drawer-team-list-'+side);
    list.innerHTML = '<div class="drawer-list-empty">Searching&hellip;</div>';
    try{
      const res = await fetch(AI_API_BASE + '/api/football/teams/search?q=' + encodeURIComponent(q));
      if(reqId !== activeReq) return;
      if(!res.ok) throw new Error('search failed: ' + res.status);
      const data = await res.json();
      renderTeamList(side, (data.teams || []).slice(0,20));
      refreshUsage();
    }catch(err){
      if(reqId !== activeReq) return;
      list.innerHTML = `<div class="drawer-list-empty">Search failed: ${escapeHtml(err.message)}</div>`;
    }
  }
}

// ── pick / squad load ──
async function selectTeam(side, team){
  picked[side] = team;
  document.getElementById('drawer-pick-ui-'+side).style.display = 'none';
  // Clear the (now hidden) list so its old entries can't be matched/clicked
  // again while collapsed, and don't linger stale if the user changes team.
  document.getElementById('drawer-team-list-'+side).innerHTML = '';
  const chip = document.getElementById('drawer-picked-'+side);
  chip.style.display = 'flex';
  document.getElementById('drawer-name-'+side).textContent = team.name;
  const logo = document.getElementById('drawer-logo-'+side);
  if(team.logo){ logo.src = team.logo; logo.style.display='inline-block'; } else { logo.style.display='none'; }

  setDrawerStatus('Loading '+team.name+' squad...', false);
  try{
    await loadSquad(side, team);
    setDrawerStatus('', false);
  }catch(err){
    console.error(err);
    setDrawerStatus('Failed to load '+team.name+' squad: '+err.message, true);
  }
  updateContinueState();
  refreshUsage();
}

async function loadSquad(side, team){
  if(squadCache[team.id]){ applySquad(side, team, squadCache[team.id]); return; }
  const res = await fetch(AI_API_BASE + '/api/football/teams/' + team.id + '/squad');
  if(!res.ok){
    const body = await res.text();
    throw new Error(`${res.status}: ${body.slice(0,150)}`);
  }
  const data = await res.json();
  squadCache[team.id] = data.players || [];
  applySquad(side, team, squadCache[team.id]);
}

function applySquad(side, team, players){
  const idx = side==='home' ? 0 : 1;
  const otherIdx = 1-idx;
  const otherBg = window.T && window.T[otherIdx] ? window.T[otherIdx].bg : null;
  const colors = colorFor(team.id, otherBg);
  const teamObj = mapSquadToTeam(team, players.slice(), colors);
  window.T[idx] = teamObj;

  const nameRow = document.getElementById('team-name-row-'+side);
  nameRow.style.borderColor = colors.bg;
  const logoEl = document.getElementById('team-logo-'+side);
  const nameEl = document.getElementById('team-name-'+side);
  nameEl.textContent = team.name;
  nameEl.style.color = colors.bg;
  if(team.logo){ logoEl.src = team.logo; logoEl.style.display='inline-block'; } else { logoEl.style.display='none'; }
}

function changeTeam(side){
  picked[side] = null;
  window.teamsReady = false;
  document.getElementById('drawer-picked-'+side).style.display = 'none';
  document.getElementById('drawer-pick-ui-'+side).style.display = 'block';
  document.getElementById('drawer-search-'+side).value = '';
  document.getElementById('drawer-league-'+side).value = '';
  document.getElementById('drawer-team-list-'+side).innerHTML =
    '<div class="drawer-list-empty">Pick a league above, or search by name.</div>';
  updateContinueState();
}

function setDrawerStatus(msg, isErr){
  const el = document.getElementById('drawer-status');
  el.textContent = msg;
  el.classList.toggle('error', !!isErr);
}

function updateContinueState(){
  const btn = document.getElementById('drawer-continue-btn');
  btn.disabled = !(picked.home && picked.away);
  if(!btn.disabled) setDrawerStatus('Both teams loaded — ready to go.', false);
  else if(picked.home || picked.away) setDrawerStatus('Pick the other team to continue.', false);
}

async function refreshUsage(){
  try{
    const res = await fetch(AI_API_BASE + '/api/football/usage');
    if(!res.ok) return;
    const u = await res.json();
    document.getElementById('drawer-usage').textContent =
      `api-football: ${u.used} / ${u.limit} requests used today (cached responses don't count)`;
  }catch(_e){ /* non-critical */ }
}

// ── drawer open/close ──
const backdrop = document.getElementById('drawer-backdrop');
const drawer = document.getElementById('team-drawer');

function openDrawer(entry){
  pendingEntry = entry;
  ensureLeagues().catch(err=>setDrawerStatus('Could not load leagues: '+err.message, true));
  refreshUsage();
  updateContinueState();
  backdrop.classList.add('open');
  drawer.classList.add('open');
}
function closeDrawer(){
  backdrop.classList.remove('open');
  drawer.classList.remove('open');
}

function updateAtkTeamSelectLabels(){
  ['ana-atk-team','ai-atk-team'].forEach(id=>{
    const sel = document.getElementById(id);
    if(!sel) return;
    Array.from(sel.options).forEach(o=>{
      const i = parseInt(o.value);
      if(window.T[i] && window.T[i].name) o.textContent = window.T[i].name;
    });
  });
}

function enterBoard(){
  closeDrawer();
  document.body.classList.remove('view-landing');
  document.body.classList.add('view-board');
  document.getElementById('form-home').style.display = '';
  document.getElementById('form-away').style.display = '';
  window.initBoardWithTeams();
  window.teamsReady = true;
  updateAtkTeamSelectLabels();

  if(pendingEntry === 'ai'){
    document.getElementById('nav-ai').click();
  } else if(pendingEntry === 'positional'){
    document.getElementById('nav-analysis').click();
    if(!document.getElementById('ana-panel').classList.contains('open')){
      document.getElementById('nav-show-analysis-panel').click();
    }
  }
  pendingEntry = null;
}

document.getElementById('drawer-continue-btn').addEventListener('click', ()=>{
  if(picked.home && picked.away) enterBoard();
});
document.getElementById('drawer-close-btn').addEventListener('click', closeDrawer);
backdrop.addEventListener('click', closeDrawer);
document.addEventListener('keydown', e=>{ if(e.key==='Escape' && drawer.classList.contains('open')) closeDrawer(); });

document.getElementById('drawer-change-home').addEventListener('click', ()=>changeTeam('home'));
document.getElementById('drawer-change-away').addEventListener('click', ()=>changeTeam('away'));
document.getElementById('team-change-home').addEventListener('click', ()=>{ changeTeam('home'); openDrawer(null); });
document.getElementById('team-change-away').addEventListener('click', ()=>{ changeTeam('away'); openDrawer(null); });

['home','away'].forEach(side=>{
  document.getElementById('drawer-league-'+side).addEventListener('change', e=>{
    const id = e.target.value;
    if(!id){
      document.getElementById('drawer-team-list-'+side).innerHTML =
        '<div class="drawer-list-empty">Pick a league above, or search by name.</div>';
      return;
    }
    loadLeagueTeams(side, id);
  });
  wireSearch(side);
});

window.teamsReady = false;

// Entry point used by the landing-page tiles (see inline script at the
// bottom of index_att.html). If both teams are already picked (e.g. the
// user went back to the landing menu and re-entered a gated feature),
// skip straight to the board instead of re-opening the drawer.
window.openTeamDrawer = function(entry){
  if(picked.home && picked.away && window.T[0].pl.length && window.T[1].pl.length){
    pendingEntry = entry;
    enterBoard();
    return;
  }
  openDrawer(entry);
};

})();
