// Pure procedural Web Audio API synthesizer — zero external audio files.

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private fanGain: GainNode | null = null;
  private fanSource: AudioBufferSourceNode | null = null;
  private vinylTimer: number | null = null;
  private vinylPlaying = false;
  private chordIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock() {
    this.ensureContext();
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, this.ctx.currentTime, 0.04);
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public playBootChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime + 0.05;

    // Warm lush nostalgic major-9th arpeggiated pad chord (Windows 95/98 inspired)
    const freqs = [220.0, 277.18, 329.63, 415.3, 493.88, 659.25, 830.61];
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(600, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + 0.85);
    filter.frequency.exponentialRampToValueAtTime(900, now + 3.6);
    filter.connect(this.masterGain);

    freqs.forEach((f, idx) => {
      const start = now + idx * 0.095;
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const g = ctx.createGain();
      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(f, start);
      oscB.frequency.setValueAtTime(f * 1.003, start);

      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(0.09 - idx * 0.006, start + 0.28);
      g.gain.exponentialRampToValueAtTime(0.0008, start + 3.1 - idx * 0.14);

      oscA.connect(g);
      oscB.connect(g);
      g.connect(filter);

      oscA.start(start);
      oscB.start(start);
      oscA.stop(start + 3.2);
      oscB.stop(start + 3.2);
    });

    // Subtle shimmering bell fifth at peak
    const bell = ctx.createOscillator();
    const bg = ctx.createGain();
    bell.type = 'sine';
    bell.frequency.setValueAtTime(1318.5, now + 0.52);
    bg.gain.setValueAtTime(0.0001, now + 0.52);
    bg.gain.linearRampToValueAtTime(0.045, now + 0.58);
    bg.gain.exponentialRampToValueAtTime(0.0001, now + 2.5);
    bell.connect(bg);
    bg.connect(this.masterGain);
    bell.start(now + 0.52);
    bell.stop(now + 2.6);
  }

  public playShutdownChime() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const notes = [659.25, 554.37, 440.0, 329.63, 220.0];
    notes.forEach((f, i) => {
      const t = now + i * 0.14;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.08, t + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 1.15);
    });
  }

  public playClick() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(920, now);
    osc.frequency.exponentialRampToValueAtTime(340, now + 0.025);
    g.gain.setValueAtTime(0.032, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.028);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }

  public playDoubleClick() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [0, 0.055].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(idx === 0 ? 520 : 740, now + offset);
      g.gain.setValueAtTime(0.055, now + offset);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.06);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.07);
    });
  }

  public playWindowOpen() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(320, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.09);
    g.gain.setValueAtTime(0.045, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playErrorDing() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [220, 293.66].forEach((f) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1100;
      osc.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.055, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }

  public playNotify() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [587.33, 880].forEach((f, idx) => {
      const t = now + idx * 0.08;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.06, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playSwitchClick() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.032);
    g.gain.setValueAtTime(0.11, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.04);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.045);
  }

  public playFootstep() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    const base = 78 + Math.random() * 18;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.09);
    g.gain.setValueAtTime(0.075, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  public playBounce(intensity = 0.6) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || this.muted) return;
    const clamped = Math.max(0.08, Math.min(1, intensity));
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(135 + clamped * 55, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.12);
    g.gain.setValueAtTime(0.16 * clamped, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.15);
  }

  public playChairGlide() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.28;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.4;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(240, now);
    filter.frequency.linearRampToValueAtTime(140, now + 0.25);
    filter.Q.value = 1.6;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.08, now + 0.05);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.27);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public playGameBeep(freq = 520, duration = 0.08, type: OscillatorType = 'square') {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.05, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + duration + 0.01);
  }

  public playBoom() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const bufferSize = ctx.sampleRate * 0.42;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, now);
    lp.frequency.exponentialRampToValueAtTime(75, now + 0.4);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.24, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);
  }

  public setPcFan(on: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    if (on && !this.fanSource) {
      const bufferSize = ctx.sampleRate * 2;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.3;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 180;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, ctx.currentTime);
      g.gain.linearRampToValueAtTime(0.018, ctx.currentTime + 0.9);

      src.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      src.start();

      this.fanSource = src;
      this.fanGain = g;
    } else if (!on && this.fanGain && this.fanSource) {
      const src = this.fanSource;
      this.fanGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.25);
      window.setTimeout(() => {
        try {
          src.stop();
          src.disconnect();
        } catch {
          // ignore
        }
      }, 900);
      this.fanSource = null;
      this.fanGain = null;
    }
  }

  public toggleVinyl(): boolean {
    if (this.vinylPlaying) {
      this.stopVinyl();
      return false;
    }
    this.vinylPlaying = true;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;
    const chords = [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
      [164.81, 196.0, 246.94, 293.66], // Em7
    ];
    const playChord = () => {
      if (!this.vinylPlaying || !this.ctx || !this.masterGain) return;
      const now = this.ctx.currentTime;
      const chord = chords[this.chordIndex % chords.length];
      this.chordIndex += 1;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 680;
      filter.connect(this.masterGain);
      chord.forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        const g = this.ctx!.createGain();
        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(f, now);
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.028, now + 0.35);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 2.8);
        osc.connect(g);
        g.connect(filter);
        osc.start(now);
        osc.stop(now + 2.9);
      });
    };
    playChord();
    this.vinylTimer = window.setInterval(playChord, 2900);
    return true;
  }

  public stopVinyl() {
    this.vinylPlaying = false;
    if (this.vinylTimer !== null) {
      window.clearInterval(this.vinylTimer);
      this.vinylTimer = null;
    }
  }

  public playDoorOpen(opening: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Soft pneumatic hiss + low mechanical latch click
    const bufferSize = Math.floor(ctx.sampleRate * 0.24);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opening ? 480 : 620, now);
    bp.frequency.exponentialRampToValueAtTime(opening ? 960 : 320, now + 0.22);
    bp.Q.value = 1.4;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.075, now + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);

    const latch = ctx.createOscillator();
    const lg = ctx.createGain();
    latch.type = 'triangle';
    latch.frequency.setValueAtTime(opening ? 190 : 145, now);
    latch.frequency.exponentialRampToValueAtTime(opening ? 88 : 58, now + 0.08);
    lg.gain.setValueAtTime(0.11, now);
    lg.gain.exponentialRampToValueAtTime(0.0001, now + 0.09);
    latch.connect(lg);
    lg.connect(this.masterGain);
    latch.start(now);
    latch.stop(now + 0.1);
  }

  public playSuitEquip() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Metallic armor clamp clanks
    [0, 0.11, 0.23].forEach((offset, i) => {
      const t = now + offset;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(1400 - i * 220, t);
      osc.frequency.setValueAtTime(210 + i * 55, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.09);
      g.gain.setValueAtTime(0.085, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.12);
    });
    // Rising Arc Reactor power-up turbine whine
    const hum = ctx.createOscillator();
    const hg = ctx.createGain();
    hum.type = 'sine';
    hum.frequency.setValueAtTime(160, now + 0.12);
    hum.frequency.exponentialRampToValueAtTime(880, now + 0.65);
    hum.frequency.exponentialRampToValueAtTime(440, now + 0.92);
    hg.gain.setValueAtTime(0.0001, now + 0.12);
    hg.gain.linearRampToValueAtTime(0.09, now + 0.45);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.96);
    hum.connect(hg);
    hg.connect(this.masterGain);
    hum.start(now + 0.12);
    hum.stop(now + 0.98);
  }

  public playSuitRemove() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const hum = ctx.createOscillator();
    const hg = ctx.createGain();
    hum.type = 'sine';
    hum.frequency.setValueAtTime(520, now);
    hum.frequency.exponentialRampToValueAtTime(110, now + 0.42);
    hg.gain.setValueAtTime(0.075, now);
    hg.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
    hum.connect(hg);
    hg.connect(this.masterGain);
    hum.start(now);
    hum.stop(now + 0.48);
  }

  public playRepulsorBlast() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Crisp high-tech repulsor capacitor discharge whine
    const whine = ctx.createOscillator();
    const wg = ctx.createGain();
    whine.type = 'triangle';
    whine.frequency.setValueAtTime(1950, now);
    whine.frequency.exponentialRampToValueAtTime(190, now + 0.18);
    wg.gain.setValueAtTime(0.11, now);
    wg.gain.exponentialRampToValueAtTime(0.0001, now + 0.21);
    whine.connect(wg);
    wg.connect(this.masterGain);
    whine.start(now);
    whine.stop(now + 0.22);

    // Secondary harmonic ring
    const ring = ctx.createOscillator();
    const rg = ctx.createGain();
    ring.type = 'sine';
    ring.frequency.setValueAtTime(920, now);
    ring.frequency.exponentialRampToValueAtTime(140, now + 0.26);
    rg.gain.setValueAtTime(0.085, now);
    rg.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    ring.connect(rg);
    rg.connect(this.masterGain);
    ring.start(now);
    ring.stop(now + 0.3);

    // Punchy plasma air thump
    const bufferSize = Math.floor(ctx.sampleRate * 0.22);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2200, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.2);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.22, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.22);
    src.connect(lp);
    lp.connect(ng);
    ng.connect(this.masterGain);
    src.start(now);
  }

  public playDroneHit() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(180, now + 0.085);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.095);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  public playDroneExplode() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    const bufferSize = Math.floor(ctx.sampleRate * 0.55);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(980, now);
    lp.frequency.exponentialRampToValueAtTime(65, now + 0.52);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.54);
    src.connect(lp);
    lp.connect(g);
    g.connect(this.masterGain);
    src.start(now);

    const sub = ctx.createOscillator();
    const sg = ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(115, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.4);
    sg.gain.setValueAtTime(0.22, now);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    sub.connect(sg);
    sg.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.44);
  }

  private beamOsc: OscillatorNode | null = null;
  private beamSub: OscillatorNode | null = null;
  private beamNoise: AudioBufferSourceNode | null = null;
  private beamGain: GainNode | null = null;
  private beamFilter: BiquadFilterNode | null = null;

  private thrusterSrc: AudioBufferSourceNode | null = null;
  private thrusterOsc: OscillatorNode | null = null;
  private thrusterGain: GainNode | null = null;
  private thrusterFilter: BiquadFilterNode | null = null;

  public playBlastDoor(opening: boolean) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    // Deep heavy hydraulic rumble + metallic locking bolts
    const bufferSize = Math.floor(ctx.sampleRate * 0.95);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opening ? 140 : 210, now);
    bp.frequency.linearRampToValueAtTime(opening ? 340 : 95, now + 0.85);
    bp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.12);
    g.gain.linearRampToValueAtTime(0.14, now + 0.72);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.94);
    src.connect(bp);
    bp.connect(g);
    g.connect(this.masterGain);
    src.start(now);

    [0, 0.78].forEach((offset, i) => {
      const t = now + offset;
      const clunk = ctx.createOscillator();
      const cg = ctx.createGain();
      clunk.type = 'triangle';
      clunk.frequency.setValueAtTime(i === 0 ? 130 : 92, t);
      clunk.frequency.exponentialRampToValueAtTime(38, t + 0.15);
      cg.gain.setValueAtTime(0.18, t);
      cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      clunk.connect(cg);
      cg.connect(this.masterGain!);
      clunk.start(t);
      clunk.stop(t + 0.18);
    });
  }

  private cachedNoiseBuf: AudioBuffer | null = null;
  private getNoiseBuffer(ctx: AudioContext): AudioBuffer {
    if (this.cachedNoiseBuf && this.cachedNoiseBuf.sampleRate === ctx.sampleRate) {
      return this.cachedNoiseBuf;
    }
    const bufLen = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) d[i] = Math.random() * 2 - 1;
    this.cachedNoiseBuf = buf;
    return buf;
  }

  public setBeamSound(active: boolean, pitchMul = 1.0, heavy = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    if (active) {
      if (!this.beamGain) {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.connect(this.masterGain);

        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = heavy ? 420 : 680;
        filter.Q.value = 0.9;
        filter.connect(gain);

        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.value = (heavy ? 110 : 185) * pitchMul;
        osc.connect(filter);
        osc.start();

        const sub = ctx.createOscillator();
        sub.type = 'sine';
        sub.frequency.value = (heavy ? 68 : 98) * pitchMul;
        sub.connect(gain);
        sub.start();

        const noise = ctx.createBufferSource();
        noise.buffer = this.getNoiseBuffer(ctx);
        noise.loop = true;
        noise.connect(filter);
        noise.start();

        this.beamOsc = osc;
        this.beamSub = sub;
        this.beamNoise = noise;
        this.beamGain = gain;
        this.beamFilter = filter;
      }
      this.beamOsc?.frequency.setTargetAtTime((heavy ? 118 : 210) * pitchMul, now, 0.04);
      this.beamSub?.frequency.setTargetAtTime((heavy ? 64 : 96) * pitchMul, now, 0.04);
      this.beamFilter?.frequency.setTargetAtTime(heavy ? 520 : 880 * pitchMul, now, 0.05);
      this.beamGain.gain.setTargetAtTime(heavy ? 0.16 : 0.11, now, 0.045);
    } else if (this.beamGain) {
      this.beamGain.gain.setTargetAtTime(0.0001, now, 0.06);
    }
  }

  public setThrusterSound(active: boolean, boost = false) {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    if (active) {
      if (!this.thrusterGain) {
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, now);
        gain.connect(this.masterGain);

        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        filter.connect(gain);

        const src = ctx.createBufferSource();
        src.buffer = this.getNoiseBuffer(ctx);
        src.loop = true;
        src.connect(filter);
        src.start();

        const osc = ctx.createOscillator();
        osc.type = 'sine';
        osc.frequency.value = 72;
        osc.connect(gain);
        osc.start();

        this.thrusterSrc = src;
        this.thrusterOsc = osc;
        this.thrusterGain = gain;
        this.thrusterFilter = filter;
      }
      this.thrusterFilter?.frequency.setTargetAtTime(boost ? 820 : 380, now, 0.1);
      this.thrusterOsc?.frequency.setTargetAtTime(boost ? 128 : 76, now, 0.1);
      this.thrusterGain.gain.setTargetAtTime(boost ? 0.12 : 0.065, now, 0.12);
    } else if (this.thrusterGain) {
      this.thrusterGain.gain.setTargetAtTime(0.0001, now, 0.18);
    }
  }

  public playSpecialAbility(kind: 'unibeam' | 'shockwave' | 'emp' | 'shield' | 'solar' | 'barrage') {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    if (kind === 'unibeam' || kind === 'solar') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(120, now);
      o.frequency.exponentialRampToValueAtTime(kind === 'solar' ? 540 : 420, now + 0.35);
      o.frequency.exponentialRampToValueAtTime(90, now + 1.15);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 1400;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.18, now + 0.12);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
      o.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 1.25);
    } else if (kind === 'shockwave' || kind === 'emp') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = kind === 'emp' ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(kind === 'emp' ? 1400 : 280, now);
      o.frequency.exponentialRampToValueAtTime(kind === 'emp' ? 52 : 34, now + 0.72);
      g.gain.setValueAtTime(0.28, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.8);
    } else if (kind === 'shield') {
      [340, 510, 680].forEach((f, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sine';
        o.frequency.setValueAtTime(f, now + idx * 0.04);
        o.frequency.exponentialRampToValueAtTime(f * 1.18, now + 0.55);
        g.gain.setValueAtTime(0.0001, now + idx * 0.04);
        g.gain.linearRampToValueAtTime(0.08, now + idx * 0.04 + 0.08);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.7);
        o.connect(g);
        g.connect(this.masterGain!);
        o.start(now + idx * 0.04);
        o.stop(now + 0.75);
      });
    } else {
      // Micro-missile barrage launch chirps
      for (let i = 0; i < 6; i++) {
        const t = now + i * 0.065;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(520 + i * 70, t);
        o.frequency.exponentialRampToValueAtTime(1480, t + 0.14);
        g.gain.setValueAtTime(0.075, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
        o.connect(g);
        g.connect(this.masterGain);
        o.start(t);
        o.stop(t + 0.18);
      }
    }
  }

  public playTechnique(kind: 'micro-volley' | 'airbrake-slam' | 'phase-blink' | 'repulsor-wave' | 'thermal-flare' | 'overcharge-lance') {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    if (kind === 'micro-volley') {
      for (let i = 0; i < 4; i++) {
        const t = now + i * 0.05;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = 'sawtooth';
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = 1800;
        o.frequency.setValueAtTime(640 + i * 90, t);
        o.frequency.exponentialRampToValueAtTime(220, t + 0.11);
        g.gain.setValueAtTime(0.06, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.13);
        o.connect(lp);
        lp.connect(g);
        g.connect(this.masterGain!);
        o.start(t);
        o.stop(t + 0.14);
      }
    } else if (kind === 'phase-blink') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(1600, now);
      o.frequency.exponentialRampToValueAtTime(180, now + 0.18);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.2);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.22);
    } else if (kind === 'airbrake-slam' || kind === 'repulsor-wave') {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(kind === 'airbrake-slam' ? 240 : 420, now);
      o.frequency.exponentialRampToValueAtTime(36, now + 0.42);
      g.gain.setValueAtTime(0.24, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.48);
    } else {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'triangle';
      o.frequency.setValueAtTime(kind === 'thermal-flare' ? 880 : 520, now);
      o.frequency.exponentialRampToValueAtTime(kind === 'thermal-flare' ? 140 : 1240, now + 0.28);
      g.gain.setValueAtTime(0.15, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
      o.connect(g);
      g.connect(this.masterGain);
      o.start(now);
      o.stop(now + 0.34);
    }
  }

  public playOverdrive() {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    [180, 270, 360, 540].forEach((f, idx) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = idx % 2 === 0 ? 'sawtooth' : 'sine';
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(420, now);
      lp.frequency.exponentialRampToValueAtTime(2800, now + 0.55);
      o.frequency.setValueAtTime(f, now);
      o.frequency.exponentialRampToValueAtTime(f * 1.5, now + 0.55);
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.06, now + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);
      o.connect(lp);
      lp.connect(g);
      g.connect(this.masterGain!);
      o.start(now);
      o.stop(now + 0.9);
    });
  }

  public dispose() {
    this.stopVinyl();
    this.setPcFan(false);
    try {
      this.beamOsc?.stop();
      this.beamSub?.stop();
      this.beamNoise?.stop();
      this.thrusterSrc?.stop();
      this.thrusterOsc?.stop();
    } catch {
      // ignore
    }
    if (this.ctx) {
      this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

export const soundEngine = new SoundEngine();
