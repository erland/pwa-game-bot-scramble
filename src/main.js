import { BOARDS } from './boards.js';
import { createGame, update, moveCursor, placeArrow } from './game.js';
import { touchPlayer, swipeDir } from './touch.js';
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
  allowedMode();
  const mode = setting('mode');
  game = createGame({ board: setting('board'), seed: Date.now(), handicaps: [setting('h0'), setting('h1')] });
  ai = mode === 'two' ? null : createAI(1, mode);
  names = ['P1', mode === 'two' ? 'P2' : 'Dator'];
  state = 'play';
  draw();
}

const needsPad = () => touchSeen && padCount === 0;
function allowedMode() { if (needsPad() && setting('mode') === 'two') choice.mode = 1; }

function items() {
  if (state === 'menu') return [...SETTINGS, { label: 'Starta', action: start }];
  if (state === 'pause') return [{ label: 'Fortsätt', action: () => { state = 'play'; draw(); } }, { label: 'Till menyn', action: toMenu }];
  return [{ label: 'Spela igen', action: start }, { label: 'Till menyn', action: toMenu }];
}
function toMenu() { state = 'menu'; row = 0; draw(); }

function change(item, step) {
  const next = () => { choice[item.key] = (choice[item.key] + step + item.options.length) % item.options.length; };
  next();
  if (item.key === 'mode' && needsPad() && setting('mode') === 'two') next();
  draw();
}

function draw() {
  const panel = $('panel');
  panel.hidden = state === 'play';
  if (state === 'play') return;
  if (state === 'menu') allowedMode();
  $('padhint').hidden = !(state === 'menu' && needsPad());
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

// Pekskärm: svep på en ruta för att lägga en pil i svepets riktning.
let touchSeen = matchMedia('(pointer: coarse)').matches;
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') touchSeen = true; }, true);
const pauseButton = $('pause');
pauseButton.addEventListener('pointerdown', () => command(0, 'pause'));
let padCount = 0;

function syncPads() {
  const pads = [...(navigator.getGamepads?.() ?? [])].filter(Boolean).length;
  if (pads !== padCount) {
    if (pads < padCount && state === 'play') { state = 'pause'; row = 0; }
    padCount = pads;
    draw();
  }
  pauseButton.hidden = !(state === 'play' && touchSeen);
}

const swipes = new Map();
canvas.addEventListener('pointerdown', e => {
  const player = touchPlayer({ pads: padCount, solo: !!ai });
  if (state !== 'play' || player === null || e.pointerType === 'mouse') return;
  e.preventDefault();
  const cell = cellAt(canvas, e.clientX, e.clientY);
  if (!cell) return;
  canvas.setPointerCapture(e.pointerId);
  game.players[player].cursor = { ...cell };
  swipes.set(e.pointerId, { player, cell, x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', e => {
  const from = swipes.get(e.pointerId);
  if (!from || state !== 'play') return;
  const dir = swipeDir(e.clientX - from.x, e.clientY - from.y);
  if (!dir) return;
  swipes.delete(e.pointerId);
  game.players[from.player].cursor = { ...from.cell };
  placeArrow(game, from.player, dir);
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
  syncPads();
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
