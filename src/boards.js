export const W = 13;
export const H = 9;
export const DIRS = ['up', 'right', 'down', 'left'];

// Varje vägg anges för vänstra halvan; speglas automatiskt.
const half = [
  { name: 'Öppna golvet', walls: [[3, 2, 'right'], [3, 6, 'right'], [1, 4, 'left']] },
  { name: 'Lagret', walls: [[2, 1, 'down'], [2, 6, 'down'], [4, 3, 'right'], [4, 4, 'right'], [4, 5, 'right'], [0, 2, 'down']] },
  { name: 'Korsvägen', walls: [[5, 2, 'down'], [5, 5, 'down'], [3, 3, 'left'], [3, 5, 'left'], [1, 1, 'right'], [1, 7, 'right']] },
];

const mirrorDir = d => (d === 'left' ? 'right' : d === 'right' ? 'left' : d);

export const BOARDS = half.map(b => ({
  name: b.name,
  walls: b.walls.flatMap(([x, y, d]) => [[x, y, d], [W - 1 - x, y, mirrorDir(d)]]),
  bases: [{ x: 2, y: 4 }, { x: 10, y: 4 }],
  spawners: [{ x: 6, y: 0 }, { x: 6, y: 8 }],
}));
