// ===================== DEFENSIVE PATTERNS DATA =====================
// Arsenal press (atk/blue) vs Chelsea build-out (def/red)
// x: 0=Arsenal goal → 1=Chelsea goal  y: 0=top → 1=bottom

const PATTERNS_HIGHPRESS=[

{name:'High Press — Press, Bypass, Win',
 objective:'Chelsea press triggers in Arsenal half; Arsenal escape first press with an overload; Chelsea win ball on the second press',
 total:8.5, freeze:8.0,
 phases:[
  {t:0,   step:'Phase 1',label:'Arsenal build from back — Chelsea spread: back 4 in own half, mids at halfway, forwards pressing'},
  {t:1.5, step:'Phase 2',label:'GK → LCB — Chelsea ST triggers press; Arsenal LB+DM form 3v1 overload triangle with LCB'},
  {t:3.0, step:'Phase 3',label:'Overload frees DM — DM switches wide right; first press BYPASSED; Arsenal RB in space'},
  {t:4.5, step:'Phase 4',label:'Chelsea RB closes immediately as ball travels to Arsenal RB — already arriving before first touch'},
  {t:6.0, step:'Phase 5',label:'Arsenal RB plays rushed pass before Chelsea RB arrives — pass intercepted'},
  {t:8.0, step:'Phase 6',label:'Chelsea WIN the ball — interception completes; Arsenal lose possession'},
 ],
 keyframes:[
  {t:0.0,ball:[0.06,0.50],
   atk:[[0.05,0.50],[0.18,0.82],[0.20,0.62],[0.20,0.38],[0.18,0.18],[0.30,0.52],[0.44,0.68],[0.44,0.32],[0.60,0.82],[0.65,0.50],[0.60,0.18]],
   def:[[0.94,0.50],[0.62,0.80],[0.68,0.62],[0.68,0.38],[0.60,0.20],[0.52,0.50],[0.44,0.68],[0.44,0.34],[0.28,0.78],[0.24,0.50],[0.28,0.36]]},
  {t:1.5,ball:[0.20,0.62],
   atk:[[0.05,0.50],[0.22,0.76],[0.20,0.62],[0.20,0.38],[0.20,0.16],[0.26,0.60],[0.46,0.66],[0.46,0.30],[0.62,0.82],[0.66,0.50],[0.62,0.16]],
   def:[[0.94,0.50],[0.62,0.80],[0.68,0.62],[0.68,0.38],[0.52,0.18],[0.50,0.50],[0.42,0.68],[0.44,0.34],[0.26,0.78],[0.22,0.56],[0.28,0.36]]},
  {t:3.0,ball:[0.24,0.14],
   atk:[[0.05,0.50],[0.22,0.78],[0.20,0.62],[0.20,0.38],[0.24,0.14],[0.32,0.52],[0.48,0.64],[0.48,0.28],[0.64,0.82],[0.68,0.48],[0.64,0.14]],
   def:[[0.94,0.50],[0.62,0.80],[0.68,0.62],[0.68,0.38],[0.34,0.14],[0.50,0.50],[0.44,0.66],[0.42,0.32],[0.28,0.78],[0.28,0.54],[0.26,0.34]]},
  {t:4.5,ball:[0.26,0.14],
   atk:[[0.05,0.50],[0.26,0.76],[0.24,0.62],[0.24,0.38],[0.26,0.14],[0.38,0.52],[0.52,0.62],[0.52,0.24],[0.66,0.80],[0.72,0.46],[0.66,0.12]],
   def:[[0.94,0.50],[0.64,0.78],[0.68,0.60],[0.68,0.36],[0.28,0.12],[0.48,0.46],[0.48,0.64],[0.44,0.30],[0.34,0.76],[0.32,0.52],[0.30,0.32]]},
  {t:6.0,ball:[0.34,0.28],
   atk:[[0.05,0.50],[0.28,0.74],[0.26,0.62],[0.26,0.38],[0.26,0.14],[0.40,0.52],[0.54,0.60],[0.54,0.22],[0.68,0.78],[0.74,0.44],[0.68,0.10]],
   def:[[0.94,0.50],[0.64,0.78],[0.68,0.60],[0.68,0.36],[0.26,0.12],[0.46,0.44],[0.48,0.62],[0.44,0.26],[0.36,0.74],[0.34,0.50],[0.32,0.28]]},
  {t:8.0,ball:[0.34,0.28],
   atk:[[0.05,0.50],[0.28,0.74],[0.26,0.62],[0.26,0.38],[0.44,0.14],[0.40,0.52],[0.54,0.60],[0.54,0.22],[0.68,0.78],[0.74,0.44],[0.68,0.10]],
   def:[[0.94,0.50],[0.64,0.78],[0.68,0.60],[0.68,0.36],[0.26,0.12],[0.44,0.36],[0.48,0.60],[0.44,0.26],[0.36,0.72],[0.34,0.50],[0.32,0.28]]},
 ],
 passes:[
  {t0:0.1,t1:1.4,fi:0,ti:2,col:'rgba(140,210,255,1)'},
  {t0:1.6,t1:2.5,fi:2,ti:5,col:'rgba(140,210,255,1)'},
  {t0:2.6,t1:3.0,fi:5,ti:4,col:'rgba(255,220,80,1)'},
 ],
 runs:[
  {t0:0.6,t1:2.2,pi:1,col:'rgba(140,210,255,0.85)'},
  {t0:0.8,t1:2.5,pi:5,col:'rgba(140,210,255,0.80)'},
  {t0:3.0,t1:3.4,pi:4,col:'rgba(255,180,60,1)'},
  {t0:1.0,t1:3.5,pi:9,col:'rgba(255,120,60,0.70)'},
 ]},

]; // end PATTERNS_HIGHPRESS
