import { FW, FH, PAD, PW, PH } from '../pitchGeometry';

export function drawPatternPitch(c: CanvasRenderingContext2D) {
  c.fillStyle = '#0d2a10'; c.fillRect(0, 0, FW, FH);
  for (let i = 0; i < 10; i++) {
    c.fillStyle = i % 2 === 0 ? '#1a5e25' : '#1e6b2b';
    c.fillRect(PAD + i * PW / 10, PAD, PW / 10, PH);
  }
  c.fillStyle = 'rgba(100,150,255,0.04)';
  c.fillRect(PAD + PW * 0.5, PAD + PH * 0.17, PW * 0.5, PH * 0.17);
  c.fillRect(PAD + PW * 0.5, PAD + PH * 0.66, PW * 0.5, PH * 0.17);
  c.fillStyle = 'rgba(255,255,255,0.016)';
  c.fillRect(PAD + PW * 0.5, PAD + PH * 0.34, PW * 0.5, PH * 0.32);

  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5;
  c.strokeRect(PAD, PAD, PW, PH);
  c.beginPath(); c.moveTo(FW / 2, PAD); c.lineTo(FW / 2, PAD + PH); c.stroke();
  const cR = PH * .115;
  c.beginPath(); c.arc(FW / 2, FH / 2, cR, 0, Math.PI * 2); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.8)';
  c.beginPath(); c.arc(FW / 2, FH / 2, 3, 0, Math.PI * 2); c.fill();
  const pbW = PW * .155, pbH = PH * .54, pbY = (FH - pbH) / 2;
  c.strokeRect(PAD, pbY, pbW, pbH); c.strokeRect(PAD + PW - pbW, pbY, pbW, pbH);
  const gbW = PW * .055, gbH = PH * .28, gbY = (FH - gbH) / 2;
  c.strokeRect(PAD, gbY, gbW, gbH); c.strokeRect(PAD + PW - gbW, gbY, gbW, gbH);
  const gH = PH * .16, gW = 11, gY = (FH - gH) / 2;
  c.fillStyle = 'rgba(255,255,255,.18)';
  c.fillRect(PAD - gW, gY, gW, gH); c.fillRect(PAD + PW, gY, gW, gH);
  c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = 1;
  c.strokeRect(PAD - gW, gY, gW, gH); c.strokeRect(PAD + PW, gY, gW, gH);
  c.fillStyle = 'rgba(255,255,255,.8)';
  [[PAD + PW * .11, FH / 2], [PAD + PW * .89, FH / 2]].forEach(([x, y]) => {
    c.beginPath(); c.arc(x, y, 2.5, 0, Math.PI * 2); c.fill();
  });
  c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(PAD + PW * .11, FH / 2, cR * .62, -.85, .85); c.stroke();
  c.beginPath(); c.arc(PAD + PW * .89, FH / 2, cR * .62, Math.PI - .85, Math.PI + .85); c.stroke();
  const cr = 10;
  ([[PAD, PAD, 0, Math.PI / 2], [PAD + PW, PAD, Math.PI / 2, Math.PI],
    [PAD, PAD + PH, -Math.PI / 2, 0], [PAD + PW, PAD + PH, Math.PI, -Math.PI / 2]] as const)
    .forEach(([x, y, a1, a2]) => { c.beginPath(); c.arc(x, y, cr, a1, a2); c.stroke(); });
}
