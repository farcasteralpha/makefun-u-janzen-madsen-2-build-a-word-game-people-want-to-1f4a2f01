// Game state: the one place where score, thread, clock and endings live.
// Rendering reads this, input writes to it through these methods, and
// nothing else mutates it.
import {
  ROUND_SECONDS, WORDS_TARGET, CUTS_PER_GAME, CUT_COST,
  SHUFFLES_PER_GAME, HINTS_PER_GAME, HINT_COST, scoreWord, rankTitle,
} from './config.js';
import { buildGrid, refill, findPathForWord, findAnyWord } from './grid.js';
import { validateWeave, wordFromPath } from './rules.js';
import { WORDS, wordsStartingWith } from './words.js';
import { shuffleInPlace } from './random.js';

// Does the live board hold any un-woven word starting with this letter?
function hasThreadWord(state, letter) {
  const pool = wordsStartingWith(letter).filter((w) => !state.wovenSet.has(w));
  return findAnyWord(state.grid.letters, pool) !== null;
}

// After every board change, check whether the thread is still followable.
// A thread with no word left on the loom loosens on its own: any word
// frees it, so the game can never soft-lock on a dead letter.
function refreshThread(state) {
  state.threadStuck = Boolean(state.threadLetter) && !hasThreadWord(state, state.threadLetter);
}

export function newGame(seed = 1) {
  const grid = buildGrid(seed);
  return {
    seed,
    grid,
    phase: 'start', // 'start' | 'playing' | 'over'
    score: 0,
    streak: 0,
    bestWord: null,
    bestPoints: 0,
    wordsWoven: [], // { word, points } in order
    wovenSet: new Set(),
    threadLetter: null, // last letter of the last woven word
    threadStuck: false, // true when no word with the thread letter is on the board
    selection: [], // cell ids, in weave order
    message: '',
    messageKind: '', // '' | 'good' | 'bad' | 'info'
    timeLeft: ROUND_SECONDS,
    cutsLeft: CUTS_PER_GAME,
    shufflesLeft: SHUFFLES_PER_GAME,
    hintsLeft: HINTS_PER_GAME,
    hintPath: null,
    hintWord: null,
    startedAt: null,
    endedReason: '',
  };
}

export function startGame(state) {
  state.phase = 'playing';
  state.startedAt = Date.now();
  state.message = 'Weave your first word — any word of 3+ letters.';
  state.messageKind = 'info';
}

export function currentWord(state) {
  return wordFromPath(state.grid.letters, state.selection);
}

export function selectTile(state, id) {
  if (state.phase !== 'playing') return;
  const at = state.selection.indexOf(id);
  if (at !== -1 && at === state.selection.length - 1) {
    state.selection.pop(); // tap the last tile again to unwind it
    return;
  }
  if (at !== -1) return;
  if (state.selection.length > 0) {
    const last = state.selection[state.selection.length - 1];
    const [r1, c1] = [Math.floor(last / 6), last % 6];
    const [r2, c2] = [Math.floor(id / 6), id % 6];
    if (Math.abs(r1 - r2) > 1 || Math.abs(c1 - c2) > 1) {
      state.message = 'That tile does not touch the last one — weave step by step.';
      state.messageKind = 'bad';
      return;
    }
  }
  state.selection.push(id);
  state.hintPath = null;
  state.hintWord = null;
}

export function clearSelection(state) {
  state.selection = [];
}

export function submitWeave(state) {
  if (state.phase !== 'playing' || state.selection.length === 0) return false;
  const effectiveThread = state.threadStuck ? null : state.threadLetter;
  const check = validateWeave(state.grid.letters, state.selection, effectiveThread);
  if (!check.ok) {
    state.message = check.reason;
    state.messageKind = 'bad';
    state.streak = 0;
    state.selection = [];
    return false;
  }
  const word = check.word;
  if (state.wovenSet.has(word)) {
    state.message = `"${word}" is already woven — the loom wants a fresh word.`;
    state.messageKind = 'bad';
    state.selection = [];
    return false;
  }
  const points = scoreWord(word, state.streak + 1);
  state.score += points;
  state.streak += 1;
  state.wordsWoven.push({ word, points });
  state.wovenSet.add(word);
  if (points > state.bestPoints) { state.bestPoints = points; state.bestWord = word; }
  state.threadLetter = word[word.length - 1];
  const freed = effectiveThread === null && state.threadStuck;
  state.message = freed
    ? `WOVEN! "${word}" scores +${points} — the loose thread is caught. Thread now: ${state.threadLetter}.`
    : `WOVEN! "${word}" scores +${points}. Thread now: ${state.threadLetter}.`;
  state.messageKind = 'good';
  refill(state.grid, state.selection);
  state.selection = [];
  state.hintPath = null;
  state.hintWord = null;
  refreshThread(state);
  if (state.wordsWoven.length >= WORDS_TARGET) endGame(state, `Loom complete — ${WORDS_TARGET} words woven!`);
  return true;
}

export function cutThread(state) {
  if (state.phase !== 'playing') return;
  if (state.cutsLeft <= 0) {
    state.message = 'No cuts left — follow the thread.';
    state.messageKind = 'bad';
    return;
  }
  state.cutsLeft -= 1;
  state.score = Math.max(0, state.score - CUT_COST);
  state.threadLetter = null;
  state.threadStuck = false;
  state.streak = 0;
  state.message = `Thread cut (−${CUT_COST} pts). Your next word can start with any letter.`;
  state.messageKind = 'info';
}

export function shuffleLoom(state) {
  if (state.phase !== 'playing') return;
  if (state.shufflesLeft <= 0) {
    state.message = 'No shuffles left.';
    state.messageKind = 'bad';
    return;
  }
  state.shufflesLeft -= 1;
  state.selection = [];
  state.hintPath = null;
  state.hintWord = null;
  shuffleInPlace(state.grid.rng, state.grid.letters);
  state.message = 'Loom shuffled — fresh letters, same score.';
  state.messageKind = 'info';
  refreshThread(state);
}

export function hintWord(state) {
  if (state.phase !== 'playing') return;
  if (state.hintsLeft <= 0) {
    state.message = 'No hints left.';
    state.messageKind = 'bad';
    return;
  }
  // Prefer a word that honours the thread; fall back to any word when the
  // thread is stuck (no word with its letter is on the board).
  const pool = WORDS.filter((w) => !state.wovenSet.has(w) && (!state.threadLetter || state.threadStuck || w[0] === state.threadLetter));
  const found = findAnyWord(state.grid.letters, pool);
  if (!found) {
    state.message = 'No word found on this board — shuffle the loom.';
    state.messageKind = 'bad';
    return;
  }
  state.hintsLeft -= 1;
  state.score = Math.max(0, state.score - HINT_COST);
  state.hintPath = found.path;
  state.hintWord = found.word;
  state.message = `Hint (−${HINT_COST} pts): "${found.word}" glows on the loom. Weave it!`;
  state.messageKind = 'info';
}

export function tick(state, seconds) {
  if (state.phase !== 'playing') return;
  state.timeLeft = Math.max(0, state.timeLeft - seconds);
  if (state.timeLeft <= 0) endGame(state, 'Time is up — the loom rests.');
}

export function endGame(state, reason) {
  state.phase = 'over';
  state.endedReason = reason;
  state.selection = [];
  state.hintPath = null;
  state.hintWord = null;
  state.message = '';
}

export function endTitle(state) {
  return rankTitle(state.score);
}

// Longest word woven so far, for the end screen.
export function longestWord(state) {
  let best = null;
  for (const entry of state.wordsWoven) {
    if (!best || entry.word.length > best.word.length) best = entry;
  }
  return best;
}
