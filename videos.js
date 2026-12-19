// Interactive Cartoon Cinema with synced clickable English subtitles, auto-pause translation, and 1-tap WordGames dictionary saving

import { sfx, speakWord, speakSentence } from './audio.js';

const SHOW_FILTERS = [
  { id: 'all', label: 'Все' },
  { id: 'fixies', label: '🔧 Фиксики' },
  { id: 'kikoriki', label: '🔵 Смешарики' },
  { id: 'barkers', label: '🐶 Барбоскины' },
  { id: 'bluey', label: '🐾 Bluey' },
  { id: 'bears', label: '🐻 Медведи' }
];

let videosCatalog = [];
let videosLoaded = false;
let activeShowFilter = 'all';
let ytApiPromise = null;

// Active player session state
let activePlayer = null;
let syncInterval = null;
let currentVideo = null;
let currentCues = [];
let currentCueIdx = -1;
let currentSpeed = 1;
let wasPlayingBeforePopup = false;
let lineTranslationCache = new Map();
let wordLookupCache = new Map();
let activeWordState = null; // { word, rawToken, sentence, loading, draft, ru, error, saved }
let showTranscript = true;
let showLineTranslation = false;
let isPseudoFullscreen = false;
let fsChangeHandler = null;

function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

function cleanWordToken(tok) {
  return String(tok || '')
    .replace(/^[^a-zA-Z']+/, '')
    .replace(/[^a-zA-Z']+$/, '')
    .replace(/^'+|'+$/g, '');
}

// Split subtitle line into clickable word chunks & non-word separators
function tokenizeLine(text, knownWordSet) {
  const parts = String(text || '').split(/([A-Za-z]+(?:['’][A-Za-z]+)*)/g);
  return parts
    .map((part) => {
      if (!part) return '';
      if (/^[A-Za-z]+(?:['’][A-Za-z]+)*$/.test(part)) {
        const norm = part.replace(/’/g, "'").toLowerCase();
        const isKnown = knownWordSet.has(norm);
        return `<button type="button" class="sub-word ${isKnown ? 'sub-word-known' : ''}" data-sub-word="${esc(part.replace(/’/g, "'"))}">${esc(part)}</button>`;
      }
      return `<span class="sub-punct">${esc(part)}</span>`;
    })
    .join('');
}

function findCueIndex(cues, timeSec) {
  if (!cues || !cues.length) return -1;
  let lo = 0;
  let hi = cues.length - 1;
  let candidate = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (cues[mid].s <= timeSec) {
      candidate = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  if (candidate < 0) return -1;
  const c = cues[candidate];
  // Keep showing the cue slightly past its end (up to 1.2s) if next hasn't started yet
  if (timeSec <= c.e + 1.2) return candidate;
  return -1;
}

function loadYouTubeApi() {
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;
  ytApiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prev === 'function') {
        try { prev(); } catch (_) {}
      }
      resolve(window.YT);
    };
    const existing = document.querySelector('script[src*="youtube.com/iframe_api"]');
    if (!existing) {
      const s = document.createElement('script');
      s.src = 'https://www.youtube.com/iframe_api';
      s.async = true;
      s.onerror = () => reject(new Error('YouTube API failed to load'));
      document.head.appendChild(s);
    }
    setTimeout(() => {
      if (window.YT && window.YT.Player) resolve(window.YT);
    }, 5000);
  });
  return ytApiPromise;
}

export async function loadVideosCatalog() {
  if (videosLoaded && videosCatalog.length) return videosCatalog;
  try {
    const res = await fetch('./videos.json', { cache: 'no-store' });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const data = await res.json();
    videosCatalog = Array.isArray(data.videos) ? data.videos : [];
    videosLoaded = true;
  } catch (_) {
    videosCatalog = [];
  }
  return videosCatalog;
}

export function getVideosCount() {
  return videosCatalog.length;
}

export function renderVideosTab($main, deps) {
  const { state, allWords, saveState, toast } = deps;
  const watchedSet = new Set(Array.isArray(state.watchedVideos) ? state.watchedVideos : []);

  if (!videosLoaded) {
    $main.innerHTML = `
      <div class="card" style="text-align:center;padding:24px;">
        <div style="font-size:28px;margin-bottom:6px;">🎬</div>
        <div style="font-weight:900;">Загружаем мультики...</div>
      </div>
    `;
    loadVideosCatalog().then(() => renderVideosTab($main, deps));
    return;
  }

  const list = activeShowFilter === 'all'
    ? videosCatalog
    : videosCatalog.filter((v) => v.show === activeShowFilter);

  const watchedCount = videosCatalog.filter((v) => watchedSet.has(v.id)).length;
  const countByShow = (id) => (id === 'all' ? videosCatalog.length : videosCatalog.filter((v) => v.show === id).length);

  $main.innerHTML = `
    <div class="hero-banner">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
        <div>
          <div style="font-weight:900;font-size:17px;">🎬 Мультики с субтитрами</div>
          <div class="muted" style="margin-top:2px;">Нажми на любое слово в субтитрах → видео встанет на паузу, покажет перевод и даст добавить слово в словарь!</div>
        </div>
        <span class="mastery-badge m-good" style="flex:0 0 auto;">✓ ${watchedCount}/${videosCatalog.length}</span>
      </div>
    </div>

    <div class="filter-row">
      ${SHOW_FILTERS.map((f) => {
        const cnt = countByShow(f.id);
        if (f.id !== 'all' && cnt === 0) return '';
        return `<button class="filter-pill ${activeShowFilter === f.id ? 'active' : ''}" data-vf="${f.id}">${f.label} (${cnt})</button>`;
      }).join('')}
    </div>

    <div class="videos-grid">
      ${list.map((v) => {
        const isWatched = watchedSet.has(v.id);
        return `
          <div class="video-card ${isWatched ? 'is-watched' : ''}" role="button" tabindex="0" data-open-video="${esc(v.id)}">
            <div class="video-thumb-wrap">
              <img class="video-thumb" src="${esc(v.thumb)}" alt="${esc(v.title)}" loading="lazy" />
              <span class="video-dur-badge">${esc(v.duration)}</span>
              <span class="video-level-badge">${esc(v.level)}</span>
              ${isWatched ? `<span class="video-watched-badge">✓ Просмотрено</span>` : ''}
              <div class="video-play-circle">▶</div>
            </div>
            <div class="video-card-body">
              <div class="video-show-row">
                <span class="video-show-pill">${esc(v.showEmoji)} ${esc(v.showName)}</span>
                <span class="video-cc-pill" title="${v.captionKind === 'manual' ? 'Ручные английские субтитры' : 'Английские субтитры'}">${v.captionKind === 'manual' ? 'CC ✓' : 'CC'}</span>
              </div>
              <div class="video-card-title">${esc(v.title)}</div>
              <div class="video-card-sub">${esc(v.titleRu)}</div>
            </div>
          </div>
        `;
      }).join('')}
    </div>

    <div class="card" style="margin-top:12px;padding:11px 13px;background:var(--surface-soft);">
      <div style="font-weight:900;font-size:13px;">💡 Лайфхак для просмотра</div>
      <div class="muted" style="font-size:12px;margin-top:3px;">
        Если говорят быстро — включи скорость <b>0.85x</b> прямо под видео. Не переводи вообще каждое слово: тыкай только на те, что мешают понять смысл, и жми <b>＋ В словарь</b>!
      </div>
    </div>
  `;

  $main.querySelectorAll('[data-vf]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      activeShowFilter = btn.dataset.vf;
      renderVideosTab($main, deps);
    });
  });

  $main.querySelectorAll('[data-open-video]').forEach((card) => {
    const open = () => {
      const vid = videosCatalog.find((x) => x.id === card.dataset.openVideo);
      if (vid) openVideoPlayer(vid, deps);
    };
    card.addEventListener('click', open);
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
    });
  });
}

function getKnownWordSet(allWords) {
  const s = new Set();
  for (const w of (allWords || [])) {
    if (w && w.en) s.add(w.en.trim().toLowerCase());
  }
  return s;
}

function cleanupPlayer() {
  if (fsChangeHandler) {
    document.removeEventListener('fullscreenchange', fsChangeHandler);
    document.removeEventListener('webkitfullscreenchange', fsChangeHandler);
    fsChangeHandler = null;
  }
  if (document.fullscreenElement) {
    try { document.exitFullscreen(); } catch (_) {}
  }
  if (screen.orientation && typeof screen.orientation.unlock === 'function') {
    try { screen.orientation.unlock(); } catch (_) {}
  }
  isPseudoFullscreen = false;
  if (syncInterval) {
    clearInterval(syncInterval);
    syncInterval = null;
  }
  if (activePlayer) {
    try { activePlayer.destroy(); } catch (_) {}
    activePlayer = null;
  }
  currentVideo = null;
  currentCues = [];
  currentCueIdx = -1;
  activeWordState = null;
  showLineTranslation = false;
  wasPlayingBeforePopup = false;
}

export function closeVideoPlayer() {
  cleanupPlayer();
  const overlay = document.getElementById('video-overlay');
  if (overlay) {
    overlay.classList.add('hidden');
    overlay.innerHTML = '';
  }
}

async function openVideoPlayer(video, deps) {
  cleanupPlayer();
  sfx.click();
  currentVideo = video;
  currentSpeed = 1;
  currentCueIdx = -1;
  showTranscript = true;
  showLineTranslation = false;
  activeWordState = null;

  let overlay = document.getElementById('video-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'video-overlay';
    overlay.className = 'video-overlay hidden';
    document.getElementById('app').appendChild(overlay);
  }

  const isWatched = () => Array.isArray(deps.state.watchedVideos) && deps.state.watchedVideos.includes(video.id);

  overlay.classList.remove('hidden');
  overlay.innerHTML = `
    <div class="video-header">
      <button id="vp-close" class="icon-btn" aria-label="Назад">←</button>
      <div class="game-title-wrap">
        <div class="game-header-title">${esc(video.showEmoji)} ${esc(video.title)}</div>
        <div class="game-header-sub">${esc(video.showName)} · ${esc(video.titleRu)} · ${esc(video.level)}</div>
      </div>
      <button id="vp-watched" class="vp-watched-btn ${isWatched() ? 'done' : ''}" title="Отметить просмотренным">
        ${isWatched() ? '✓ Просмотрено' : '○ Не смотрела'}
      </button>
    </div>

    <div class="vp-scroll">
      <!-- Stage Root: goes FULLSCREEN as a single unit (video + clickable overlay subtitles + word popup!) -->
      <div class="vp-stage-root" id="vp-stage-root">
        <div class="vp-video-box" id="vp-video-box">
          <div id="vp-yt-mount" class="vp-yt-mount"></div>

          <!-- Top-right floating buttons over video (Fullscreen + mini tools visible in fullscreen) -->
          <div class="vp-fs-hud">
            <button type="button" class="vp-hud-chip vp-fs-only" id="vp-fs-repeat" title="Повторить фразу">🔁</button>
            <button type="button" class="vp-hud-chip vp-fs-only" id="vp-fs-tr" title="Перевести фразу">🇷🇺</button>
            <button type="button" class="vp-hud-chip vp-fs-only" id="vp-fs-speed" title="Скорость">1x</button>
            <button type="button" class="vp-hud-chip vp-hud-fs-btn" id="vp-fs-btn" title="Полный экран с субтитрами">⛶</button>
          </div>

          <!-- Clickable English Subtitles DIRECTLY OVER THE VIDEO -->
          <div class="vp-overlay-subs" id="vp-overlay-subs">
            <div class="vp-sub-pill hidden" id="vp-sub-pill">
              <div class="vp-sub-line" id="vp-sub-line"></div>
              <div class="vp-sub-ru hidden" id="vp-sub-ru"></div>
            </div>
          </div>
        </div>

        <!-- Word Translation & Add-to-WordGames Popup Card (floats over video in fullscreen, sits neatly below in portrait) -->
        <div class="vp-word-card hidden" id="vp-word-card"></div>
      </div>

      <!-- Playback & Subtitle Controls -->
      <div class="vp-controls-bar">
        <div class="vp-ctrl-group">
          <button type="button" class="vp-ctrl-btn" id="vp-prev-cue" title="Предыдущая фраза">⏮</button>
          <button type="button" class="vp-ctrl-btn" id="vp-repeat-cue" title="Повторить фразу">🔁</button>
          <button type="button" class="vp-ctrl-btn vp-ctrl-play" id="vp-play-pause" title="Пауза / Плей">⏯</button>
          <button type="button" class="vp-ctrl-btn" id="vp-next-cue" title="Следующая фраза">⏭</button>
        </div>
        <div class="vp-ctrl-group">
          <button type="button" class="vp-speed-btn" data-spd="0.75">0.75x</button>
          <button type="button" class="vp-speed-btn" data-spd="0.85">0.85x</button>
          <button type="button" class="vp-speed-btn active" data-spd="1">1x</button>
        </div>
      </div>

      <div class="vp-actions-row">
        <button type="button" class="btn btn-primary btn-sm" id="vp-fs-wide" style="flex:1;">⛶ На весь экран</button>
        <button type="button" class="btn btn-soft btn-sm" id="vp-tr-line" style="flex:1;">🇷🇺 Перевести фразу</button>
        <button type="button" class="btn btn-outline btn-sm" id="vp-toggle-script">📜 Текст</button>
      </div>

      <!-- Full Interactive Clickable Transcript -->
      <div class="vp-transcript-wrap" id="vp-transcript-wrap">
        <div class="vp-transcript-head">
          <span>📜 Субтитры серии (<span id="vp-cue-count">...</span>)</span>
          <span class="muted" style="font-size:11px;">Нажми слово прямо на видео или здесь → пауза + перевод</span>
        </div>
        <div class="vp-transcript-list" id="vp-transcript-list">
          <div class="muted" style="padding:14px;text-align:center;">Загружаем субтитры...</div>
        </div>
      </div>
    </div>
  `;

  const $stageRoot = overlay.querySelector('#vp-stage-root');
  const $subPill = overlay.querySelector('#vp-sub-pill');
  const $subLine = overlay.querySelector('#vp-sub-line');
  const $subRu = overlay.querySelector('#vp-sub-ru');
  const $wordCard = overlay.querySelector('#vp-word-card');
  const $transcriptWrap = overlay.querySelector('#vp-transcript-wrap');
  const $transcriptList = overlay.querySelector('#vp-transcript-list');
  const $cueCount = overlay.querySelector('#vp-cue-count');
  const $trLineBtn = overlay.querySelector('#vp-tr-line');
  const $fsBtn = overlay.querySelector('#vp-fs-btn');
  const $fsWideBtn = overlay.querySelector('#vp-fs-wide');
  const $fsSpeedBtn = overlay.querySelector('#vp-fs-speed');

  function isInFullscreen() {
    return isPseudoFullscreen || document.fullscreenElement === $stageRoot || document.webkitFullscreenElement === $stageRoot;
  }

  function syncFsButtons() {
    const active = isInFullscreen();
    $stageRoot.classList.toggle('is-fs-active', active);
    $fsBtn.textContent = active ? '✕' : '⛶';
    $fsBtn.title = active ? 'Выйти из полного экрана' : 'Полный экран с субтитрами';
    $fsWideBtn.textContent = active ? '✕ Свернуть экран' : '⛶ На весь экран';
  }

  async function toggleFullscreen() {
    sfx.click();
    if (isInFullscreen()) {
      isPseudoFullscreen = false;
      $stageRoot.classList.remove('is-pseudo-fs');
      if (document.fullscreenElement || document.webkitFullscreenElement) {
        try {
          if (document.exitFullscreen) await document.exitFullscreen();
          else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        } catch (_) {}
      }
      if (screen.orientation && typeof screen.orientation.unlock === 'function') {
        try { screen.orientation.unlock(); } catch (_) {}
      }
      syncFsButtons();
      return;
    }

    // Try native Fullscreen API on the whole stageRoot (keeps clickable subtitles + popup on top!)
    const req = $stageRoot.requestFullscreen || $stageRoot.webkitRequestFullscreen;
    if (typeof req === 'function') {
      try {
        await req.call($stageRoot);
        if (screen.orientation && typeof screen.orientation.lock === 'function') {
          screen.orientation.lock('landscape').catch(() => {});
        }
        syncFsButtons();
        return;
      } catch (_) {
        // Fall through to CSS pseudo-fullscreen (iPhone Safari!)
      }
    }
    isPseudoFullscreen = true;
    $stageRoot.classList.add('is-pseudo-fs');
    syncFsButtons();
  }

  fsChangeHandler = () => {
    if (!document.fullscreenElement && !document.webkitFullscreenElement) {
      isPseudoFullscreen = false;
      $stageRoot.classList.remove('is-pseudo-fs');
    }
    syncFsButtons();
  };
  document.addEventListener('fullscreenchange', fsChangeHandler);
  document.addEventListener('webkitfullscreenchange', fsChangeHandler);

  $fsBtn.addEventListener('click', toggleFullscreen);
  $fsWideBtn.addEventListener('click', toggleFullscreen);

  overlay.querySelector('#vp-close').addEventListener('click', () => {
    sfx.click();
    closeVideoPlayer();
    deps.onClose?.();
  });

  const $watchedBtn = overlay.querySelector('#vp-watched');
  $watchedBtn.addEventListener('click', () => {
    sfx.click();
    if (!Array.isArray(deps.state.watchedVideos)) deps.state.watchedVideos = [];
    const idx = deps.state.watchedVideos.indexOf(video.id);
    if (idx >= 0) {
      deps.state.watchedVideos.splice(idx, 1);
      $watchedBtn.classList.remove('done');
      $watchedBtn.textContent = '○ Не смотрела';
      deps.toast('Отметка снята');
    } else {
      deps.state.watchedVideos.push(video.id);
      $watchedBtn.classList.add('done');
      $watchedBtn.textContent = '✓ Просмотрено';
      sfx.win();
      deps.touchStreak?.();
      deps.toast('Серия отмечена просмотренной! 🎉');
    }
    deps.saveState(deps.state);
  });

  function pauseVideoForWord() {
    if (!activePlayer || typeof activePlayer.getPlayerState !== 'function') return;
    try {
      const st = activePlayer.getPlayerState();
      // 1 = PLAYING, 3 = BUFFERING
      if (st === 1 || st === 3) {
        wasPlayingBeforePopup = true;
        activePlayer.pauseVideo();
      }
    } catch (_) {}
  }

  function resumeVideoIfPausedByPopup() {
    if (wasPlayingBeforePopup && activePlayer && typeof activePlayer.playVideo === 'function') {
      try { activePlayer.playVideo(); } catch (_) {}
    }
    wasPlayingBeforePopup = false;
  }

  function renderCurrentCue(idx, force = false) {
    if (!force && idx === currentCueIdx) return;
    currentCueIdx = idx;
    const known = getKnownWordSet(deps.getAllWords());

    if (idx >= 0 && currentCues[idx]) {
      const cue = currentCues[idx];
      $subPill.classList.remove('hidden');
      $subLine.innerHTML = tokenizeLine(cue.t, known);
      showLineTranslation = false;
      $subRu.classList.add('hidden');
      $subRu.textContent = '';
      $trLineBtn.textContent = '🇷🇺 Перевести фразу';
    } else {
      $subLine.innerHTML = '';
      $subPill.classList.add('hidden');
      $subRu.classList.add('hidden');
    }

    // Highlight active row in transcript and keep it gently visible
    $transcriptList.querySelectorAll('.vp-tr-row.active').forEach((el) => el.classList.remove('active'));
    if (idx >= 0) {
      const row = $transcriptList.querySelector(`.vp-tr-row[data-cue-idx="${idx}"]`);
      if (row) {
        row.classList.add('active');
        // Smooth scroll inside transcript container only (doesn't jump main page!)
        const top = row.offsetTop - $transcriptList.offsetTop;
        const target = top - $transcriptList.clientHeight / 3;
        if (Math.abs($transcriptList.scrollTop - target) > 40) {
          $transcriptList.scrollTo({ top: Math.max(0, target), behavior: 'smooth' });
        }
      }
    }
  }

  function renderTranscriptList() {
    const known = getKnownWordSet(deps.getAllWords());
    $cueCount.textContent = `${currentCues.length} фраз`;
    if (!currentCues.length) {
      $transcriptList.innerHTML = `<div class="muted" style="padding:14px;text-align:center;">Субтитры не найдены</div>`;
      return;
    }
    $transcriptList.innerHTML = currentCues
      .map((c, idx) => `
        <div class="vp-tr-row ${idx === currentCueIdx ? 'active' : ''}" data-cue-idx="${idx}">
          <button type="button" class="vp-tr-time" data-seek-idx="${idx}" title="Перемотать сюда">${formatTime(c.s)}</button>
          <div class="vp-tr-text">${tokenizeLine(c.t, known)}</div>
        </div>
      `)
      .join('');
  }

  function renderWordCard() {
    if (!activeWordState) {
      $wordCard.classList.add('hidden');
      $wordCard.innerHTML = '';
      return;
    }
    const ws = activeWordState;
    const known = getKnownWordSet(deps.getAllWords());
    const alreadyInDict = ws.saved || known.has(ws.word.toLowerCase());
    const draft = ws.draft;
    const imgUrl = draft?.image || null;

    $wordCard.classList.remove('hidden');
    $wordCard.innerHTML = `
      <div class="vp-wc-top">
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0;">
          <span class="vp-wc-en">${esc(ws.word)}</span>
          ${draft?.phonetic ? `<span class="muted" style="font-size:12.5px;">${esc(draft.phonetic)}</span>` : ''}
          <button type="button" class="icon-btn" id="vp-wc-say" title="Озвучить слово">🔊</button>
        </div>
        <button type="button" class="icon-btn" id="vp-wc-close" title="Закрыть и продолжить видео">✕</button>
      </div>

      ${ws.loading ? `
        <div class="vp-wc-loading">⏳ Ищем перевод и карточку...</div>
      ` : `
        <div class="vp-wc-mid">
          ${imgUrl ? `<img class="vp-wc-img" src="${esc(imgUrl)}" alt="" />` : `<div class="vp-wc-emoji">${esc(draft?.emoji || '✨')}</div>`}
          <div style="flex:1;min-width:0;">
            <label style="font-size:11px;font-weight:800;color:var(--text-muted);display:block;margin-bottom:3px;">Перевод на русский (можно поправить):</label>
            <input id="vp-wc-ru" type="text" class="text-input" value="${esc(ws.ru || '')}" placeholder="Впиши перевод..." style="padding:7px 10px;font-size:14px;font-weight:800;" />
            ${ws.sentence ? `<div class="vp-wc-ctx">«${esc(ws.sentence)}»</div>` : ''}
          </div>
        </div>

        <div class="vp-wc-actions">
          ${alreadyInDict ? `
            <button type="button" class="btn btn-soft btn-sm" disabled style="flex:1;">✓ Уже в твоём словаре</button>
          ` : `
            <button type="button" class="btn btn-mint btn-sm" id="vp-wc-add" style="flex:1;">＋ В словарь WordGames</button>
          `}
          <button type="button" class="btn btn-primary btn-sm" id="vp-wc-resume">▶ Дальше</button>
        </div>
      `}
    `;

    $wordCard.querySelector('#vp-wc-say')?.addEventListener('click', () => {
      speakWord(draft || ws.word, 0.92, true);
    });

    const closeAndResume = () => {
      sfx.click();
      activeWordState = null;
      renderWordCard();
      resumeVideoIfPausedByPopup();
    };

    $wordCard.querySelector('#vp-wc-close')?.addEventListener('click', closeAndResume);
    $wordCard.querySelector('#vp-wc-resume')?.addEventListener('click', closeAndResume);

    const ruInput = $wordCard.querySelector('#vp-wc-ru');
    ruInput?.addEventListener('input', () => {
      if (activeWordState) activeWordState.ru = ruInput.value;
    });

    $wordCard.querySelector('#vp-wc-add')?.addEventListener('click', () => {
      const ruVal = (ruInput?.value || ws.ru || '').trim();
      if (!ruVal) {
        deps.toast('Впиши перевод на русский ✍️');
        ruInput?.focus();
        return;
      }
      const added = deps.addWordFromVideo({
        en: ws.word,
        ru: ruVal,
        phonetic: draft?.phonetic || '',
        example: ws.sentence || draft?.example || '',
        audio: draft?.audio || null,
        image: draft?.image || null,
        emoji: draft?.emoji || '🎬',
        sourceVideo: `${video.showName}: ${video.title}`
      });
      if (added) {
        ws.saved = true;
        renderWordCard();
        renderCurrentCue(currentCueIdx, true);
        renderTranscriptList();
      }
    });
  }

  async function handleWordTap(rawWord, sentenceText) {
    const clean = cleanWordToken(rawWord);
    if (!clean) return;
    sfx.click();
    pauseVideoForWord();

    const key = clean.toLowerCase();
    const existing = deps.getAllWords().find((w) => w.en && w.en.toLowerCase() === key);

    if (existing) {
      activeWordState = {
        word: existing.en,
        sentence: sentenceText || existing.example || '',
        loading: false,
        draft: existing,
        ru: existing.ru,
        saved: true
      };
      renderWordCard();
      speakWord(existing, 0.92, true);
      return;
    }

    if (wordLookupCache.has(key)) {
      const cached = wordLookupCache.get(key);
      activeWordState = {
        word: clean.toLowerCase(),
        sentence: sentenceText || cached.example || '',
        loading: false,
        draft: cached,
        ru: cached.ru || '',
        saved: false
      };
      renderWordCard();
      speakWord(cached, 0.92, true);
      return;
    }

    activeWordState = {
      word: clean.toLowerCase(),
      sentence: sentenceText || '',
      loading: true,
      draft: null,
      ru: '',
      saved: false
    };
    renderWordCard();
    speakWord(clean.toLowerCase(), 0.92, true);

    try {
      const draft = await deps.lookupEnglishWord(clean.toLowerCase());
      wordLookupCache.set(key, draft);
      if (activeWordState && activeWordState.word.toLowerCase() === key) {
        activeWordState.loading = false;
        activeWordState.draft = draft;
        activeWordState.ru = draft.ru || '';
        renderWordCard();
      }
    } catch (_) {
      if (activeWordState && activeWordState.word.toLowerCase() === key) {
        activeWordState.loading = false;
        activeWordState.draft = { en: clean.toLowerCase(), ru: '', emoji: '🎬' };
        activeWordState.ru = '';
        renderWordCard();
      }
    }
  }

  // Click delegation on main live subtitle stage
  $subLine.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-sub-word]');
    if (!btn) return;
    const cue = currentCues[currentCueIdx];
    handleWordTap(btn.dataset.subWord, cue?.t || '');
  });

  // Click delegation on full transcript (timestamp = seek, word = pause & translate)
  $transcriptList.addEventListener('click', (e) => {
    const wordBtn = e.target.closest('[data-sub-word]');
    if (wordBtn) {
      const row = wordBtn.closest('[data-cue-idx]');
      const idx = row ? Number(row.dataset.cueIdx) : -1;
      const cue = idx >= 0 ? currentCues[idx] : null;
      handleWordTap(wordBtn.dataset.subWord, cue?.t || '');
      return;
    }
    const seekBtn = e.target.closest('[data-seek-idx]');
    if (seekBtn) {
      const idx = Number(seekBtn.dataset.seekIdx);
      const cue = currentCues[idx];
      if (cue && activePlayer && typeof activePlayer.seekTo === 'function') {
        sfx.click();
        activeWordState = null;
        renderWordCard();
        activePlayer.seekTo(cue.s, true);
        activePlayer.playVideo();
        renderCurrentCue(idx, true);
      }
    }
  });

  // Playback controls
  overlay.querySelector('#vp-play-pause').addEventListener('click', () => {
    if (!activePlayer || typeof activePlayer.getPlayerState !== 'function') return;
    sfx.click();
    const st = activePlayer.getPlayerState();
    if (st === 1) activePlayer.pauseVideo();
    else activePlayer.playVideo();
  });

  const repeatCurrentCue = () => {
    if (!activePlayer || !currentCues.length) return;
    sfx.click();
    const idx = currentCueIdx >= 0 ? currentCueIdx : 0;
    activePlayer.seekTo(currentCues[idx].s, true);
    activePlayer.playVideo();
  };

  overlay.querySelector('#vp-repeat-cue').addEventListener('click', repeatCurrentCue);
  overlay.querySelector('#vp-fs-repeat').addEventListener('click', repeatCurrentCue);

  overlay.querySelector('#vp-prev-cue').addEventListener('click', () => {
    if (!activePlayer || !currentCues.length) return;
    sfx.click();
    const idx = Math.max(0, (currentCueIdx >= 0 ? currentCueIdx : 0) - 1);
    activePlayer.seekTo(currentCues[idx].s, true);
    activePlayer.playVideo();
    renderCurrentCue(idx, true);
  });

  overlay.querySelector('#vp-next-cue').addEventListener('click', () => {
    if (!activePlayer || !currentCues.length) return;
    sfx.click();
    const idx = Math.min(currentCues.length - 1, Math.max(0, currentCueIdx + 1));
    activePlayer.seekTo(currentCues[idx].s, true);
    activePlayer.playVideo();
    renderCurrentCue(idx, true);
  });

  function applySpeed(spd) {
    currentSpeed = spd;
    overlay.querySelectorAll('[data-spd]').forEach((b) => b.classList.toggle('active', Number(b.dataset.spd) === spd));
    $fsSpeedBtn.textContent = `${spd}x`;
    if (activePlayer && typeof activePlayer.setPlaybackRate === 'function') {
      try { activePlayer.setPlaybackRate(currentSpeed); } catch (_) {}
    }
    deps.toast(`Скорость: ${currentSpeed}x`);
  }

  overlay.querySelectorAll('[data-spd]').forEach((btn) => {
    btn.addEventListener('click', () => {
      sfx.click();
      applySpeed(Number(btn.dataset.spd));
    });
  });

  $fsSpeedBtn.addEventListener('click', () => {
    sfx.click();
    const order = [1, 0.85, 0.75];
    const next = order[(order.indexOf(currentSpeed) + 1) % order.length];
    applySpeed(next);
  });

  async function toggleLineTranslation() {
    const cue = currentCues[currentCueIdx];
    if (!cue) {
      deps.toast('Сначала запусти видео, чтобы появилась фраза');
      return;
    }
    sfx.click();
    if (showLineTranslation) {
      showLineTranslation = false;
      $subRu.classList.add('hidden');
      $trLineBtn.textContent = '🇷🇺 Перевести фразу';
      return;
    }
    showLineTranslation = true;
    $trLineBtn.textContent = '🙈 Скрыть перевод';
    $subRu.classList.remove('hidden');
    if (lineTranslationCache.has(cue.t)) {
      $subRu.textContent = lineTranslationCache.get(cue.t);
      return;
    }
    $subRu.textContent = '⏳ Переводим...';
    const ru = await deps.translateText(cue.t, 'en', 'ru');
    const finalRu = ru || 'Не удалось перевести фразу';
    if (ru) lineTranslationCache.set(cue.t, ru);
    if (currentCues[currentCueIdx]?.t === cue.t && showLineTranslation) {
      $subRu.textContent = finalRu;
    }
  }

  $trLineBtn.addEventListener('click', toggleLineTranslation);
  overlay.querySelector('#vp-fs-tr').addEventListener('click', toggleLineTranslation);

  overlay.querySelector('#vp-toggle-script').addEventListener('click', () => {
    sfx.click();
    showTranscript = !showTranscript;
    $transcriptWrap.classList.toggle('hidden', !showTranscript);
  });

  // Load subtitles JSON + YouTube Player in parallel
  const subsPromise = fetch(`./subs/${encodeURIComponent(video.id)}.json`, { cache: 'no-store' })
    .then((r) => (r.ok ? r.json() : []))
    .catch(() => []);

  const [cues, YT] = await Promise.all([subsPromise, loadYouTubeApi().catch(() => null)]);

  // Guard if user closed overlay while loading
  if (!currentVideo || currentVideo.id !== video.id) return;

  currentCues = Array.isArray(cues) ? cues : [];
  renderTranscriptList();

  if (YT && YT.Player) {
    activePlayer = new YT.Player('vp-yt-mount', {
      videoId: video.id,
      playerVars: {
        playsinline: 1,
        fs: 0,
        rel: 0,
        modestbranding: 1,
        cc_load_policy: 0,
        iv_load_policy: 3,
        hl: 'en'
      },
      events: {
        onReady(ev) {
          try { ev.target.setPlaybackRate(currentSpeed); } catch (_) {}
        },
        onStateChange(ev) {
          // 0 = ENDED -> auto-mark watched!
          if (ev.data === 0 && !isWatched()) {
            if (!Array.isArray(deps.state.watchedVideos)) deps.state.watchedVideos = [];
            deps.state.watchedVideos.push(video.id);
            $watchedBtn.classList.add('done');
            $watchedBtn.textContent = '✓ Просмотрено';
            deps.touchStreak?.();
            deps.saveState(deps.state);
            sfx.win();
            deps.toast('Серия досмотрена! Отмечено ✓ 🎉');
          }
        }
      }
    });

    syncInterval = setInterval(() => {
      if (!activePlayer || typeof activePlayer.getCurrentTime !== 'function') return;
      try {
        const t = activePlayer.getCurrentTime();
        if (typeof t === 'number' && !Number.isNaN(t)) {
          const idx = findCueIndex(currentCues, t);
          renderCurrentCue(idx);
        }
      } catch (_) {}
    }, 150);
  } else {
    // Fallback iframe if YouTube JS API is blocked
    const mount = overlay.querySelector('#vp-yt-mount');
    if (mount) {
      mount.innerHTML = `<iframe src="https://www.youtube.com/embed/${esc(video.id)}?playsinline=1&fs=0&rel=0" frameborder="0" allow="autoplay; encrypted-media; picture-in-picture" style="width:100%;height:100%;"></iframe>`;
    }
  }
}
