// WORDLOOM's screen: builds the board, the side panels and the overlays
// from state, and nothing else. A full re-render is cheap at 36 tiles,
// so render() simply redraws the live parts on every change.
import { GRID_COLS, GRID_ROWS, WORDS_TARGET, ROUND_SECONDS } from './config.js';
import { currentWord, endTitle, longestWord } from './state.js';

function el(id) {
  return document.getElementById(id);
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function buildShell() {
  document.getElementById('app').innerHTML = `
    <header>
      <h1>WORD<span>LOOM</span></h1>
      <div class="tag">weave words into one long thread</div>
      <div class="seed" id="seedLabel"></div>
    </header>
    <main>
      <aside>
        <div class="row"><span class="label">Score</span><span class="big" id="score">0</span></div>
        <div class="row"><span class="label">Time left</span><span class="big" id="clock">${fmtTime(ROUND_SECONDS)}</span></div>
        <div class="thread" id="threadBox"></div>
        <div class="row"><span class="label">Words woven</span><span class="big" id="wovenCount">0 / ${WORDS_TARGET}</span></div>
        <ul id="wordsList"></ul>
      </aside>
      <section class="board">
        <div id="grid"></div>
        <div id="current"></div>
        <div id="message"></div>
        <div class="controls">
          <button id="weaveBtn">WEAVE IT &#8629;</button>
          <button id="clearBtn" class="ghost">Clear &#9099;</button>
          <button id="cutBtn" class="ghost">Cut thread (C)</button>
          <button id="shuffleBtn" class="ghost">Shuffle (S)</button>
          <button id="hintBtn" class="ghost">Hint (H)</button>
        </div>
      </section>
      <aside class="right">
        <h2>How to play</h2>
        <p><b>The twist:</b> every word you weave must <b>start with the last letter</b> of the word before it. One long word-snake, no breaks.</p>
        <ul>
          <li>Click touching tiles to spell a word of 3+ letters.</li>
          <li>Press <b>Enter</b> or <b>Weave it</b> to weave it in.</li>
          <li>Woven letters vanish; fresh letters drop from above.</li>
          <li>Long words and rare letters (J, Q, X, Z) pay more. Unbroken chains multiply points.</li>
          <li>Stuck on the thread? <b>Cut it</b> (3 per game, &minus;25 pts) or <b>shuffle</b> the loom. If no word with the thread letter is on the loom at all, the thread loosens by itself — any word frees it.</li>
        </ul>
        <h2>Controls</h2>
        <div class="keys">
          <b>Click / drag</b> — pick tiles<br>
          <b>Enter</b> — weave the word<br>
          <b>Backspace</b> — unwind one tile<br>
          <b>Esc</b> — clear the weave<br>
          <b>C</b> — cut the thread<br>
          <b>S</b> — shuffle &nbsp; <b>H</b> — hint<br>
          <b>R</b> — new loom after the end
        </div>
        <h2>Goal</h2>
        <p>Weave <b>${WORDS_TARGET} words</b> before the ${Math.floor(ROUND_SECONDS / 60)}:${String(ROUND_SECONDS % 60).padStart(2, '0')} clock runs out. Highest score wins the rank of <b>Master Weaver</b>.</p>
      </aside>
    </main>
    <div class="overlay" id="overlay"></div>`;
}

export function render(state, handlers) {
  el('seedLabel').textContent = `loom seed ${state.seed}`;
  el('score').textContent = state.score;
  el('clock').textContent = fmtTime(state.timeLeft);
  el('wovenCount').textContent = `${state.wordsWoven.length} / ${WORDS_TARGET}`;

  const thread = el('threadBox');
  if (state.threadLetter && state.threadStuck) {
    thread.innerHTML = `<div class="label">Thread — ${state.threadLetter}</div><div class="free">No ${state.threadLetter} words on the loom — the thread loosens! Any word frees it.</div>`;
  } else if (state.threadLetter) {
    thread.innerHTML = `<div class="label">Thread — next word starts with</div><div class="letter">${state.threadLetter}</div>`;
  } else {
    thread.innerHTML = `<div class="label">Thread</div><div class="free">No thread yet — any word opens the weave.</div>`;
  }

  const list = el('wordsList');
  if (state.wordsWoven.length === 0) {
    list.innerHTML = '<li class="empty">No words woven yet.</li>';
  } else {
    list.innerHTML = state.wordsWoven.map((w) => `<li><b>${w.word}</b><span>+${w.points}</span></li>`).join('');
  }

  const grid = el('grid');
  grid.innerHTML = '';
  for (let id = 0; id < GRID_COLS * GRID_ROWS; id++) {
    const tile = document.createElement('div');
    tile.className = 'tile';
    tile.dataset.id = id;
    tile.textContent = state.grid.letters[id];
    const order = state.selection.indexOf(id);
    if (order !== -1) {
      tile.classList.add('sel');
      const num = document.createElement('span');
      num.className = 'num';
      num.textContent = order + 1;
      tile.appendChild(num);
    }
    if (state.hintPath && state.hintPath.includes(id)) tile.classList.add('hint');
    grid.appendChild(tile);
  }

  const cur = el('current');
  const word = currentWord(state);
  cur.innerHTML = word ? `${word}<span class="caret">_</span>` : '<span style="color:#8f86b3;font-size:20px;letter-spacing:2px">click tiles to weave a word</span>';

  const msg = el('message');
  msg.textContent = state.message;
  msg.className = state.messageKind || '';

  el('weaveBtn').disabled = state.phase !== 'playing' || state.selection.length === 0;
  el('clearBtn').disabled = state.phase !== 'playing' || state.selection.length === 0;
  el('cutBtn').disabled = state.phase !== 'playing' || state.cutsLeft <= 0 || !state.threadLetter;
  el('cutBtn').textContent = `Cut thread (C) · ${state.cutsLeft}`;
  el('shuffleBtn').disabled = state.phase !== 'playing' || state.shufflesLeft <= 0;
  el('shuffleBtn').textContent = `Shuffle (S) · ${state.shufflesLeft}`;
  el('hintBtn').disabled = state.phase !== 'playing' || state.hintsLeft <= 0;
  el('hintBtn').textContent = `Hint (H) · ${state.hintsLeft}`;

  renderOverlay(state, handlers);
}

function renderOverlay(state, handlers) {
  const overlay = el('overlay');
  if (state.phase === 'start') {
    overlay.style.display = 'flex';
    overlay.innerHTML = `
      <div class="card">
        <h1>WORDLOOM</h1>
        <p><i>Weave words into one long thread.</i></p>
        <div class="twist"><b>The twist:</b> every word must <b>start with the last letter</b> of the word before it.
        Weave <b>STAR</b>, then a word starting with <b>R</b> — <b>ROSE</b> — then one starting with <b>E</b>…
        One unbroken word-snake across the loom, against a ${Math.floor(ROUND_SECONDS / 60)}:${String(ROUND_SECONDS % 60).padStart(2, '0')} clock.</div>
        <ol>
          <li>Click tiles that touch to spell a word of 3+ letters.</li>
          <li>Press <b>Enter</b> to weave it in — its letters vanish and fresh ones drop down.</li>
          <li>Long words and rare letters (J, Q, X, Z) pay more; an unbroken chain multiplies your points.</li>
          <li>Stuck? <b>Cut the thread</b> (3 per game) or <b>shuffle</b> the loom (2 per game). If no word with the thread letter is on the loom, the thread loosens and any word goes.</li>
        </ol>
        <p><b>Goal:</b> weave ${WORDS_TARGET} words before time runs out and earn the rank of Master Weaver.</p>
        <button id="startBtn">START WEAVING — Enter</button>
        <div class="fine">Mouse + keyboard · No install · No network · Loom seed ${state.seed}</div>
      </div>`;
    el('startBtn').addEventListener('click', handlers.onStart);
  } else if (state.phase === 'over') {
    overlay.style.display = 'flex';
    const longest = longestWord(state);
    overlay.innerHTML = `
      <div class="card">
        <h2>${endTitle(state)}</h2>
        <p>${state.endedReason}</p>
        <div class="bigscore">${state.score}</div>
        <p>points · ${state.wordsWoven.length} words woven</p>
        <div class="stats">
          <div><b>${state.bestWord ?? '—'}</b>best word (+${state.bestPoints})</div>
          <div><b>${longest ? longest.word : '—'}</b>longest word</div>
          <div><b>${state.streak}</b>final chain</div>
        </div>
        <p>${state.wordsWoven.map((w) => w.word).join(' → ') || 'No words woven this loom.'}</p>
        <button id="againBtn">WEAVE A NEW LOOM — R</button>
        <div class="fine">Wordloom · the word-snake game · loom seed ${state.seed}</div>
      </div>`;
    el('againBtn').addEventListener('click', handlers.onRestart);
  } else {
    overlay.style.display = 'none';
    overlay.innerHTML = '';
  }
}
