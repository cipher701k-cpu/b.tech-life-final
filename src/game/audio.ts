/**
 * Procedural Web Audio sound engine plus one-shot audio clip playback.
 * Safely unlocks on first user gesture and respects mute state.
 */
export class GameAudio {
  private ctx: AudioContext | null = null;
  private muted = false;
  private lectureClip: HTMLAudioElement | null = null;
  private lectureClipSrc: string | null = null;

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.lectureClip) {
      this.lectureClip.muted = muted;
      if (muted && !this.lectureClip.paused) {
        this.lectureClip.pause();
      }
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public playFootstep(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const base = 95 + (Math.random() - 0.5) * 18;
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(42, t + 0.055);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.065);
  }

  public playInteract(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.09);
    gain.gain.setValueAtTime(0.09, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  public playMissionComplete(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const notes = [392.0, 493.88, 587.33, 783.99];
    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      const start = t + idx * 0.09;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.11, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.34);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.36);
    });
  }

  public playTimeSkipBoom(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, t);
    osc.frequency.exponentialRampToValueAtTime(34, t + 1.1);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(420, t);
    filter.frequency.exponentialRampToValueAtTime(90, t + 1.0);

    gain.gain.setValueAtTime(0.18, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.25);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 1.3);
  }

  public playCoinClink(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const freqs = [2450, 3210, 4120];
    freqs.forEach((f, i) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const start = t + i * 0.035;
      osc.frequency.setValueAtTime(f + (Math.random() - 0.5) * 90, start);
      gain.gain.setValueAtTime(0.06 / (i + 1), start);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.24);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(start);
      osc.stop(start + 0.26);
    });
  }

  public playEmptyShake(): void {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(320, t);
    osc.frequency.exponentialRampToValueAtTime(190, t + 0.09);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(t);
    osc.stop(t + 0.13);
  }

  public preloadLectureHallClip(src: string): void {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (this.lectureClip && this.lectureClipSrc === src) return;
    const audio = new Audio(src);
    audio.preload = 'auto';
    audio.volume = 0.92;
    audio.muted = this.muted;
    this.lectureClip = audio;
    this.lectureClipSrc = src;
  }

  public playLectureHallClip(src: string): void {
    if (this.muted || typeof window === 'undefined' || typeof Audio === 'undefined') return;
    this.preloadLectureHallClip(src);
    if (!this.lectureClip) return;
    try {
      this.lectureClip.currentTime = 0;
      this.lectureClip.muted = this.muted;
      this.lectureClip.play().catch(() => {});
    } catch {
      // Ignore autoplay errors before first user gesture
    }
  }

  public stopLectureHallClip(): void {
    if (!this.lectureClip) return;
    try {
      this.lectureClip.pause();
      this.lectureClip.currentTime = 0;
    } catch {
      // Ignore teardown errors
    }
  }
}
