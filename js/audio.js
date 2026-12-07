// Efeitos sonoros gerados na hora (Web Audio), sem arquivos de som.
const Sfx = {
  ctx: null,
  init() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; } }
    if (this.ctx.state === 'suspended') this.ctx.resume();
  },
  _noise(dur, f0, f1, vol, type) {
    const c = this.ctx; if (!c) return;
    if (!this.nb) { const n = c.sampleRate >> 1, b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; this.nb = b; }
    const t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nb; f.type = type || 'lowpass';
    f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); s.stop(t + dur + .02);
  },
  _tone(f0, f1, dur, vol, type) {
    const c = this.ctx; if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + .02);
  },
  shot() { this._noise(.24, 6000, 350, .9); this._tone(170, 38, .16, .9); this._noise(.05, 9000, 3000, .5, 'highpass'); },
  hit() { this._noise(.09, 900, 200, .6); this._tone(120, 60, .08, .5); },
  die() { this._noise(.12, 700, 150, .6); this._tone(220, 55, .55, .45, 'sawtooth'); },
  swing() { this._noise(.2, 400, 1800, .25, 'bandpass'); },
  hurt() { this._noise(.14, 500, 120, .8); this._tone(90, 40, .18, .8); },
  door() { this._noise(.5, 300, 120, .35); this._tone(70, 55, .5, .3, 'square'); }
};
