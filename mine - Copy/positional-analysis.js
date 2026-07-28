// ===================== TEAM DATA =====================
// Populated at runtime by team-picker.js from api-football once the user has
// searched and picked a home + away team (see window.initBoardWithTeams below).
// Placeholder shape kept identical to what buildSquad/applyFormation expect so
// nothing here needs to special-case "no team picked yet" — the board simply
// isn't rendered/shown until initBoardWithTeams() runs (index_att.html keeps
// body.teams-pending, which hides .main-layout, until then).
const T = [
  { name:'', bg:'#444', fg:'#fff', formation:'4-3-3', pl:[], subs:[] },
  { name:'', bg:'#444', fg:'#fff', formation:'4-3-3', pl:[], subs:[] },
];

const FM = {
  '4-4-2': [
    [0.06,0.50],[0.28,0.15],[0.26,0.38],[0.26,0.62],[0.28,0.85],
    [0.62,0.14],[0.58,0.37],[0.58,0.63],[0.62,0.86],[0.87,0.37],[0.87,0.63],
  ],
  '4-3-3': [
    [0.06,0.50],[0.28,0.14],[0.26,0.37],[0.26,0.63],[0.28,0.86],
    [0.60,0.24],[0.57,0.50],[0.60,0.76],[0.87,0.14],[0.90,0.50],[0.87,0.86],
  ],
  '4-2-3-1': [
    [0.06,0.50],[0.28,0.14],[0.26,0.37],[0.26,0.63],[0.28,0.86],
    [0.47,0.35],[0.47,0.65],[0.68,0.16],[0.70,0.50],[0.68,0.84],[0.89,0.50],
  ],
  '4-1-4-1': [
    [0.06,0.50],[0.28,0.14],[0.26,0.37],[0.26,0.63],[0.28,0.86],
    [0.45,0.50],[0.66,0.12],[0.63,0.35],[0.63,0.65],[0.66,0.88],[0.89,0.50],
  ],
  '4-3-2-1': [
    [0.06,0.50],[0.28,0.14],[0.26,0.37],[0.26,0.63],[0.28,0.86],
    [0.50,0.24],[0.48,0.50],[0.50,0.76],[0.72,0.32],[0.72,0.68],[0.89,0.50],
  ],
  '4-4-1-1': [
    [0.06,0.50],[0.28,0.14],[0.26,0.37],[0.26,0.63],[0.28,0.86],
    [0.60,0.12],[0.57,0.36],[0.57,0.64],[0.60,0.88],[0.75,0.50],[0.89,0.50],
  ],
  '4-5-1': [
    [0.06,0.50],[0.28,0.14],[0.26,0.37],[0.26,0.63],[0.28,0.86],
    [0.62,0.10],[0.58,0.30],[0.56,0.50],[0.58,0.70],[0.62,0.90],[0.88,0.50],
  ],
  '3-5-2': [
    [0.06,0.50],[0.26,0.24],[0.24,0.50],[0.26,0.76],
    [0.55,0.08],[0.53,0.30],[0.50,0.50],[0.53,0.70],[0.55,0.92],[0.86,0.37],[0.86,0.63],
  ],
  '3-4-3': [
    [0.06,0.50],[0.26,0.24],[0.24,0.50],[0.26,0.76],
    [0.53,0.09],[0.57,0.35],[0.57,0.65],[0.53,0.91],[0.87,0.16],[0.90,0.50],[0.87,0.84],
  ],
  '3-4-1-2': [
    [0.06,0.50],[0.26,0.24],[0.24,0.50],[0.26,0.76],
    [0.52,0.10],[0.55,0.35],[0.55,0.65],[0.52,0.90],[0.73,0.50],[0.88,0.35],[0.88,0.65],
  ],
  '5-3-2': [
    [0.06,0.50],[0.30,0.08],[0.24,0.26],[0.22,0.50],[0.24,0.74],[0.30,0.92],
    [0.58,0.25],[0.55,0.50],[0.58,0.75],[0.86,0.37],[0.86,0.63],
  ],
  '5-4-1': [
    [0.06,0.50],[0.30,0.08],[0.24,0.26],[0.22,0.50],[0.24,0.74],[0.30,0.92],
    [0.60,0.14],[0.57,0.37],[0.57,0.63],[0.60,0.86],[0.88,0.50],
  ],
};
const FORMATION_NAMES = Object.keys(FM);

// ===================== CANVAS =====================
const cv = document.getElementById('fc');
const ctx = cv.getContext('2d');
const FW=840, FH=540, PAD=28;
const PW=FW-2*PAD, PH=FH-2*PAD;
const ASPECT=PW/PH;

function fx(n){return PAD+n*PW;}
function fy(n){return PAD+n*PH;}

// ===================== STATE =====================
let px=[[],[]];
let ball={x:0.50,y:0.50};
let drag=null;

function halfToNorm(team,[hx,hy]){
  function m0(h){
    if(h<0.12) return 0.02+(h/0.12)*0.04;
    if(h<0.42) return 0.09+((h-0.12)/0.30)*0.10;
    if(h<0.80) return 0.37+((h-0.42)/0.38)*0.12;
    return 0.69+((h-0.80)/0.20)*0.10;
  }
  function m1(h){
    if(h<0.12) return 0.98-(h/0.12)*0.04;
    if(h<0.42) return 0.91-((h-0.12)/0.30)*0.10;
    if(h<0.80) return 0.63-((h-0.42)/0.38)*0.12;
    return 0.31-((h-0.80)/0.20)*0.09;
  }
  return{x:team===0?m0(hx):m1(hx),y:hy};
}

function applyFormation(team){
  const pts=FM[T[team].formation]||FM['4-3-3'];
  px[team]=pts.map(pt=>halfToNorm(team,pt));
}
function resetBoth(){applyFormation(0);applyFormation(1);ball={x:0.50,y:0.50};}

// ===================== PITCH =====================
function drawPitch(){
  ctx.fillStyle='#0d2a10'; ctx.fillRect(0,0,FW,FH);
  for(let i=0;i<10;i++){
    ctx.fillStyle=i%2===0?'#1a5e25':'#1e6b2b';
    ctx.fillRect(PAD+i*PW/10,PAD,PW/10,PH);
  }
  ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.lineWidth=1.5;
  ctx.strokeRect(PAD,PAD,PW,PH);
  ctx.beginPath();ctx.moveTo(FW/2,PAD);ctx.lineTo(FW/2,PAD+PH);ctx.stroke();
  const cR=PH*.115;
  ctx.beginPath();ctx.arc(FW/2,FH/2,cR,0,Math.PI*2);ctx.stroke();
  ctx.fillStyle='rgba(255,255,255,.8)';
  ctx.beginPath();ctx.arc(FW/2,FH/2,3,0,Math.PI*2);ctx.fill();
  const pbW=PW*.155,pbH=PH*.54,pbY=(FH-pbH)/2;
  ctx.strokeRect(PAD,pbY,pbW,pbH); ctx.strokeRect(PAD+PW-pbW,pbY,pbW,pbH);
  const gbW=PW*.055,gbH=PH*.28,gbY=(FH-gbH)/2;
  ctx.strokeRect(PAD,gbY,gbW,gbH); ctx.strokeRect(PAD+PW-gbW,gbY,gbW,gbH);
  const gH=PH*.16,gW=11,gY=(FH-gH)/2;
  ctx.fillStyle='rgba(255,255,255,.18)';
  ctx.fillRect(PAD-gW,gY,gW,gH); ctx.fillRect(PAD+PW,gY,gW,gH);
  ctx.strokeStyle='rgba(255,255,255,.6)'; ctx.lineWidth=1;
  ctx.strokeRect(PAD-gW,gY,gW,gH); ctx.strokeRect(PAD+PW,gY,gW,gH);
  ctx.fillStyle='rgba(255,255,255,.8)';
  [[PAD+PW*.11,FH/2],[PAD+PW*.89,FH/2]].forEach(([x,y])=>{
    ctx.beginPath();ctx.arc(x,y,2.5,0,Math.PI*2);ctx.fill();
  });
  ctx.strokeStyle='rgba(255,255,255,.85)'; ctx.lineWidth=1.5;
  ctx.beginPath();ctx.arc(PAD+PW*.11,FH/2,cR*.62,-.85,.85);ctx.stroke();
  ctx.beginPath();ctx.arc(PAD+PW*.89,FH/2,cR*.62,Math.PI-.85,Math.PI+.85);ctx.stroke();
  const cr=10;
  [[PAD,PAD,0,Math.PI/2],[PAD+PW,PAD,Math.PI/2,Math.PI],
   [PAD,PAD+PH,-Math.PI/2,0],[PAD+PW,PAD+PH,Math.PI,-Math.PI/2]]
  .forEach(([x,y,a1,a2])=>{ctx.beginPath();ctx.arc(x,y,cr,a1,a2);ctx.stroke();});
  ctx.fillStyle='rgba(255,255,255,.14)';
  ctx.font='bold 11px Arial';ctx.textAlign='center';ctx.textBaseline='top';
  ctx.fillText('Arsenal',FW*.25,PAD+5);
  ctx.fillText('Chelsea',FW*.75,PAD+5);
}

function drawPlayers(){
  const R=11;
  for(let t=0;t<2;t++){
    const team=T[t];
    for(let p=0;p<11;p++){
      const pl=px[t][p]; if(!pl) continue;
      const pd=team.pl[p];
      const pcx=fx(pl.x),pcy=fy(pl.y);
      const isGK=pd.pos==='GK';
      const bg=isGK?'#f7e300':team.bg;
      const fg=isGK?'#000':team.fg;
      const bord=isGK?'#a09000':(t===0?'#800000':'#012050');
      const isDragged=drag&&drag.type==='player'&&drag.team===t&&drag.pi===p;
      ctx.fillStyle='rgba(0,0,0,.35)';
      ctx.beginPath();ctx.ellipse(pcx+2,pcy+3,R+1,R*.45,0,0,Math.PI*2);ctx.fill();
      if(isDragged){ctx.fillStyle='rgba(255,255,255,.22)';ctx.beginPath();ctx.arc(pcx,pcy,R+6,0,Math.PI*2);ctx.fill();}
      ctx.fillStyle=bord; ctx.beginPath();ctx.arc(pcx,pcy,R+2,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=bg;   ctx.beginPath();ctx.arc(pcx,pcy,R,0,Math.PI*2);ctx.fill();
      ctx.fillStyle=fg; ctx.font=`bold ${pd.num>9?9:11}px Arial`;
      ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(pd.num,pcx,pcy);
      ctx.fillStyle='rgba(255,255,255,.92)';ctx.font='7.5px Arial';
      ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(pd.n,pcx,pcy+R+2);
      ctx.fillStyle=isGK?'#a09000':'rgba(255,255,255,.35)';
      ctx.font='6.5px Arial';ctx.textBaseline='bottom';ctx.fillText(pd.pos,pcx,pcy-R-1);
    }
  }
  const bx=fx(ball.x),by=fy(ball.y);
  if(drag&&drag.type==='ball'){ctx.fillStyle='rgba(255,255,255,.15)';ctx.beginPath();ctx.arc(bx,by,12,0,Math.PI*2);ctx.fill();}
  ctx.fillStyle='rgba(0,0,0,.4)';ctx.beginPath();ctx.ellipse(bx+2,by+4,7,3.5,0,0,Math.PI*2);ctx.fill();
  ctx.fillStyle='#FFFFFF';ctx.beginPath();ctx.arc(bx,by,6,0,Math.PI*2);ctx.fill();
  ctx.strokeStyle='#333';ctx.lineWidth=1;ctx.stroke();
  ctx.strokeStyle='#aaa';ctx.lineWidth=.7;
  ctx.beginPath();ctx.moveTo(bx-3,by-4);ctx.lineTo(bx+3,by+4);ctx.stroke();
  ctx.beginPath();ctx.moveTo(bx+3,by-4);ctx.lineTo(bx-3,by+4);ctx.stroke();
}

function render(){
  const w=cv.clientWidth||840;
  const h=Math.round(w*FH/FW);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  ctx.save(); ctx.scale(w/FW,h/FH);
  drawPitch();
  drawAnalysisOverlay();
  drawPlayers();
  ctx.restore();
}

// ===================== DRAG =====================
function clientToLogical(e){
  const rect=cv.getBoundingClientRect();
  const cx2=e.touches?e.touches[0].clientX:e.clientX;
  const cy2=e.touches?e.touches[0].clientY:e.clientY;
  return{lx:(cx2-rect.left)*(FW/rect.width),ly:(cy2-rect.top)*(FH/rect.height)};
}
function hitTest(lx,ly){
  for(let t=0;t<2;t++) for(let p=0;p<11;p++){
    const pl=px[t][p]; if(!pl) continue;
    if(Math.hypot(lx-fx(pl.x),ly-fy(pl.y))<=16) return{type:'player',team:t,pi:p};
  }
  if(Math.hypot(lx-fx(ball.x),ly-fy(ball.y))<=10) return{type:'ball'};
  return null;
}
function normFromLogical(lx,ly){
  return{x:Math.max(0,Math.min(1,(lx-PAD)/PW)),y:Math.max(0,Math.min(1,(ly-PAD)/PH))};
}
function pointerDown(e){
  e.preventDefault();
  const{lx,ly}=clientToLogical(e);
  const hit=hitTest(lx,ly); if(!hit) return;
  drag=hit; cv.classList.add('dragging');
}
function pointerMove(e){
  if(!drag) return; e.preventDefault();
  const{lx,ly}=clientToLogical(e);
  const pos=normFromLogical(lx,ly);
  if(drag.type==='player') px[drag.team][drag.pi]=pos; else ball=pos;
  const pl=drag.type==='player'?T[drag.team].pl[drag.pi]:null;
  document.getElementById('pos-label').textContent=pl
    ?`${pl.pos}  -  ${pl.n} (${(pos.x*100).toFixed(0)}%, ${(pos.y*100).toFixed(0)}%)`
    :`Ball (${(ball.x*100).toFixed(0)}%, ${(ball.y*100).toFixed(0)}%)`;
  render();
}
function pointerUp(){
  if(!drag) return; drag=null; cv.classList.remove('dragging');
  document.getElementById('pos-label').textContent=''; render();
}
cv.addEventListener('mousedown',pointerDown);
document.addEventListener('mousemove',pointerMove);
document.addEventListener('mouseup',pointerUp);
cv.addEventListener('touchstart',pointerDown,{passive:false});
document.addEventListener('touchmove',pointerMove,{passive:false});
document.addEventListener('touchend',pointerUp);
cv.addEventListener('mousemove',e=>{
  if(drag) return;
  const{lx,ly}=clientToLogical(e);
  cv.style.cursor=hitTest(lx,ly)?'grab':'default';
});

// ===================== UI =====================
function buildFormationSelects(){
  [0,1].forEach(t=>{
    const sel=document.getElementById(t===0?'form-home':'form-away');
    sel.innerHTML=FORMATION_NAMES.map(f=>`<option value="${f}"${T[t].formation===f?' selected':''}>${f}</option>`).join('');
    sel.addEventListener('change',()=>{T[t].formation=sel.value;applyFormation(t);render();});
  });
}
function buildSquad(team,panelId){
  const p=document.getElementById(panelId);
  p.innerHTML=`<div class="squad-header" style="background:${team.bg};color:${team.fg}">${team.name}</div>`
    +`<div class="squad-section">${team.pl.map(pl=>`<div class="squad-player"><span class="p-pos">${pl.pos}</span><span class="p-num">${pl.num}</span><span class="p-name">${pl.n}</span></div>`).join('')}</div>`
    +`<div class="squad-div">Substitutes</div>`
    +`<div class="squad-section">${team.subs.map(pl=>`<div class="squad-player bench"><span class="p-pos">${pl.pos}</span><span class="p-num">${pl.num}</span><span class="p-name">${pl.n}</span></div>`).join('')}</div>`;
}
document.getElementById('reset-home').addEventListener('click',()=>{applyFormation(0);render();});
document.getElementById('reset-away').addEventListener('click',()=>{applyFormation(1);render();});
document.getElementById('reset-both').addEventListener('click',()=>{resetBoth();render();});

// ===================== POSITIONAL ANALYSIS =====================
const ANA={open:false,atkTeam:0,triangles:'off',lanes:'off',overload:'off',toast:'off'};

function pitchDist(a,b){return Math.hypot(b.x-a.x,(b.y-a.y)/ASPECT);}

function ptSegDist(px2,py2,ax,ay,bx,by){
  const dx=bx-ax,dy=by-ay,len2=dx*dx+dy*dy;
  if(len2===0) return Math.hypot(px2-ax,py2-ay);
  const t=Math.max(0,Math.min(1,((px2-ax)*dx+(py2-ay)*dy)/len2));
  return Math.hypot(px2-(ax+t*dx),py2-(ay+t*dy));
}

function isLaneClear(team,i,j,thr){
  thr=thr||0.042; const opp=1-team,a=px[team][i],b=px[team][j];
  for(let d=0;d<11;d++){
    const od=px[opp][d];
    if(ptSegDist(od.x,od.y/ASPECT,a.x,a.y/ASPECT,b.x,b.y/ASPECT)<thr) return false;
  }
  return true;
}

function convexHull(pts){
  const n=pts.length;
  if(n<2) return pts.slice();
  if(n===2) return pts.slice();
  const ap=pts.map(p=>({...p,ax:p.x,ay:p.y/ASPECT}));
  let l=0;
  for(let i=1;i<n;i++)
    if(ap[i].ax<ap[l].ax||(ap[i].ax===ap[l].ax&&ap[i].ay<ap[l].ay)) l=i;
  const hull=[];let p=l,iters=0;
  do{
    hull.push(pts[p]);
    let q=(p+1)%n;
    for(let i=0;i<n;i++){
      const cross=(ap[q].ax-ap[p].ax)*(ap[i].ay-ap[p].ay)
                 -(ap[q].ay-ap[p].ay)*(ap[i].ax-ap[p].ax);
      if(cross<0) q=i;
    }
    p=q; iters++;
  }while(p!==l&&iters<=n+2);
  return hull;
}

function pointInPoly(pt,poly){
  let inside=false;
  const n=poly.length;
  for(let i=0,j=n-1;i<n;j=i++){
    const xi=poly[i].x,yi=poly[i].y,xj=poly[j].x,yj=poly[j].y;
    if((yi>pt.y)!==(yj>pt.y)&&pt.x<(xj-xi)*(pt.y-yi)/(yj-yi)+xi)
      inside=!inside;
  }
  return inside;
}

function inAttackingBox(atkTeam,pt){
  if(atkTeam===0) return pt.x>0.843&&pt.y>0.204&&pt.y<0.796;
  else            return pt.x<0.157&&pt.y>0.204&&pt.y<0.796;
}

function eligibleAttackers(atkTeam){
  const result=[];
  let cbCount=0;
  for(let p=1;p<11;p++){
    const pos=T[atkTeam].pl[p].pos;
    if(pos==='GK') continue;
    if(pos==='CB'||pos==='SW'){
      cbCount++;
      if(cbCount>1) continue;
    }
    if(inAttackingBox(atkTeam,px[atkTeam][p])) continue;
    result.push(p);
  }
  return result;
}

const CLUSTER_RADIUS=0.24;

function detectOverloadArea(atkTeam){
  const defTeam=1-atkTeam;
  const cands=eligibleAttackers(atkTeam);
  if(cands.length<2) return null;

  let best=null;

  for(const seed of cands){
    const center=px[atkTeam][seed];
    const cluster=cands.filter(p=>pitchDist(center,px[atkTeam][p])<=CLUSTER_RADIUS);
    if(cluster.length<2) continue;

    const cx=cluster.reduce((s,p)=>s+px[atkTeam][p].x,0)/cluster.length;
    const cy=cluster.reduce((s,p)=>s+px[atkTeam][p].y,0)/cluster.length;
    const centroid={x:cx,y:cy};

    const atkRadius=Math.max(...cluster.map(p=>pitchDist(centroid,px[atkTeam][p])));

    const defIn=[];
    for(let d=1;d<11;d++){
      if(pitchDist(centroid,px[defTeam][d])<=atkRadius) defIn.push(d);
    }

    if(defIn.length<1) continue;
    const surplus=cluster.length-defIn.length;
    if(surplus<=0) continue;

    const hullPts=cluster.map(p=>({x:px[atkTeam][p].x,y:px[atkTeam][p].y,pi:p}));
    const hull=hullPts.length>=3?convexHull(hullPts):hullPts;

    const fwdScore=atkTeam===0?cx:1-cx;
    const score=surplus*100+cluster.length*10+fwdScore*5;

    if(!best||score>best.score)
      best={hull,atkIn:cluster,defIn,surplus,score,centroid,atkRadius};
  }

  return best;
}

function drawOverloadArea(atkTeam,overload){
  if(!overload) return;
  const{hull,atkIn,defIn}=overload;

  ctx.save();

  if(hull.length>=3){
    ctx.beginPath();
    ctx.moveTo(fx(hull[0].x),fy(hull[0].y));
    for(let i=1;i<hull.length;i++) ctx.lineTo(fx(hull[i].x),fy(hull[i].y));
    ctx.closePath();
    ctx.fillStyle='rgba(0,210,120,0.13)'; ctx.fill();
    ctx.shadowColor='rgba(0,230,130,0.65)'; ctx.shadowBlur=18;
    ctx.strokeStyle='rgba(0,230,130,0.82)'; ctx.lineWidth=2.4;
    ctx.stroke();
    ctx.shadowBlur=0;
  } else {
    const ax=fx(hull[0].x),ay=fy(hull[0].y);
    const bx=fx(hull[1].x),by=fy(hull[1].y);
    const r=28;
    const angle=Math.atan2(by-ay,bx-ax);
    ctx.beginPath();
    ctx.arc(ax,ay,r,angle+Math.PI/2,angle-Math.PI/2);
    ctx.arc(bx,by,r,angle-Math.PI/2,angle+Math.PI/2);
    ctx.closePath();
    ctx.fillStyle='rgba(0,210,120,0.10)'; ctx.fill();
    ctx.shadowColor='rgba(0,230,130,0.55)'; ctx.shadowBlur=14;
    ctx.strokeStyle='rgba(0,230,130,0.70)'; ctx.lineWidth=2;
    ctx.setLineDash([4,4]); ctx.stroke();
    ctx.setLineDash([]); ctx.shadowBlur=0;
  }

  const cx=atkIn.reduce((s,p)=>s+px[atkTeam][p].x,0)/atkIn.length;
  const cy=atkIn.reduce((s,p)=>s+px[atkTeam][p].y,0)/atkIn.length;
  const bx=fx(cx), by=fy(cy);

  ctx.fillStyle='rgba(0,0,0,0.60)';
  ctx.beginPath();ctx.roundRect(bx-22,by-10,44,20,4);ctx.fill();
  ctx.fillStyle='rgba(0,240,140,0.95)';
  ctx.font='bold 12px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(`${atkIn.length}v${defIn.length}`,bx,by);

  const atkNames=atkIn.map(p=>T[atkTeam].pl[p].n).join('  -  ');
  ctx.fillStyle='rgba(0,240,140,0.82)';
  ctx.font='bold 7.5px Arial';ctx.textBaseline='top';
  ctx.fillText(atkNames,bx,by+13);

  if(defIn.length>0){
    const defTeam=1-atkTeam;
    const defNames=defIn.map(p=>T[defTeam].pl[p].n).join('  -  ');
    ctx.fillStyle='rgba(255,90,90,0.75)';
    ctx.font='7px Arial';ctx.textBaseline='bottom';
    ctx.fillText('vs '+defNames,bx,by-12);
  }

  const defTeam2=1-atkTeam;
  const defNamesTag=defIn.map(p=>T[defTeam2].pl[p].n).join(' & ');
  const topPxY=Math.min(...atkIn.map(p=>fy(px[atkTeam][p].y)));
  ctx.fillStyle='rgba(0,255,150,0.60)';
  ctx.font='bold 7.5px Arial';ctx.textBaseline='bottom';
  ctx.fillText(`OVERLOAD AREA vs ${defNamesTag}`,bx,topPxY-4);

  ctx.restore();
}

function findPassingTriangles(team,maxN){
  const cands=[];
  for(let i=1;i<11;i++){
    const pos=T[team].pl[i].pos;
    if(pos==='GK'||pos==='CB'||pos==='SW') continue;
    cands.push(i);
  }
  const results=[];
  for(let ii=0;ii<cands.length-2;ii++)
  for(let jj=ii+1;jj<cands.length-1;jj++)
  for(let kk=jj+1;kk<cands.length;kk++){
    const pi=cands[ii],pj=cands[jj],pk=cands[kk];
    const a=px[team][pi],b=px[team][pj],c=px[team][pk];
    const dAB=pitchDist(a,b),dBC=pitchDist(b,c),dAC=pitchDist(a,c);
    if(Math.max(dAB,dBC,dAC)>0.38) continue;
    if(Math.min(dAB,dBC,dAC)<0.055) continue;
    const clearAB=isLaneClear(team,pi,pj);
    const clearBC=isLaneClear(team,pj,pk);
    const clearAC=isLaneClear(team,pi,pk);
    const clearN=(clearAB?1:0)+(clearBC?1:0)+(clearAC?1:0);
    if(clearN<2) continue;
    const advX=team===0?Math.max(a.x,b.x,c.x):Math.min(a.x,b.x,c.x);
    const bypassed=px[1-team].filter(d=>team===0?d.x<advX:d.x>advX).length;
    const score=clearN*8+bypassed*5+(team===0?advX:1-advX)*12;
    results.push({pi,pj,pk,clearAB,clearBC,clearAC,score});
  }
  results.sort((a,b)=>b.score-a.score);
  return maxN?results.slice(0,maxN):results;
}

function findPassingLanes(team,fwdOnly){
  const lanes=[];
  for(let i=0;i<11;i++) for(let j=i+1;j<11;j++){
    const a=px[team][i],b=px[team][j];
    const isFwd=team===0?b.x>a.x:b.x<a.x;
    if(fwdOnly&&!isFwd) continue;
    const d=pitchDist(a,b);
    if(d<0.07||d>0.48) continue;
    const clear=isLaneClear(team,i,j);
    if(!clear&&fwdOnly) continue;
    lanes.push({i,j,clear});
  }
  return lanes;
}

function drawAnalysisOverlay(){
  if(!ANA.open&&ANA.toast==='off') return;
  const team=ANA.atkTeam;

  if(ANA.lanes!=='off'){
    findPassingLanes(team,ANA.lanes==='fwd').forEach(({i,j,clear})=>{
      const a=px[team][i],b=px[team][j];
      ctx.save();
      ctx.setLineDash([6,5]);
      ctx.lineWidth=clear?2:1.2;
      ctx.strokeStyle=clear?'rgba(80,220,130,0.75)':'rgba(220,80,80,0.45)';
      ctx.beginPath();ctx.moveTo(fx(a.x),fy(a.y));ctx.lineTo(fx(b.x),fy(b.y));ctx.stroke();
      ctx.restore();
    });
  }

  if(ANA.triangles!=='off'){
    const maxN=ANA.triangles==='top3'?3:ANA.triangles==='top5'?5:20;
    findPassingTriangles(team,maxN).forEach(({pi,pj,pk,clearAB,clearBC,clearAC},idx)=>{
      const a=px[team][pi],b=px[team][pj],c=px[team][pk];
      const alpha=Math.max(0.25,0.72-idx*0.08);
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(fx(a.x),fy(a.y));ctx.lineTo(fx(b.x),fy(b.y));ctx.lineTo(fx(c.x),fy(c.y));
      ctx.closePath();
      ctx.fillStyle=`rgba(255,215,0,${alpha*0.18})`;ctx.fill();
      [[pi,pj,clearAB],[pj,pk,clearBC],[pi,pk,clearAC]].forEach(([ii,jj,cl])=>{
        const p1=px[team][ii],p2=px[team][jj];
        ctx.setLineDash(cl?[]:[5,4]);
        ctx.lineWidth=cl?2.2:1.4;
        ctx.strokeStyle=cl?`rgba(255,215,0,${alpha*0.9})`:`rgba(255,160,0,${alpha*0.55})`;
        ctx.beginPath();ctx.moveTo(fx(p1.x),fy(p1.y));ctx.lineTo(fx(p2.x),fy(p2.y));ctx.stroke();
      });
      ctx.restore();
    });
  }

  const overload=detectOverloadArea(team);

  if(ANA.overload==='on'&&overload){
    drawOverloadArea(team,overload);
  }

  if(ANA.toast==='on') updateOverloadToast(team,overload);
}

let toastTimer=null, lastToastSig='';
function updateOverloadToast(team,overload){
  if(!overload){hideToast();return;}
  const{atkIn,defIn}=overload;
  const sig=`${team}:${atkIn.join(',')}|${defIn.join(',')}`;
  if(sig===lastToastSig) return;
  lastToastSig=sig;
  const atkNames=atkIn.map(p=>T[team].pl[p].n).join('  -  ');
  const defTeam=1-team;
  const defNames=defIn.map(p=>T[defTeam].pl[p].n).join(' & ');
  document.getElementById('toast-title').textContent=
    `⚡ ${T[team].name} overload  (${atkIn.length}v${defIn.length})`;
  document.getElementById('toast-body').textContent=`${atkNames} vs ${defNames}`;
  showToast();
}
function showToast(){
  document.getElementById('ana-toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(hideToast,5000);
}
function hideToast(){
  document.getElementById('ana-toast').classList.remove('show');
  lastToastSig='';
}

function toggleAnalysisPanel(force){
  ANA.open = (force!==undefined) ? force : !ANA.open;
  document.getElementById('ana-panel').classList.toggle('open', ANA.open);
  const si = document.getElementById('nav-show-analysis-panel');
  if(si) si.classList.toggle('active', ANA.open);
  render();
}
document.getElementById('nav-show-analysis-panel').addEventListener('click', ()=>toggleAnalysisPanel());
document.getElementById('ana-close').addEventListener('click', ()=>toggleAnalysisPanel(false));

(function(){
  document.getElementById('nav-analysis').addEventListener('click',()=>{
    document.querySelectorAll('.tsb-item').forEach(el=>el.classList.remove('active'));
    document.getElementById('nav-analysis').classList.add('active');
  });

  document.getElementById('nav-atk').addEventListener('click',()=>{
    const sub=document.getElementById('nav-atk-sub');
    const chev=document.getElementById('nav-atk-chev');
    const open=sub.classList.toggle('open');
    chev.classList.toggle('open',open);
  });

  document.getElementById('nav-def').addEventListener('click',()=>{
    const sub=document.getElementById('nav-def-sub');
    const chev=document.getElementById('nav-def-chev');
    const open=sub.classList.toggle('open');
    chev.classList.toggle('open',open);
  });

  function updateSidebarWidget(){
    const homeForm=document.getElementById('form-home');
    const awayForm=document.getElementById('form-away');
    if(!homeForm||!awayForm||!T[0].name||!T[1].name) return;
    document.getElementById('widget-matchup').textContent=T[0].name+' vs '+T[1].name;
    const homeAbbr=document.getElementById('widget-home-abbr');
    const awayAbbr=document.getElementById('widget-away-abbr');
    homeAbbr.textContent=(T[0].name||'').slice(0,3).toUpperCase();
    homeAbbr.style.color=T[0].bg;
    awayAbbr.textContent=(T[1].name||'').slice(0,3).toUpperCase();
    awayAbbr.style.color=T[1].bg;
    document.getElementById('widget-home-form').textContent='  -  '+homeForm.value;
    document.getElementById('widget-away-form').textContent='  -  '+awayForm.value;
  }
  document.getElementById('form-home').addEventListener('change',updateSidebarWidget);
  document.getElementById('form-away').addEventListener('change',updateSidebarWidget);
  window.updateSidebarWidget=updateSidebarWidget;
})();

document.getElementById('ana-atk-team').addEventListener('change',e=>{
  ANA.atkTeam=parseInt(e.target.value);lastToastSig='';render();
});
['triangles','lanes','overload','toast'].forEach(feat=>{
  document.getElementById(`ana-${feat}`).addEventListener('change',e=>{
    ANA[feat]=e.target.value;
    if(feat==='toast'&&e.target.value==='off') hideToast();
    lastToastSig=''; render();
  });
});

const anaPanel=document.getElementById('ana-panel');
const anaPanelHead=document.getElementById('ana-panel-head');
let panelDrag=null;
anaPanelHead.addEventListener('mousedown',e=>{
  if(e.target.id==='ana-close') return;
  const rect=anaPanel.getBoundingClientRect();
  anaPanel.style.right='auto';
  anaPanel.style.left=rect.left+'px';
  anaPanel.style.top=rect.top+'px';
  panelDrag={offX:e.clientX-rect.left,offY:e.clientY-rect.top};
  e.stopPropagation();e.preventDefault();
});
document.addEventListener('mousemove',e=>{
  if(!panelDrag) return;
  anaPanel.style.left=Math.max(4,Math.min(window.innerWidth-anaPanel.offsetWidth-4,e.clientX-panelDrag.offX))+'px';
  anaPanel.style.top=Math.max(4,Math.min(window.innerHeight-anaPanel.offsetHeight-4,e.clientY-panelDrag.offY))+'px';
});
document.addEventListener('mouseup',()=>{panelDrag=null;});

function loop(){if(drag||ANA.open) render(); requestAnimationFrame(loop);}

buildFormationSelects();

// ===================== BOARD BOOTSTRAP (called by team-picker.js) =====================
// Runs once both a home and away team have been picked and their squads fetched from
// api-football. Wires up the pitch/squad panels for the first time; safe to call again
// if the user changes a team mid-session (team-picker.js re-invokes it).
let boardLoopStarted=false;
window.initBoardWithTeams=function(){
  buildFormationSelects();
  buildSquad(T[0],'squad-home');
  buildSquad(T[1],'squad-away');
  resetBoth();
  render();
  document.getElementById('reset-home').textContent='↺ '+(T[0].name||'Home');
  document.getElementById('reset-away').textContent='↺ '+(T[1].name||'Away');
  if(window.updateSidebarWidget) window.updateSidebarWidget();
  if(!boardLoopStarted){boardLoopStarted=true;requestAnimationFrame(loop);}
};
window.T=T;
window.renderBoard=render;

// ===================== AI SNAPSHOT EXPORT =====================
// Board player-index order (per T[team].pl) is GK,RB,CB,CB,LB,DM,CM,CM,RW,ST,LW.
// The animation engine (attacking/defensive-patterns.js) uses ATK_LBL/DEF_LBL order
// GK,LB,LCB,RCB,RB,DM,LCM,RCM,LW,ST,RW instead. BOARD_TO_PATTERN_ORDER remaps between
// them; it is its own inverse (two disjoint swaps: 1<->4, 8<->10) so the same array
// works both ways.
const BOARD_TO_PATTERN_ORDER=[0,4,2,3,1,5,6,7,10,9,8];

function getSnapshotForAI(atkTeam){
  const defTeam=1-atkTeam;
  return{
    atk: BOARD_TO_PATTERN_ORDER.map(i=>[px[atkTeam][i].x, px[atkTeam][i].y]),
    def: BOARD_TO_PATTERN_ORDER.map(i=>[px[defTeam][i].x, px[defTeam][i].y]),
    ball: [ball.x, ball.y],
    atk_formation: T[atkTeam].formation,
    def_formation: T[defTeam].formation,
    atk_team_name: T[atkTeam].name,
    def_team_name: T[defTeam].name,
  };
}
window.getSnapshotForAI=getSnapshotForAI;
