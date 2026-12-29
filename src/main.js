import { BOARDS } from './boards.js';
import { createGame, update, moveCursor, placeArrow } from './game.js';
import { layout, buildControls } from './touch.js';
import { createAI } from './ai.js';
import { createInput } from './input.js';
import { render, SIZE, cellAt } from './render.js';

const $ = id => document.getElementById(id);
const canvas = $('game');
canvas.width = SIZE.w;
canvas.height = SIZE.h;
const ctx = canvas.getContext('2d');

const HANDICAPS = [['none', 'Inget'], ['arrows', '4 pilar'], ['base', 'Stor bas'], ['both', '4 pilar + stor bas']];
const SETTINGS = [
  { key: 'mode', label: 'Motståndare', options: [['two', '2 spelare'], ['easy', 'Dator: lätt'], ['medium', 'Dator: medel'], ['hard', 'Dator: svår']] },
  { key: 'board', label: 'Bana', options: BOARDS.map((b, i) => [i, b.name]) },
  { key: 'h0', label: 'Handikapp P1', options: HANDICAPS },
  { key: 'h1', label: 'Handikapp P2', options: HANDICAPS },
];
const choice = { mode: 0, board: 0, h0: 0, h1: 0 };
const value = s => s.options[choice[s.key]][0];
const setting = key => value(SETTINGS.find(s => s.key === key));

let state = 'menu', game = createGame(), ai = null, row = 0, names = ['P1', 'P2'];
let lockedUntil = 0; // skydd mot oavsiktlig omstart direkt efter matchen

let audio = null, muted = false;
const TONES = { arrow: 520, bot: 330, gold: 880, virus: 110, event: 660, end: 220 };
function beep(kind) {
  if (muted || !audio) return;
  const o = audio.createOscillator(), v = audio.createGain();
  o.type = 'square';
  o.frequency.value = TONES[kind];
  v.gain.setValueAtTime(0.04, audio.currentTime);
  v.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.12);
  o.connect(v).connect(audio.destination);
  o.start();
  o.stop(audio.currentTime + 0.12);
}
function unlockAudio() {
  audio ??= new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
}

function start() {
  unlockAudio();
  const mode = setting('mode');
  game = createGame({ board: setting('board'), seed: Date.now(), handicaps: [setting('h0'), setting('h1')] });
  ai = mode === 'two' ? null : createAI(1, mode);
  names = ['P1', mode === 'two' ? 'P2' : 'Dator'];
  state = 'play';
  draw();
}

function items() {
  if (state === 'menu') return [...SETTINGS, { label: 'Starta', action: start }];
  if (state === 'pause') return [{ label: 'Fortsätt', action: () => { state = 'play'; draw(); } }, { label: 'Till menyn', action: toMenu }];
  return [{ label: 'Spela igen', action: start }, { label: 'Till menyn', action: toMenu }];
}
function toMenu() { state = 'menu'; row = 0; draw(); }

function change(item, step) {
  choice[item.key] = (choice[item.key] + step + item.options.length) % item.options.length;
  draw();
}

function draw() {
  const panel = $('panel');
  panel.hidden = state === 'play';
  if (state === 'play') return;
  const s = game.players.map(p => p.score);
  $('title').textContent = state === 'menu' ? 'Bot Scramble' : state === 'pause' ? 'Paus'
    : s[0] === s[1] ? 'Oavgjort!' : `${names[s[0] > s[1] ? 0 : 1]} vinner!`;
  $('help').hidden = state !== 'menu';
  $('items').replaceChildren(...items().map((item, i) => {
    const b = document.createElement('button');
    b.className = i === row ? 'selected' : '';
    b.textContent = item.options ? `${item.label}: ◀ ${item.options[choice[item.key]][1]} ▶` : item.label;
    b.onclick = () => { if (performance.now() < lockedUntil) return; row = i; item.options ? change(item, 1) : item.action(); };
    return b;
  }));
}

function menuInput(kind, dir) {
  if (performance.now() < lockedUntil) return;
  const list = items();
  if (kind === 'move' && (dir === 'up' || dir === 'down')) row = (row + (dir === 'up' ? -1 : 1) + list.length) % list.length;
  else if (kind === 'move' && list[row].options) return change(list[row], dir === 'left' ? -1 : 1);
  else if (kind === 'place' && dir === 'down') return list[row].action ? list[row].action() : change(list[row], 1);
  draw();
}

function command(player, kind, dir) {
  if (state !== 'play') {
    if (kind === 'pause' && state === 'pause') { state = 'play'; draw(); }
    else menuInput(kind, dir);
    return;
  }
  if (kind === 'pause') { state = 'pause'; row = 0; draw(); return; }
  if (ai && player === 1) player = 0; // ensam spelare får använda båda tangentuppsättningarna
  if (kind === 'move') moveCursor(game, player, dir);
  else placeArrow(game, player, dir);
}
const poll = createInput(command);

// Pekskärm: knappar för spelare utan handkontroll.
let touchSeen = matchMedia('(pointer: coarse)').matches;
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchSeen = true; }, true);
const sides = [$('left'), $('right')];
const pauseButton = $('pause');
pauseButton.addEventListener('pointerdown', () => command(0, 'pause'));
let shown = '', padCount = 0;

function syncControls() {
  const pads = [...(navigator.getGamepads?.() ?? [])].filter(Boolean).length;
  if (pads < padCount && state === 'play') { state = 'pause'; row = 0; draw(); }
  padCount = pads;
  const playing = state === 'play';
  const plan = playing ? layout({ pads, touch: touchSeen, solo: !!ai }) : [[], []];
  pauseButton.hidden = !(playing && touchSeen);
  const key = JSON.stringify(plan);
  if (key === shown) return;
  shown = key;
  buildControls(sides, plan, command);
  sides.forEach((side, i) => { side.hidden = !plan[i].length; });
}

// Mot datorn: tryck på en ruta för att flytta dit, svep för att lägga en pil där.
const swipes = new Map();
canvas.addEventListener('pointerdown', e => {
  if (state !== 'play' || !ai || e.pointerType === 'mouse') return;
  e.preventDefault();
  const cell = cellAt(canvas, e.clientX, e.clientY);
  if (!cell) return;
  canvas.setPointerCapture(e.pointerId);
  game.players[0].cursor = cell;
  swipes.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', e => {
  const from = swipes.get(e.pointerId);
  if (!from) return;
  const dx = e.clientX - from.x, dy = e.clientY - from.y;
  if (Math.hypot(dx, dy) < 24) return;
  swipes.delete(e.pointerId);
  command(0, 'place', Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down'));
});
for (const type of ['pointerup', 'pointercancel']) canvas.addEventListener(type, e => swipes.delete(e.pointerId));

addEventListener('keydown', e => {
  if (e.code === 'KeyM') muted = !muted;
  if (state !== 'play' && (e.code === 'Enter' || e.code === 'Space')) {
    e.preventDefault();
    menuInput('place', 'down');
  }
});
addEventListener('pointerdown', unlockAudio);
document.addEventListener('visibilitychange', () => {
  if (document.hidden && state === 'play') { state = 'pause'; row = 0; draw(); }
});

const DT = 1 / 60;
let last = performance.now(), acc = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  poll(dt);
  syncControls();
  if (state === 'play') {
    for (acc += dt; acc >= DT; acc -= DT) {
      ai?.(game, DT);
      update(game, DT);
    }
    if (game.over) { state = 'over'; row = 0; lockedUntil = now + 1500; draw(); }
  }
  for (const e of game.log.splice(0)) beep(e);
  render(ctx, game, names);
  requestAnimationFrame(frame);
}
draw();
requestAnimationFrame(frame);

if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js');
