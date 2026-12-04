// WORDLOOM — bootstrap. Reads the loom seed from the URL, builds state,
// paints the shell, wires input, runs the clock, and applies screenshot
// scenes. The game itself lives in the modules this file imports.
import { newGame, startGame, tick } from './state.js';
import { buildShell, render } from './render.js';
import { wireInput } from './input.js';
import { applyShot } from './shots.js';
import { findAnyWord } from './grid.js';
import { WORDS, wordsStartingWith } from './words.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || '1') || 1;

const state = newGame(seed);
buildShell();

const handlers = {
  onStart: () => { startGame(state); render(state, handlers); },
  onRestart: () => {
    // Keep the same object identity: input handlers hold a reference to
    // it, so refill it in place instead of swapping it out.
    const fresh = newGame(state.seed + 1);
    for (const key of Object.keys(state)) delete state[key];
    Object.assign(state, fresh);
    render(state, handlers);
  },
};

function rerender() {
  render(state, handlers);
}

wireInput(state, rerender, handlers);
applyShot(state);
render(state, handlers);

// The clock ticks twice a second; the game ends when it reaches zero.
setInterval(() => {
  if (state.phase !== 'playing') return;
  tick(state, 0.5);
  render(state, handlers);
}, 500);

// Handle the live board exposes for playtests and screenshots.
window.__wordloom = {
  get state() { return state; },
  get grid() { return state.grid.letters.join(''); },
  // Next weaveable word honouring the thread (or any word when the thread
  // is loose), with its tile path — the same search the hint button uses.
  solveNext() {
    const pool = (!state.threadLetter || state.threadStuck)
      ? WORDS.filter((w) => !state.wovenSet.has(w))
      : wordsStartingWith(state.threadLetter).filter((w) => !state.wovenSet.has(w));
    return findAnyWord(state.grid.letters, pool);
  },
};
window.__shotReady = true;
