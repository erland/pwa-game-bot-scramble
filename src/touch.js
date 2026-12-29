/** Vilken spelare som styr med pekskärmen, eller null. */
export function touchPlayer({ pads, solo }) {
  if (solo) return 0;
  return pads === 1 ? 1 : null; // handkontrollen är P1, pekskärmen P2
}

/** Riktningen för ett svep, eller null om det är för kort. */
export function swipeDir(dx, dy, min = 24) {
  if (Math.hypot(dx, dy) < min) return null;
  return Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : (dy < 0 ? 'up' : 'down');
}
