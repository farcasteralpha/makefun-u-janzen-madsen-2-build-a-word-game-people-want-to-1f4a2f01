// WORDLOOM — tunables in one place. Nothing here is a secret: the whole
// game is a 6x6 loom of letter tiles, a 150-second clock, and a thread that
// ties every word to the one before it.
export const GRID_COLS = 6;
export const GRID_ROWS = 6;
export const MIN_WORD_LEN = 3;
export const MAX_WORD_LEN = 8;
export const ROUND_SECONDS = 150;
export const WORDS_TARGET = 12;
export const CUTS_PER_GAME = 3;
export const CUT_COST = 25;
export const SHUFFLES_PER_GAME = 2;
export const HINTS_PER_GAME = 3;
export const HINT_COST = 10;

// Letter values feed the score: plain letters are cheap, rare letters pay.
export const LETTER_VALUES = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};

// Bag of letters used to fill the loom. Vowel-heavy on purpose: a loom with
// no vowels weaves nothing.
export const FILL_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

// Rank titles for the end screen, by final score.
export function rankTitle(score) {
  if (score >= 1500) return 'Master Weaver';
  if (score >= 1000) return 'Journeyman Weaver';
  if (score >= 600) return 'Loom Apprentice';
  if (score >= 300) return 'Thread Picker';
  return 'Tangled Beginner';
}

// Points for one accepted word. Length pays, rare letters pay more, and a
// long unbroken chain multiplies the whole thing.
export function scoreWord(word, streak) {
  let letters = 0;
  for (const ch of word) letters += LETTER_VALUES[ch] ?? 1;
  const base = letters * 5 + word.length * 5;
  const mult = Math.min(2, 1 + 0.1 * Math.max(0, streak - 1));
  return Math.round(base * mult);
}
