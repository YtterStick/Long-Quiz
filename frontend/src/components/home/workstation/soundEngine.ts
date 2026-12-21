/**
 * Shared restrained Web Audio engine synced with Evalo's [CLICK FOR SOUND] HUD toggle.
 * Provides a calm architectural harmonic drone whose low-pass filter responds subtly
 * to scroll velocity, plus soft harmonic tick cues on chapter transitions and UI jumps.
 */

type Listener = (enabled: boolean) => void;

class EvaloSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private enabled = false;
  private listeners = new Set<Listener>();
  private lastCueMs = 0;

  isEnabled(): boolean {
    return this.enabled;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    listener(this.enabled);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private emit() {
    this.listeners.forEach((fn) => fn(this.enabled));
  }

  private ensureContext(): boolean {
    if (typeof window === "undefined") return false;
    try {
      if (!this.ctx) {
        const AudioCtx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!AudioCtx) return false;

        const ctx = new AudioCtx();
        const master = ctx.createGain();
        master.gain.value = 0;

        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 240;
        filter.Q.value = 0.7;

        // Warm architectural harmonic fifth (D2 + A2)
        const osc1 = ctx.createOscillator();
        osc1.type = "sine";
        osc1.frequency.value = 73.42;

        const osc2 = ctx.createOscillator();
        osc2.type = "triangle";
        osc2.frequency.value = 110.0;

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(master);
        master.connect(ctx.destination);

        osc1.start();
        osc2.start();

        this.ctx = ctx;
        this.masterGain = master;
        this.filter = filter;
      }
      return true;
    } catch {
      return false;
    }
  }

  toggle(): boolean {
    if (this.enabled) {
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.22);
      }
      this.enabled = false;
      this.emit();
      return false;
    }

    if (!this.ensureContext() || !this.ctx || !this.masterGain) {
      this.enabled = false;
      this.emit();
      return false;
    }

    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    this.masterGain.gain.setTargetAtTime(0.032, this.ctx.currentTime, 0.35);
    this.enabled = true;
    this.emit();
    this.playStepCue(0);
    return true;
  }

  /**
   * Modulates the ambient drone's low-pass filter subtly with normalized scroll speed.
   */
  setScrollVelocity(velocity: number) {
    if (!this.enabled || !this.ctx || !this.filter) return;
    const clamped = Math.min(1, Math.abs(velocity) / 40);
    const targetFreq = 220 + clamped * 240;
    this.filter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.12);
  }

  /**
   * Plays a subtle, restrained hardware-style sine tick when entering a new scroll step.
   */
  playStepCue(stepIndex: number) {
    if (!this.enabled || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastCueMs < 140) return;
    this.lastCueMs = nowMs;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      // Subtle rising pentatonic pitch per chapter
      const freqs = [220, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33];
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqs[stepIndex % freqs.length], now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.022, now + 0.018);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.18);
    } catch {
      // Ignore transient Web Audio errors when autoplay is blocked
    }
  }
}

export const soundEngine = new EvaloSoundEngine();
