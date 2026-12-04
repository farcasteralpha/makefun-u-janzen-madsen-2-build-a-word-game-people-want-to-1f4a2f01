// Input: mouse, touch-drag and keyboard, all funnelled into state calls.
// Clicking tiles weaves step by step; dragging across tiles does the same.
import { selectTile, clearSelection, submitWeave, cutThread, shuffleLoom, hintWord } from './state.js';

// Drag-extension only ever appends: a tile already in the weave, or one
// that does not touch the last tile, is ignored. (Clicking, handled by
// selectTile, may unwind the last tile — but a drag must never pop, or
// the tile the browser re-targets after a re-render would undo the tap
// that just selected it.)
function extendSelection(state, id) {
  if (state.phase !== 'playing') return;
  if (state.selection.includes(id)) return;
  if (state.selection.length > 0) {
    const last = state.selection[state.selection.length - 1];
    const [r1, c1] = [Math.floor(last / 6), last % 6];
    const [r2, c2] = [Math.floor(id / 6), id % 6];
    if (Math.abs(r1 - r2) > 1 || Math.abs(c1 - c2) > 1) return;
  }
  state.selection.push(id);
}

export function wireInput(state, rerender, actions) {
  const grid = document.getElementById('grid');
  let dragging = false;

  const tileFromEvent = (e) => {
    const t = e.target.closest ? e.target.closest('.tile') : null;
    if (!t) return null;
    return Number(t.dataset.id);
  };

  grid.addEventListener('pointerdown', (e) => {
    if (e.button !== 0) return;
    const id = tileFromEvent(e);
    if (id === null) return;
    dragging = true;
    selectTile(state, id);
    rerender();
  });
  grid.addEventListener('pointerover', (e) => {
    // A drag only counts while a button is held: the browser re-targets
    // the tile under a stationary mouse whenever the grid is rebuilt
    // (every clock tick), and that hover must never start a weave.
    if (!dragging || e.buttons === 0) return;
    const id = tileFromEvent(e);
    if (id === null) return;
    extendSelection(state, id);
    rerender();
  });
  // The pointerdown target is rebuilt by render(), so the matching
  // pointerup can arrive as a pointercancel instead — either ends a drag.
  window.addEventListener('pointerup', () => { dragging = false; });
  window.addEventListener('pointercancel', () => { dragging = false; });
  window.addEventListener('blur', () => { dragging = false; });

  document.getElementById('weaveBtn').addEventListener('click', () => { submitWeave(state); rerender(); });
  document.getElementById('clearBtn').addEventListener('click', () => { clearSelection(state); rerender(); });
  document.getElementById('cutBtn').addEventListener('click', () => { cutThread(state); rerender(); });
  document.getElementById('shuffleBtn').addEventListener('click', () => { shuffleLoom(state); rerender(); });
  document.getElementById('hintBtn').addEventListener('click', () => { hintWord(state); rerender(); });

  document.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (state.phase === 'start' && (e.key === 'Enter' || e.key === ' ')) {
      actions.onStart();
      return;
    }
    if (state.phase === 'over' && (e.key === 'r' || e.key === 'R' || e.key === 'Enter')) {
      actions.onRestart();
      return;
    }
    if (state.phase !== 'playing') return;
    if (e.key === 'Enter') { submitWeave(state); rerender(); }
    else if (e.key === 'Backspace') { state.selection.pop(); rerender(); }
    else if (e.key === 'Escape') { clearSelection(state); rerender(); }
    else if (e.key === 'c' || e.key === 'C') { cutThread(state); rerender(); }
    else if (e.key === 's' || e.key === 'S') { shuffleLoom(state); rerender(); }
    else if (e.key === 'h' || e.key === 'H') { hintWord(state); rerender(); }
  });
}
