import { DIRS } from './boards.js';
import { STEP, turn, baseAt, arrowAt, spawnerAt, moveCursor, placeArrow } from './game.js';

export const LEVELS = {
  easy: { think: 1.4, move: 0.28, mistake: 0.4 },
  medium: { think: 0.7, move: 0.16, mistake: 0.15 },
  hard: { think: 0.25, move: 0.09, mistake: 0 },
};

/** Följ en robot framåt. Returnerar basen den når (eller null) och rutorna på vägen. */
export function trace(g, bot, extra, maxSteps = 30) {
  let { x, y, dir } = bot;
  const cells = [];
  for (let i = 0; i < maxSteps; i++) {
    x += STEP[dir][0];
    y += STEP[dir][1];
    const owner = baseAt(g, x, y);
    if (owner !== null) return { owner, cells };
    cells.push({ x, y, steps: i + 1 });
    const a = extra && extra.x === x && extra.y === y ? extra : arrowAt(g, x, y);
    dir = turn(g, x, y, a ? a.dir : dir);
  }
  return { owner: null, cells };
}

const value = (owner, me, type) => {
  if (owner === null) return 0;
  const sign = owner === me ? 1 : -1;
  return sign * (type === 'gold' ? 10 : type === 'virus' ? -8 : 1);
};

export function choose(g, me) {
  const before = new Map(g.bots.map(b => [b.id, trace(g, b)]));
  const seen = new Set();
  let best = null;
  for (const bot of g.bots) {
    for (const cell of before.get(bot.id).cells.slice(0, 8)) {
      const { x, y } = cell;
      const old = arrowAt(g, x, y);
      if (spawnerAt(g, x, y) || (old && old.owner !== me)) continue;
      for (const dir of DIRS) {
        const key = `${x},${y},${dir}`;
        if (seen.has(key)) continue;
        seen.add(key);
        const arrow = { x, y, dir };
        let gain = 0;
        for (const b of g.bots) gain += value(trace(g, b, arrow).owner, me, b.type) - value(before.get(b.id).owner, me, b.type);
        const c = g.players[me].cursor;
        gain -= 0.05 * (Math.abs(c.x - x) + Math.abs(c.y - y));
        if (gain > 0.5 && (!best || gain > best.gain)) best = { x, y, dir, gain };
      }
    }
  }
  return best;
}

export function createAI(player, level, rnd = Math.random) {
  const cfg = LEVELS[level];
  let wait = cfg.think, target = null;
  return function tick(g, dt) {
    if ((wait -= dt) > 0 || g.over) return;
    if (!target) {
      target = choose(g, player);
      if (target && rnd() < cfg.mistake) target.dir = DIRS[Math.floor(rnd() * 4)];
      wait = target ? cfg.move : cfg.think;
      return;
    }
    const c = g.players[player].cursor;
    if (c.x !== target.x) moveCursor(g, player, c.x < target.x ? 'right' : 'left');
    else if (c.y !== target.y) moveCursor(g, player, c.y < target.y ? 'down' : 'up');
    else {
      placeArrow(g, player, target.dir);
      target = null;
      wait = cfg.think;
      return;
    }
    wait = cfg.move;
  };
}
