/**
 * Web Audio API sound synthesizer for Garden Whack-a-Mole.
 * Zero external audio files or network requests required.
 */

class GardenSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') {
      return null;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;

    if (!AudioCtx) {
      return null;
    }

    if (!this.ctx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        // Ignore autoplay resume errors
      });
    }

    return this.ctx;
  }

  public unlock(): void {
    this.getContext();
  }

  public playStart(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    this.playTone(ctx, 523.25, 'triangle', now, 0.09, 0.14); // C5
    this.playTone(ctx, 659.25, 'triangle', now + 0.08, 0.12, 0.16); // E5
    this.playTone(ctx, 783.99, 'sine', now + 0.16, 0.18, 0.18); // G5
  }

  public playWhack(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    // Soft wooden thump
    try {
      const thumpOsc = ctx.createOscillator();
      const thumpGain = ctx.createGain();
      thumpOsc.type = 'triangle';
      thumpOsc.frequency.setValueAtTime(210, now);
      thumpOsc.frequency.exponentialRampToValueAtTime(75, now + 0.075);

      thumpGain.gain.setValueAtTime(0.24, now);
      thumpGain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      thumpOsc.connect(thumpGain);
      thumpGain.connect(ctx.destination);
      thumpOsc.start(now);
      thumpOsc.stop(now + 0.085);

      // Cheerful upward pop chime
      const popOsc = ctx.createOscillator();
      const popGain = ctx.createGain();
      popOsc.type = 'sine';
      popOsc.frequency.setValueAtTime(520, now + 0.015);
      popOsc.frequency.exponentialRampToValueAtTime(920, now + 0.11);

      popGain.gain.setValueAtTime(0.001, now);
      popGain.gain.linearRampToValueAtTime(0.16, now + 0.025);
      popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);

      popOsc.connect(popGain);
      popGain.connect(ctx.destination);
      popOsc.start(now + 0.015);
      popOsc.stop(now + 0.14);
    } catch {
      // Fail silently on restricted WebAudio environments
    }
  }

  public playMiss(): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(145, now);
      osc.frequency.exponentialRampToValueAtTime(78, now + 0.065);

      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.075);
    } catch {
      // Ignore audio errors
    }
  }

  public playGameOver(isNewBest: boolean): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    if (isNewBest) {
      // Celebratory major fanfare
      this.playTone(ctx, 523.25, 'triangle', now, 0.11, 0.16); // C5
      this.playTone(ctx, 659.25, 'triangle', now + 0.1, 0.11, 0.16); // E5
      this.playTone(ctx, 783.99, 'triangle', now + 0.2, 0.11, 0.18); // G5
      this.playTone(ctx, 1046.5, 'sine', now + 0.31, 0.34, 0.2); // C6
    } else {
      // Gentle garden round completion chime
      this.playTone(ctx, 587.33, 'triangle', now, 0.12, 0.14); // D5
      this.playTone(ctx, 523.25, 'triangle', now + 0.12, 0.14, 0.14); // C5
      this.playTone(ctx, 659.25, 'sine', now + 0.25, 0.26, 0.15); // E5
    }
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    peakGain: number,
  ): void {
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, startTime);

      gain.gain.setValueAtTime(0.001, startTime);
      gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(startTime);
      osc.stop(startTime + duration + 0.02);
    } catch {
      // Ignore audio errors
    }
  }
}

export const soundEngine = new GardenSoundEngine();
