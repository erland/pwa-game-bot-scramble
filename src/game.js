import { W, H, DIRS, BOARDS } from './boards.js';

export const STEP = { up: [0, -1], right: [1, 0], down: [0, 1], left: [-1, 0] };
export const MATCH_TIME = 120;
export const ARROW_LIFE = 10;
export const SPEED = 2.2; // rutor per sekund
export const EVENTS = { fast: 'DUBBEL FART!', swap: 'BASBYTE!', flood: 'STÖRTFLOD!' };
const EVENT_TIME = { fast: 8, swap: 0, flood: 6 };
const MAX_BOTS = 40;

export function createGame({ board = 0, seed = 1, handicaps = ['none', 'none'] } = {}) {
  const def = BOARDS[board];
  const walls = new Set();
  for (const [x, y, d] of def.walls) {
    walls.add(`${x},${y},${d}`);
    const [dx, dy] = STEP[d];
    walls.add(`${x + dx},${y + dy},${DIRS[(DIRS.indexOf(d) + 2) % 4]}`);
  }
  return {
    board: def, walls, seed: seed >>> 0 || 1,
    time: MATCH_TIME, spawnTimer: 1, spawnCount: 0, eventTimer: 25, event: null,
    swapped: false, over: false, bots: [], arrows: [], log: [], nextId: 1,
    players: handicaps.map((h, i) => ({
      score: 0,
      maxArrows: h === 'arrows' || h === 'both' ? 4 : 3,
      bigBase: h === 'base' || h === 'both',
      cursor: { x: i === 0 ? 3 : W - 4, y: 4 },
    })),
  };
}

function random(g) { // xorshift32
  let s = g.seed;
  s ^= s << 13; s >>>= 0;
  s ^= s >>> 17;
  s ^= s << 5; s >>>= 0;
  g.seed = s;
  return s / 4294967296;
}

export function blocked(g, x, y, d) {
  const nx = x + STEP[d][0], ny = y + STEP[d][1];
  return nx < 0 || ny < 0 || nx >= W || ny >= H || g.walls.has(`${x},${y},${d}`);
}

export function turn(g, x, y, d) {
  const i = DIRS.indexOf(d);
  for (const k of [0, 1, 3, 2]) {
    const c = DIRS[(i + k) % 4];
    if (!blocked(g, x, y, c)) return c;
  }
  return d;
}

export function baseCells(g, player) {
  const b = g.board.bases[g.swapped ? 1 - player : player];
  return g.players[player].bigBase ? [b, { x: b.x, y: b.y + 1 }] : [b];
}

export function baseAt(g, x, y) {
  return [0, 1].find(p => baseCells(g, p).some(c => c.x === x && c.y === y)) ?? null;
}

export const arrowAt = (g, x, y) => g.arrows.find(a => a.x === x && a.y === y);
export const spawnerAt = (g, x, y) => g.board.spawners.some(s => s.x === x && s.y === y);

export function moveCursor(g, player, d) {
  const c = g.players[player].cursor;
  c.x = Math.max(0, Math.min(W - 1, c.x + STEP[d][0]));
  c.y = Math.max(0, Math.min(H - 1, c.y + STEP[d][1]));
}

export function placeArrow(g, player, d) {
  if (g.over) return false;
  const { x, y } = g.players[player].cursor;
  const old = arrowAt(g, x, y);
  if (baseAt(g, x, y) !== null || spawnerAt(g, x, y) || (old && old.owner !== player)) return false;
  if (old) g.arrows.splice(g.arrows.indexOf(old), 1);
  g.arrows.push({ x, y, dir: d, owner: player, life: ARROW_LIFE });
  const mine = g.arrows.filter(a => a.owner === player);
  if (mine.length > g.players[player].maxArrows) g.arrows.splice(g.arrows.indexOf(mine[0]), 1);
  g.log.push('arrow');
  return true;
}

export function score(g, player, type) {
  const p = g.players[player];
  if (type === 'virus') p.score = Math.floor(p.score / 2);
  else p.score += type === 'gold' ? 10 : 1;
  g.log.push(type);
}

function spawn(g) {
  if (g.bots.length >= MAX_BOTS) return;
  const n = g.spawnCount++;
  const s = g.board.spawners[n % 2];
  const r = random(g);
  const type = r < 0.06 ? 'gold' : r < 0.12 ? 'virus' : 'bot';
  const want = Math.floor(n / 2) % 2 ? 'left' : 'right'; // jämn fördelning
  g.bots.push({ id: g.nextId++, type, x: s.x, y: s.y, dir: turn(g, s.x, s.y, want), t: 0 });
}

/** Roboten har nått mitten av en ruta. Returnerar false om den gick in i en bas. */
function arrive(g, b) {
  const owner = baseAt(g, b.x, b.y);
  if (owner !== null) { score(g, owner, b.type); return false; }
  const a = arrowAt(g, b.x, b.y);
  b.dir = turn(g, b.x, b.y, a ? a.dir : b.dir);
  return true;
}

function startEvent(g) {
  const names = Object.keys(EVENTS);
  const name = names[Math.floor(random(g) * names.length)];
  if (name === 'swap') g.swapped = !g.swapped;
  g.event = { name, left: EVENT_TIME[name] || 2 };
  if (name === 'swap') {
    // pilar som hamnar på en bas tas bort
    g.arrows = g.arrows.filter(a => baseAt(g, a.x, a.y) === null);
  }
  g.log.push('event');
}

export function update(g, dt) {
  if (g.over) return;
  g.time -= dt;
  if (g.time <= 0) { g.time = 0; g.over = true; g.log.push('end'); return; }

  if (g.event && (g.event.left -= dt) <= 0) g.event = null;
  if ((g.eventTimer -= dt) <= 0 && g.time > 8) { g.eventTimer = 25; startEvent(g); }

  g.arrows = g.arrows.filter(a => (a.life -= dt) > 0);

  if ((g.spawnTimer -= dt) <= 0) {
    spawn(g);
    g.spawnTimer += g.event?.name === 'flood' ? 0.2 : 0.9;
  }

  const speed = SPEED * (g.event?.name === 'fast' ? 2 : 1);
  g.bots = g.bots.filter(b => {
    b.t += speed * dt;
    while (b.t >= 1) {
      b.t -= 1;
      b.x += STEP[b.dir][0];
      b.y += STEP[b.dir][1];
      if (!arrive(g, b)) return false;
    }
    return true;
  });
}
