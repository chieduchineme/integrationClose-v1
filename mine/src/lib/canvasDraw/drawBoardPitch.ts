import { FW, FH, PAD, PW, PH } from '../pitchGeometry';

export function drawBoardPitch(ctx: CanvasRenderingContext2D, homeName: string, awayName: string) {
  ctx.fillStyle = '#0d2a10'; ctx.fillRect(0, 0, FW, FH);
  for (let i = 0; i < 10; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#1a5e25' : '#1e6b2b';
    ctx.fillRect(PAD + i * PW / 10, PAD, PW / 10, PH);
  }
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
  ctx.strokeRect(PAD, PAD, PW, PH);
  ctx.beginPath(); ctx.moveTo(FW / 2, PAD); ctx.lineTo(FW / 2, PAD + PH); ctx.stroke();
  const cR = PH * .115;
  ctx.beginPath(); ctx.arc(FW / 2, FH / 2, cR, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  ctx.beginPath(); ctx.arc(FW / 2, FH / 2, 3, 0, Math.PI * 2); ctx.fill();
  const pbW = PW * .155, pbH = PH * .54, pbY = (FH - pbH) / 2;
  ctx.strokeRect(PAD, pbY, pbW, pbH); ctx.strokeRect(PAD + PW - pbW, pbY, pbW, pbH);
  const gbW = PW * .055, gbH = PH * .28, gbY = (FH - gbH) / 2;
  ctx.strokeRect(PAD, gbY, gbW, gbH); ctx.strokeRect(PAD + PW - gbW, gbY, gbW, gbH);
  const gH = PH * .16, gW = 11, gY = (FH - gH) / 2;
  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.fillRect(PAD - gW, gY, gW, gH); ctx.fillRect(PAD + PW, gY, gW, gH);
  ctx.strokeStyle = 'rgba(255,255,255,.6)'; ctx.lineWidth = 1;
  ctx.strokeRect(PAD - gW, gY, gW, gH); ctx.strokeRect(PAD + PW, gY, gW, gH);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  [[PAD + PW * .11, FH / 2], [PAD + PW * .89, FH / 2]].forEach(([x, y]) => {
    ctx.beginPath(); ctx.arc(x, y, 2.5, 0, Math.PI * 2); ctx.fill();
  });
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(PAD + PW * .11, FH / 2, cR * .62, -.85, .85); ctx.stroke();
  ctx.beginPath(); ctx.arc(PAD + PW * .89, FH / 2, cR * .62, Math.PI - .85, Math.PI + .85); ctx.stroke();
  const cr = 10;
  ([[PAD, PAD, 0, Math.PI / 2], [PAD + PW, PAD, Math.PI / 2, Math.PI],
    [PAD, PAD + PH, -Math.PI / 2, 0], [PAD + PW, PAD + PH, Math.PI, -Math.PI / 2]] as const)
    .forEach(([x, y, a1, a2]) => { ctx.beginPath(); ctx.arc(x, y, cr, a1, a2); ctx.stroke(); });

  ctx.fillStyle = 'rgba(255,255,255,.14)';
  ctx.font = 'bold 11px Arial'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  ctx.fillText(homeName || 'Home', FW * .25, PAD + 5);
  ctx.fillText(awayName || 'Away', FW * .75, PAD + 5);
}
