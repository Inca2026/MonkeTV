import { PlayerManager } from './player.js';
import { ThemeCustomizer, parseM3U } from './customizer.js';

const player = new PlayerManager(document.getElementById('videoStage'));
const customizer = new ThemeCustomizer();

let channels = [];
let filteredChannels = [];
let currentChannelIndex = -1;
let favorites = JSON.parse(localStorage.getItem('monketv_favorites') || '[]');
let currentFilter = 'all';

const channelListEl = document.getElementById('channelList');
const statusBar = document.getElementById('statusBar');

async function loadPlaylist(url) {
  statusBar.textContent = 'MonkeTV is fetching channels...';
  if (url.includes('.m3u8')) {
    channels = [{ name: 'Direct Injected Stream', url, group: 'Custom', logo: '' }];
    renderChannelList();
    selectChannelByIndex(0);
    statusBar.textContent = 'Playing direct stream';
    return;
  }

  try {
    const res = await fetch(url);
    const text = await res.text();
    channels = parseM3U(text);
    statusBar.textContent = `Loaded ${channels.length} channels • ↑/↓ arrows to surf`;
    renderChannelList();
  } catch {
    statusBar.textContent = 'Error: Playlist blocked by CORS or offline.';
  }
}

function selectChannelByIndex(index) {
  if (filteredChannels.length === 0) return;
  if (index < 0) index = filteredChannels.length - 1;
  if (index >= filteredChannels.length) index = 0;

  currentChannelIndex = index;
  const ch = filteredChannels[index];
  player.playChannel(ch);
  renderChannelList();
}

function toggleFavorite(url) {
  favorites = favorites.includes(url)
    ? favorites.filter(u => u !== url)
    : [...favorites, url];
  localStorage.setItem('monketv_favorites', JSON.stringify(favorites));
  renderChannelList();
}

function renderChannelList() {
  const query = document.getElementById('searchInput').value.toLowerCase();
  channelListEl.innerHTML = '';

  filteredChannels = channels.filter(ch => {
    const matchesQuery = ch.name.toLowerCase().includes(query) || ch.group.toLowerCase().includes(query);
    const matchesFav = currentFilter === 'all' || favorites.includes(ch.url);
    return matchesQuery && matchesFav;
  }).slice(0, 250);

  filteredChannels.forEach((ch, idx) => {
    const isFav = favorites.includes(ch.url);
    const isCurrent = idx === currentChannelIndex;
    const item = document.createElement('div');
    item.className = `channel-item ${isCurrent ? 'active-channel' : ''}`;
    item.innerHTML = `
      <div class="channel-info">
        ${ch.logo ? `<img class="channel-logo" src="${ch.logo}" onerror="this.style.display='none'" />` : ''}
        <div class="channel-meta">
          <div class="channel-name">${ch.name}</div>
          <div class="channel-group">${ch.group}</div>
        </div>
      </div>
      <button class="fav-btn ${isFav ? 'starred' : ''}" title="Banana Favorite">🍌</button>
    `;

    item.querySelector('.channel-info').onclick = () => selectChannelByIndex(idx);
    item.querySelector('.fav-btn').onclick = (e) => {
      e.stopPropagation();
      toggleFavorite(ch.url);
    };
    channelListEl.appendChild(item);
  });
}

// Keyboard Channel Surfing
document.addEventListener('keydown', (e) => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  if (e.key === 'ArrowDown') {
    e.preventDefault();
    selectChannelByIndex(currentChannelIndex + 1);
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    selectChannelByIndex(currentChannelIndex - 1);
  }
});

// Wire Up UI Controls
document.getElementById('toggleSidebarBtn').onclick = () => {
  document.getElementById('sidebar').classList.toggle('collapsed');
};

document.getElementById('randomBtn').onclick = () => {
  if (filteredChannels.length > 0) {
    const randIndex = Math.floor(Math.random() * filteredChannels.length);
    selectChannelByIndex(randIndex);
  }
};

document.querySelectorAll('.grid-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.grid-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    player.buildSlots(Number(btn.dataset.grid));
  };
});

document.getElementById('presetSelect').onchange = (e) => loadPlaylist(e.target.value);
document.getElementById('searchInput').oninput = () => {
  currentChannelIndex = -1;
  renderChannelList();
};

document.getElementById('tabAll').onclick = () => {
  currentFilter = 'all';
  document.getElementById('tabAll').classList.add('active');
  document.getElementById('tabFav').classList.remove('active');
  renderChannelList();
};

document.getElementById('tabFav').onclick = () => {
  currentFilter = 'fav';
  document.getElementById('tabFav').classList.add('active');
  document.getElementById('tabAll').classList.remove('active');
  renderChannelList();
};

// Customizer Modal Controls
const modal = document.getElementById('customModal');
document.getElementById('openCustomModalBtn').onclick = () => modal.classList.add('open');
document.getElementById('closeCustomModalBtn').onclick = () => modal.classList.remove('open');
document.getElementById('resetThemeBtn').onclick = () => customizer.reset();

document.getElementById('injectUrlBtn').onclick = () => {
  const url = document.getElementById('customUrlInput').value.trim();
  if (url) {
    loadPlaylist(url);
    modal.classList.remove('open');
  }
};

document.getElementById('accentPicker').oninput = (e) => customizer.saveProp('accent', e.target.value);
document.getElementById('themePreset').onchange = (e) => customizer.saveProp('theme', e.target.value);
document.getElementById('sidebarSideSelect').onchange = (e) => customizer.saveProp('sidebarSide', e.target.value);
document.getElementById('radiusSlider').oninput = (e) => customizer.saveProp('radius', e.target.value);
document.getElementById('crtToggle').onchange = (e) => customizer.saveProp('crt', e.target.checked);
document.getElementById('customCssInput').oninput = (e) => customizer.saveProp('customCss', e.target.value);

// Boot MonkeTV
customizer.apply();
player.buildSlots(1);
loadPlaylist(document.getElementById('presetSelect').value);
