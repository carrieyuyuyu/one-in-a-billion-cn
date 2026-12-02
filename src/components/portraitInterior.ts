import type { CareerSetting } from '../data/occupationModel';

interface InteriorPlan {
  setting: CareerSetting;
  effectiveYear: number;
  sideX: number;
  pal: { sky: string; hillFar: string; ground: string; accent: string; arch: string };
}

/** 真正的室内墙面、窗、踢脚线与地板，户外景色只出现在窗框内。 */
export function drawInteriorBackground(ctx: CanvasRenderingContext2D, p: InteriorPlan, ink: string) {
  const modern = p.effectiveYear >= 1912;
  const clinic = p.setting === 'clinic' && modern;
  const wall = clinic ? '#e8f0eb' : p.setting === 'factory' ? '#dfe3df' : p.setting === 'temple' ? '#e1c6a0' : '#eee2cf';
  const floor = modern ? '#c9b29a' : '#b9936f';
  ctx.save(); ctx.strokeStyle = ink; ctx.lineWidth = 2;
  ctx.fillStyle = wall; ctx.fillRect(0, 0, 420, 160);
  ctx.fillStyle = floor; ctx.fillRect(0, 160, 420, 68);
  ctx.beginPath(); ctx.moveTo(0, 160); ctx.lineTo(420, 160); ctx.stroke();
  ctx.strokeStyle = 'rgba(82,59,39,0.22)'; ctx.lineWidth = 1;
  for (let y = 179; y < 228; y += 20) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(420, y); ctx.stroke(); }
  for (const x of [32, 135, 243, 351]) { ctx.beginPath(); ctx.moveTo(x, 160); ctx.lineTo(210 + (x - 210) * 1.55, 228); ctx.stroke(); }
  ctx.strokeStyle = ink; ctx.lineWidth = 2;

  if (p.setting === 'mine') {
    ctx.fillStyle = '#807f77'; ctx.fillRect(0, 0, 420, 160);
    ctx.fillStyle = '#4d5556'; ctx.beginPath(); ctx.moveTo(122, 160); ctx.lineTo(122, 83); ctx.bezierCurveTo(122, 17, 300, 17, 300, 83); ctx.lineTo(300, 160); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#b79c70'; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(110, 160); ctx.lineTo(110, 35); ctx.lineTo(312, 35); ctx.lineTo(312, 160); ctx.stroke();
    ctx.strokeStyle = '#575b59'; ctx.lineWidth = 3;
    for (const x of modern ? [178, 246] : []) { ctx.beginPath(); ctx.moveTo(x, 151); ctx.lineTo(210 + (x - 210) * 2.8, 228); ctx.stroke(); }
    ctx.fillStyle = '#edcf77'; ctx.beginPath(); ctx.arc(82, 73, 9, 0, Math.PI * 2); ctx.fill();
    ctx.restore(); return;
  }

  // 窗口避开职业家具，保留画面空间；古代使用木格窗。
  const wx = p.sideX < 210 ? 286 : 26;
  ctx.fillStyle = modern ? p.pal.sky : '#f8efd9'; ctx.fillRect(wx, 28, 104, 78);
  ctx.save(); ctx.beginPath(); ctx.rect(wx + 2, 30, 100, 74); ctx.clip();
  if (modern) {
    ctx.fillStyle = '#e8d994'; ctx.beginPath(); ctx.arc(wx + 76, 48, 10, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = p.pal.hillFar; ctx.beginPath(); ctx.moveTo(wx, 107); ctx.lineTo(wx + 35, 83); ctx.lineTo(wx + 73, 95); ctx.lineTo(wx + 104, 78); ctx.lineTo(wx + 104, 107); ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = '#8b6747'; ctx.lineWidth = 4; ctx.strokeRect(wx, 28, 104, 78);
  ctx.lineWidth = 2;
  for (const dx of modern ? [52] : [26, 52, 78]) { ctx.beginPath(); ctx.moveTo(wx + dx, 28); ctx.lineTo(wx + dx, 106); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(wx, 68); ctx.lineTo(wx + 104, 68); ctx.stroke();

  if (p.setting === 'home') {
    // 家中休整或照料：现代沙发／古代木榻，配小桌与生活物件。
    const sx = p.sideX;
    ctx.fillStyle = modern ? '#9ba99b' : '#94704b';
    ctx.beginPath(); ctx.roundRect(sx - 45, 113, 90, 35, modern ? 8 : 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = modern ? '#d1b79e' : '#cbb38d'; ctx.fillRect(sx - 36, 123, 72, 22); ctx.strokeRect(sx - 36, 123, 72, 22);
    ctx.fillStyle = '#865f40'; ctx.fillRect(sx - 42, 148, 7, 12); ctx.fillRect(sx + 35, 148, 7, 12);
    ctx.fillStyle = '#a47c54'; ctx.fillRect(sx - 29, 165, 58, 5); ctx.strokeRect(sx - 29, 165, 58, 5);
    ctx.fillRect(sx - 23, 170, 4, 15); ctx.fillRect(sx + 19, 170, 4, 15);
    ctx.fillStyle = '#f2ead6'; ctx.beginPath(); ctx.ellipse(sx, 160, 7, 5, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ad7860'; ctx.fillRect(wx + 7, 110, 16, 17); ctx.strokeRect(wx + 7, 110, 16, 17);
    ctx.strokeStyle = '#6f8d65'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(wx + 15, 111); ctx.lineTo(wx + 15, 87); ctx.moveTo(wx + 15, 102); ctx.lineTo(wx + 5, 94); ctx.moveTo(wx + 15, 96); ctx.lineTo(wx + 25, 87); ctx.stroke();
  } else if (p.setting === 'stage') {
    ctx.fillStyle = '#a65c61';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(96, 0); ctx.quadraticCurveTo(85, 70, 20, 128); ctx.lineTo(0, 128); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(420, 0); ctx.lineTo(324, 0); ctx.quadraticCurveTo(335, 70, 400, 128); ctx.lineTo(420, 128); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#957655'; ctx.fillRect(0, 160, 420, 12); ctx.strokeRect(0, 160, 420, 12);
  } else if (p.setting === 'clinic' && modern) {
    ctx.fillStyle = '#f6f7ef'; ctx.fillRect(p.sideX - 17, 26, 34, 30); ctx.strokeRect(p.sideX - 17, 26, 34, 30);
    ctx.fillStyle = '#b95351'; ctx.fillRect(p.sideX - 3, 31, 6, 20); ctx.fillRect(p.sideX - 10, 38, 20, 6);
  } else if (p.setting === 'workshop' || p.setting === 'kitchen' || p.setting === 'shop') {
    ctx.fillStyle = '#aa8259'; ctx.fillRect(p.sideX - 39, 54, 78, 5); ctx.strokeRect(p.sideX - 39, 54, 78, 5);
    for (const dx of [-25, 0, 25]) {
      ctx.fillStyle = p.setting === 'workshop' ? '#c7ae83' : '#9fae9c'; ctx.fillRect(p.sideX + dx - 6, 39, 12, 15); ctx.strokeRect(p.sideX + dx - 6, 39, 12, 15);
    }
  }
  ctx.restore();
}
