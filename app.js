const DB_NAME = 'luxbeat-db-v6';
const DB_VERSION = 1;
let db;

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e) => {
      const db = e.target.result;

      if (!db.objectStoreNames.contains('songs')) {
        const s = db.createObjectStore('songs', { keyPath: 'id' });
        s.createIndex('title', 'title', { unique: false });
        s.createIndex('artist', 'artist', { unique: false });
        s.createIndex('addedAt', 'addedAt', { unique: false });
      }

      if (!db.objectStoreNames.contains('settings')) {
        db.createObjectStore('settings', { keyPath: 'key' });
      }

      if (!db.objectStoreNames.contains('playlists')) {
        db.createObjectStore('playlists', { keyPath: 'id' });
      }

      if (!db.objectStoreNames.contains('lyrics')) {
        db.createObjectStore('lyrics', { keyPath: 'songId' });
      }
    };

    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx(store, mode = 'readonly') {
  return db.transaction(store, mode).objectStore(store);
}

function idbGetAll(store) {
  return new Promise((resolve, reject) => {
    const req = tx(store).getAll();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function idbPut(store, value) {
  return new Promise((resolve, reject) => {
    const req = tx(store, 'readwrite').put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

function idbGet(store, key) {
  return new Promise((resolve, reject) => {
    const req = tx(store).get(key);
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

function idbClear(store) {
  return new Promise((resolve, reject) => {
    const req = tx(store, 'readwrite').clear();
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function saveSetting(key, value) {
  await idbPut('settings', { key, value });
}

async function getSetting(key, fallback = null) {
  const rec = await idbGet('settings', key);
  return rec ? rec.value : fallback;
}

const THEMES = [
  { key:'theme-midnight', name:'Midnight', bg1:'#0b1020', bg2:'#1d1d30', accent:'#ff5e87', accent2:'#8a7cff' },
  { key:'theme-rainy', name:'Rainy', bg1:'#0b1623', bg2:'#1f3244', accent:'#6fa8ff', accent2:'#8ddcff' },
  { key:'theme-nature', name:'Nature', bg1:'#0b1a0f', bg2:'#183222', accent:'#44d07a', accent2:'#a8f275' },
  { key:'theme-neon', name:'Neon', bg1:'#170b20', bg2:'#31114a', accent:'#ff4ed2', accent2:'#00e6ff' },
  { key:'theme-sunset', name:'Sunset', bg1:'#26130d', bg2:'#5a261c', accent:'#ff9558', accent2:'#ffd36b' },
  { key:'theme-royal', name:'Royal', bg1:'#160d28', bg2:'#2d1848', accent:'#b37cff', accent2:'#f1c0ff' },
  { key:'theme-crimson', name:'Crimson', bg1:'#200b11', bg2:'#431521', accent:'#ff5b74', accent2:'#ff9fb2' },
  { key:'theme-emerald', name:'Emerald', bg1:'#081710', bg2:'#143124', accent:'#26de81', accent2:'#7bed9f' },
  { key:'theme-frost', name:'Frost', bg1:'#0c1521', bg2:'#1f3e58', accent:'#8fdcff', accent2:'#e8fbff' },
  { key:'theme-candy', name:'Candy', bg1:'#220f1a', bg2:'#4d1f35', accent:'#ff67c5', accent2:'#ffbf7d' },
  { key:'theme-ocean', name:'Ocean', bg1:'#07141d', bg2:'#0f3951', accent:'#00c5ff', accent2:'#00ffd0' },
  { key:'theme-violet', name:'Violet', bg1:'#180e2b', bg2:'#3a1a5c', accent:'#b26cff', accent2:'#7a3dff' },
  { key:'theme-aurora', name:'Aurora', bg1:'#0c1628', bg2:'#244b69', accent:'#63f0ff', accent2:'#7dffb5' },
  { key:'theme-lava', name:'Lava', bg1:'#230b08', bg2:'#5b170f', accent:'#ff6b3d', accent2:'#ffb066' },
  { key:'theme-forest', name:'Forest', bg1:'#0b170c', bg2:'#21401f', accent:'#5ce07b', accent2:'#b1f47f' },
  { key:'theme-sakura', name:'Sakura', bg1:'#25111a', bg2:'#6b2950', accent:'#ff77b3', accent2:'#ffd0e4' },
  { key:'theme-graphite', name:'Graphite', bg1:'#141519', bg2:'#2f333a', accent:'#adb5bd', accent2:'#f1f3f5' },
  { key:'theme-gold', name:'Gold', bg1:'#2a1c07', bg2:'#6d5215', accent:'#ffd15c', accent2:'#fff0b3' },
  { key:'theme-mint', name:'Mint', bg1:'#0e1f1d', bg2:'#1f6657', accent:'#5cf1cb', accent2:'#c3fff2' },
  { key:'theme-cyber', name:'Cyber', bg1:'#09111f', bg2:'#163357', accent:'#3dc7ff', accent2:'#7f7cff' },
  { key:'theme-pearl', name:'Pearl', bg1:'#2f3440', bg2:'#646d86', accent:'#edf2ff', accent2:'#c6d3ff' },
  { key:'theme-plum', name:'Plum', bg1:'#201026', bg2:'#4f2259', accent:'#d679ff', accent2:'#ffb5f4' },
  { key:'theme-copper', name:'Copper', bg1:'#25150f', bg2:'#6c3d2a', accent:'#ff9a63', accent2:'#ffd1ad' },
  { key:'theme-ice', name:'Ice', bg1:'#0f202e', bg2:'#32718f', accent:'#85e6ff', accent2:'#f0fcff' },
  { key:'theme-rose', name:'Rose', bg1:'#2a1520', bg2:'#6f2d48', accent:'#ff84a8', accent2:'#ffd5e3' },
  { key:'theme-obsidian', name:'Obsidian', bg1:'#09090d', bg2:'#1b1f27', accent:'#7f8ea3', accent2:'#dfe6f0' },
  { key:'theme-lime', name:'Lime', bg1:'#1b280c', bg2:'#46691d', accent:'#b7ff54', accent2:'#f1ffd1' },
  { key:'theme-indigo', name:'Indigo', bg1:'#12172e', bg2:'#31458d', accent:'#9aa9ff', accent2:'#d8dcff' },
  { key:'theme-sky', name:'Sky', bg1:'#0c2331', bg2:'#3279a0', accent:'#6fdcff', accent2:'#d6f6ff' },
  { key:'theme-ember', name:'Ember', bg1:'#25100d', bg2:'#7b2919', accent:'#ff7b4f', accent2:'#ffc08d' },
  { key:'theme-mocha', name:'Mocha', bg1:'#241813', bg2:'#5f4335', accent:'#d4aa8a', accent2:'#f4e1d4' },
  { key:'theme-ruby', name:'Ruby', bg1:'#24080f', bg2:'#5f1125', accent:'#ff4d6d', accent2:'#ff9fb2' },
  { key:'theme-coral', name:'Coral', bg1:'#2a120f', bg2:'#7a3225', accent:'#ff8b5e', accent2:'#ffd0ad' },
  { key:'theme-lotus', name:'Lotus', bg1:'#25121d', bg2:'#5f2952', accent:'#ff85d1', accent2:'#ffd6f0' },
  { key:'theme-steel', name:'Steel', bg1:'#161b22', bg2:'#39424d', accent:'#9fb0bf', accent2:'#eef4fa' },
  { key:'theme-celestial', name:'Celestial', bg1:'#0d1329', bg2:'#253b72', accent:'#9cc8ff', accent2:'#efe9ff' },
  { key:'theme-lemon', name:'Lemon', bg1:'#27280a', bg2:'#6a7a1a', accent:'#f8ff68', accent2:'#fffbd1' },
  { key:'theme-pine', name:'Pine', bg1:'#0a1611', bg2:'#1e4534', accent:'#5ce0a0', accent2:'#d4ffe9' },
  { key:'theme-berry', name:'Berry', bg1:'#240e1d', bg2:'#5e234b', accent:'#ff78c8', accent2:'#dca6ff' },
  { key:'theme-amber', name:'Amber', bg1:'#261807', bg2:'#735018', accent:'#ffca58', accent2:'#fff1b8' },
  { key:'theme-seafoam', name:'Seafoam', bg1:'#0d1f20', bg2:'#206468', accent:'#79f2d6', accent2:'#d7fff6' },
  { key:'theme-orchid', name:'Orchid', bg1:'#1b1026', bg2:'#4c2668', accent:'#d98aff', accent2:'#ffd4ff' },
  { key:'theme-nightdrive', name:'NightDrive', bg1:'#0a1020', bg2:'#23143a', accent:'#6fd3ff', accent2:'#ff5ec4' },
  { key:'theme-carbon', name:'Carbon', bg1:'#111214', bg2:'#282b31', accent:'#b7bcc4', accent2:'#f3f5f7' },
  { key:'theme-aqua', name:'Aqua', bg1:'#081821', bg2:'#1c5167', accent:'#53dfff', accent2:'#c8fbff' },
  { key:'theme-honey', name:'Honey', bg1:'#24180a', bg2:'#6a4d18', accent:'#ffc857', accent2:'#fff0b8' },
  { key:'theme-mars', name:'Mars', bg1:'#200d0b', bg2:'#61231b', accent:'#ff7755', accent2:'#ffb59d' },
  { key:'theme-starlight', name:'Starlight', bg1:'#11162a', bg2:'#32405f', accent:'#c2d4ff', accent2:'#ffffff' },
  { key:'theme-fuchsia', name:'Fuchsia', bg1:'#220d21', bg2:'#6a2168', accent:'#ff6bf0', accent2:'#ffc4ff' },
  { key:'theme-river', name:'River', bg1:'#0d1b27', bg2:'#24506d', accent:'#73d6ff', accent2:'#d9f7ff' },
  { key:'theme-olive', name:'Olive', bg1:'#171b0f', bg2:'#485224', accent:'#b9d96a', accent2:'#f3ffd4' },
  { key:'theme-sand', name:'Sand', bg1:'#231b14', bg2:'#665241', accent:'#e6c59e', accent2:'#fff1de' },
  { key:'theme-ultraviolet', name:'UltraViolet', bg1:'#140c25', bg2:'#311a5b', accent:'#b869ff', accent2:'#8ca0ff' }
];

const state = {
  songs: [],
  filteredSongs: [],
  playlists: [],
  currentSongId: null,
  queue: [],
  currentIndex: -1,
  shuffle: false,
  repeat: 'off',
  search: '',
  currentSpeed: 1,
  reducedEffects: false,
  crossfade: false,
  eqPreset: 'flat',
  currentTheme: 'theme-midnight'
};

const audio = document.getElementById('audio');
const body = document.getElementById('body');
const filePicker = document.getElementById('filePicker');
const dropZone = document.getElementById('dropZone');
const searchInput = document.getElementById('searchInput');
const songList = document.getElementById('songList');
const favoriteList = document.getElementById('favoriteList');
const playlistList = document.getElementById('playlistList');
const playlistSongsWrap = document.getElementById('playlistSongsWrap');
const playlistSongs = document.getElementById('playlistSongs');
const playlistSongsTitle = document.getElementById('playlistSongsTitle');
const nowTitle = document.getElementById('nowTitle');
const nowArtist = document.getElementById('nowArtist');
const playBtn = document.getElementById('playBtn');
const prevBtn = document.getElementById('prevBtn');
const nextBtn = document.getElementById('nextBtn');
const miniPlay = document.getElementById('miniPlay');
const miniPrev = document.getElementById('miniPrev');
const miniNext = document.getElementById('miniNext');
const seekBar = document.getElementById('seekBar');
const volumeBar = document.getElementById('volumeBar');
const currentTimeEl = document.getElementById('currentTime');
const durationEl = document.getElementById('duration');
const favNowBtn = document.getElementById('favNowBtn');
const queueList = document.getElementById('queueList');
const playlistName = document.getElementById('playlistName');
const createPlaylistBtn = document.getElementById('createPlaylistBtn');
const playlistSelect = document.getElementById('playlistSelect');
const playlistSelectHero = document.getElementById('playlistSelectHero');
const addToPlaylistBtn = document.getElementById('addToPlaylistBtn');
const addToPlaylistHeroBtn = document.getElementById('addToPlaylistHeroBtn');
const statsBox = document.getElementById('statsBox');
const shuffleBtn = document.getElementById('shuffleBtn');
const repeatBtn = document.getElementById('repeatBtn');
const heroCoverImg = document.getElementById('heroCoverImg');
const heroCoverFallback = document.getElementById('heroCoverFallback');
const miniTitle = document.getElementById('miniTitle');
const miniArtist = document.getElementById('miniArtist');
const welcomeModal = document.getElementById('welcomeModal');
const enterAppBtn = document.getElementById('enterAppBtn');
const exportBtn = document.getElementById('exportBtn');
const backupImport = document.getElementById('backupImport');
const visualizer = document.getElementById('visualizer');
const vctx = visualizer.getContext('2d');
const installBanner = document.getElementById('installBanner');
const installBtn = document.getElementById('installBtn');
const dismissInstallBtn = document.getElementById('dismissInstallBtn');
const speedButtons = document.querySelectorAll('.speed-btn');
const eqButtons = document.querySelectorAll('.eq-btn');
const reducedEffectsToggle = document.getElementById('reducedEffectsToggle');
const crossfadeToggle = document.getElementById('crossfadeToggle');
const lyricsInput = document.getElementById('lyricsInput');
const saveLyricsBtn = document.getElementById('saveLyricsBtn');
const clearLyricsBtn = document.getElementById('clearLyricsBtn');
const lyricsPreview = document.getElementById('lyricsPreview');
const toast = document.getElementById('toast');
const heroPlayer = document.getElementById('heroPlayer');
const recentSongs = document.getElementById('recentSongs');
const mostPlayedSongs = document.getElementById('mostPlayedSongs');
const themeGallerySlider = document.getElementById('themeGallerySlider');
const themeQuickScroll = document.getElementById('themeQuickScroll');

let deferredPrompt = null;
let audioContext = null;
let analyser = null;
let sourceNode = null;
let animationId = null;
let lowShelfFilter = null;
let peakingFilter = null;
let highShelfFilter = null;

const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);

function showToast(msg) {
  toast.textContent = msg;
  toast.classList.remove('hidden');
  setTimeout(() => toast.classList.add('hidden'), 1500);
}

function ensurePlayerVisible() {
  if (window.innerWidth < 900 && heroPlayer) {
    heroPlayer.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

function formatTime(sec) {
  if (!isFinite(sec)) return '0:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60).toString().padStart(2, '0');
  return `${m}:${s}`;
}

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, m => ({
    '&':'&amp;',
    '<':'&lt;',
    '>':'&gt;',
    '"':'&quot;',
    "'":'&#39;'
  }[m]));
}

function fileToDataURL(file) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(fr.result);
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

function inferMetaFromName(name) {
  const base = name.replace(/\.[^/.]+$/, "");
  const parts = base.split(' - ');
  if (parts.length >= 2) return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() };
  return { artist: 'Unknown Artist', title: base };
}

async function createSongRecord(file) {
  const inferred = inferMetaFromName(file.name);
  const dataUrl = await fileToDataURL(file);
  const tempAudio = document.createElement('audio');
  const objectURL = URL.createObjectURL(file);

  const duration = await new Promise(resolve => {
    tempAudio.preload = 'metadata';
    tempAudio.src = objectURL;
    tempAudio.onloadedmetadata = () => {
      const d = tempAudio.duration || 0;
      URL.revokeObjectURL(objectURL);
      resolve(d);
    };
    tempAudio.onerror = () => {
      URL.revokeObjectURL(objectURL);
      resolve(0);
    };
  });

  return {
    id: uid(),
    title: inferred.title,
    artist: inferred.artist,
    album: 'Local Library',
    duration,
    fileName: file.name,
    mime: file.type,
    dataUrl,
    cover: null,
    favorite: false,
    addedAt: Date.now(),
    playCount: 0
  };
}

function getSongById(id) {
  return state.songs.find(s => s.id === id) || null;
}

function getCurrentSong() {
  return getSongById(state.currentSongId);
}

function updateStats() {
  statsBox.innerHTML = `
    Songs: ${state.songs.length}<br />
    Favorites: ${state.songs.filter(s => s.favorite).length}<br />
    Playlists: ${state.playlists.length}
  `;
}

function applyThemeVars(themeKey) {
  const theme = THEMES.find(t => t.key === themeKey) || THEMES[0];
  state.currentTheme = theme.key;

  body.style.setProperty('--bg1', theme.bg1);
  body.style.setProperty('--bg2', theme.bg2);
  body.style.setProperty('--accent', theme.accent);
  body.style.setProperty('--accent-2', theme.accent2);

  body.className = body.className
    .split(' ')
    .filter(c => !c.startsWith('theme-') && c !== 'reduced-effects')
    .join(' ');

  body.classList.add(theme.key);
  if (state.reducedEffects) body.classList.add('reduced-effects');
}

async function setTheme(themeKey) {
  applyThemeVars(themeKey);
  await saveSetting('theme', themeKey);
  const label = THEMES.find(t => t.key === themeKey)?.name || themeKey;
  showToast(`${label} theme`);
}

function songRow(song, showRemove = false) {
  const active = song.id === state.currentSongId ? 'active' : '';
  const heart = song.favorite ? 'active' : '';
  return `
    <div class="song ${active}" data-song-id="${song.id}">
      <div class="song-cover">${song.cover ? `<img src="${song.cover}" />` : '♫'}</div>
      <div class="song-meta">
        <div class="song-name">${escapeHtml(song.title)}</div>
        <div class="song-sub">${escapeHtml(song.artist)} • ${escapeHtml(song.album || 'Local')}</div>
      </div>
      <div class="song-actions">
        <button class="tiny-btn heart ${heart}" data-fav-id="${song.id}">♥</button>
        ${showRemove ? `<button class="tiny-btn" data-remove-from-playlist="${song.id}">Remove</button>` : ''}
      </div>
      <div class="time">${formatTime(song.duration)}</div>
    </div>
  `;
}

function bindSongRowEvents(container, sourceSongs) {
  container.querySelectorAll('[data-song-id]').forEach(el => {
    el.onclick = (e) => {
      if (e.target.closest('[data-fav-id]') || e.target.closest('[data-remove-from-playlist]')) return;
      const id = el.dataset.songId;
      const ids = sourceSongs.map(s => s.id);
      setQueue(ids, ids.indexOf(id));
      playCurrent();
    };
  });

  container.querySelectorAll('[data-fav-id]').forEach(btn => {
    btn.onclick = async (e) => {
      e.stopPropagation();
      await toggleFavorite(btn.dataset.favId);
    };
  });
}

function renderSliderSection(container, items) {
  if (!items.length) {
    container.innerHTML = `<div class="muted small">No songs yet.</div>`;
    return;
  }

  container.innerHTML = items.map(song => `
    <div class="slider-song-card" data-slider-song="${song.id}">
      <div class="slider-song-title">${escapeHtml(song.title)}</div>
      <div class="slider-song-sub">${escapeHtml(song.artist)}</div>
    </div>
  `).join('');

  container.querySelectorAll('[data-slider-song]').forEach(el => {
    el.onclick = () => {
      const id = el.dataset.sliderSong;
      const ids = state.songs.map(s => s.id);
      setQueue(ids, ids.indexOf(id));
      playCurrent();
    };
  });
}

function renderDashboard() {
  const recent = [...state.songs].sort((a,b)=>b.addedAt-a.addedAt).slice(0,8);
  const mostPlayed = [...state.songs].sort((a,b)=>(b.playCount||0)-(a.playCount||0)).slice(0,8);

  renderSliderSection(recentSongs, recent);
  renderSliderSection(mostPlayedSongs, mostPlayed);
}

function renderThemeSliders() {
  themeGallerySlider.innerHTML = THEMES.map(t => `
    <button class="theme-card ${t.key.replace('theme-', 'theme-card-')}" data-theme-card="${t.key}">
      <span>${escapeHtml(t.name)}</span>
    </button>
  `).join('');

  themeQuickScroll.innerHTML = THEMES.map(t => `
    <button class="quick-theme-chip" data-theme-quick="${t.key}">${escapeHtml(t.name)}</button>
  `).join('');

  themeGallerySlider.querySelectorAll('[data-theme-card]').forEach(btn => {
    btn.onclick = async () => setTheme(btn.dataset.themeCard);
  });

  themeQuickScroll.querySelectorAll('[data-theme-quick]').forEach(btn => {
    btn.onclick = async () => setTheme(btn.dataset.themeQuick);
  });
}

function renderSongs() {
  const q = state.search.trim().toLowerCase();
  state.filteredSongs = state.songs.filter(s => {
    const hay = `${s.title} ${s.artist} ${s.album}`.toLowerCase();
    return hay.includes(q);
  });

  if (!state.filteredSongs.length) {
    songList.innerHTML = `<div class="muted small" style="padding:10px;">No songs found.</div>`;
    return;
  }

  songList.innerHTML = state.filteredSongs.map(song => songRow(song)).join('');
  bindSongRowEvents(songList, state.filteredSongs);
}

function renderFavorites() {
  const favs = state.songs.filter(s => s.favorite);
  if (!favs.length) {
    favoriteList.innerHTML = `<div class="muted small" style="padding:10px;">No favorites yet.</div>`;
    return;
  }
  favoriteList.innerHTML = favs.map(song => songRow(song)).join('');
  bindSongRowEvents(favoriteList, favs);
}

function renderPlaylists() {
  if (!state.playlists.length) {
    playlistList.innerHTML = `<div class="muted small">No playlists yet.</div>`;
  } else {
    playlistList.innerHTML = state.playlists.map(pl => `
      <div class="card">
        <div class="row">
          <div>
            <div style="font-weight:800">${escapeHtml(pl.name)}</div>
            <div class="small muted">${pl.songIds.length} songs</div>
          </div>
          <div class="spacer"></div>
          <button class="tiny-btn" data-open-playlist="${pl.id}">Open</button>
          <button class="tiny-btn" data-delete-playlist="${pl.id}">Delete</button>
        </div>
      </div>
    `).join('');
  }

  playlistList.querySelectorAll('[data-open-playlist]').forEach(btn => {
    btn.onclick = () => openPlaylist(btn.dataset.openPlaylist);
  });

  playlistList.querySelectorAll('[data-delete-playlist]').forEach(btn => {
    btn.onclick = async () => {
      state.playlists = state.playlists.filter(p => p.id !== btn.dataset.deletePlaylist);
      await persistPlaylists();
      renderPlaylists();
      renderPlaylistSelect();
      updateStats();
      showToast('Playlist deleted');
    };
  });
}

function openPlaylist(id) {
  const pl = state.playlists.find(p => p.id === id);
  if (!pl) return;

  playlistSongsWrap.classList.remove('hidden');
  playlistSongsTitle.textContent = pl.name;

  const songs = pl.songIds.map(getSongById).filter(Boolean);
  if (!songs.length) {
    playlistSongs.innerHTML = `<div class="muted small">Playlist is empty.</div>`;
  } else {
    playlistSongs.innerHTML = songs.map(song => songRow(song, true)).join('');
    bindSongRowEvents(playlistSongs, songs);

    playlistSongs.querySelectorAll('[data-remove-from-playlist]').forEach(btn => {
      btn.onclick = async (e) => {
        e.stopPropagation();
        const sid = btn.dataset.removeFromPlaylist;
        pl.songIds = pl.songIds.filter(x => x !== sid);
        await persistPlaylists();
        openPlaylist(id);
        renderPlaylists();
        renderPlaylistSelect();
        showToast('Removed from playlist');
      };
    });
  }
}

function renderPlaylistSelect() {
  const options = state.playlists.length
    ? state.playlists.map(p => `<option value="${p.id}">${escapeHtml(p.name)}</option>`).join('')
    : `<option value="">No playlists</option>`;

  playlistSelect.innerHTML = options;
  playlistSelectHero.innerHTML = options;
}

function renderQueue() {
  if (!state.queue.length) {
    queueList.innerHTML = `<div class="muted small">Queue empty.</div>`;
    return;
  }

  queueList.innerHTML = state.queue.map((id, idx) => {
    const s = getSongById(id);
    if (!s) return '';
    const active = idx === state.currentIndex ? 'active' : '';
    return `
      <div class="song ${active}" data-q-index="${idx}">
        <div class="song-cover">♫</div>
        <div class="song-meta">
          <div class="song-name">${escapeHtml(s.title)}</div>
          <div class="song-sub">${escapeHtml(s.artist)}</div>
        </div>
        <div class="time">${formatTime(s.duration)}</div>
      </div>
    `;
  }).join('');

  queueList.querySelectorAll('[data-q-index]').forEach(el => {
    el.onclick = () => playFromQueueIndex(Number(el.dataset.qIndex));
  });
}

async function renderLyrics() {
  const song = getCurrentSong();
  if (!song) {
    lyricsInput.value = '';
    lyricsPreview.textContent = 'No lyrics saved for current song.';
    return;
  }
  const rec = await idbGet('lyrics', song.id);
  const text = rec?.text || '';
  lyricsInput.value = text;
  lyricsPreview.textContent = text || 'No lyrics saved for current song.';
}

function renderNowPlaying() {
  const song = getCurrentSong();
  if (!song) {
    nowTitle.textContent = 'No song selected';
    nowArtist.textContent = 'Import songs to begin';
    heroCoverImg.style.display = 'none';
    heroCoverFallback.style.display = 'block';
    heroCoverFallback.textContent = '♫';
    favNowBtn.classList.remove('active');
    miniTitle.textContent = 'No song';
    miniArtist.textContent = '—';
    renderLyrics();
    return;
  }

  nowTitle.textContent = song.title;
  nowArtist.textContent = `${song.artist} • ${song.album || 'Local Library'}`;
  miniTitle.textContent = song.title;
  miniArtist.textContent = song.artist;
  favNowBtn.classList.toggle('active', !!song.favorite);

  if (song.cover) {
    heroCoverImg.src = song.cover;
    heroCoverImg.style.display = 'block';
    heroCoverFallback.style.display = 'none';
  } else {
    heroCoverImg.style.display = 'none';
    heroCoverFallback.style.display = 'block';
    heroCoverFallback.textContent = (song.title || '♫').slice(0, 1).toUpperCase();
  }

  renderLyrics();
}

function updatePlayButtons() {
  const isPlaying = !audio.paused && !audio.ended && audio.currentTime > 0;
  playBtn.textContent = isPlaying ? '⏸' : '▶';
  miniPlay.textContent = isPlaying ? '⏸' : '▶';
}

function renderAll() {
  renderSongs();
  renderFavorites();
  renderPlaylists();
  renderPlaylistSelect();
  renderQueue();
  renderDashboard();
  renderThemeSliders();
  renderNowPlaying();
  updateStats();
  updatePlayButtons();
}

function switchView(viewId) {
  document.querySelectorAll('[data-view]').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.view === viewId);
  });

  ['libraryView', 'favoritesView', 'playlistsView', 'lyricsView', 'settingsView'].forEach(id => {
    document.getElementById(id).classList.toggle('hidden', id !== viewId);
  });
}

function setQueue(ids, startIndex = 0) {
  state.queue = [...ids];
  state.currentIndex = Math.max(0, startIndex);
  state.currentSongId = state.queue[state.currentIndex] ?? null;
  renderQueue();
  renderNowPlaying();
}

async function fadeVolume(target, duration = 140) {
  const steps = 5;
  const start = audio.volume;
  const delta = (target - start) / steps;
  for (let i = 0; i < steps; i++) {
    audio.volume = Math.max(0, Math.min(1, start + delta * (i + 1)));
    await new Promise(r => setTimeout(r, duration / steps));
  }
}

async function playCurrent() {
  const song = getCurrentSong();
  if (!song) return;

  if (state.crossfade && !audio.paused) {
    await fadeVolume(0, 120);
  }

  audio.src = song.dataUrl;
  audio.playbackRate = state.currentSpeed;

  try {
    await initAudioEngine();
    await audio.play();

    if (state.crossfade) {
      audio.volume = 0;
      await fadeVolume(volumeBar.value / 100, 140);
    }
  } catch (e) {}

  song.playCount = (song.playCount || 0) + 1;
  await idbPut('songs', song);

  renderNowPlaying();
  renderDashboard();
  updatePlayButtons();
  ensurePlayerVisible();
}

async function togglePlay() {
  if (!state.currentSongId && state.songs.length) {
    setQueue(state.filteredSongs.length ? state.filteredSongs.map(s => s.id) : state.songs.map(s => s.id), 0);
    return playCurrent();
  }

  if (audio.src) {
    if (audio.paused) {
      await initAudioEngine();
      await audio.play();
    } else {
      audio.pause();
    }
    updatePlayButtons();
  }
}

function playFromQueueIndex(idx) {
  if (idx < 0 || idx >= state.queue.length) return;
  state.currentIndex = idx;
  state.currentSongId = state.queue[idx];
  playCurrent();
  renderQueue();
}

function nextSong() {
  if (!state.queue.length) return;
  if (state.shuffle) return playFromQueueIndex(Math.floor(Math.random() * state.queue.length));
  if (state.currentIndex < state.queue.length - 1) {
    playFromQueueIndex(state.currentIndex + 1);
  } else if (state.repeat === 'all') {
    playFromQueueIndex(0);
  } else {
    audio.pause();
    audio.currentTime = 0;
    updatePlayButtons();
  }
}

function prevSong() {
  if (!state.queue.length) return;
  if (audio.currentTime > 3) {
    audio.currentTime = 0;
    return;
  }
  if (state.currentIndex > 0) {
    playFromQueueIndex(state.currentIndex - 1);
  } else if (state.repeat === 'all') {
    playFromQueueIndex(state.queue.length - 1);
  }
}

async function toggleFavorite(id) {
  const song = getSongById(id);
  if (!song) return;
  song.favorite = !song.favorite;
  await idbPut('songs', song);
  renderAll();
}

async function persistPlaylists() {
  await idbClear('playlists');
  for (const p of state.playlists) await idbPut('playlists', p);
}

async function setMood(mood) {
  document.querySelectorAll('[data-mood]').forEach(c => {
    c.classList.toggle('active', c.dataset.mood === mood);
  });

  if (mood === 'rain') await setTheme('theme-rainy');
  else if (mood === 'nature') await setTheme('theme-nature');
  else if (mood === 'night') await setTheme('theme-midnight');
  else if (mood === 'party') await setTheme('theme-neon');

  await saveSetting('mood', mood);
}

async function importFiles(files) {
  const audioFiles = [...files].filter(f => f.type.startsWith('audio/'));
  if (!audioFiles.length) return;

  for (const file of audioFiles) {
    const record = await createSongRecord(file);
    await idbPut('songs', record);
  }

  state.songs = await idbGetAll('songs');
  state.songs.sort((a, b) => b.addedAt - a.addedAt);
  renderAll();
  welcomeModal.classList.add('hidden');
  await saveSetting('welcomeDismissed', true);
  showToast('Songs imported');
}

async function exportBackup() {
  const songs = await idbGetAll('songs');
  const playlists = await idbGetAll('playlists');
  const lyrics = await idbGetAll('lyrics');
  const theme = await getSetting('theme', 'theme-midnight');
  const mood = await getSetting('mood', 'none');
  const speed = await getSetting('speed', 1);
  const reducedEffects = await getSetting('reducedEffects', false);
  const crossfade = await getSetting('crossfade', false);
  const eqPreset = await getSetting('eqPreset', 'flat');

  const backup = {
    app: 'LuxBeat',
    version: 6,
    exportedAt: Date.now(),
    settings: { theme, mood, speed, reducedEffects, crossfade, eqPreset },
    playlists,
    songs,
    lyrics
  };

  const blob = new Blob([JSON.stringify(backup)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `luxbeat-backup-${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
  showToast('Backup exported');
}

async function importBackupFile(file) {
  const text = await file.text();
  const data = JSON.parse(text);

  if (!data || data.app !== 'LuxBeat') {
    alert('Invalid backup file.');
    return;
  }

  await idbClear('songs');
  await idbClear('playlists');
  await idbClear('lyrics');

  for (const song of (data.songs || [])) await idbPut('songs', song);
  for (const pl of (data.playlists || [])) await idbPut('playlists', pl);
  for (const ly of (data.lyrics || [])) await idbPut('lyrics', ly);

  if (data.settings) {
    for (const [k, v] of Object.entries(data.settings)) {
      await saveSetting(k, v);
    }
  }

  await loadStateFromDB();
  showToast('Backup imported');
}

async function initAudioEngine() {
  if (!audioContext) {
    audioContext = new (window.AudioContext || window.webkitAudioContext)();
  }

  if (audioContext.state === 'suspended') {
    await audioContext.resume();
  }

  if (!sourceNode) {
    sourceNode = audioContext.createMediaElementSource(audio);
    analyser = audioContext.createAnalyser();
    analyser.fftSize = 64;

    lowShelfFilter = audioContext.createBiquadFilter();
    lowShelfFilter.type = 'lowshelf';
    lowShelfFilter.frequency.value = 200;
    lowShelfFilter.gain.value = 0;

    peakingFilter = audioContext.createBiquadFilter();
    peakingFilter.type = 'peaking';
    peakingFilter.frequency.value = 1000;
    peakingFilter.Q.value = 1;
    peakingFilter.gain.value = 0;

    highShelfFilter = audioContext.createBiquadFilter();
    highShelfFilter.type = 'highshelf';
    highShelfFilter.frequency.value = 3200;
    highShelfFilter.gain.value = 0;

    sourceNode
      .connect(lowShelfFilter)
      .connect(peakingFilter)
      .connect(highShelfFilter)
      .connect(analyser)
      .connect(audioContext.destination);
  }

  applyEQPreset(state.eqPreset);
  startVisualizer();
}

function applyEQPreset(preset) {
  state.eqPreset = preset;
  if (!lowShelfFilter || !peakingFilter || !highShelfFilter) return;

  const presets = {
    flat:   { low: 0,  mid: 0,  high: 0 },
    bass:   { low: 6,  mid: 1,  high: -1 },
    vocal:  { low: -2, mid: 4,  high: 2 },
    treble: { low: -1, mid: 0,  high: 5 },
    night:  { low: 3,  mid: -1, high: -4 }
  };

  const p = presets[preset] || presets.flat;
  lowShelfFilter.gain.value = p.low;
  peakingFilter.gain.value = p.mid;
  highShelfFilter.gain.value = p.high;

  document.querySelectorAll('.eq-btn').forEach(btn => {
    btn.classList.toggle('active', btn.dataset.eq === preset);
  });

  saveSetting('eqPreset', preset);
}

function startVisualizer() {
  if (animationId) cancelAnimationFrame(animationId);

  const draw = () => {
    animationId = requestAnimationFrame(draw);

    const w = visualizer.width;
    const h = visualizer.height;

    vctx.clearRect(0, 0, w, h);
    vctx.fillStyle = 'rgba(255,255,255,0.03)';
    vctx.fillRect(0, 0, w, h);

    const grad = vctx.createLinearGradient(0, 0, w, 0);
    grad.addColorStop(0, getComputedStyle(body).getPropertyValue('--accent').trim() || '#ff5e87');
    grad.addColorStop(1, getComputedStyle(body).getPropertyValue('--accent-2').trim() || '#8a7cff');

    if (!analyser || audio.paused) {
      for (let i = 0; i < 16; i++) {
        const barH = 10 + Math.sin((Date.now() / 420) + i) * 3;
        vctx.fillStyle = grad;
        vctx.fillRect(i * 18 + 8, h - barH - 6, 9, barH);
      }
      return;
    }

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);
    analyser.getByteFrequencyData(dataArray);

    const bars = 16;
    const step = Math.floor(bufferLength / bars);

    for (let i = 0; i < bars; i++) {
      const value = dataArray[i * step] / 255;
      const barH = Math.max(8, value * (h - 14));
      vctx.fillStyle = grad;
      vctx.fillRect(i * 18 + 8, h - barH - 6, 9, barH);
    }
  };

  draw();
}

function activateSpeedButton(speed) {
  speedButtons.forEach(btn => {
    btn.classList.toggle('active', Number(btn.dataset.speed) === Number(speed));
  });
}

async function addCurrentSongToPlaylist(selectEl) {
  const pid = selectEl.value;
  const sid = state.currentSongId;
  if (!pid || !sid) return;

  const pl = state.playlists.find(p => p.id === pid);
  if (!pl) return;

  if (!pl.songIds.includes(sid)) {
    pl.songIds.push(sid);
    await persistPlaylists();
    renderPlaylists();
    renderPlaylistSelect();
    showToast('Added to playlist');
  } else {
    showToast('Already in playlist');
  }
}

async function saveLyricsForCurrent() {
  const song = getCurrentSong();
  if (!song) return;
  await idbPut('lyrics', { songId: song.id, text: lyricsInput.value || '' });
  await renderLyrics();
  showToast('Lyrics saved');
}

async function clearLyricsForCurrent() {
  const song = getCurrentSong();
  if (!song) return;
  await idbPut('lyrics', { songId: song.id, text: '' });
  await renderLyrics();
  showToast('Lyrics cleared');
}

async function loadStateFromDB() {
  state.songs = await idbGetAll('songs');
  state.playlists = await idbGetAll('playlists');
  state.songs.sort((a, b) => b.addedAt - a.addedAt);

  const savedTheme = await getSetting('theme', 'theme-midnight');
  const savedMood = await getSetting('mood', 'none');
  const savedSpeed = await getSetting('speed', 1);
  const reducedEffects = await getSetting('reducedEffects', false);
  const crossfade = await getSetting('crossfade', false);
  const eqPreset = await getSetting('eqPreset', 'flat');
  const welcomeDismissed = await getSetting('welcomeDismissed', false);

  state.currentSpeed = Number(savedSpeed);
  state.reducedEffects = !!reducedEffects;
  state.crossfade = !!crossfade;
  state.eqPreset = eqPreset;

  reducedEffectsToggle.checked = state.reducedEffects;
  crossfadeToggle.checked = state.crossfade;

  audio.playbackRate = state.currentSpeed;
  activateSpeedButton(state.currentSpeed);

  body.classList.toggle('reduced-effects', state.reducedEffects);

  applyThemeVars(savedTheme);
  await setMood(savedMood);

  if (welcomeDismissed || state.songs.length) welcomeModal.classList.add('hidden');

  renderAll();
  applyEQPreset(eqPreset);
}

async function init() {
  db = await openDB();
  await loadStateFromDB();

  audio.volume = 0.8;
  volumeBar.value = 80;

  switchView('libraryView');
  startVisualizer();

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(console.error);
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    installBanner.classList.remove('hidden');
  });
}

/* events */
filePicker.addEventListener('change', async (e) => {
  await importFiles(e.target.files);
  filePicker.value = '';
});

['dragenter','dragover'].forEach(evt => {
  dropZone.addEventListener(evt, e => {
    e.preventDefault();
    dropZone.style.background = 'rgba(255,255,255,.08)';
  });
});
['dragleave','drop'].forEach(evt => {
  dropZone.addEventListener(evt, e => {
    e.preventDefault();
    dropZone.style.background = 'rgba(255,255,255,.04)';
  });
});
dropZone.addEventListener('drop', async (e) => {
  await importFiles(e.dataTransfer.files);
});

searchInput.addEventListener('input', () => {
  state.search = searchInput.value;
  renderSongs();
});

document.querySelectorAll('[data-view]').forEach(btn => {
  btn.onclick = () => switchView(btn.dataset.view);
});
document.querySelectorAll('.mobile-nav [data-view]').forEach(btn => {
  btn.onclick = () => switchView(btn.dataset.view);
});

playBtn.onclick = togglePlay;
miniPlay.onclick = togglePlay;
prevBtn.onclick = prevSong;
miniPrev.onclick = prevSong;
nextBtn.onclick = nextSong;
miniNext.onclick = nextSong;

seekBar.addEventListener('input', () => {
  if (audio.duration) audio.currentTime = (seekBar.value / 100) * audio.duration;
});
volumeBar.addEventListener('input', () => {
  audio.volume = volumeBar.value / 100;
});

audio.addEventListener('timeupdate', () => {
  currentTimeEl.textContent = formatTime(audio.currentTime);
  durationEl.textContent = formatTime(audio.duration);
  seekBar.value = audio.duration ? (audio.currentTime / audio.duration) * 100 : 0;
});

audio.addEventListener('play', updatePlayButtons);
audio.addEventListener('pause', updatePlayButtons);
audio.addEventListener('ended', () => {
  if (state.repeat === 'one') {
    audio.currentTime = 0;
    audio.play();
  } else {
    nextSong();
  }
});

favNowBtn.onclick = async () => {
  if (state.currentSongId) await toggleFavorite(state.currentSongId);
};

createPlaylistBtn.onclick = async () => {
  const name = playlistName.value.trim();
  if (!name) return;
  state.playlists.push({ id: uid(), name, songIds: [] });
  playlistName.value = '';
  await persistPlaylists();
  renderPlaylists();
  renderPlaylistSelect();
  updateStats();
  showToast('Playlist created');
};

addToPlaylistBtn.onclick = async () => addCurrentSongToPlaylist(playlistSelect);
addToPlaylistHeroBtn.onclick = async () => addCurrentSongToPlaylist(playlistSelectHero);

document.querySelectorAll('[data-mood]').forEach(chip => {
  chip.onclick = async () => {
    await setMood(chip.dataset.mood);
  };
});

shuffleBtn.onclick = () => {
  state.shuffle = !state.shuffle;
  shuffleBtn.classList.toggle('active', state.shuffle);
};

repeatBtn.onclick = () => {
  state.repeat = state.repeat === 'off' ? 'all' : state.repeat === 'all' ? 'one' : 'off';
  repeatBtn.textContent = `Repeat: ${state.repeat[0].toUpperCase() + state.repeat.slice(1)}`;
  repeatBtn.classList.toggle('active', state.repeat !== 'off');
};

document.getElementById('sortTitleBtn').onclick = () => {
  state.songs.sort((a, b) => a.title.localeCompare(b.title));
  renderSongs();
};
document.getElementById('sortArtistBtn').onclick = () => {
  state.songs.sort((a, b) => a.artist.localeCompare(b.artist));
  renderSongs();
};
document.getElementById('sortRecentBtn').onclick = () => {
  state.songs.sort((a, b) => b.addedAt - a.addedAt);
  renderSongs();
};

document.getElementById('clearAllBtn').onclick = async () => {
  if (!confirm('Clear all songs, playlists, and lyrics from local storage?')) return;
  await idbClear('songs');
  await idbClear('playlists');
  await idbClear('lyrics');
  state.songs = [];
  state.playlists = [];
  state.queue = [];
  state.currentSongId = null;
  state.currentIndex = -1;
  audio.pause();
  audio.removeAttribute('src');
  renderAll();
  showToast('Library cleared');
};

enterAppBtn.onclick = async () => {
  welcomeModal.classList.add('hidden');
  await saveSetting('welcomeDismissed', true);
};

exportBtn.onclick = exportBackup;
backupImport.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (file) await importBackupFile(file);
  backupImport.value = '';
});

speedButtons.forEach(btn => {
  btn.onclick = async () => {
    const speed = Number(btn.dataset.speed);
    state.currentSpeed = speed;
    audio.playbackRate = speed;
    activateSpeedButton(speed);
    await saveSetting('speed', speed);
    showToast(`Speed ${speed}x`);
  };
});

eqButtons.forEach(btn => {
  btn.onclick = () => applyEQPreset(btn.dataset.eq);
});

reducedEffectsToggle.addEventListener('change', async () => {
  state.reducedEffects = reducedEffectsToggle.checked;
  body.classList.toggle('reduced-effects', state.reducedEffects);
  await saveSetting('reducedEffects', state.reducedEffects);
  showToast(state.reducedEffects ? 'Reduced effects enabled' : 'Reduced effects disabled');
});

crossfadeToggle.addEventListener('change', async () => {
  state.crossfade = crossfadeToggle.checked;
  await saveSetting('crossfade', state.crossfade);
});

saveLyricsBtn.onclick = saveLyricsForCurrent;
clearLyricsBtn.onclick = clearLyricsForCurrent;

document.addEventListener('keydown', async (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (e.code === 'Space') {
    e.preventDefault();
    await togglePlay();
  } else if (e.code === 'ArrowRight') {
    nextSong();
  } else if (e.code === 'ArrowLeft') {
    prevSong();
  }
});

installBtn.onclick = async () => {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  await deferredPrompt.userChoice;
  deferredPrompt = null;
  installBanner.classList.add('hidden');
};

dismissInstallBtn.onclick = () => {
  installBanner.classList.add('hidden');
};

init();