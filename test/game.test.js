import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createGame, update, placeArrow, moveCursor, turn, score, baseAt, baseCells, arrowAt, MATCH_TIME, ARROW_LIFE } from '../src/game.js';
import { createAI, trace } from '../src/ai.js';
import { BOARDS } from '../src/boards.js';
import { layout } from '../src/touch.js';

const quiet = g => { g.spawnTimer = 1e9; g.eventTimer = 1e9; return g; };
const run = (g, seconds) => { for (let i = 0; i < seconds * 60; i++) update(g, 1 / 60); };

test('robot svänger höger vid vägg', () => {
  const g = createGame();
  assert.equal(turn(g, 0, 0, 'up'), 'right');
  assert.equal(turn(g, 12, 0, 'up'), 'left');
});

test('pil styr roboten till basen och ger poäng', () => {
  const g = quiet(createGame());
  g.players[0].cursor = { x: 2, y: 1 };
  assert.ok(placeArrow(g, 0, 'down'));
  g.bots.push({ id: 1, type: 'bot', x: 4, y: 1, dir: 'left', t: 0 });
  run(g, 3);
  assert.equal(g.players[0].score, 1);
  assert.equal(g.bots.length, 0);
});

test('guld ger 10 och virus halverar', () => {
  const g = createGame();
  score(g, 0, 'gold');
  score(g, 0, 'bot');
  score(g, 0, 'virus');
  assert.equal(g.players[0].score, 5);
});

test('högst tre pilar, fyra med handikapp, och de försvinner', () => {
  const g = quiet(createGame({ handicaps: ['none', 'arrows'] }));
  for (const p of [0, 1]) {
    g.players[p].cursor = { x: p ? 8 : 0, y: 0 };
    for (let i = 0; i < 5; i++) { placeArrow(g, p, 'up'); moveCursor(g, p, 'right'); }
  }
  assert.equal(g.arrows.filter(a => a.owner === 0).length, 3);
  assert.equal(g.arrows.filter(a => a.owner === 1).length, 4);
  assert.equal(arrowAt(g, 0, 0), undefined);
  run(g, ARROW_LIFE + 1);
  assert.equal(g.arrows.length, 0);
});

test('ingen pil på bas, port eller motståndarens pil', () => {
  const g = createGame();
  g.players[0].cursor = { x: 2, y: 4 };
  assert.equal(placeArrow(g, 0, 'up'), false);
  g.players[0].cursor = { x: 6, y: 0 };
  assert.equal(placeArrow(g, 0, 'up'), false);
  g.players[0].cursor = { x: 5, y: 5 };
  g.players[1].cursor = { x: 5, y: 5 };
  assert.ok(placeArrow(g, 0, 'up'));
  assert.equal(placeArrow(g, 1, 'down'), false);
});

test('stor bas och basbyte', () => {
  const g = createGame({ handicaps: ['base', 'none'] });
  assert.equal(baseCells(g, 0).length, 2);
  assert.equal(baseAt(g, 2, 5), 0);
  g.swapped = true;
  assert.equal(baseAt(g, 10, 4), 0);
  assert.equal(baseAt(g, 2, 4), 1);
});

test('matchen tar slut och samma frö ger samma match', () => {
  const play = () => { const g = createGame({ seed: 42 }); run(g, MATCH_TIME + 1); return g; };
  const a = play(), b = play();
  assert.ok(a.over);
  assert.deepEqual(a.players, b.players);
  assert.equal(a.seed, b.seed);
});

test('banorna är speglade', () => {
  for (const b of BOARDS)
    for (const [x, y, d] of b.walls) {
      const md = d === 'left' ? 'right' : d === 'right' ? 'left' : d;
      assert.ok(b.walls.some(w => w[0] === 12 - x && w[1] === y && w[2] === md));
    }
});

test('trace stämmer med simuleringen', () => {
  const g = quiet(createGame());
  const bot = { id: 1, type: 'bot', x: 6, y: 4, dir: 'right', t: 0 };
  const { owner } = trace(g, bot);
  g.bots.push({ ...bot });
  run(g, 14);
  assert.equal(owner, 1);
  assert.equal(g.players[1].score, 1);
});

test('svår dator slår en passiv motståndare på alla banor', () => {
  for (let board = 0; board < BOARDS.length; board++) {
    const g = createGame({ board, seed: 7 });
    const ai = createAI(1, 'hard', () => 0.5);
    for (let i = 0; i < (MATCH_TIME + 1) * 60; i++) { ai(g, 1 / 60); update(g, 1 / 60); }
    assert.ok(g.players[1].score > g.players[0].score, `bana ${board}: ${g.players.map(p => p.score)}`);
  }
});

test('service worker cachar alla källfiler', () => {
  const sw = readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const f of readdirSync(new URL('../src', import.meta.url))) assert.ok(sw.includes(`src/${f}`), f);
});

test('pekknappar visas bara för spelare utan handkontroll', () => {
  assert.deepEqual(layout({ pads: 0, touch: false, solo: false }), [[], []]);
  assert.deepEqual(layout({ pads: 0, touch: true, solo: true }), [[[0, 'move']], [[0, 'place']]]);
  assert.deepEqual(layout({ pads: 1, touch: true, solo: true }), [[], []]);
  assert.deepEqual(layout({ pads: 1, touch: true, solo: false }), [[], [[1, 'place'], [1, 'move']]]);
  assert.deepEqual(layout({ pads: 2, touch: true, solo: false }), [[], []]);
});
