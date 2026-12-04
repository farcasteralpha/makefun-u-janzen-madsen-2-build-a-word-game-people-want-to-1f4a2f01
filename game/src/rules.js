// The rules of the weave, kept apart from the board and the screen so a
// rejection always names its reason in plain words.
import { MIN_WORD_LEN } from './config.js';
import { isWord } from './words.js';
import { areAdjacent } from './grid.js';

export function wordFromPath(letters, path) {
  return path.map((id) => letters[id]).join('');
}

// Check one attempted weave. Returns { ok: true } or { ok: false, reason }.
export function validateWeave(letters, path, threadLetter) {
  if (path.length < MIN_WORD_LEN) {
    return { ok: false, reason: `Too short — weave at least ${MIN_WORD_LEN} letters.` };
  }
  for (let i = 1; i < path.length; i++) {
    if (!areAdjacent(path[i - 1], path[i])) {
      return { ok: false, reason: 'Letters must touch — no jumps across the loom.' };
    }
  }
  if (new Set(path).size !== path.length) {
    return { ok: false, reason: 'A tile can only be used once in a word.' };
  }
  const word = wordFromPath(letters, path);
  if (threadLetter && word[0] !== threadLetter) {
    return { ok: false, reason: `The thread is ${threadLetter} — your next word must start with ${threadLetter}.` };
  }
  if (!isWord(word)) {
    return { ok: false, reason: `"${word}" is not in the wordbook — try another weave.` };
  }
  return { ok: true, word };
}
