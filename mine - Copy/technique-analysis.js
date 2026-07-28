// Technique Analysis: client-side pose estimation (MediaPipe) that breaks dribbling,
// passing and shooting clips into joint-angle micro-events + technique phases, then
// asks the same local LLM backend used by the AI Tactics Assistant for coaching feedback.
//
// Loaded as a classic (non-module) script so this file works when index_att.html is
// opened directly via file:// (Chrome refuses to load local <script type="module">
// files under file://, since each file:// document is its own opaque origin). The
// MediaPipe package itself is still pulled in via a runtime import() of its CDN URL,
// which is an ordinary cross-origin network fetch and is unaffected by that restriction.
(async function(){
'use strict';

const { PoseLandmarker, FilesetResolver } = await import("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14");

const AI_API_BASE = window.location.origin.startsWith('file') ? 'http://localhost:8000' : '';

const overlay = document.getElementById('tech-overlay');
const video = document.getElementById('tech-video');
const canvas = document.getElementById('tech-skeleton-canvas');
const ctx = canvas.getContext('2d');
const emptyHint = document.getElementById('tech-empty-hint');
const fileInput = document.getElementById('tech-file');
const webcamBtn = document.getElementById('tech-webcam-btn');
const closeBtn = document.getElementById('tech-close-btn');
const typeSelect = document.getElementById('tech-type');
const readouts = document.getElementById('tech-readouts');
const analyzeBtn = document.getElementById('tech-analyze-btn');
const statusEl = document.getElementById('tech-status');
const feedbackEl = document.getElementById('tech-feedback');
const timelineEl = document.getElementById('tech-timeline');
const playBtn = document.getElementById('tech-play');
const stepBackBtn = document.getElementById('tech-step-back');
const stepFwdBtn = document.getElementById('tech-step-fwd');
const timeEl = document.getElementById('tech-time');

// ── MediaPipe BlazePose 33-point landmark indices ──
const LM = {
  lShoulder:11, rShoulder:12, lElbow:13, rElbow:14, lWrist:15, rWrist:16,
  lHip:23, rHip:24, lKnee:25, rKnee:26, lAnkle:27, rAnkle:28,
  lHeel:29, rHeel:30, lFoot:31, rFoot:32,
};
const CONNECTIONS = [
  [LM.lShoulder,LM.rShoulder],[LM.lShoulder,LM.lElbow],[LM.lElbow,LM.lWrist],
  [LM.rShoulder,LM.rElbow],[LM.rElbow,LM.rWrist],
  [LM.lShoulder,LM.lHip],[LM.rShoulder,LM.rHip],[LM.lHip,LM.rHip],
  [LM.lHip,LM.lKnee],[LM.lKnee,LM.lAnkle],[LM.lAnkle,LM.lHeel],[LM.lAnkle,LM.lFoot],[LM.lHeel,LM.lFoot],
  [LM.rHip,LM.rKnee],[LM.rKnee,LM.rAnkle],[LM.rAnkle,LM.rHeel],[LM.rAnkle,LM.rFoot],[LM.rHeel,LM.rFoot],
];

let poseLandmarker = null;
let frames = [];          // {t, lm, micro}
let phases = [];
let touches = [];
let kickingSide = 'right';
let analysisComplete = false;
let webcamStream = null;
let webcamActive = false;

const poseReady = (async () => {
  try {
    const vision = await FilesetResolver.forVisionTasks(
      "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
    );
    poseLandmarker = await PoseLandmarker.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
        delegate: "GPU",
      },
      runningMode: "VIDEO",
      numPoses: 1,
    });
  } catch (err) {
    console.error('Pose model failed to load', err);
    setStatus('Pose model failed to load: ' + err.message, true);
  }
})();

function setStatus(msg, isErr){ statusEl.textContent = msg; statusEl.classList.toggle('error', !!isErr); }

// ── geometry ──
function angleDeg(a,b,c){
  const v1x=a.x-b.x, v1y=a.y-b.y, v2x=c.x-b.x, v2y=c.y-b.y;
  const m1=Math.hypot(v1x,v1y), m2=Math.hypot(v2x,v2y);
  if(m1<1e-6||m2<1e-6) return 0;
  const dot=v1x*v2x+v1y*v2y;
  return Math.acos(Math.max(-1,Math.min(1,dot/(m1*m2))))*180/Math.PI;
}
function vecAngleDeg(dx,dy){ return Math.atan2(dy,dx)*180/Math.PI; }
function dist(a,b){ return Math.hypot(a.x-b.x,a.y-b.y); }

function extractMicroEvents(lm){
  const sMid={x:(lm[LM.lShoulder].x+lm[LM.rShoulder].x)/2, y:(lm[LM.lShoulder].y+lm[LM.rShoulder].y)/2};
  const hMid={x:(lm[LM.lHip].x+lm[LM.rHip].x)/2, y:(lm[LM.lHip].y+lm[LM.rHip].y)/2};
  const torsoLean = Math.abs(90-Math.abs(vecAngleDeg(sMid.x-hMid.x, sMid.y-hMid.y)));
  const hipRotation = vecAngleDeg(lm[LM.rHip].x-lm[LM.lHip].x, lm[LM.rHip].y-lm[LM.lHip].y);
  const shoulderRotation = vecAngleDeg(lm[LM.rShoulder].x-lm[LM.lShoulder].x, lm[LM.rShoulder].y-lm[LM.lShoulder].y);
  return {
    torsoLean, hipRotation, shoulderRotation,
    lKnee: angleDeg(lm[LM.lHip], lm[LM.lKnee], lm[LM.lAnkle]),
    rKnee: angleDeg(lm[LM.rHip], lm[LM.rKnee], lm[LM.rAnkle]),
    lElbow: angleDeg(lm[LM.lShoulder], lm[LM.lElbow], lm[LM.lWrist]),
    rElbow: angleDeg(lm[LM.rShoulder], lm[LM.rElbow], lm[LM.rWrist]),
    lAnkle: lm[LM.lAnkle], rAnkle: lm[LM.rAnkle],
  };
}

// ── session lifecycle ──
function resetSession(){
  frames = []; phases = []; touches = [];
  analysisComplete = false;
  analyzeBtn.disabled = true;
  feedbackEl.innerHTML = '';
  setStatus('');
  timelineEl.innerHTML = '';
  playBtn.disabled = stepBackBtn.disabled = stepFwdBtn.disabled = true;
  playBtn.textContent = 'Play';
}

fileInput.addEventListener('change', () => {
  const f = fileInput.files[0];
  if(!f) return;
  if(webcamActive) stopWebcam();
  resetSession();
  emptyHint.style.display = 'none';
  video.srcObject = null;
  video.src = URL.createObjectURL(f);
  video.play().catch(()=>{});
});

function stopWebcam(){
  if(webcamStream) webcamStream.getTracks().forEach(t=>t.stop());
  webcamStream = null; webcamActive = false;
  webcamBtn.textContent = 'Use Webcam';
}

webcamBtn.addEventListener('click', async () => {
  if(webcamActive){
    video.pause();
    stopWebcam();
    onClipEnded();
    return;
  }
  resetSession();
  emptyHint.style.display = 'none';
  try{
    webcamStream = await navigator.mediaDevices.getUserMedia({video:true});
    video.src = '';
    video.srcObject = webcamStream;
    await video.play();
    webcamActive = true;
    webcamBtn.textContent = 'Stop Webcam';
  }catch(err){
    setStatus('Webcam access failed: ' + err.message, true);
  }
});

function sizeCanvasToVideo(){
  const w = video.videoWidth || video.clientWidth;
  const h = video.videoHeight || video.clientHeight;
  if(!w || !h) return;
  canvas.width = w; canvas.height = h;
  canvas.style.width = video.clientWidth + 'px';
  canvas.style.height = video.clientHeight + 'px';
}
video.addEventListener('loadedmetadata', sizeCanvasToVideo);
window.addEventListener('resize', sizeCanvasToVideo);

function drawSkeleton(lm){
  if(canvas.width !== (video.videoWidth||canvas.width)) sizeCanvasToVideo();
  ctx.clearRect(0,0,canvas.width,canvas.height);
  ctx.strokeStyle = 'rgba(0,255,160,.9)'; ctx.lineWidth = 3;
  CONNECTIONS.forEach(([a,b])=>{
    ctx.beginPath();
    ctx.moveTo(lm[a].x*canvas.width, lm[a].y*canvas.height);
    ctx.lineTo(lm[b].x*canvas.width, lm[b].y*canvas.height);
    ctx.stroke();
  });
  ctx.fillStyle = 'rgba(255,220,80,.95)';
  Object.values(LM).forEach(i=>{
    ctx.beginPath();
    ctx.arc(lm[i].x*canvas.width, lm[i].y*canvas.height, 4, 0, Math.PI*2);
    ctx.fill();
  });
}

function updateReadouts(m){
  readouts.innerHTML =
    `Torso lean: <b>${m.torsoLean.toFixed(1)}&deg;</b><br>` +
    `Hip rotation: <b>${m.hipRotation.toFixed(1)}&deg;</b><br>` +
    `Shoulder rotation: <b>${m.shoulderRotation.toFixed(1)}&deg;</b><br>` +
    `Left knee flexion: <b>${m.lKnee.toFixed(1)}&deg;</b><br>` +
    `Right knee flexion: <b>${m.rKnee.toFixed(1)}&deg;</b><br>` +
    `Left elbow angle: <b>${m.lElbow.toFixed(1)}&deg;</b><br>` +
    `Right elbow angle: <b>${m.rElbow.toFixed(1)}&deg;</b>`;
}

async function detectLoop(){
  if(analysisComplete) return;
  if(video.paused || video.ended) return;
  if(!poseLandmarker){ await poseReady; if(!poseLandmarker) return; }
  const ts = performance.now();
  let result;
  try{ result = poseLandmarker.detectForVideo(video, ts); }
  catch(err){ console.error(err); return; }
  if(result && result.landmarks && result.landmarks.length){
    const lm = result.landmarks[0];
    drawSkeleton(lm);
    const micro = extractMicroEvents(lm);
    frames.push({ t: video.currentTime, lm, micro });
    updateReadouts(micro);
  }
  if('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(detectLoop);
  else requestAnimationFrame(detectLoop);
}

video.addEventListener('play', () => {
  if(analysisComplete) return;
  if('requestVideoFrameCallback' in video) video.requestVideoFrameCallback(detectLoop);
  else requestAnimationFrame(detectLoop);
});
video.addEventListener('ended', onClipEnded);

function onClipEnded(){
  if(analysisComplete) return;
  if(frames.length < 4){
    setStatus('Clip too short or pose not detected clearly — try a clearer, closer shot.', true);
    return;
  }
  analysisComplete = true;
  computeKickingSide();
  segmentPhases();
  renderTimeline();
  analyzeBtn.disabled = false;
  playBtn.disabled = stepBackBtn.disabled = stepFwdBtn.disabled = false;
  setStatus('Breakdown ready — scrub the timeline or click Analyze.');
}

// ── kicking side + phase segmentation ──
function computeKickingSide(){
  let lSpeed=0, rSpeed=0;
  for(let i=1;i<frames.length;i++){
    lSpeed += dist(frames[i].micro.lAnkle, frames[i-1].micro.lAnkle);
    rSpeed += dist(frames[i].micro.rAnkle, frames[i-1].micro.rAnkle);
  }
  kickingSide = rSpeed >= lSpeed ? 'right' : 'left';
}

function phaseMetrics(i0, i1, kneeKey){
  const f0 = frames[i0], f1 = frames[Math.max(i0,i1)];
  return {
    torsoLean: round1(f1.micro.torsoLean),
    hipRotationRange: round1(Math.abs(f1.micro.hipRotation - f0.micro.hipRotation)),
    kneeFlexion: round1(f1.micro[kneeKey]),
    durationS: Math.round((f1.t - f0.t)*100)/100,
  };
}
function round1(v){ return Math.round(v*10)/10; }

function segmentPhases(){
  phases = []; touches = [];
  const technique = typeSelect.value;
  const kneeKey = kickingSide === 'right' ? 'rKnee' : 'lKnee';
  const ankleKey = kickingSide === 'right' ? 'rAnkle' : 'lAnkle';

  if(technique === 'dribbling'){
    segmentDribbling(ankleKey);
    return;
  }

  const speeds = [0];
  for(let i=1;i<frames.length;i++) speeds.push(dist(frames[i].micro[ankleKey], frames[i-1].micro[ankleKey]));
  let contactIdx = 1, maxSpeed = -1;
  for(let i=1;i<frames.length;i++){ if(speeds[i] > maxSpeed){ maxSpeed = speeds[i]; contactIdx = i; } }

  let backswingIdx = 0, minAngle = 999;
  for(let i=0;i<=contactIdx;i++){ if(frames[i].micro[kneeKey] < minAngle){ minAngle = frames[i].micro[kneeKey]; backswingIdx = i; } }

  const contactEndIdx = Math.min(frames.length-1, contactIdx+2);

  phases = [
    { name:'backswing', start_t: frames[0].t, end_t: frames[backswingIdx].t, metrics: phaseMetrics(0, backswingIdx, kneeKey) },
    { name:'contact', start_t: frames[backswingIdx].t, end_t: frames[contactEndIdx].t, metrics: phaseMetrics(backswingIdx, contactEndIdx, kneeKey) },
    { name:'follow-through', start_t: frames[contactEndIdx].t, end_t: frames[frames.length-1].t, metrics: phaseMetrics(contactEndIdx, frames.length-1, kneeKey) },
  ];
}

function segmentDribbling(ankleKey){
  const speeds = [0];
  for(let i=1;i<frames.length;i++) speeds.push(dist(frames[i].micro[ankleKey], frames[i-1].micro[ankleKey]));
  const maxS = Math.max(...speeds);
  const thresh = maxS * 0.4;
  for(let i=2;i<frames.length-2;i++){
    if(speeds[i] > thresh && speeds[i] >= speeds[i-1] && speeds[i] >= speeds[i+1]) touches.push(frames[i].t);
  }
  phases = [{ name:'dribble sequence', start_t: frames[0].t, end_t: frames[frames.length-1].t, metrics: { touchCount: touches.length } }];
}

function computeKeyMetrics(){
  const kneeKey = kickingSide === 'right' ? 'rKnee' : 'lKnee';
  let minKnee=999, maxTorso=0, hipMin=999, hipMax=-999;
  frames.forEach(f=>{
    if(f.micro[kneeKey] < minKnee) minKnee = f.micro[kneeKey];
    if(f.micro.torsoLean > maxTorso) maxTorso = f.micro.torsoLean;
    if(f.micro.hipRotation < hipMin) hipMin = f.micro.hipRotation;
    if(f.micro.hipRotation > hipMax) hipMax = f.micro.hipRotation;
  });
  const followThrough = phases.find(p=>p.name === 'follow-through');
  return {
    peakKneeFlexionDeg: round1(minKnee),
    peakTorsoLeanDeg: round1(maxTorso),
    hipRotationRangeDeg: round1(hipMax - hipMin),
    followThroughDurationS: followThrough ? Math.round((followThrough.end_t - followThrough.start_t)*100)/100 : 0,
    touchCount: touches.length,
  };
}

// ── timeline UI ──
function renderTimeline(){
  timelineEl.innerHTML = '';
  const t0 = frames[0].t;
  const total = (frames[frames.length-1].t - t0) || 1;
  const colors = { backswing:'#3b6ea5', contact:'#c0392b', 'follow-through':'#2a9d5c', 'dribble sequence':'#5a3d8f' };

  phases.forEach(p=>{
    const band = document.createElement('div');
    band.className = 'tech-phase-band';
    band.style.left = (((p.start_t - t0)/total)*100) + '%';
    band.style.width = Math.max(2, ((p.end_t - p.start_t)/total)*100) + '%';
    band.style.background = colors[p.name] || '#444';
    band.textContent = p.name;
    band.title = JSON.stringify(p.metrics);
    timelineEl.appendChild(band);
  });
  touches.forEach(t=>{
    const mark = document.createElement('div');
    mark.className = 'tech-touch-mark';
    mark.style.left = (((t - t0)/total)*100) + '%';
    timelineEl.appendChild(mark);
  });
  const playhead = document.createElement('div');
  playhead.className = 'tech-playhead';
  playhead.id = 'tech-playhead';
  timelineEl.appendChild(playhead);
  updatePlayhead();
}

function updatePlayhead(){
  const ph = document.getElementById('tech-playhead');
  if(!ph || !frames.length) return;
  const t0 = frames[0].t, total = (frames[frames.length-1].t - t0) || 1;
  const pct = Math.max(0, Math.min(1, (video.currentTime - t0)/total));
  ph.style.left = (pct*100) + '%';
  timeEl.textContent = video.currentTime.toFixed(2) + 's / ' + frames[frames.length-1].t.toFixed(2) + 's';
}

function nearestFrame(t){
  let best = frames[0], bd = Infinity;
  for(const f of frames){ const d = Math.abs(f.t - t); if(d < bd){ bd = d; best = f; } }
  return best;
}

timelineEl.addEventListener('click', e=>{
  if(!frames.length) return;
  const rect = timelineEl.getBoundingClientRect();
  const pct = (e.clientX - rect.left)/rect.width;
  const t0 = frames[0].t, total = (frames[frames.length-1].t - t0) || 1;
  video.currentTime = t0 + pct*total;
});

video.addEventListener('seeked', () => {
  if(analysisComplete && frames.length){
    const f = nearestFrame(video.currentTime);
    drawSkeleton(f.lm);
    updateReadouts(f.micro);
  }
  updatePlayhead();
});
video.addEventListener('timeupdate', updatePlayhead);
video.addEventListener('play', () => { playBtn.textContent = 'Pause'; });
video.addEventListener('pause', () => { playBtn.textContent = 'Play'; });

playBtn.addEventListener('click', () => {
  if(video.paused) video.play(); else video.pause();
});
stepBackBtn.addEventListener('click', () => { video.pause(); seekFrameStep(-1); });
stepFwdBtn.addEventListener('click', () => { video.pause(); seekFrameStep(1); });
function seekFrameStep(dir){
  if(!frames.length) return;
  let idx = frames.findIndex(f => f.t >= video.currentTime);
  if(idx < 0) idx = frames.length - 1;
  idx = Math.max(0, Math.min(frames.length-1, idx+dir));
  video.currentTime = frames[idx].t;
}

typeSelect.addEventListener('change', () => {
  if(analysisComplete && frames.length){ segmentPhases(); renderTimeline(); }
});

// ── LLM coaching feedback ──
function escapeHtml(s){ const d = document.createElement('div'); d.textContent = s ?? ''; return d.innerHTML; }

function renderFeedback(fb){
  let html = `<div class="tf-score">${Math.round(fb.overall_score)}/100</div>`;
  html += `<div class="tf-summary">${escapeHtml(fb.summary)}</div>`;
  (fb.strengths||[]).forEach(s => html += `<div class="tf-strength">&#10003; ${escapeHtml(s)}</div>`);
  (fb.issues||[]).forEach(i => {
    html += `<div class="tf-issue"><b>${escapeHtml(i.phase)}</b>: ${escapeHtml(i.description)}<br>` +
            `<span class="tf-drill">Drill: ${escapeHtml(i.drill)}</span></div>`;
  });
  feedbackEl.innerHTML = html;
}

analyzeBtn.addEventListener('click', async () => {
  if(!phases.length){ setStatus('Run a clip through the breakdown first.', true); return; }
  analyzeBtn.disabled = true;
  setStatus('Thinking (qwen3:8b via Ollama)... local inference can take a while, please be patient.');
  feedbackEl.innerHTML = '';
  try{
    const res = await fetch(AI_API_BASE + '/api/analyze-technique', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({
        technique: typeSelect.value,
        kicking_side: kickingSide,
        duration: frames[frames.length-1].t - frames[0].t,
        phases,
        key_metrics: computeKeyMetrics(),
        touches,
      }),
    });
    if(!res.ok){
      const errBody = await res.text();
      throw new Error(`${res.status}: ${errBody.slice(0,200)}`);
    }
    renderFeedback(await res.json());
    setStatus('');
  }catch(err){
    console.error(err);
    setStatus('Failed: ' + err.message, true);
  }finally{
    analyzeBtn.disabled = false;
  }
});

// ── overlay open/close + sidebar wiring ──
function openTechPanel(){ overlay.classList.add('open'); }
function closeTechPanel(){
  overlay.classList.remove('open');
  video.pause();
  if(webcamActive) stopWebcam();
  document.querySelectorAll('.tsb-item').forEach(el=>el.classList.remove('active'));
  const analysisNav = document.getElementById('nav-analysis');
  if(analysisNav) analysisNav.classList.add('active');
}
document.getElementById('nav-show-technique-panel').addEventListener('click', () => {
  document.querySelectorAll('.tsb-item').forEach(el=>el.classList.remove('active'));
  document.getElementById('nav-technique').classList.add('active');
  openTechPanel();
});
document.getElementById('nav-technique').addEventListener('click', () => {
  document.querySelectorAll('.tsb-item').forEach(el=>el.classList.remove('active'));
  document.getElementById('nav-technique').classList.add('active');
  openTechPanel();
});
closeBtn.addEventListener('click', closeTechPanel);
document.addEventListener('keydown', e => {
  if(e.key === 'Escape' && overlay.classList.contains('open')) closeTechPanel();
});

})();
