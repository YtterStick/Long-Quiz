/**
 * Procedural Web Audio synthesizer synced to Evalo's [CLICK FOR SOUND] HUD toggle.
 * - Restrained harmonic fifth ambient drone whose low-pass filter tracks scroll velocity.
 * - Subtle hover detent micro-ticks for rail dots, KeepExploringDock, and 3D hotspots.
 * - Pentatonic chapter-lock pings when crossing scroll chapter boundaries.
 * - Filtered sweep chime on SystemTransitionCurtain view morphs.
 */

type Listener = (enabled: boolean) => void;

class EvaloAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private filter: BiquadFilterNode | null = null;
  private enabled = false;
  private listeners = new Set<Listener>();
  private lastSnapMs = 0;
  private lastHoverMs = 0;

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
        filter.frequency.value = 220;
        filter.Q.value = 0.7;

        // Calm architectural harmonic fifth (D2 + A2)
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
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.2);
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
    this.masterGain.gain.setTargetAtTime(0.028, this.ctx.currentTime, 0.32);
    this.enabled = true;
    this.emit();
    this.playChapterSnap(0);
    return true;
  }

  setScrollVelocity(velocity: number) {
    if (!this.enabled || !this.ctx || !this.filter) return;
    const clamped = Math.min(1, Math.abs(velocity) / 40);
    const targetFreq = 220 + clamped * 200;
    this.filter.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.12);
  }

  /**
   * Subtle 35ms hardware detent tick for rail links, dock cards, and 3D hotspot hovers.
   */
  playHoverDetent() {
    if (!this.enabled || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastHoverMs < 55) return;
    this.lastHoverMs = nowMs;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(920, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.032);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.011, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.036);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.04);
    } catch {
      // Ignore transient Web Audio blocks
    }
  }

  /**
   * Restrained pentatonic chapter-lock ping on scroll stage transitions.
   */
  playChapterSnap(stepIndex: number) {
    if (!this.enabled || !this.ctx) return;
    const nowMs = performance.now();
    if (nowMs - this.lastSnapMs < 130) return;
    this.lastSnapMs = nowMs;

    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const freqs = [220, 246.94, 293.66, 329.63, 392.0, 440.0, 493.88, 587.33];
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqs[Math.abs(stepIndex) % freqs.length], now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.019, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.155);
    } catch {
      // Ignore transient Web Audio blocks
    }
  }

  /**
   * 300ms filtered sweep chime triggered on SystemTransitionCurtain view swaps.
   */
  playCurtainTransition() {
    if (!this.enabled || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const filt = this.ctx.createBiquadFilter();
      const gain = this.ctx.createGain();

      osc.type = "triangle";
      osc.frequency.setValueAtTime(165, now);
      osc.frequency.exponentialRampToValueAtTime(330, now + 0.28);

      filt.type = "lowpass";
      filt.frequency.setValueAtTime(420, now);
      filt.frequency.exponentialRampToValueAtTime(1100, now + 0.22);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.024, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.3);

      osc.connect(filt);
      filt.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.32);
    } catch {
      // Ignore transient Web Audio blocks
    }
  }
}

export const AudioEngine = new EvaloAudioEngine();
