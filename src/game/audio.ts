import type { Critter } from "./config";

/**
 * Procedural Web Audio sound kit – no audio files, works fully offline.
 * Oscillators with pitch contours + vibrato for the creature voices, filtered
 * pink noise for fur, glass partials for the jar, and a tiny music-box loop,
 * all through a soft compressor so busy cascades never clip.
 */

interface ToneOpts {
  type?: OscillatorType;
  vol?: number;
  /** Delay before the tone starts, in seconds. */
  at?: number;
  /** Frequency to glide to by the end. */
  to?: number;
  /** Optional intermediate frequency (two-stage squeaks, bubbles). */
  mid?: number;
  /** Fraction of the duration at which `mid` is reached. */
  midAt?: number;
  attack?: number;
  /** Low-pass cutoff in Hz. */
  lp?: number;
  pan?: number;
  /** Vibrato depth in Hz. */
  vib?: number;
  vibRate?: number;
  /** Destination node (defaults to the SFX bus). */
  bus?: AudioNode | null;
}

interface NoiseOpts {
  vol?: number;
  at?: number;
  attack?: number;
  type?: BiquadFilterType;
  freq?: number;
  to?: number;
  q?: number;
  pan?: number;
}

type AudioCtor = typeof AudioContext;

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

const SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760, 2093, 2349.32];

/* ---------- music box loop (C major pentatonic, 4 bars of eighths) ---------- */
const C5 = 523.25;
const D5 = 587.33;
const E5 = 659.25;
const G5 = 783.99;
const A5 = 880;
const MELODY = [
  E5, 0, G5, 0, A5, G5, E5, 0,
  D5, 0, E5, G5, E5, 0, D5, 0,
  C5, 0, E5, 0, G5, A5, G5, 0,
  E5, D5, C5, 0, D5, 0, 0, 0,
];
const BASS: [number, number][] = [
  [130.81, 196],
  [110, 164.81],
  [87.31, 130.81],
  [98, 146.83],
];
const MUSIC_STEP = 0.3;

/** Formants (Hz) of a few vowels, scaled up later for a tiny cute voice. */
const VOWELS: Record<string, [number, number]> = {
  a: [850, 1350],
  e: [480, 2250],
  i: [330, 2750],
  o: [560, 950],
  u: [380, 900],
};

interface VoiceOpts {
  vol?: number;
  at?: number;
  to?: number;
  mid?: number;
  midAt?: number;
  pan?: number;
  vib?: number;
  vibRate?: number;
}

class Sfx {
  enabled = true;
  musicEnabled = true;
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private gates: Record<string, number> = {};
  private musicTimer = 0;
  private musicNext = 0;
  private musicStep = 0;
  /** Fluff Fever speeds the music up and lifts it a whole tone. */
  private musicRate = 1;
  private musicKey = 1;

  /** Must be called from a user gesture before anything can be heard. */
  unlock() {
    if (!this.enabled) return;
    try {
      if (!this.ctx) {
        const w = window as unknown as { AudioContext?: AudioCtor; webkitAudioContext?: AudioCtor };
        const AC = w.AudioContext ?? w.webkitAudioContext;
        if (!AC) return;
        const ctx = new AC();
        const master = ctx.createGain();
        master.gain.value = 0.7;
        if (typeof ctx.createDynamicsCompressor === "function") {
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -14;
          comp.knee.value = 18;
          comp.ratio.value = 4;
          comp.attack.value = 0.003;
          comp.release.value = 0.15;
          master.connect(comp);
          comp.connect(ctx.destination);
        } else {
          master.connect(ctx.destination);
        }
        this.ctx = ctx;
        this.master = master;
        this.noiseBuf = this.makeNoise(ctx, 0.6);
      }
      if (this.ctx.state === "suspended") void this.ctx.resume();
      this.startMusic();
    } catch {
      this.ctx = null;
      this.master = null;
    }
  }

  setEnabled(on: boolean) {
    this.enabled = on;
    if (on) this.unlock();
    else if (this.ctx && this.ctx.state === "running") void this.ctx.suspend();
  }

  /** App went to the background (or came back). */
  setBackground(bg: boolean) {
    const ctx = this.ctx;
    if (!ctx) return;
    try {
      if (bg) {
        if (ctx.state === "running") void ctx.suspend();
      } else if (this.enabled && ctx.state === "suspended") {
        void ctx.resume();
      }
    } catch {
      /* ignore */
    }
  }

  setMusic(on: boolean) {
    this.musicEnabled = on;
    if (on) this.unlock();
    else this.stopMusic();
  }

  private gate(key: string, ms: number) {
    const now = performance.now();
    if (now - (this.gates[key] ?? -1e9) < ms) return false;
    this.gates[key] = now;
    return true;
  }

  private makeNoise(ctx: AudioContext, seconds: number): AudioBuffer | null {
    try {
      const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      let b0 = 0;
      let b1 = 0;
      let b2 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + w * 0.029;
        b1 = 0.985 * b1 + w * 0.032;
        b2 = 0.95 * b2 + w * 0.048;
        d[i] = clamp((b0 + b1 + b2 + w * 0.18) * 1.9, -1, 1);
      }
      return buf;
    } catch {
      return null;
    }
  }

  private live() {
    const ctx = this.ctx;
    return this.enabled && ctx && this.master && ctx.state === "running" ? ctx : null;
  }

  private out(ctx: AudioContext, node: AudioNode, pan: number, bus: AudioNode | null | undefined) {
    const dest = bus ?? this.master;
    if (!dest) return;
    if (pan && typeof ctx.createStereoPanner === "function") {
      const p = ctx.createStereoPanner();
      p.pan.value = clamp(pan, -0.85, 0.85);
      node.connect(p);
      p.connect(dest);
    } else {
      node.connect(dest);
    }
  }

  private tone(freq: number, dur: number, o: ToneOpts = {}) {
    const ctx = this.live();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + Math.max(0, o.at ?? 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = o.type ?? "sine";
      osc.frequency.setValueAtTime(Math.max(24, freq), t0);
      if (o.mid !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(24, o.mid), t0 + dur * clamp(o.midAt ?? 0.4, 0.05, 0.95));
      }
      if (o.to !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(24, o.to), t0 + dur);
      if (o.vib) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = o.vibRate ?? 22;
        lg.gain.value = o.vib;
        lfo.connect(lg);
        lg.connect(osc.frequency);
        lfo.start(t0);
        lfo.stop(t0 + dur + 0.05);
      }
      const vol = Math.max(0.0002, o.vol ?? 0.2);
      const atk = Math.min(dur * 0.45, o.attack ?? 0.006);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + atk);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      if (o.lp) {
        const f = ctx.createBiquadFilter();
        f.type = "lowpass";
        f.frequency.value = o.lp;
        osc.connect(f);
        f.connect(gain);
      } else {
        osc.connect(gain);
      }
      this.out(ctx, gain, o.pan ?? 0, o.bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      /* audio is a nicety – never let it break the game */
    }
  }

  private noise(dur: number, o: NoiseOpts = {}) {
    const ctx = this.live();
    if (!ctx || !this.noiseBuf) return;
    try {
      const t0 = ctx.currentTime + Math.max(0, o.at ?? 0);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = o.type ?? "bandpass";
      f.frequency.setValueAtTime(Math.max(60, o.freq ?? 900), t0);
      if (o.to !== undefined) f.frequency.exponentialRampToValueAtTime(Math.max(60, o.to), t0 + dur);
      f.Q.value = o.q ?? 1.3;
      const gain = ctx.createGain();
      const vol = Math.max(0.0002, o.vol ?? 0.1);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + Math.min(dur * 0.4, o.attack ?? 0.005));
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(gain);
      this.out(ctx, gain, o.pan ?? 0, null);
      const maxOff = Math.max(0, this.noiseBuf.duration - dur - 0.02);
      src.start(t0, Math.random() * maxOff, dur + 0.02);
    } catch {
      /* ignore */
    }
  }

  /** Tiny formant "voice": a buzzy source shaped by two vowel filters. */
  private voice(f0: number, dur: number, from: string, to: string, o: VoiceOpts = {}) {
    const ctx = this.live();
    if (!ctx) return;
    try {
      const t0 = ctx.currentTime + Math.max(0, o.at ?? 0);
      const osc = ctx.createOscillator();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(f0, t0);
      if (o.mid) osc.frequency.exponentialRampToValueAtTime(o.mid, t0 + dur * (o.midAt ?? 0.4));
      if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t0 + dur);
      if (o.vib) {
        const lfo = ctx.createOscillator();
        const lg = ctx.createGain();
        lfo.frequency.value = o.vibRate ?? 26;
        lg.gain.value = o.vib;
        lfo.connect(lg);
        lg.connect(osc.frequency);
        lfo.start(t0);
        lfo.stop(t0 + dur + 0.05);
      }
      const mix = ctx.createGain();
      const va = VOWELS[from] ?? VOWELS.a;
      const vb = VOWELS[to] ?? va;
      for (let k = 0; k < 2; k++) {
        const bp = ctx.createBiquadFilter();
        bp.type = "bandpass";
        bp.Q.value = 7;
        bp.frequency.setValueAtTime(va[k] * 1.4, t0);
        bp.frequency.linearRampToValueAtTime(vb[k] * 1.4, t0 + dur * 0.75);
        osc.connect(bp);
        bp.connect(mix);
      }
      const gain = ctx.createGain();
      const vol = o.vol ?? 0.3;
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.02);
      gain.gain.setValueAtTime(vol, t0 + dur * 0.6);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      mix.connect(gain);
      this.out(ctx, gain, o.pan ?? 0, null);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      /* ignore */
    }
  }

  /** A pretty pitched note whose timbre depends on the floofy tier. */
  private inst(level: number, f: number, at: number, vol: number, pan: number) {
    if (level <= 3) {
      // kalimba
      this.tone(f, 0.5, { vol, at, attack: 0.002, pan });
      this.tone(f * 5.4, 0.09, { vol: vol * 0.16, at, attack: 0.001, pan });
    } else if (level <= 7) {
      // marimba
      this.tone(f, 0.45, { vol, at, attack: 0.002, pan });
      this.tone(f * 4, 0.07, { vol: vol * 0.28, at, attack: 0.001, pan });
    } else if (level <= 11) {
      // bell
      this.tone(f, 1.0, { vol: vol * 0.9, at, attack: 0.002, pan });
      this.tone(f * 2.76, 0.5, { vol: vol * 0.3, at, attack: 0.001, pan });
      this.tone(f * 5.4, 0.22, { vol: vol * 0.12, at, attack: 0.001, pan });
    } else {
      // shimmering celesta
      this.tone(f, 1.1, { type: "triangle", vol: vol * 0.8, at, attack: 0.003, lp: 4200, pan });
      this.tone(f * 2.003, 0.7, { vol: vol * 0.3, at, pan });
      this.tone(f * 3.01, 0.35, { vol: vol * 0.12, at, pan });
    }
  }

  /* ================================================================
   * Music box
   * ================================================================ */

  private startMusic() {
    const ctx = this.ctx;
    if (!ctx || !this.master || this.musicTimer || !this.musicEnabled || !this.enabled) return;
    try {
      const bus = ctx.createGain();
      bus.gain.setValueAtTime(0.0001, ctx.currentTime);
      bus.gain.exponentialRampToValueAtTime(0.55, ctx.currentTime + 2.5);
      bus.connect(this.master);
      this.musicBus = bus;
      this.musicNext = ctx.currentTime + 0.2;
      this.musicTimer = window.setInterval(() => this.musicTick(), 90);
    } catch {
      /* ignore */
    }
  }

  private stopMusic() {
    if (this.musicTimer) window.clearInterval(this.musicTimer);
    this.musicTimer = 0;
    const ctx = this.ctx;
    const bus = this.musicBus;
    this.musicBus = null;
    if (ctx && bus) {
      try {
        bus.gain.cancelScheduledValues(ctx.currentTime);
        bus.gain.setValueAtTime(Math.max(0.0001, bus.gain.value), ctx.currentTime);
        bus.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.4);
        window.setTimeout(() => bus.disconnect(), 600);
      } catch {
        /* ignore */
      }
    }
  }

  private musicTick() {
    const ctx = this.ctx;
    if (!ctx || !this.musicBus) return;
    if (ctx.state !== "running" || document.hidden) {
      this.musicNext = ctx.currentTime + 0.15;
      return;
    }
    while (this.musicNext < ctx.currentTime + 0.4) {
      this.playStep(this.musicStep, this.musicNext - ctx.currentTime);
      this.musicNext += MUSIC_STEP / this.musicRate;
      this.musicStep = (this.musicStep + 1) % MELODY.length;
    }
  }

  private playStep(step: number, at: number) {
    const bus = this.musicBus;
    const key = this.musicKey;
    const f = MELODY[step] * key;
    const bar = Math.floor(step / 8) % BASS.length;
    const inBar = step % 8;
    if (f) {
      this.tone(f, 0.55, { vol: 0.07, at, attack: 0.004, bus });
      this.tone(f * 2, 0.32, { vol: 0.018, at, attack: 0.003, bus });
      // soft harmony a sixth below on the strong beats
      if (inBar % 2 === 0) this.tone(f * 0.6, 0.5, { type: "triangle", vol: 0.025, at, lp: 1800, bus });
    }
    if (inBar === 0) {
      // warm pad chord under each bar
      const root = BASS[bar][0] * key;
      const fifth = BASS[bar][1] * key;
      for (const pf of [root * 2, root * 2.52, fifth * 2]) {
        this.tone(pf, 2.3, { type: "triangle", vol: 0.016, at, attack: 0.4, lp: 1000, bus });
      }
    }
    // gentle shaker on the off-beats
    if (inBar % 2 === 1) this.noiseOn(bus, at, 0.05, 6000, 0.012);
    if (inBar === 0) this.tone(BASS[bar][0] * key, 0.9, { type: "triangle", vol: 0.07, at, lp: 700, bus });
    if (inBar === 4) this.tone(BASS[bar][1] * key, 0.7, { type: "triangle", vol: 0.05, at, lp: 700, bus });
    if (inBar === 7 && bar % 2 === 1) this.tone(f ? f * 2 : 1567.98, 0.4, { vol: 0.02, at, bus });
  }

  private noiseOn(bus: AudioNode | null, at: number, dur: number, freq: number, vol: number) {
    const ctx = this.live();
    if (!ctx || !this.noiseBuf || !bus) return;
    try {
      const t0 = ctx.currentTime + Math.max(0, at);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = freq;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.005);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(gain);
      gain.connect(bus);
      src.start(t0, Math.random() * 0.4, dur + 0.02);
    } catch {
      /* ignore */
    }
  }

  /* ================================================================
   * Effects
   * ================================================================ */

  click() {
    this.tone(540, 0.055, { vol: 0.14, to: 1180, attack: 0.003 });
    this.noise(0.03, { freq: 1800, to: 2800, q: 2, vol: 0.04 });
  }

  /** Soft fur rustle while sliding the floofy over the jar. */
  aim(pan = 0) {
    if (!this.gate("aim", 80)) return;
    this.noise(0.035, { freq: 1100, to: 1500, q: 1.6, vol: 0.03, pan: pan * 0.5 });
  }

  /** A new floofy pops into the holder. */
  spawn(level = 0) {
    if (!this.gate("spawn", 60)) return;
    const k = Math.pow(0.95, level);
    this.tone(320 * k, 0.11, { vol: 0.07, mid: 760 * k, midAt: 0.55, to: 640 * k });
    this.noise(0.05, { freq: 2000, to: 3200, q: 1.5, vol: 0.025 });
  }

  /** Airy "fwip-bloop" when letting go. */
  drop(level = 0, pan = 0) {
    const k = Math.pow(0.95, Math.min(level, 8));
    pan *= 0.55;
    this.noise(0.12, { freq: 1300 * k, to: 360 * k, q: 1.2, vol: 0.09, attack: 0.008, pan });
    this.tone(560 * k, 0.13, { vol: 0.16, mid: 660 * k, midAt: 0.18, to: 210 * k, pan });
    this.tone(1120 * k, 0.08, { type: "triangle", vol: 0.04, to: 430 * k, pan });
  }

  /** Plush thud + springy boing, with a glass "tink" if it hit the jar. */
  land(strength: number, level = 0, glass = false, pan = 0) {
    const s = clamp(strength, 0.08, 1);
    pan *= 0.6;
    if (glass && this.gate("glass", 65)) {
      const gf = 1860 + ((level * 73) % 320);
      const gv = (0.022 + s * 0.055) * Math.pow(0.96, level * 0.5);
      this.tone(gf, 0.09, { vol: gv, to: gf * 0.992, attack: 0.002, pan });
      this.tone(gf * 2.76, 0.05, { vol: gv * 0.4, attack: 0.002, pan });
    }
    if (!this.gate("land", 58)) return;
    const k = Math.pow(0.91, Math.min(level, 11));
    const base = (165 + s * 35) * k;
    this.tone(base, 0.1 + (1 - k) * 0.05, { vol: 0.09 + s * 0.15, to: Math.max(36, base * 0.44), attack: 0.004, pan });
    this.noise(0.06, { freq: 520 * k, to: 240 * k, q: 1.1, vol: 0.035 + s * 0.06, pan });
    this.noise(0.09, { type: "lowpass", freq: 900 * k, to: 300 * k, q: 0.7, vol: 0.03 + s * 0.04, pan, attack: 0.01 });
    if (s > 0.28) {
      const f = 250 * Math.pow(0.93, level);
      this.tone(f, 0.18, { vol: 0.05 * s, mid: f * 1.7, midAt: 0.3, to: f * 1.05, vib: f * 0.05, vibRate: 16, pan });
    }
  }

  /** Squeaky plush toy "squee-squee!" when a plushie gets squeezed under a new arrival. */
  squeak(level = 0, pan = 0, strength = 0.5) {
    if (!this.gate("squeak", 140)) return;
    const s = clamp(strength, 0.1, 1);
    pan *= 0.6;
    const f = clamp(1150 * Math.pow(0.94, level), 420, 1250) * (0.94 + Math.random() * 0.12);
    const toy = (at: number, k: number) => {
      this.tone(f * k, 0.11, { type: "square", vol: 0.028 + s * 0.03, mid: f * k * 1.45, midAt: 0.4, to: f * k * 1.1, lp: 2600, vib: 45, vibRate: 34, pan, at });
      this.tone(f * k * 0.5, 0.11, { type: "triangle", vol: 0.05 + s * 0.04, mid: f * k * 0.72, midAt: 0.4, to: f * k * 0.55, pan, at });
    };
    toy(0, 1);
    if (s > 0.35) toy(0.13, 1.12);
    this.noise(0.05, { freq: 2800, to: 3800, q: 3, vol: 0.02 + s * 0.02, pan });
  }

  /** Little springy "boing" when an idle floofy hops. */
  hop(level = 0, pan = 0) {
    if (!this.gate("hop", 150)) return;
    const f = 330 * Math.pow(0.94, level) * (0.95 + Math.random() * 0.1);
    this.tone(f, 0.2, { vol: 0.045, mid: f * 1.9, midAt: 0.3, to: f * 1.25, vib: f * 0.06, vibRate: 18, pan: pan * 0.6 });
  }

  /** Fur brushing against fur while rolling. */
  rustle(pan = 0, amount = 0.5) {
    if (!this.gate("rustle", 110)) return;
    this.noise(0.07, { freq: 2400, to: 1500, q: 0.8, vol: 0.018 + clamp(amount, 0, 1) * 0.03, pan: pan * 0.6 });
  }

  /** Sleepy yawn when a floofy dozes off. */
  yawn(level = 0, pan = 0) {
    if (!this.gate("yawn", 2600)) return;
    const f = 520 * Math.pow(0.95, level);
    this.tone(f, 0.65, {
      type: "triangle",
      vol: 0.05,
      mid: f * 1.25,
      midAt: 0.25,
      to: f * 0.58,
      vib: 12,
      vibRate: 6,
      lp: 1500,
      attack: 0.08,
      pan: pan * 0.6,
    });
  }

  /** "Hee-hee-hee" for big combos. */
  giggle(pan = 0) {
    if (!this.gate("giggle", 450)) return;
    [900, 840, 780].forEach((f, i) =>
      this.voice(f, 0.09, "e", "i", { at: i * 0.085, vol: 0.2, mid: f * 1.25, midAt: 0.3, pan: pan * 0.5 }),
    );
  }

  /**
   * The signature floofy squeal: "Eeee!". Three flavours (rising "wheee",
   * excited trill, and a bouncy "ee-ee") so it never gets samey.
   */
  eee(level = 0, pan = 0, at = 0) {
    if (!this.gate("eee", 200)) return;
    const k = Math.pow(0.96, Math.min(level, 10)) * (0.94 + Math.random() * 0.12);
    const kind = Math.floor(Math.random() * 4);
    if (kind === 3) {
      // "Eeee-hee!"
      this.voice(880 * k, 0.26, "i", "i", { mid: 1240 * k, midAt: 0.4, to: 1180 * k, vol: 0.23, vib: 26, pan, at });
      this.voice(1050 * k, 0.09, "e", "i", { to: 1200 * k, vol: 0.18, pan, at: at + 0.28 });
      return;
    }
    if (kind === 0) {
      this.voice(820 * k, 0.34, "i", "i", { mid: 1180 * k, midAt: 0.35, to: 1320 * k, vol: 0.24, vib: 22, pan, at });
    } else if (kind === 1) {
      this.voice(980 * k, 0.3, "e", "i", { to: 1240 * k, vol: 0.22, vib: 60, pan, at });
    } else {
      this.voice(900 * k, 0.12, "i", "i", { to: 1150 * k, vol: 0.22, pan, at });
      this.voice(1000 * k, 0.16, "i", "i", { to: 1300 * k, vol: 0.22, vib: 30, pan, at: at + 0.14 });
    }
  }

  /**
   * Every plush has its own little voice. `level` lowers the pitch a touch
   * for bigger plushies so the family sounds like a family.
   */
  critter(kind: Critter = "eee", level = 0, pan = 0, at = 0) {
    if (kind === "eee") {
      this.eee(level, pan, at);
      return;
    }
    if (!this.gate("critter", 180)) return;
    const k = Math.pow(0.965, Math.min(level, 14)) * (0.95 + Math.random() * 0.1);
    switch (kind) {
      case "peep":
        for (let i = 0; i < 3; i++) this.tone(2500 * k, 0.06, { vol: 0.08, mid: 3300 * k, midAt: 0.5, to: 2800 * k, pan, at: at + i * 0.08 });
        break;
      case "squeak":
        this.tone(1900 * k, 0.07, { type: "triangle", vol: 0.08, mid: 2500 * k, midAt: 0.4, to: 2100 * k, pan, at });
        this.tone(2100 * k, 0.07, { type: "triangle", vol: 0.07, mid: 2700 * k, midAt: 0.4, to: 2200 * k, pan, at: at + 0.09 });
        break;
      case "mew":
        this.voice(720 * k, 0.34, "i", "u", { mid: 980 * k, midAt: 0.3, to: 620 * k, vol: 0.24, vib: 14, vibRate: 7, pan, at });
        break;
      case "yip":
        this.voice(820 * k, 0.09, "a", "u", { to: 560 * k, vol: 0.24, pan, at });
        this.voice(880 * k, 0.1, "a", "u", { to: 600 * k, vol: 0.24, pan, at: at + 0.13 });
        break;
      case "ribbit":
        this.voice(240 * k, 0.12, "i", "u", { to: 210 * k, vol: 0.26, vib: 70, vibRate: 38, pan, at });
        this.voice(300 * k, 0.14, "i", "i", { to: 260 * k, vol: 0.26, vib: 70, vibRate: 38, pan, at: at + 0.16 });
        break;
      case "oink":
        this.noise(0.08, { type: "lowpass", freq: 700, q: 2, vol: 0.08, pan, at });
        this.voice(320 * k, 0.2, "o", "i", { mid: 440 * k, midAt: 0.25, to: 280 * k, vol: 0.26, vib: 40, vibRate: 30, pan, at: at + 0.04 });
        break;
      case "hum":
        this.voice(260 * k, 0.4, "u", "u", { mid: 320 * k, midAt: 0.4, to: 280 * k, vol: 0.22, vib: 10, vibRate: 5, pan, at });
        this.tone(520 * k, 0.4, { vol: 0.03, mid: 640 * k, midAt: 0.4, to: 560 * k, pan, at });
        break;
      case "grr":
        this.voice(210 * k, 0.32, "o", "u", { mid: 260 * k, midAt: 0.3, to: 190 * k, vol: 0.24, vib: 22, vibRate: 34, pan, at });
        this.noise(0.25, { type: "lowpass", freq: 500, q: 1, vol: 0.05, pan, at });
        break;
      case "honk":
        this.voice(520 * k, 0.14, "a", "a", { to: 480 * k, vol: 0.24, vib: 12, pan, at });
        this.voice(600 * k, 0.16, "a", "o", { to: 520 * k, vol: 0.24, vib: 12, pan, at: at + 0.17 });
        break;
      case "hoo":
        for (let i = 0; i < 2; i++) this.voice(440 * k, 0.24, "u", "u", { to: 380 * k, vol: 0.24, pan, at: at + i * 0.3 });
        break;
      case "rawr":
        this.voice(380 * k, 0.38, "a", "o", { mid: 540 * k, midAt: 0.3, to: 300 * k, vol: 0.26, vib: 24, vibRate: 30, pan, at });
        this.noise(0.3, { freq: 600, to: 300, q: 0.8, vol: 0.06, pan, at });
        break;
      case "neigh":
        this.voice(980 * k, 0.5, "i", "e", { mid: 1150 * k, midAt: 0.2, to: 620 * k, vol: 0.22, vib: 90, vibRate: 16, pan, at });
        [1568, 2093, 2637].forEach((f, i) => this.tone(f, 0.3, { vol: 0.04, pan, at: at + 0.35 + i * 0.05 }));
        break;
      case "blub":
        for (let i = 0; i < 3; i++) {
          const f = (320 + Math.random() * 200) * k;
          this.tone(f, 0.07, { vol: 0.14, to: f * 2.6, attack: 0.003, pan, at: at + i * 0.07 + Math.random() * 0.03 });
        }
        break;
      case "baa":
        this.voice(440 * k, 0.5, "e", "a", { to: 400 * k, vol: 0.24, vib: 40, vibRate: 9, pan, at });
        break;
      case "chime":
        [1046.5, 1318.51, 1567.98, 2093].forEach((f, i) => this.tone(f * k, 0.5, { vol: 0.06, attack: 0.002, pan, at: at + i * 0.06 }));
        this.noise(0.4, { type: "highpass", freq: 6000, vol: 0.03, pan, at });
        break;
      case "chirp":
        for (let i = 0; i < 4; i++) {
          this.noise(0.025, { freq: 3500, q: 4, vol: 0.06, pan, at: at + i * 0.06 });
          this.tone(1700 * k, 0.04, { type: "triangle", vol: 0.05, to: 2300 * k, pan, at: at + i * 0.06 });
        }
        break;
      case "sniff":
        for (let i = 0; i < 3; i++) this.noise(0.06, { freq: 2200, to: 3200, q: 1.5, vol: 0.08, pan, at: at + i * 0.09 });
        this.voice(700 * k, 0.12, "e", "i", { to: 900 * k, vol: 0.16, pan, at: at + 0.3 });
        break;
      case "seal":
        this.voice(520 * k, 0.12, "a", "o", { to: 420 * k, vol: 0.24, pan, at });
        this.voice(560 * k, 0.12, "a", "o", { to: 440 * k, vol: 0.24, pan, at: at + 0.15 });
        break;
      case "whale":
        this.tone(380 * k, 0.7, { type: "triangle", vol: 0.1, mid: 680 * k, midAt: 0.45, to: 460 * k, vib: 8, vibRate: 5, attack: 0.08, lp: 1800, pan, at });
        this.voice(400 * k, 0.6, "u", "o", { mid: 620 * k, midAt: 0.45, to: 480 * k, vol: 0.12, pan, at });
        break;
      case "yum":
        this.voice(520 * k, 0.14, "u", "u", { to: 560 * k, vol: 0.22, pan, at });
        this.voice(620 * k, 0.24, "i", "u", { mid: 760 * k, midAt: 0.3, to: 560 * k, vol: 0.24, pan, at: at + 0.15 });
        break;
      case "nom":
        for (let i = 0; i < 2; i++) this.voice(480 * k, 0.11, "o", "u", { to: 420 * k, vol: 0.22, pan, at: at + i * 0.15 });
        break;
      case "fizz":
        this.noise(0.25, { type: "highpass", freq: 4500, vol: 0.05, pan, at });
        for (let i = 0; i < 5; i++) {
          const f = (900 + Math.random() * 900) * k;
          this.tone(f, 0.05, { vol: 0.06, to: f * 1.8, attack: 0.002, pan, at: at + i * 0.05 });
        }
        break;
    }
  }

  /** A golden floofy appears! */
  golden() {
    [1318.51, 1567.98, 2093, 2637].forEach((f, i) => this.tone(f, 0.45, { vol: 0.06, at: i * 0.05, attack: 0.002 }));
    this.noise(0.5, { type: "highpass", freq: 6000, vol: 0.04, attack: 0.05 });
    this.eee(0, 0, 0.12);
  }

  /** Rainbow wildcard sparkle. */
  rainbow() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093].forEach((f, i) =>
      this.tone(f, 0.3, { type: "triangle", vol: 0.07, at: i * 0.04, pan: (i - 3) * 0.2 }),
    );
    this.eee(2, 0, 0.25);
  }

  /** Glass jar rattling with a surprised "whoa". */
  shakeJar() {
    for (let i = 0; i < 9; i++) {
      const f = 1700 + Math.random() * 900;
      this.tone(f, 0.07, { vol: 0.04, at: i * 0.045, attack: 0.001, pan: (Math.random() - 0.5) * 1.4 });
    }
    this.noise(0.45, { freq: 900, to: 1600, q: 0.7, vol: 0.09, attack: 0.02 });
    this.tone(90, 0.4, { vol: 0.14, to: 60 });
    this.voice(520, 0.4, "o", "a", { mid: 700, midAt: 0.3, to: 480, vol: 0.2, at: 0.05 });
  }

  /** Popping a floofy with the Pop tool. */
  popBall(level = 0, pan = 0) {
    const f = 700 * Math.pow(0.93, level);
    this.tone(f * 0.5, 0.12, { vol: 0.3, mid: f * 0.4, midAt: 0.15, to: f * 1.6, attack: 0.002, pan });
    this.noise(0.18, { freq: 900, to: 3800, q: 1.2, vol: 0.14, pan });
    this.tone(160, 0.15, { vol: 0.18, to: 60, pan });
    this.eee(level, pan, 0.06);
  }

  /** Fluff Fever on/off. */
  fever(on: boolean) {
    this.musicRate = on ? 1.5 : 1;
    this.musicKey = on ? 1.1225 : 1;
    if (on) {
      for (let i = 0; i < 12; i++) this.tone(400 * Math.pow(1.12, i), 0.12, { type: "triangle", vol: 0.06, at: i * 0.035 });
      this.noise(0.6, { freq: 600, to: 5000, q: 0.8, vol: 0.08, attack: 0.3 });
      this.eee(0, 0, 0.4);
    } else {
      [1046.5, 783.99, 659.25].forEach((f, i) => this.tone(f, 0.3, { type: "triangle", vol: 0.07, at: i * 0.08 }));
    }
  }

  /** Sticker unlocked! */
  sticker() {
    [783.99, 987.77, 1174.66, 1567.98].forEach((f, i) => this.tone(f, 0.4, { vol: 0.08, at: i * 0.07, attack: 0.002 }));
    this.tone(3135.96, 0.5, { vol: 0.03, at: 0.3 });
  }

  /** Opening the daily gift. */
  gift() {
    this.noise(0.25, { freq: 1500, to: 4000, q: 0.9, vol: 0.08 });
    [659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => this.tone(f, 0.35, { type: "triangle", vol: 0.1, at: 0.1 + i * 0.06 }));
    window.setTimeout(() => this.yay(0), 380);
  }

  /** Drum roll while a gift box shakes. */
  giftShake() {
    this.noise(0.75, { type: "bandpass", freq: 160, to: 520, q: 0.9, vol: 0.15, attack: 0.55 });
    for (let i = 0; i < 7; i++) this.tone(280 + i * 45, 0.05, { type: "triangle", vol: 0.05, at: i * 0.1 });
  }

  /** The box bursts open – bigger fanfare for rarer gifts (tier 0..3). */
  giftOpen(tier: number) {
    this.tone(200, 0.13, { vol: 0.3, mid: 170, midAt: 0.2, to: 950, attack: 0.002 });
    this.noise(0.3, { freq: 900, to: 4800, q: 0.8, vol: 0.15 });
    this.tone(90, 0.3, { vol: 0.2, to: 50 });
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093];
    const n = Math.min(notes.length, 3 + tier);
    for (let i = 0; i < n; i++) {
      const at = 0.08 + i * 0.07;
      this.tone(notes[i], 0.45, { type: "triangle", vol: 0.12, at, lp: 3800, pan: (i - n / 2) * 0.18 });
      this.tone(notes[i] * 2, 0.25, { vol: 0.04, at: at + 0.01 });
    }
    if (tier >= 2) this.noise(1.3, { type: "highpass", freq: 5200, vol: 0.07, at: 0.1, attack: 0.005 });
    if (tier >= 3) {
      [1567.98, 2093, 2637.02, 3135.96].forEach((f, i) => this.tone(f, 0.5, { vol: 0.05, at: 0.5 + i * 0.06 }));
    }
    window.setTimeout(() => (tier >= 2 ? this.yay(0) : this.eee(0, 0)), 420);
  }

  /** Happy little "yay!" */
  yay(pan = 0) {
    if (!this.gate("yay", 500)) return;
    this.voice(620, 0.36, "i", "a", { mid: 860, midAt: 0.3, to: 720, vib: 24, vol: 0.26, pan });
  }

  /** Twinkly chime for heart-eyes moments. */
  love(pan = 0) {
    if (!this.gate("love", 300)) return;
    [1318.51, 1567.98, 2093].forEach((f, i) => this.tone(f, 0.4, { vol: 0.06, at: i * 0.06, attack: 0.002, pan }));
    // tiny "mwah!" kiss
    this.voice(700, 0.16, "u", "a", { mid: 900, midAt: 0.5, to: 760, vol: 0.18, pan, at: 0.05 });
    this.noise(0.03, { freq: 3000, q: 2, vol: 0.05, pan, at: 0.04 });
  }

  /** Tiny glint on the fur. */
  glint(pan = 0) {
    if (!this.gate("glint", 700)) return;
    this.tone(2637 + Math.random() * 600, 0.18, { vol: 0.018, attack: 0.002, pan });
  }

  /** Level complete! Drum roll, brassy chord, cymbal, sparkles and a "yay". */
  levelUp(stage: number) {
    const key = Math.pow(2, ((stage * 2) % 7) / 12);
    this.noise(0.45, { type: "bandpass", freq: 220, to: 420, q: 0.8, vol: 0.16, attack: 0.35 });
    const chord = [523.25, 659.25, 783.99, 1046.5].map((f) => f * key);
    chord.forEach((f, i) => {
      const at = 0.42 + i * 0.07;
      this.tone(f, 0.9, { type: "sawtooth", vol: 0.05, at, attack: 0.02, lp: 2200 });
      this.tone(f, 1.1, { type: "triangle", vol: 0.08, at, attack: 0.01 });
    });
    this.tone(chord[0] / 2, 1.0, { type: "triangle", vol: 0.12, at: 0.42 });
    this.noise(1.2, { type: "highpass", freq: 5000, vol: 0.07, at: 0.42, attack: 0.005 });
    for (let i = 0; i < 8; i++) {
      this.tone(chord[i % 4] * 2, 0.25, { vol: 0.04, at: 0.7 + i * 0.05, pan: ((i % 5) - 2) * 0.25 });
    }
    window.setTimeout(() => this.yay(0), 650);
    window.setTimeout(() => this.eee(0, 0), 1050);
  }

  /** Bubble pop + sub thump + fur poof + happy coo + combo chime. */
  merge(level: number, combo: number, pan = 0) {
    pan *= 0.55;
    const idx = Math.min(SCALE.length - 1, Math.max(0, combo - 1 + Math.floor(level / 4)));
    const f = SCALE[idx];
    const sub = Math.max(65, 195 - level * 8);
    this.tone(sub, 0.17, { vol: 0.24, to: Math.max(38, sub * 0.38), attack: 0.004, pan });
    this.tone(f * 0.48, 0.11, { vol: 0.27, mid: f * 0.42, midAt: 0.2, to: f * 1.18, attack: 0.003, pan });
    this.noise(0.1, { freq: 680, to: 2400, q: 1.5, vol: 0.11, attack: 0.004, pan });
    const coo = clamp(780 * Math.pow(0.93, level) + Math.min(combo, 6) * 28, 300, 980);
    this.tone(coo, 0.17, {
      type: "triangle",
      vol: 0.12,
      at: 0.03,
      mid: coo * 1.42,
      midAt: 0.52,
      to: coo * 1.16,
      attack: 0.012,
      lp: 2200,
      vib: 18,
      vibRate: 26,
      pan,
    });
    // Rising major triad on the tier's instrument (kalimba → marimba → bells → celesta).
    [1, 1.2599, 1.4983].forEach((m, i) => this.inst(level, f * m, 0.035 + i * 0.045, 0.13, pan + (i - 1) * 0.15));
    if (combo >= 2) {
      const steps = Math.min(5, combo + 1);
      for (let i = 0; i < steps; i++) {
        const sf = SCALE[Math.min(SCALE.length - 1, idx + i)];
        this.tone(sf * 2, 0.18, { vol: 0.055 * Math.pow(0.88, i), at: 0.17 + i * 0.045, pan });
      }
    }
    if (combo >= 3) this.giggle(pan);
  }

  discover() {
    [523.25, 659.25, 783.99, 987.77, 1318.51].forEach((f, i) => {
      const at = 0.06 + i * 0.065;
      this.tone(f, 0.28, { type: "triangle", vol: 0.13, at, lp: 3600, pan: (i - 2) * 0.2 });
      this.tone(f * 2, 0.22, { vol: 0.05, at: at + 0.01, pan: (i - 2) * 0.2 });
    });
  }

  /** Worried "uh-oh" when the jar is close to overflowing. */
  warn() {
    this.voice(560, 0.15, "a", "o", { to: 520, vol: 0.2 });
    this.voice(430, 0.24, "o", "o", { to: 360, vol: 0.22, at: 0.18, vib: 10 });
    this.tone(540, 0.14, { type: "triangle", vol: 0.05, to: 500, lp: 1500 });
  }

  pop(i: number) {
    const f = 340 * Math.pow(1.055, Math.min(i, 28));
    const pan = ((i % 5) - 2) * 0.22;
    this.tone(f * 0.62, 0.075, { vol: 0.15, mid: f * 0.55, midAt: 0.2, to: f * 1.48, attack: 0.003, pan });
    this.noise(0.045, { freq: f * 1.2, to: f * 2.4, q: 1.8, vol: 0.055, pan });
  }

  gameOver() {
    [659.25, 587.33, 493.88, 392].forEach((f, i) => {
      this.tone(f, 0.34, { type: "triangle", vol: 0.15, at: i * 0.14, lp: 2000 });
      this.tone(f * 0.5, 0.36, { vol: 0.09, at: i * 0.14 });
    });
  }

  best() {
    [523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98].forEach((f, i) => {
      const at = i * 0.078;
      this.tone(f, 0.32, { type: "triangle", vol: 0.15, at, lp: 3800, pan: (i - 2.5) * 0.16 });
      this.tone(f * 1.5, 0.24, { vol: 0.06, at: at + 0.015, pan: (i - 2.5) * 0.16 });
    });
  }
}

export const sfx = new Sfx();
