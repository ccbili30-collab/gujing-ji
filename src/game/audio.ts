/** Zero-asset procedural Web Audio soundscape: Chang-an night rain, distant thunder & bronze mirror SFX */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private rainGain: GainNode | null = null;
  private mirrorOsc: OscillatorNode | null = null;
  private mirrorGain: GainNode | null = null;
  muted = false;

  unlock(): void {
    if (this.ctx) {
      if (this.ctx.state === "suspended") void this.ctx.resume();
      return;
    }
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const len = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.06 * white) / 1.06;
      ch[i] = last * 2.4;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 1150;
    filter.Q.value = 0.65;

    const gain = ctx.createGain();
    gain.gain.value = this.muted ? 0 : 0.14;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start();
    this.rainGain = gain;

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = 396;
    const mGain = ctx.createGain();
    mGain.gain.value = 0;
    osc.connect(mGain).connect(ctx.destination);
    osc.start();
    this.mirrorOsc = osc;
    this.mirrorGain = mGain;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.rainGain && this.ctx) {
      this.rainGain.gain.setTargetAtTime(this.muted ? 0 : 0.14, this.ctx.currentTime, 0.1);
    }
    if (this.mirrorGain && this.ctx && this.muted) {
      this.mirrorGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
    return this.muted;
  }

  setMirrorHum(active: boolean, detectingSpirit: boolean): void {
    if (!this.ctx || !this.mirrorGain || !this.mirrorOsc || this.muted) return;
    const now = this.ctx.currentTime;
    this.mirrorGain.gain.setTargetAtTime(active ? (detectingSpirit ? 0.095 : 0.045) : 0, now, 0.08);
    this.mirrorOsc.frequency.setTargetAtTime(detectingSpirit ? 528 : 396, now, 0.08);
  }

  playThunder(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const dur = 1.9;
    const buf = this.ctx.createBuffer(1, Math.floor(this.ctx.sampleRate * dur), this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < ch.length; i++) {
      last = (last + 0.03 * (Math.random() * 2 - 1)) / 1.03;
      const env = Math.pow(1 - i / ch.length, 1.8);
      ch[i] = last * 5.0 * env;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 180;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.28, now);
    src.connect(lp).connect(g).connect(this.ctx.destination);
    src.start(now);
  }

  playChime(pitch = 660): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    for (const [mult, vol, dur] of [
      [1, 0.15, 1.4],
      [2.76, 0.06, 0.9],
      [4.12, 0.03, 0.6],
    ]) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(pitch * mult, now);
      g.gain.setValueAtTime(vol, now);
      g.gain.exponentialRampToValueAtTime(0.0008, now + dur);
      osc.connect(g).connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + dur + 0.05);
    }
  }

  playRevealShock(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    this.playChime(587);
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.65);
    g.gain.setValueAtTime(0.18, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
    const lp = this.ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 420;
    osc.connect(lp).connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.75);
  }

  playSlash(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    g.gain.setValueAtTime(0.14, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playHit(): void {
    if (!this.ctx || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = "square";
    osc.frequency.setValueAtTime(130, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.2);
    g.gain.setValueAtTime(0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g).connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  playCluePing(): void {
    this.playChime(880);
  }
}
