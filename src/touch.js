/** Vilka pekknappar som behövs. Returnerar [vänster sida, höger sida], varje sida en lista av [spelare, typ]. */
export function layout({ pads, touch, solo }) {
  if (!touch) return [[], []];
  if (solo) return pads ? [[], []] : [[[0, 'move']], [[0, 'place']]];
  // Två spelare: varje spelare utan handkontroll får båda korsen på sin sida.
  return [0, 1].map(p => (p < pads ? [] : [[p, 'place'], [p, 'move']]));
}

const GLYPH = { up: '▲', left: '◀', right: '▶', down: '▼' };
const REPEAT_DELAY = 220, REPEAT_RATE = 100;

function cross(player, kind, emit) {
  const el = document.createElement('div');
  el.className = `cross ${kind} p${player + 1}`;
  const label = document.createElement('span');
  label.textContent = kind === 'move' ? 'FLYTTA' : 'PIL';
  el.append(label);
  for (const [dir, glyph] of Object.entries(GLYPH)) {
    const b = document.createElement('button');
    b.className = dir;
    b.textContent = glyph;
    b.setAttribute('aria-label', `Spelare ${player + 1}: ${kind === 'move' ? 'flytta' : 'pil'} ${dir}`);
    let timer;
    const stop = () => clearTimeout(timer);
    b.addEventListener('pointerdown', e => {
      e.preventDefault();
      stop();
      emit(player, kind, dir);
      const again = wait => {
        timer = setTimeout(() => { if (!b.isConnected) return; emit(player, kind, dir); again(REPEAT_RATE); }, wait);
      };
      if (kind === 'move') again(REPEAT_DELAY);
    });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(type, stop);
    el.append(b);
  }
  return el;
}

export function buildControls(sides, plan, emit) {
  sides.forEach((side, i) => side.replaceChildren(...plan[i].map(([p, kind]) => cross(p, kind, emit))));
}
