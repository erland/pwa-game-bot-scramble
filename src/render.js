import { W, H, DIRS } from './boards.js';
import { STEP, ARROW_LIFE, EVENTS, baseCells } from './game.js';

export const COLORS = ['#2fb4ff', '#ff6b4a'];
const S = 80, TOP = 90;
export const SIZE = { w: W * S, h: H * S + TOP };

function arrowShape(ctx, x, y, dir, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(DIRS.indexOf(dir) * Math.PI / 2);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (const [i, [px, py]] of [[0, -1], [1, 0.1], [0.4, 0.1], [0.4, 0.9], [-0.4, 0.9], [-0.4, 0.1], [-1, 0.1]].entries())
    ctx[i ? 'lineTo' : 'moveTo'](px * r, py * r);
  ctx.fill();
  ctx.restore();
}

function robot(ctx, b) {
  const x = (b.x + 0.5 + STEP[b.dir][0] * b.t) * S;
  const y = (b.y + 0.5 + STEP[b.dir][1] * b.t) * S + TOP;
  const body = b.type === 'gold' ? '#ffd23f' : b.type === 'virus' ? '#a64dff' : '#dfe6ee';
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.roundRect(x - 22, y - 20, 44, 42, b.type === 'virus' ? 21 : 10);
  ctx.fill();
  ctx.fillRect(x - 2, y - 30, 4, 10);
  ctx.beginPath();
  ctx.arc(x, y - 31, 5, 0, 7);
  ctx.fill();
  const [dx, dy] = STEP[b.dir];
  ctx.fillStyle = '#101828';
  for (const s of [-9, 9]) {
    ctx.beginPath();
    ctx.arc(x + dx * 8 + s, y + dy * 6 - 3, 5, 0, 7);
    ctx.fill();
  }
  ctx.font = 'bold 18px system-ui';
  ctx.textAlign = 'center';
  if (b.type === 'gold') ctx.fillText('10', x, y + 19);
  if (b.type === 'virus') ctx.fillText('½', x, y + 19);
}

/** Skärmkoordinat till ruta; canvasen skalas med object-fit: contain. */
export function cellAt(canvas, clientX, clientY) {
  const box = canvas.getBoundingClientRect(), css = getComputedStyle(canvas);
  const pad = side => parseFloat(css[`padding${side}`]) || 0;
  const r = { left: box.left + pad('Left'), top: box.top + pad('Top'),
    width: box.width - pad('Left') - pad('Right'), height: box.height - pad('Top') - pad('Bottom') };
  const scale = Math.min(r.width / SIZE.w, r.height / SIZE.h);
  const x = Math.floor((clientX - r.left - (r.width - SIZE.w * scale) / 2) / scale / S);
  const y = Math.floor(((clientY - r.top - (r.height - SIZE.h * scale) / 2) / scale - TOP) / S);
  return x >= 0 && y >= 0 && x < W && y < H ? { x, y } : null;
}

export function render(ctx, g, names) {
  ctx.fillStyle = '#101828';
  ctx.fillRect(0, 0, SIZE.w, SIZE.h);
  for (let x = 0; x < W; x++)
    for (let y = 0; y < H; y++) {
      ctx.fillStyle = (x + y) % 2 ? '#1c2840' : '#202e4a';
      ctx.fillRect(x * S, y * S + TOP, S, S);
    }
  for (const s of g.board.spawners) {
    ctx.fillStyle = '#4b5b7c';
    ctx.fillRect(s.x * S + 8, s.y * S + TOP + 8, S - 16, S - 16);
    ctx.fillStyle = '#101828';
    ctx.fillRect(s.x * S + 20, s.y * S + TOP + 20, S - 40, S - 40);
  }
  [0, 1].forEach(p => {
    for (const c of baseCells(g, p)) {
      ctx.fillStyle = COLORS[p];
      ctx.beginPath();
      ctx.roundRect(c.x * S + 6, c.y * S + TOP + 6, S - 12, S - 12, 16);
      ctx.fill();
      ctx.fillStyle = '#101828';
      ctx.font = 'bold 34px system-ui';
      ctx.textAlign = 'center';
      ctx.fillText(`P${p + 1}`, (c.x + 0.5) * S, (c.y + 0.5) * S + TOP + 12);
    }
  });
  for (const a of g.arrows) {
    ctx.globalAlpha = a.life < 2 ? 0.35 + 0.35 * Math.abs(Math.sin(a.life * 8)) : 0.55 + 0.4 * a.life / ARROW_LIFE;
    arrowShape(ctx, (a.x + 0.5) * S, (a.y + 0.5) * S + TOP, a.dir, 26, COLORS[a.owner]);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = '#8ea0c4';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (const [x, y, d] of g.board.walls) {
    const x0 = x * S + (d === 'right' ? S : 0), y0 = y * S + TOP + (d === 'down' ? S : 0);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x0 + (d === 'up' || d === 'down' ? S : 0), y0 + (d === 'left' || d === 'right' ? S : 0));
    ctx.stroke();
  }
  for (const b of g.bots) robot(ctx, b);
  g.players.forEach((p, i) => {
    const inset = 2 + i * 7;
    ctx.strokeStyle = COLORS[i];
    ctx.lineWidth = 6;
    ctx.strokeRect(p.cursor.x * S + inset, p.cursor.y * S + TOP + inset, S - 2 * inset, S - 2 * inset);
  });

  ctx.textBaseline = 'alphabetic';
  ctx.font = 'bold 44px system-ui';
  [0, 1].forEach(i => {
    ctx.fillStyle = COLORS[i];
    ctx.textAlign = i ? 'right' : 'left';
    const t = `${names[i]}  ${g.players[i].score}`;
    ctx.fillText(t, i ? SIZE.w - 20 : 20, 60);
  });
  ctx.fillStyle = g.time < 10 ? '#ffd23f' : '#fff';
  ctx.textAlign = 'center';
  const sec = Math.ceil(g.time);
  ctx.fillText(`${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`, SIZE.w / 2, 60);
  if (g.event) {
    ctx.font = 'bold 72px system-ui';
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#101828';
    ctx.strokeText(EVENTS[g.event.name], SIZE.w / 2, TOP + 190);
    ctx.fillStyle = '#ffd23f';
    ctx.fillText(EVENTS[g.event.name], SIZE.w / 2, TOP + 190);
  }
}
