const THEMES = {
  jungle:   { p: '#090e0b', s: '#101914', t: '#18261e' },
  oled:     { p: '#000000', s: '#0a0a0a', t: '#161616' },
  midnight: { p: '#0b0d12', s: '#141822', t: '#1e2433' },
  cyber:    { p: '#0d0714', s: '#170d24', t: '#26163b' }
};

export function parseM3U(text) {
  const lines = text.split('\n');
  const parsed = [];
  let current = {};

  for (let line of lines) {
    line = line.trim();
    if (line.startsWith('#EXTINF:')) {
      const nameMatch = line.split(',').pop();
      const logoMatch = line.match(/tvg-logo="([^"]*)"/);
      const groupMatch = line.match(/group-title="([^"]*)"/);
      current = {
        name: nameMatch || 'Unnamed Channel',
        logo: logoMatch ? logoMatch[1] : '',
        group: groupMatch ? groupMatch[1] : 'Live TV'
      };
    } else if (line.startsWith('http')) {
      current.url = line;
      parsed.push(current);
      current = {};
    }
  }
  return parsed;
}

export class ThemeCustomizer {
  constructor() {
    this.storageKey = 'monketv_theme_v1';
  }

  getSettings() {
    return JSON.parse(localStorage.getItem(this.storageKey) || '{}');
  }

  saveProp(key, value) {
    const settings = this.getSettings();
    settings[key] = value;
    localStorage.setItem(this.storageKey, JSON.stringify(settings));
    this.apply();
  }

  apply() {
    const s = this.getSettings();

    if (s.accent) {
      document.documentElement.style.setProperty('--accent', s.accent);
      document.getElementById('accentPicker').value = s.accent;
    }
    if (s.radius !== undefined) {
      document.documentElement.style.setProperty('--radius', `${s.radius}px`);
      document.getElementById('radiusSlider').value = s.radius;
    }
    if (s.theme && THEMES[s.theme]) {
      const t = THEMES[s.theme];
      document.documentElement.style.setProperty('--bg-primary', t.p);
      document.documentElement.style.setProperty('--bg-secondary', t.s);
      document.documentElement.style.setProperty('--bg-tertiary', t.t);
      document.getElementById('themePreset').value = s.theme;
    }
    if (s.sidebarSide) {
      document.querySelector('.workspace').classList.toggle('sidebar-right', s.sidebarSide === 'right');
      document.getElementById('sidebarSideSelect').value = s.sidebarSide;
    }
    if (s.crt !== undefined) {
      document.body.classList.toggle('crt-mode', s.crt);
      document.getElementById('crtToggle').checked = s.crt;
    }
    if (s.customCss !== undefined) {
      document.getElementById('userCustomStyles').textContent = s.customCss;
      document.getElementById('customCssInput').value = s.customCss;
    }
  }

  reset() {
    localStorage.removeItem(this.storageKey);
    location.reload();
  }
}
