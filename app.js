// Pure WordGames application shell: 18 Mini-Games + SM-2 Dictionary + Pinterest Themes + Sister Wishbox

import { THEME_ITEMS, GAMES_CATALOG } from './catalog.js';
import { loadState, saveState, recordWordOutcome, finishGameSession } from './store.js';
import { getMasteryLevel, isWordDue, selectPracticeWords, formatNextReview } from './srs.js';
import { renderWordCardVisual } from './art.js';
import { sfx, speakWord, setMuted, isMuted } from './audio.js';

import { runFilword, runCipher, runPixelArt, runCrossword } from './puzzles.js';
import { runWordle, runSkeleton, runWheelWords, runTypoDetective } from './classic.js';
import { runMatch, runSwipe, runMemory, runBingo, runBomb } from './fast.js';
import { runFake, runFortune, runStreak, runAudioBlitz, runBoss } from './action.js';

const GAME_RUNNERS = {
  filword: runFilword,
  cipher: runCipher,
  pixelart: runPixelArt,
  crossword: runCrossword,
  wordle: runWordle,
  skeleton: runSkeleton,
  wheelwords: runWheelWords,
  typo: runTypoDetective,
  match: runMatch,
  swipe: runSwipe,
  memory: runMemory,
  bingo: runBingo,
  bomb: runBomb,
  fake: runFake,
  fortune: runFortune,
  streak: runStreak,
  audio: runAudioBlitz,
  boss: runBoss
};

let state = loadState();
let vocabData = { weeks: [] };
let allWords = [];
let currentTab = 'games';
let gameFilter = 'all';
let wordWeekFilter = 'all';
let wishCategory = '🎮 Идея игры';
let activeGameCleanups = [];

const $main = document.getElementById('main-view');
const $overlay = document.getElementById('game-overlay');
const $gameStage = document.getElementById('game-stage');
const $modal = document.getElementById('modal-root');
const $toast = document.getElementById('toast-root');

function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $toast.appendChild(el);
  setTimeout(() => el.remove(), 2400);
}

function applyTheme() {
  document.documentElement.setAttribute('data-theme', state.theme || 'autumn_lilac');
}

function updateHUD() {
  applyTheme();
  document.getElementById('hud-streak-val').textContent = state.streak || 0;
  document.getElementById('hud-sound-btn').textContent = isMuted() ? '🔇' : '🔊';
}

// ==================== THEME PICKER MODAL (Free 1-click Pinterest palettes!) ====================
function openThemeModal() {
  $modal.classList.remove('hidden');
  $modal.innerHTML = `
    <div class="modal-card">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
        <h3 style="margin:0;font-size:18px;font-weight:900;">🎨 Цвета приложения</h3>
        <button id="tm-close" class="icon-btn">✕</button>
      </div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
        ${THEME_ITEMS.map((t) => {
          const active = (state.theme || 'autumn_lilac') === t.id;
          return `
            <button class="shop-item ${active ? 'equipped' : ''}" data-pick-theme="${t.id}" style="cursor:pointer;padding:10px;">
              <div style="font-size:24px;">${t.emoji}</div>
              <div style="font-weight:900;font-size:13px;">${t.name}</div>
              <div style="display:flex;gap:3px;margin:4px 0;">
                ${t.swatches.map((hex) => `<span style="width:15px;height:15px;border-radius:50%;background:${hex};border:1px solid rgba(0,0,0,0.12);display:inline-block;"></span>`).join('')}
              </div>
              <span class="mastery-badge ${active ? 'm-good' : 'm-new'}">${active ? 'Активна ✓' : 'Выбрать'}</span>
            </button>
          `;
        }).join('')}
      </div>
    </div>
  `;

  $modal.querySelector('#tm-close').addEventListener('click', () => $modal.classList.add('hidden'));
  $modal.querySelectorAll('[data-pick-theme]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.click();
      state.theme = b.dataset.pickTheme;
      saveState(state);
      applyTheme();
      const chosen = THEME_ITEMS.find((x) => x.id === state.theme);
      toast(`Цвета: ${chosen.emoji} ${chosen.name}`);
      $modal.classList.add('hidden');
    });
  });
}

// ==================== WISHBOX COMPONENT (Sister feedback box at bottom!) ====================
function renderWishboxHTML() {
  const tags = ['🎮 Идея игры', '📚 Новые слова', '🎨 Цвета / стиль', '🛠️ Починить баг'];
  const recent = (state.wishes || []).slice(-3).reverse();
  return `
    <div class="card wishbox-card" id="wishbox-card">
      <div class="card-title" style="font-size:15px;">
        <span>💌 Написать сестре (идеи / слова / баги)</span>
      </div>
      <div class="muted">Хочешь новую игру, поменять слова или что-то подправить? Напиши сюда:</div>
      <div class="wish-tags">
        ${tags.map((t) => `<button class="wish-tag ${t === wishCategory ? 'active' : ''}" data-wtag="${t}">${t}</button>`).join('')}
      </div>
      <textarea id="wish-input" class="wish-textarea" placeholder="Напиши, что добавить или починить..."></textarea>
      <div class="wish-actions">
        <button id="wish-wa" class="btn btn-mint btn-sm">💬 В WhatsApp</button>
        <button id="wish-copy" class="btn btn-soft btn-sm">📋 Скопировать</button>
      </div>
      ${recent.length ? `
        <div class="wish-history">
          <div style="font-weight:800;margin-bottom:4px;">Последние сообщения:</div>
          ${recent.map((w) => `<div class="wish-item"><span>${w.tag}: ${w.text}</span><span style="opacity:0.65;">${w.date}</span></div>`).join('')}
        </div>
      ` : ''}
    </div>
  `;
}

function bindWishboxEvents() {
  const card = $main.querySelector('#wishbox-card');
  if (!card) return;
  card.querySelectorAll('[data-wtag]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.click();
      wishCategory = b.dataset.wtag;
      card.querySelectorAll('[data-wtag]').forEach((x) => x.classList.toggle('active', x.dataset.wtag === wishCategory));
    });
  });

  const buildMessage = () => {
    const txt = (card.querySelector('#wish-input').value || '').trim();
    if (!txt) {
      toast('Сначала напиши пару слов 💌');
      return null;
    }
    const d = new Date();
    const dateStr = `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
    state.wishes.push({ tag: wishCategory, text: txt, date: dateStr });
    if (state.wishes.length > 20) state.wishes = state.wishes.slice(-20);
    saveState(state);
    return `[WordGames · ${wishCategory}] ${txt}`;
  };

  card.querySelector('#wish-wa').addEventListener('click', () => {
    const msg = buildMessage();
    if (!msg) return;
    sfx.coin();
    window.open('https://wa.me/?text=' + encodeURIComponent(msg), '_blank');
    render();
    toast('Открыт WhatsApp — выбери чат с сестрой 💬');
  });

  card.querySelector('#wish-copy').addEventListener('click', async () => {
    const msg = buildMessage();
    if (!msg) return;
    sfx.coin();
    try {
      await navigator.clipboard.writeText(msg);
      toast('Скопировано! Отправь сестре в чат 📋');
    } catch (_) {
      toast('Сохранено в историю ниже 💌');
    }
    render();
  });
}

// ==================== TAB 1: 18 MINI-GAMES CATALOG ====================
function renderGamesTab() {
  const dueCount = allWords.filter((w) => isWordDue(state.wordProgress[w.id])).length;
  const learnedCount = allWords.filter((w) => getMasteryLevel(state.wordProgress[w.id]).key === 'good').length;
  const list = gameFilter === 'all' ? GAMES_CATALOG : GAMES_CATALOG.filter((g) => g.cat === gameFilter);

  $main.innerHTML = `
    <div class="hero-banner">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <div style="font-weight:900;font-size:17px;">📚 На сегодня: ${dueCount} слов</div>
          <div class="muted">Выучено: ${learnedCount} из ${allWords.length} · интервальное повторение</div>
        </div>
        <button id="gm-surprise" class="btn btn-primary btn-sm">🎲 Случайная</button>
      </div>
    </div>

    <div class="filter-row">
      <button class="filter-pill ${gameFilter === 'all' ? 'active' : ''}" data-gf="all">Все (${GAMES_CATALOG.length})</button>
      <button class="filter-pill ${gameFilter === 'puzzles' ? 'active' : ''}" data-gf="puzzles">🧩 Головоломки (6)</button>
      <button class="filter-pill ${gameFilter === 'fast' ? 'active' : ''}" data-gf="fast">⚡ Быстрые (7)</button>
      <button class="filter-pill ${gameFilter === 'build' ? 'active' : ''}" data-gf="build">🔤 Слух и экшен (5)</button>
    </div>

    <div class="games-grid">
      ${list.map((g) => {
        const st = state.gameStats[g.id];
        let meta = 'Новая игра';
        if (st) {
          meta = `Игр: ${st.plays}` + (st.best !== null ? ` · Рекорд: ${st.best}${g.id === 'match' ? 'с' : ''}` : '');
        }
        return `
          <button class="game-card" data-play="${g.id}">
            <div class="game-card-top">
              <span class="game-card-icon">${g.icon}</span>
            </div>
            <div class="game-card-title">${g.title}</div>
            <div class="game-card-desc">${g.desc}</div>
            <div class="game-card-meta">${meta}</div>
          </button>
        `;
      }).join('')}
    </div>

    <div style="margin-top:14px;">${renderWishboxHTML()}</div>
  `;

  $main.querySelectorAll('[data-gf]').forEach((b) => {
    b.addEventListener('click', () => {
      sfx.click();
      gameFilter = b.dataset.gf;
      renderGamesTab();
    });
  });

  $main.querySelectorAll('[data-play]').forEach((b) => {
    b.addEventListener('click', () => launchGame(b.dataset.play));
  });

  $main.querySelector('#gm-surprise').addEventListener('click', () => {
    const pick = list[Math.floor(Math.random() * list.length)];
    launchGame(pick.id);
  });

  bindWishboxEvents();
}

// ==================== TAB 2: DICTIONARY & FLASHCARDS ====================
function renderWordsTab() {
  const weeks = vocabData.weeks || [];
  const filtered = wordWeekFilter === 'all' ? allWords : allWords.filter((w) => String(w.week) === String(wordWeekFilter));
  const learnedCount = allWords.filter((w) => getMasteryLevel(state.wordProgress[w.id]).key === 'good').length;

  $main.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
      <h2 style="margin:0;font-size:20px;font-weight:900;">📚 Словарь (${allWords.length})</h2>
      <button id="wd-flashcards" class="btn btn-primary btn-sm">🃏 Карточки</button>
    </div>

    <div class="card" style="padding:12px 14px;">
      <div style="font-weight:900;font-size:14px;">Выучено слов: ${learnedCount} / ${allWords.length}</div>
      <div class="muted">Интервальное повторение (SM-2) само возвращает старые недели в нужный день</div>
    </div>

    <div class="filter-row">
      <button class="filter-pill ${wordWeekFilter === 'all' ? 'active' : ''}" data-wf="all">Все недели</button>
      ${weeks.map((wk) => `<button class="filter-pill ${String(wordWeekFilter) === String(wk.week) ? 'active' : ''}" data-wf="${wk.week}">Неделя ${wk.week}</button>`).join('')}
    </div>

    <div>
      ${filtered.map((w) => {
        const prog = state.wordProgress[w.id];
        const m = getMasteryLevel(prog);
        return `
          <div class="word-row">
            <div style="width:58px;height:46px;border-radius:10px;overflow:hidden;flex:0 0 auto;border:1px solid var(--border);">
              ${renderWordCardVisual(w, true)}
            </div>
            <div style="flex:1;min-width:0;">
              <div class="word-en">${w.en} ${w.phonetic ? `<span style="font-weight:600;font-size:12px;color:var(--text-muted);">${w.phonetic}</span>` : ''}</div>
              <div class="word-ru">${w.ru}</div>
              ${w.example ? `<div class="word-ex">${w.example}</div>` : ''}
            </div>
            <div style="display:flex;flex-direction:column;align-items:flex-end;gap:4px;">
              <button class="icon-btn" data-say="${w.id}" title="Озвучить">🔊</button>
              <span class="mastery-badge ${m.cls}">${m.label}</span>
              <span style="font-size:10px;color:var(--text-muted);">${formatNextReview(prog)}</span>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    ${renderWishboxHTML()}
  `;

  $main.querySelectorAll('[data-wf]').forEach((b) => {
    b.addEventListener('click', () => { wordWeekFilter = b.dataset.wf; renderWordsTab(); });
  });

  $main.querySelectorAll('[data-say]').forEach((b) => {
    b.addEventListener('click', () => {
      const w = allWords.find((x) => x.id === b.dataset.say);
      if (w) speakWord(w, 0.95, true);
    });
  });

  $main.querySelector('#wd-flashcards').addEventListener('click', () => openFlashcardWarmup(filtered));

  bindWishboxEvents();
}

// Flashcard warm-up modal with association picture & native MP3 audio
function openFlashcardWarmup(list) {
  if (!list.length) return;
  let i = 0;
  let flipped = false;

  function draw() {
    const w = list[i];
    $modal.classList.remove('hidden');
    $modal.innerHTML = `
      <div class="modal-card" style="text-align:center;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
          <span class="muted" style="font-weight:800;">Карточка ${i + 1} / ${list.length}</span>
          <button id="fc-close" class="icon-btn">✕</button>
        </div>
        <div id="fc-card" style="background:var(--surface-soft);border:2px solid var(--border);border-radius:18px;padding:18px;cursor:pointer;">
          <div style="width:160px;height:120px;border-radius:14px;overflow:hidden;margin:0 auto 10px;box-shadow:var(--shadow-sm);">
            ${renderWordCardVisual(w)}
          </div>
          <div style="font-size:26px;font-weight:900;">${w.en}</div>
          ${w.phonetic ? `<div class="muted">${w.phonetic}</div>` : ''}
          <button id="fc-say" class="btn btn-outline btn-sm" style="margin-top:8px;">🔊 Послушать</button>
          ${flipped ? `
            <div style="margin-top:12px;padding-top:10px;border-top:1.5px dashed var(--border);">
              <div style="font-size:21px;font-weight:900;color:var(--accent-dark);">${w.ru}</div>
              ${w.example ? `<div class="muted" style="margin-top:4px;font-style:italic;">«${w.example}»</div>` : ''}
            </div>
          ` : `<div class="muted" style="margin-top:12px;">Нажми на карточку, чтобы увидеть перевод</div>`}
        </div>
        <div style="display:flex;justify-content:space-between;gap:8px;margin-top:12px;">
          <button id="fc-prev" class="btn btn-outline" style="flex:1;" ${i === 0 ? 'disabled' : ''}>← Назад</button>
          <button id="fc-next" class="btn btn-primary" style="flex:1;">${i < list.length - 1 ? 'Дальше →' : 'Готово ✓'}</button>
        </div>
      </div>
    `;

    $modal.querySelector('#fc-close').addEventListener('click', () => $modal.classList.add('hidden'));
    $modal.querySelector('#fc-say').addEventListener('click', (e) => { e.stopPropagation(); speakWord(w, 0.95, true); });
    $modal.querySelector('#fc-card').addEventListener('click', () => { sfx.click(); flipped = !flipped; draw(); });
    $modal.querySelector('#fc-prev').addEventListener('click', () => { if (i > 0) { i--; flipped = false; draw(); } });
    $modal.querySelector('#fc-next').addEventListener('click', () => {
      if (i < list.length - 1) { i++; flipped = false; draw(); }
      else $modal.classList.add('hidden');
    });
  }

  draw();
}

// ==================== GAME RUNNER OVERLAY ====================
function cleanupActiveGame() {
  while (activeGameCleanups.length) {
    try { activeGameCleanups.pop()(); } catch (_) {}
  }
}

function launchGame(gameId) {
  const runner = GAME_RUNNERS[gameId];
  const meta = GAMES_CATALOG.find((g) => g.id === gameId);
  if (!runner || !meta) return;

  cleanupActiveGame();
  sfx.click();

  const practiceWords = selectPracticeWords(allWords, state.wordProgress, 12);
  let liveScore = 0;

  document.getElementById('game-header-title').textContent = `${meta.icon} ${meta.title}`;
  document.getElementById('game-header-sub').textContent = 'Поехали!';
  document.getElementById('game-live-coins-val').textContent = '0';
  $overlay.classList.remove('hidden');

  const ctx = {
    stage: $gameStage,
    words: practiceWords,
    allWords,
    state,
    setSub(text) {
      document.getElementById('game-header-sub').textContent = text;
    },
    addCoins(n) {
      liveScore += n;
      document.getElementById('game-live-coins-val').textContent = `${liveScore}`;
      sfx.coin();
    },
    record(wordId, isCorrect, quality = null) {
      recordWordOutcome(state, wordId, isCorrect, quality);
    },
    onCleanup(fn) {
      activeGameCleanups.push(fn);
    },
    finish({ coins, summary = 'Отлично сыграно!', mistakes = [], bestMetric = null, lowerIsBetter = false, rewardImage = null }) {
      cleanupActiveGame();
      const score = typeof coins === 'number' ? coins : liveScore;
      finishGameSession(state, { gameId, score, bestMetric, lowerIsBetter });
      updateHUD();
      sfx.win();

      const uniqueMistakes = [];
      const seen = new Set();
      for (const m of mistakes) {
        if (m && !seen.has(m.id)) { seen.add(m.id); uniqueMistakes.push(m); }
      }

      $gameStage.innerHTML = `
        <div class="victory-box">
          ${rewardImage ? `<div class="reveal-frame" style="width:200px;height:230px;margin-bottom:10px;"><img class="reveal-photo" src="${rewardImage}" alt="Открытая картинка" /></div>` : `<div class="victory-emoji">🎉</div>`}
          <h2 style="margin:0 0 6px;font-weight:900;">Отличная игра!</h2>
          <div class="muted" style="font-size:14px;">${summary}</div>
          <div class="victory-coins">⭐ ${score} очков</div>

          ${uniqueMistakes.length ? `
            <div class="card" style="text-align:left;margin-top:12px;">
              <div style="font-weight:900;font-size:13.5px;margin-bottom:6px;">Повторим слова, где были промахи (ушли в приоритет):</div>
              ${uniqueMistakes.map((w) => `
                <div style="display:flex;justify-content:space-between;align-items:center;padding:5px 0;border-bottom:1px solid var(--border);">
                  <span><strong>${w.en}</strong> — ${w.ru}</span>
                  <button class="icon-btn" data-vsay="${w.id}">🔊</button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:14px;">
            <button id="vc-again" class="btn btn-primary">🔄 Ещё раз</button>
            <button id="vc-catalog" class="btn btn-lav">🎮 Все игры</button>
          </div>
        </div>
      `;

      $gameStage.querySelectorAll('[data-vsay]').forEach((b) => {
        b.addEventListener('click', () => {
          const w = allWords.find((x) => x.id === b.dataset.vsay);
          if (w) speakWord(w, 0.95, true);
        });
      });
      $gameStage.querySelector('#vc-again').addEventListener('click', () => launchGame(gameId));
      $gameStage.querySelector('#vc-catalog').addEventListener('click', () => { closeGameOverlay(); switchTab('games'); });
    }
  };

  runner(ctx);
}

function closeGameOverlay() {
  cleanupActiveGame();
  $overlay.classList.add('hidden');
  $gameStage.innerHTML = '';
  saveState(state);
  updateHUD();
}

// ==================== NAVIGATION & INIT ====================
function switchTab(tab) {
  currentTab = tab;
  document.querySelectorAll('.nav-item').forEach((el) => {
    el.classList.toggle('active', el.dataset.tab === tab);
  });
  render();
}

function render() {
  updateHUD();
  if (currentTab === 'words') renderWordsTab();
  else renderGamesTab();
}

async function init() {
  setMuted(state.muted);
  applyTheme();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }

  try {
    const res = await fetch('./words.json', { cache: 'no-store' });
    vocabData = await res.json();
    allWords = [];
    for (const wk of (vocabData.weeks || [])) {
      for (const w of (wk.words || [])) {
        allWords.push({ ...w, week: wk.week });
      }
    }
  } catch (err) {
    $main.innerHTML = `<div class="card"><h3>Не удалось загрузить words.json</h3><p class="muted">Открой приложение через локальный сервер или GitHub Pages.</p></div>`;
    return;
  }

  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => { sfx.click(); switchTab(btn.dataset.tab); });
  });

  document.getElementById('hud-theme-btn').addEventListener('click', () => { sfx.click(); openThemeModal(); });
  document.getElementById('hud-sound-btn').addEventListener('click', () => {
    state.muted = !state.muted;
    setMuted(state.muted);
    saveState(state);
    updateHUD();
    toast(state.muted ? 'Звук выключен 🔇' : 'Звук включён 🔊');
  });

  document.getElementById('game-close-btn').addEventListener('click', () => {
    closeGameOverlay();
    render();
  });

  render();
}

init();
