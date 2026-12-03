export class PlayerManager {
  constructor(stageElement) {
    this.stage = stageElement;
    this.gridCount = 1;
    this.activeSlot = 0;
    this.hlsInstances = [];
  }

  buildSlots(count) {
    this.hlsInstances.forEach(h => h && h.destroy());
    this.hlsInstances = [];
    this.stage.innerHTML = '';
    this.stage.className = `grid-${count}`;
    this.gridCount = count;

    for (let i = 0; i < count; i++) {
      const slot = document.createElement('div');
      slot.className = `player-slot empty ${i === this.activeSlot ? 'active-slot' : ''}`;
      slot.onclick = () => this.selectSlot(i);

      slot.innerHTML = `
        <video id="video-${i}" controls playsinline></video>
        <div class="slot-overlay">
          <span class="slot-badge" id="badge-${i}">Screen ${i + 1} (Empty)</span>
          <button class="slot-badge mute-btn" data-slot="${i}">🔊 Audio</button>
        </div>
        <div class="empty-prompt" id="prompt-${i}">Click to select Screen ${i + 1}, then pick a MonkeTV channel</div>
      `;

      slot.querySelector('.mute-btn').onclick = (e) => {
        e.stopPropagation();
        this.unmuteSlot(i);
      };

      this.stage.appendChild(slot);
    }

    if (this.activeSlot >= count) this.activeSlot = 0;
    this.selectSlot(this.activeSlot);
  }

  selectSlot(index) {
    this.activeSlot = index;
    document.querySelectorAll('.player-slot').forEach((el, idx) => {
      el.classList.toggle('active-slot', idx === index);
    });
  }

  unmuteSlot(index) {
    for (let i = 0; i < this.gridCount; i++) {
      const vid = document.getElementById(`video-${i}`);
      if (vid) vid.muted = (i !== index);
    }
  }

  playChannel(channel) {
    const video = document.getElementById(`video-${this.activeSlot}`);
    const badge = document.getElementById(`badge-${this.activeSlot}`);
    const prompt = document.getElementById(`prompt-${this.activeSlot}`);
    const slotEl = video.parentElement;

    if (this.hlsInstances[this.activeSlot]) {
      this.hlsInstances[this.activeSlot].destroy();
    }

    slotEl.classList.remove('empty');
    if (prompt) prompt.style.display = 'none';
    badge.textContent = `🐒 ${channel.name}`;

    if (window.Hls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hls.loadSource(channel.url);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => video.play().catch(() => {}));
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) badge.textContent = `⚠️ Offline/Blocked: ${channel.name}`;
      });
      this.hlsInstances[this.activeSlot] = hls;
    } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
      video.src = channel.url;
      video.play().catch(() => {});
    }

    this.unmuteSlot(this.activeSlot);
  }
}
