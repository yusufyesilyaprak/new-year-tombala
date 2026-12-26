const TRACK_URL = '/media/bgm.mp3';

// Background music is optional. The track is not in the repository,
// so the controls stay hidden unless a file exists at TRACK_URL.
class MusicPlayer {
  constructor() {
    this.audio = null;
    this.available = false;
    this.checked = false;
    this.enabled = true;
    this.volume = 0.35;
    this.isPlaying = false;
    this.listeners = new Set();
    this.unlockBound = false;
  }

  async init() {
    if (this.checked) return;
    this.checked = true;
    try {
      const res = await fetch(TRACK_URL, { method: 'HEAD' });
      const type = res.headers.get('content-type') || '';
      if (!res.ok || !type.startsWith('audio/')) return;
    } catch {
      return;
    }

    this.available = true;
    this.audio = new Audio(TRACK_URL);
    this.audio.loop = true;
    this.audio.preload = 'auto';
    this.audio.volume = this.volume;

    this.audio.addEventListener('play', () => {
      this.isPlaying = true;
      this.notify();
    });

    this.audio.addEventListener('pause', () => {
      this.isPlaying = false;
      this.notify();
    });

    this.bindAutoUnlock();
    this.notify();
  }

  bindAutoUnlock() {
    if (this.unlockBound) return;
    this.unlockBound = true;

    const tryStart = () => {
      if (!this.enabled || !this.audio) return;
      this.audio
        .play()
        .then(() => {
          window.removeEventListener('pointerdown', tryStart);
          window.removeEventListener('keydown', tryStart);
        })
        .catch(() => {
          // Blocked by the browser, wait for the next interaction
        });
    };

    window.addEventListener('pointerdown', tryStart);
    window.addEventListener('keydown', tryStart);
  }

  ensurePlaying() {
    this.init();
    if (!this.enabled || !this.audio) return;
    if (this.audio.paused) {
      this.audio.play().catch(() => {});
    }
  }

  toggle() {
    if (!this.audio) return;
    this.enabled = !this.enabled;
    if (this.enabled) {
      this.audio.play().catch(() => {});
    } else {
      this.audio.pause();
    }
    this.notify();
  }

  setVolume(val) {
    if (!this.audio) return;
    const clamped = Math.max(0, Math.min(1, Number(val)));
    this.volume = clamped;
    this.audio.volume = clamped;
    if (clamped > 0 && !this.enabled) {
      this.enabled = true;
      this.audio.play().catch(() => {});
    }
    this.notify();
  }

  getState() {
    return {
      available: this.available,
      enabled: this.enabled,
      volume: this.volume,
      isPlaying: this.isPlaying,
    };
  }

  subscribe(fn) {
    this.init();
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    const state = this.getState();
    for (const fn of this.listeners) fn(state);
  }
}

const music = new MusicPlayer();
export default music;
