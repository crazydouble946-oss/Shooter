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
  shot(kind) {
    if (kind === 'trabuco') { this._noise(.5, 5000, 120, 1, 'lowpass'); this._tone(95, 24, .35, 1.1); this._noise(.08, 9000, 2500, .6, 'highpass'); }
    else if (kind === 'revolver') { this._noise(.3, 6500, 260, 1, 'lowpass'); this._tone(130, 30, .22, 1); this._noise(.05, 9000, 3000, .55, 'highpass'); }
    else if (kind === 'zumbi') { this._noise(.2, 4500, 400, .45); this._tone(150, 45, .12, .45); }
    else { this._noise(.24, 6000, 350, .85); this._tone(170, 38, .16, .85); this._noise(.05, 9000, 3000, .5, 'highpass'); }
  },
  click() { this._noise(.03, 3000, 1500, .5, 'highpass'); this._tone(900, 400, .04, .2, 'square'); },
  swing() { this._noise(.16, 500, 1600, .25, 'bandpass'); },
  slash() { this._noise(.22, 1200, 5200, .5, 'bandpass'); this._tone(700, 1900, .15, .08, 'sawtooth'); },
  punch() { this._noise(.08, 700, 160, .7); this._tone(110, 50, .08, .6); },
  hit() { this._noise(.09, 900, 200, .6); this._tone(120, 60, .08, .5); },
  die() { this._noise(.12, 700, 150, .6); this._tone(220, 55, .55, .45, 'sawtooth'); },
  hurt() { this._noise(.14, 500, 120, .8); this._tone(90, 40, .18, .8); },
  throw() { this._noise(.22, 300, 2200, .3, 'bandpass'); },
  pickup() { this._tone(520, 780, .09, .25, 'square'); setTimeout(() => this._tone(780, 1170, .1, .22, 'square'), 80); },
  growl() { this._tone(90, 60, .35, .5, 'sawtooth'); this._noise(.3, 500, 150, .35, 'bandpass'); },
  bite() { this._noise(.07, 2500, 700, .6, 'bandpass'); this._tone(160, 70, .1, .4, 'sawtooth'); },
  door() { this._noise(.5, 300, 120, .35); this._tone(70, 55, .5, .3, 'square'); }
};
