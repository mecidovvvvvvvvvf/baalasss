/**
 * Audio Engine — Web Audio API procedural music-box & sound effects.
 * Zero external audio dependencies; works offline on desktop and mobile.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.ambienceGain = null;
    this.musicVolume = 0.55;
    this.sfxVolume = 0.7;
    this.initialized = false;
    this.musicTimer = null;
    this.noteIdx = 0;
    this.endingMode = false;
    this.isOutdoor = true;
    this.bgMusicEnabled = true;
    this.musicBoxPlaying = false;
    this.paused = false;
    this.windNode = null;
    this.birdTimer = null;
  }

  init() {
    if (this.initialized) {
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0.9;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = (this.bgMusicEnabled && !this.musicBoxPlaying) ? this.musicVolume * 0.45 : 0;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.sfxVolume * 0.75;
      this.sfxGain.connect(this.masterGain);

      this.ambienceGain = this.ctx.createGain();
      this.ambienceGain.gain.value = this.sfxVolume * 0.25;
      this.ambienceGain.connect(this.masterGain);

      this.initialized = true;
      this.startAmbience();
      this.startMusicBox();
    } catch (e) {
      console.warn("Audio unavailable:", e);
    }
  }

  setPaused(paused) {
    this.paused = Boolean(paused);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.paused ? 0 : 0.9, this.ctx.currentTime, 0.12);
    }
  }

  updateMusicGain(timeConstant = 0.25) {
    if (!this.musicGain || !this.ctx) return;
    const mult = this.endingMode ? 0.78 : 0.45;
    const target = (!this.bgMusicEnabled || this.musicBoxPlaying) ? 0 : this.musicVolume * mult;
    this.musicGain.gain.setTargetAtTime(target, this.ctx.currentTime, timeConstant);
  }

  setBgMusicEnabled(enabled) {
    this.bgMusicEnabled = Boolean(enabled);
    this.updateMusicGain(0.2);
  }

  setMusicBoxPlaying(playing) {
    this.musicBoxPlaying = Boolean(playing);
    this.updateMusicGain(0.35);
  }

  setMusicVolume(v) {
    this.musicVolume = v;
    this.updateMusicGain(0.25);
  }

  setSfxVolume(v) {
    this.sfxVolume = v;
    if (this.sfxGain && this.ctx) {
      this.sfxGain.gain.setTargetAtTime(v * 0.75, this.ctx.currentTime, 0.15);
    }
    if (this.ambienceGain && this.ctx) {
      const target = this.isOutdoor ? v * 0.26 : v * 0.05;
      this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.6);
    }
  }

  setOutdoor(outdoor) {
    this.isOutdoor = outdoor;
    if (this.ambienceGain && this.ctx) {
      const target = outdoor ? this.sfxVolume * 0.26 : this.sfxVolume * 0.04;
      this.ambienceGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.8);
    }
  }

  setEndingMode(active) {
    this.endingMode = active;
    this.updateMusicGain(1.2);
  }

  playMusicBoxNote(freq, duration = 2.0, volume = 0.22, timeOffset = 0) {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime + timeOffset;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc1.type = "sine";
    osc1.frequency.setValueAtTime(freq, t);
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(freq * 2.001, t);

    const subGain = this.ctx.createGain();
    subGain.gain.value = 0.18;

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    osc1.connect(gain);
    osc2.connect(subGain);
    subGain.connect(gain);
    gain.connect(this.musicGain);

    osc1.start(t);
    osc2.start(t);
    osc1.stop(t + duration + 0.05);
    osc2.stop(t + duration + 0.05);
  }

  playWarmPadChord(freqs, duration = 3.2) {
    if (!this.ctx || !this.musicGain) return;
    const t = this.ctx.currentTime;
    freqs.forEach((f) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.065, t + 0.8);
      g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(g);
      g.connect(this.musicGain);
      osc.start(t);
      osc.stop(t + duration + 0.1);
    });
  }

  startMusicBox() {
    if (this.musicTimer) return;
    // Gentle fairy-tale waltz melody in F major / D minor (music-box feel)
    const melody = [
      523.25, 659.25, 783.99, 880.0, 783.99, 659.25,
      587.33, 698.46, 880.0, 1046.5, 880.0, 698.46,
      523.25, 659.25, 783.99, 1046.5, 987.77, 783.99,
      659.25, 783.99, 698.46, 587.33, 523.25, 0
    ];
    const bass = [
      261.63, 0, 0, 329.63, 0, 0,
      293.66, 0, 0, 349.23, 0, 0,
      261.63, 0, 0, 392.0, 0, 0,
      329.63, 0, 0, 293.66, 261.63, 0
    ];

    this.musicTimer = setInterval(() => {
      if (!this.ctx || this.ctx.state !== "running" || !this.bgMusicEnabled || this.musicBoxPlaying) return;
      const i = this.noteIdx % melody.length;
      const n = melody[i];
      const b = bass[i];
      if (n > 0) this.playMusicBoxNote(n, this.endingMode ? 2.6 : 1.9, this.endingMode ? 0.25 : 0.17);
      if (b > 0) this.playMusicBoxNote(b, 2.4, 0.09);
      if (this.endingMode && i % 6 === 0) {
        this.playWarmPadChord([261.63, 329.63, 392.0, 523.25], 3.4);
      }
      this.noteIdx++;
    }, 560);
  }

  playMusicBoxBoost() {
    if (!this.ctx) return;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1046.5, 783.99];
    notes.forEach((f, idx) => this.playMusicBoxNote(f, 1.9, 0.24, idx * 0.14));
  }

  startAmbience() {
    if (!this.ctx || this.windNode) return;
    // Soft night breeze (filtered pink-ish noise)
    const bufferSize = this.ctx.sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 1.4;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;

    noise.connect(filter);
    filter.connect(this.ambienceGain);
    noise.start();
    this.windNode = noise;

    // Occasional distant night bird chirp when outside
    this.birdTimer = setInterval(() => {
      if (!this.isOutdoor || !this.ctx || this.ctx.state !== "running") return;
      if (Math.random() > 0.35) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      const base = 1800 + Math.random() * 500;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(base * 1.25, t + 0.09);
      osc.frequency.exponentialRampToValueAtTime(base * 0.92, t + 0.22);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.045, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      osc.connect(g);
      g.connect(this.ambienceGain);
      osc.start(t);
      osc.stop(t + 0.3);
    }, 3400);
  }

  playFootstep(outdoor = true, running = false) {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = outdoor ? "triangle" : "sine";
    const pitch = outdoor ? 95 + Math.random() * 20 : 120 + Math.random() * 28;
    osc.frequency.setValueAtTime(pitch, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.09);
    const vol = running ? 0.16 : 0.09;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playDoorOpen() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    // Soft wooden creak + warm chime
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    const filter = this.ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 260;
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.linearRampToValueAtTime(185, t + 0.55);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.65);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.7);

    // Magical entrance flash shimmer
    [659.25, 783.99, 1046.5, 1318.5, 1567.98].forEach((f, idx) => {
      this.playMusicBoxNote(f, 2.2, 0.2, 0.22 + idx * 0.08);
    });
  }

  playInteract() {
    if (!this.ctx || !this.sfxGain) return;
    this.playMusicBoxNote(880, 0.9, 0.14, 0);
    this.playMusicBoxNote(1174.66, 1.1, 0.12, 0.08);
  }

  playPaper() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const len = Math.floor(this.ctx.sampleRate * 0.32);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      const env = Math.sin((i / len) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.35;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = "highpass";
    f.frequency.value = 1400;
    const g = this.ctx.createGain();
    g.gain.value = 0.28;
    src.connect(f);
    f.connect(g);
    g.connect(this.sfxGain);
    src.start(t);
  }

  playRingReveal() {
    if (!this.ctx || !this.sfxGain) return;
    const shimmer = [523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98, 2093.0];
    shimmer.forEach((f, i) => {
      this.playMusicBoxNote(f, 3.0, 0.22, i * 0.12);
    });
  }

  playDoorClose() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(165, t);
    osc.frequency.exponentialRampToValueAtTime(62, t + 0.16);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.22);
  }

  playPisPis() {
    if (!this.ctx || !this.sfxGain) return;
    // Two soft quick "pis-pis" high-frequency whispers
    [0, 0.19].forEach((offset) => {
      const t = this.ctx.currentTime + offset;
      const len = Math.floor(this.ctx.sampleRate * 0.12);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        const env = Math.sin((i / len) * Math.PI);
        data[i] = (Math.random() * 2 - 1) * env * 0.35;
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filter = this.ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(5200, t);
      filter.Q.value = 2.8;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.26, t);
      src.connect(filter);
      filter.connect(g);
      g.connect(this.sfxGain);
      src.start(t);
    });
  }

  playMeow() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = "triangle";
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1100, t);
    filter.Q.value = 1.6;
    // Soft upward then gentle downward pitch contour ("mi-yav")
    osc.frequency.setValueAtTime(480, t);
    osc.frequency.exponentialRampToValueAtTime(790, t + 0.12);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.28);
    osc.frequency.exponentialRampToValueAtTime(410, t + 0.44);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.24, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.18, t + 0.25);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.46);
    osc.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.48);
  }

  playFirework() {
    if (!this.ctx || !this.sfxGain) return;
    const t = this.ctx.currentTime;
    // Soft low pop
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    osc.connect(g);
    g.connect(this.sfxGain);
    osc.start(t);
    osc.stop(t + 0.26);

    // Sparkle crackle
    const len = Math.floor(this.ctx.sampleRate * 0.45);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8) * 0.25;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const f = this.ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = 3200;
    const ng = this.ctx.createGain();
    ng.gain.value = 0.22;
    src.connect(f);
    f.connect(ng);
    ng.connect(this.sfxGain);
    src.start(t);
  }
}
