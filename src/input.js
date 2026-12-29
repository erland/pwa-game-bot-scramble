const KEYS = {
  KeyW: [0, 'move', 'up'], KeyA: [0, 'move', 'left'], KeyS: [0, 'move', 'down'], KeyD: [0, 'move', 'right'],
  KeyT: [0, 'place', 'up'], KeyF: [0, 'place', 'left'], KeyG: [0, 'place', 'down'], KeyH: [0, 'place', 'right'],
  ArrowUp: [1, 'move', 'up'], ArrowLeft: [1, 'move', 'left'], ArrowDown: [1, 'move', 'down'], ArrowRight: [1, 'move', 'right'],
  KeyI: [1, 'place', 'up'], KeyJ: [1, 'place', 'left'], KeyK: [1, 'place', 'down'], KeyL: [1, 'place', 'right'],
};
const PLACE_BUTTONS = { 3: 'up', 2: 'left', 0: 'down', 1: 'right' };
const DPAD = { 12: 'up', 13: 'down', 14: 'left', 15: 'right' };
const REPEAT_DELAY = 0.22, REPEAT_RATE = 0.09;

/** emit(spelare, 'move'|'place'|'pause', riktning) */
export function createInput(emit) {
  const held = new Map(); // nyckel -> tid till nästa upprepning
  const down = new Set(); // intryckta knappar på handkontroller
  addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!e.repeat) emit(0, 'pause'); return; }
    const k = KEYS[e.code];
    if (!k) return;
    e.preventDefault();
    if (e.repeat) return;
    emit(...k);
    if (k[1] === 'move') held.set(e.code, REPEAT_DELAY);
  });
  addEventListener('keyup', e => held.delete(e.code));
  addEventListener('blur', () => held.clear());

  return function poll(dt) {
    for (const [code, t] of held) {
      if (!code.startsWith('pad') && t - dt <= 0) { emit(...KEYS[code]); held.set(code, REPEAT_RATE); }
      else if (!code.startsWith('pad')) held.set(code, t - dt);
    }
    const pads = [...(navigator.getGamepads?.() ?? [])].filter(Boolean).slice(0, 2);
    pads.forEach((pad, player) => {
      const pressed = i => pad.buttons[i]?.pressed;
      const edge = (i, fn) => {
        const id = `${player}:${i}`;
        if (!pressed(i)) down.delete(id);
        else if (!down.has(id)) { down.add(id); fn(); }
      };
      for (const [i, d] of Object.entries(PLACE_BUTTONS)) edge(+i, () => emit(player, 'place', d));
      edge(9, () => emit(player, 'pause'));
      const [ax = 0, ay = 0] = pad.axes;
      const stick = Math.max(Math.abs(ax), Math.abs(ay)) > 0.5
        ? (Math.abs(ax) > Math.abs(ay) ? (ax < 0 ? 'left' : 'right') : (ay < 0 ? 'up' : 'down'))
        : null;
      const dir = Object.entries(DPAD).find(([i]) => pressed(+i))?.[1] ?? stick;
      const id = `pad${player}`;
      for (const key of held.keys()) if (key.startsWith(id) && key !== id + dir) held.delete(key);
      if (!dir) return;
      const t = held.get(id + dir);
      if (t === undefined) { emit(player, 'move', dir); held.set(id + dir, REPEAT_DELAY); }
      else if (t - dt <= 0) { emit(player, 'move', dir); held.set(id + dir, REPEAT_RATE); }
      else held.set(id + dir, t - dt);
    });
  };
}
