// Audio con Web Audio API: música suave + efectos cortos generados por código
export class AudioSys {
  constructor() {
    this.ctx = null; this.muted = false; this.musicOn = false;
    try { this.muted = localStorage.getItem('nc_muted') === '1'; } catch (e) { /* */ }
  }
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain(); this.master.gain.value = this.muted ? 0 : 1; this.master.connect(this.ctx.destination);
    this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.16; this.musicGain.connect(this.master);
    this.sfxGain = this.ctx.createGain(); this.sfxGain.gain.value = 0.5; this.sfxGain.connect(this.master);
    this._noise = this._makeNoise();
    let m = '0'; try { m = localStorage.getItem('nc_music') || '0'; } catch (e) { /* */ }
    if (m === '1') this.startMusic();
  }
  setMusic(on) {
    try { localStorage.setItem('nc_music', on ? '1' : '0'); } catch (e) { /* */ }
    if (!this.ctx) return;
    if (on) { this.musicGain.gain.value = 0.16; this.startMusic(); } else { this.musicGain.gain.value = 0; clearInterval(this._musicTimer); this.musicOn = false; }
  }
  get music() { try { return localStorage.getItem('nc_music') === '1'; } catch (e) { return false; } }
  setMuted(m) {
    this.muted = m; try { localStorage.setItem('nc_muted', m ? '1' : '0'); } catch (e) { /* */ }
    if (this.master) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, 0.05);
  }
  _makeNoise() {
    const b = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  _tone(freq, t, dur, type = 'sine', vol = 0.3, dest = this.sfxGain, glideTo) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glideTo) o.frequency.exponentialRampToValueAtTime(glideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(dest); o.start(t); o.stop(t + dur + 0.05);
  }
  // ---- música: nana alegre (do mayor), acordes + melodía ----
  startMusic() {
    if (this.musicOn || !this.ctx) return; this.musicOn = true;
    const N = { C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, G5: 783.99, C3: 130.81, F3: 174.61, G3: 196, A3: 220 };
    const mel = [
      ['E4', 1], ['G4', 1], ['C5', 2], ['B4', 1], ['G4', 1], ['A4', 2],
      ['F4', 1], ['A4', 1], ['D5', 2], ['C5', 1], ['G4', 1], ['E4', 2],
      ['E4', 1], ['G4', 1], ['C5', 1], ['E5', 1], ['D5', 2], ['B4', 2],
      ['C5', 1], ['B4', 1], ['A4', 1], ['G4', 1], ['C4', 4],
    ];
    const bass = [['C3', 6], ['F3', 6], ['A3', 4, ], ['G3', 4], ['C3', 4]]; // sólo adorno
    const beat = 0.5; let t = this.ctx.currentTime + 0.3;
    let bar = 0;
    const schedule = () => {
      if (!this.ctx) return;
      while (t < this.ctx.currentTime + 4) {
        for (const [n, d] of mel) {
          this._tone(N[n], t, d * beat * 0.95, 'triangle', 0.5, this.musicGain);
          this._tone(N[n] / 2, t, d * beat * 0.9, 'sine', 0.12, this.musicGain);
          t += d * beat;
        }
        // acordes suaves
        let tt = t - mel.reduce((a, b) => a + b[1], 0) * beat;
        for (const ch of [['C3', 6], ['F3', 6], ['C3', 4], ['G3', 4]]) { this._tone(N[ch[0]], tt, ch[1] * beat, 'sine', 0.35, this.musicGain); tt += ch[1] * beat; }
        t += beat * 2; bar++;
      }
    };
    schedule();
    this._musicTimer = setInterval(schedule, 2000);
  }
  // ---- efectos ----
  meow(vol = 0.5) {
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime, f = 600 + Math.random() * 250;
    this._tone(f, t, 0.35, 'sawtooth', 0.12 * vol, this.sfxGain, f * 0.65);
    this._tone(f * 2, t, 0.3, 'sine', 0.06 * vol, this.sfxGain, f * 1.3);
  }
  bark() {
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime;
    for (let i = 0; i < 2; i++) { const s = t + i * 0.2; this._tone(260, s, 0.12, 'sawtooth', 0.16, this.sfxGain, 150); this._noiseBurst(s, 0.08, 900, 0.05); }
  }
  _noiseBurst(t, dur, freq, vol) {
    const s = this.ctx.createBufferSource(); s.buffer = this._noise;
    const f = this.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
    const g = this.ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfxGain); s.start(t); s.stop(t + dur + 0.05);
  }
  step() { if (!this.ctx || this.muted) return; this._noiseBurst(this.ctx.currentTime, 0.06, 300 + Math.random() * 100, 0.05); }
  pop() { if (!this.ctx || this.muted) return; this._tone(520, this.ctx.currentTime, 0.12, 'sine', 0.25, this.sfxGain, 880); }
  click() { if (!this.ctx || this.muted) return; this._tone(700, this.ctx.currentTime, 0.06, 'triangle', 0.15); }
  ding() {
    if (!this.ctx || this.muted) return; const t = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this._tone(f, t + i * 0.08, 0.35, 'sine', 0.22));
  }
  honk() { if (!this.ctx || this.muted) return; const t = this.ctx.currentTime; this._tone(330, t, 0.25, 'square', 0.1); this._tone(415, t, 0.25, 'square', 0.1); }
  engine(speed) {
    if (!this.ctx) return;
    if (!this._eng) {
      const o = this.ctx.createOscillator(), g = this.ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = 60; g.gain.value = 0;
      const f = this.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 400;
      o.connect(f); f.connect(g); g.connect(this.sfxGain); o.start(); this._eng = { o, g };
    }
    const sp = Math.abs(speed);
    this._eng.o.frequency.setTargetAtTime(55 + sp * 3.2, this.ctx.currentTime, 0.1);
    this._eng.g.gain.setTargetAtTime(this.muted ? 0 : (sp > 0.1 || speed === 99 ? 0.07 : 0.03), this.ctx.currentTime, 0.1);
  }
  engineOff() { if (this._eng) this._eng.g.gain.setTargetAtTime(0, this.ctx.currentTime, 0.1); }
  night() { if (!this.ctx || this.muted) return; const t = this.ctx.currentTime; [392, 329.63, 261.63].forEach((f, i) => this._tone(f, t + i * 0.4, 1.2, 'sine', 0.2)); }
}
