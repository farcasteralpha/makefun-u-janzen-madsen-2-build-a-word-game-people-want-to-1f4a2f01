// The loom: a 6x6 board of letter tiles. It is built from a seed in two
// passes — first a chain of real words is laid down as winding paths, so
// the board always has words worth weaving; then every empty cell is
// filled from the letter bag. After a word is woven its tiles fall away
// and fresh letters drop in from the top.
import { GRID_COLS, GRID_ROWS, FILL_BAG } from './config.js';
import { WORDS, wordsStartingWith } from './words.js';
import { mulberry32, pick, shuffleInPlace } from './random.js';

export const DIRS = [
  [-1, -1], [-1, 0], [-1, 1],
  [0, -1], [0, 1],
  [1, -1], [1, 0], [1, 1],
];

export function cellId(row, col) {
  return row * GRID_COLS + col;
}

export function cellRowCol(id) {
  return [Math.floor(id / GRID_COLS), id % GRID_COLS];
}

export function neighbours(id) {
  const [r, c] = cellRowCol(id);
  const out = [];
  for (const [dr, dc] of DIRS) {
    const nr = r + dr;
    const nc = c + dc;
    if (nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS) out.push(cellId(nr, nc));
  }
  return out;
}

export function areAdjacent(a, b) {
  return neighbours(a).includes(b);
}

// Lay one word onto the board as a winding path of empty (or matching)
// cells. Returns the path, or null when no path fits after trying.
function layWord(rng, letters, word, tries = 60) {
  for (let t = 0; t < tries; t++) {
    const startRow = Math.floor(rng() * GRID_ROWS);
    const startCol = Math.floor(rng() * GRID_COLS);
    const path = [cellId(startRow, startCol)];
    const used = new Set(path);
    let ok = true;
    for (let i = 1; i < word.length; i++) {
      const [r, c] = cellRowCol(path[path.length - 1]);
      const options = DIRS.map(([dr, dc]) => [r + dr, c + dc])
        .filter(([nr, nc]) => nr >= 0 && nr < GRID_ROWS && nc >= 0 && nc < GRID_COLS)
        .map(([nr, nc]) => cellId(nr, nc))
        .filter((id) => !used.has(id) && (letters[id] === null || letters[id] === word[i]));
      if (options.length === 0) { ok = false; break; }
      const next = pick(rng, options);
      path.push(next);
      used.add(next);
    }
    if (ok) return path;
  }
  return null;
}

// A chain of words where each word starts with the last letter of the
// one before it — the same thread the player must follow.
export function buildChain(rng, count = 10) {
  const chain = [];
  let word = pick(rng, WORDS.filter((w) => w.length >= 4 && w.length <= 6));
  chain.push(word);
  for (let i = 1; i < count; i++) {
    const next = wordsStartingWith(word[word.length - 1])
      .filter((w) => w.length >= 3 && w.length <= 6 && !chain.includes(w));
    if (next.length === 0) break;
    word = pick(rng, next);
    chain.push(word);
  }
  return chain;
}

export function buildGrid(seed) {
  const rng = mulberry32(seed);
  const letters = new Array(GRID_ROWS * GRID_COLS).fill(null);
  const chain = buildChain(rng);
  const placed = [];
  for (const word of chain) {
    const path = layWord(rng, letters, word);
    if (!path) continue;
    path.forEach((id, i) => { letters[id] = word[i]; });
    placed.push({ word, path });
  }
  for (let i = 0; i < letters.length; i++) {
    if (letters[i] === null) letters[i] = FILL_BAG[Math.floor(rng() * FILL_BAG.length)];
  }
  return { seed, rng, letters, placed };
}

// Drop fresh letters into the gaps left by a woven word: tiles above fall
// down their column, new letters arrive at the top.
export function refill(grid, removedIds) {
  const removed = new Set(removedIds);
  for (let col = 0; col < GRID_COLS; col++) {
    const kept = [];
    for (let row = GRID_ROWS - 1; row >= 0; row--) {
      const id = cellId(row, col);
      if (!removed.has(id)) kept.push(grid.letters[id]);
    }
    let row = GRID_ROWS - 1;
    for (const letter of kept) {
      grid.letters[cellId(row, col)] = letter;
      row--;
    }
    while (row >= 0) {
      grid.letters[cellId(row, col)] = FILL_BAG[Math.floor(grid.rng() * FILL_BAG.length)];
      row--;
    }
  }
}

// Find a path on the live board that spells a word, or null. The hint
// button and the screenshot demos both weave through this — never by
// inventing letters, always by reading the board.
export function findPathForWord(letters, word) {
  const starts = [];
  for (let i = 0; i < letters.length; i++) if (letters[i] === word[0]) starts.push(i);
  shuffleInPlace(mulberry32(word.length * 7919 + word.charCodeAt(0)), starts);
  const dfs = (index, id, used, path) => {
    if (index === word.length) return path;
    for (const next of neighbours(id)) {
      if (used.has(next) || letters[next] !== word[index]) continue;
      used.add(next);
      path.push(next);
      const found = dfs(index + 1, next, used, path);
      if (found) return found;
      path.pop();
      used.delete(next);
    }
    return null;
  };
  for (const start of starts) {
    const found = dfs(1, start, new Set([start]), [start]);
    if (found) return found;
  }
  return null;
}

// Every word of 3+ letters the current board can spell (used for the
// hint and to prove a board is never dead).
export function findAnyWord(letters, candidates) {
  for (const word of candidates) {
    const path = findPathForWord(letters, word);
    if (path) return { word, path };
  }
  return null;
}
