import {
  DANGER_Y,
  GOAL_LEVEL,
  HOLD_Y,
  JAR_CORNER_R,
  LEVELS,
  MAX_LEVEL,
  WALL,
  WORLD_H,
  WORLD_W,
  getCollection,
  pickSpawnLevel,
  stageForScore,
} from "./config";
import { sfx } from "./audio";
import { FONT, drawFloofy, drawHeart, drawStar, type Mood } from "./sprites";
import { clearSave, writeSave, type SaveData } from "./storage";
import { buzz } from "./native";
import { t } from "../i18n";

export type Phase = "menu" | "playing" | "paused" | "revive" | "ending" | "over";

export interface HudState {
  score: number;
  next: number;
  maxLevel: number;
  combo: number;
  /** Current level (stage) of the run. */
  stage: number;
}

export interface RunResult {
  score: number;
  maxLevel: number;
  merges: number;
  bestCombo: number;
  drops: number;
}

export interface GameCallbacks {
  onHud: (h: HudState) => void;
  onPhase: (p: Phase) => void;
  onGameOver: (r: RunResult) => void;
  onPauseKey: () => void;
  /** Gameplay moments (stickers, rewards). */
  onEvent?: (e: GameEvent) => void;
  /** Fluff meter 0..1 and whether Fever is active (called only when it changes). */
  onMeter?: (meter: number, fever: boolean) => void;
}

export type GameEvent =
  | { type: "merge"; level: number; combo: number; golden: boolean; rainbow: boolean }
  | { type: "levelup"; stage: number }
  | { type: "fever" }
  | { type: "popped" }
  | { type: "gameover"; score: number };

const FEVER_TIME = 10;
const GOLDEN_CHANCE = 0.05;

/* ---------- tuning ---------- */
const TAU = Math.PI * 2;
const STEP = 1 / 120;
const SUBSTEPS = 4;
/** Velocity solver passes per sub-step. */
const ITERATIONS = 3;
const GRAVITY = 1900;
const RESTITUTION = 0.4;
const WALL_REST = 0.44;
/** Below this approach speed contacts are perfectly soft (no bounce). */
const REST_SPEED = 90;
const IMPACT_SPEED = 115;
const FRICTION = 0.45;
const WALL_FRICTION = 0.38;
const CORRECTION = 0.6;
const SLOP = 0.15;
const LIN_DAMP = Math.exp((-0.22 * STEP) / SUBSTEPS);
const ANG_DAMP = Math.exp((-1.4 * STEP) / SUBSTEPS);
const MAX_SPIN = 30;
const MASS_K = 400;
const GROW_TIME = 0.2;
/** A freshly merged floofy must be this grown before it can merge again. */
const MERGE_READY = 0.7;
const COMBO_WINDOW = 0.6;
const DROP_COOLDOWN = 0.42;
const DANGER_LIMIT = 3;
const DANGER_GRACE = 1.1;
const SQ_K = 520;
const SQ_C = 6.2;
/** Idle hop: crouch, then a little jump. */
const HOP_PREP = 0.11;
const HOP_AIR = 0.46;
const HOP_DUR = HOP_PREP + HOP_AIR;
const MAX_PARTICLES = 460;
const CONFETTI = ["#ff5c9d", "#ffd84a", "#5bc0ff", "#7ed957", "#b47bff", "#ff8a4c", "#ffffff"];
const FLOOR_INSET = 6;

const PRAISE: Record<number, "praise0" | "praise1" | "praise2" | "praise3" | "praise4" | "praise5"> = {
  2: "praise0",
  3: "praise1",
  4: "praise2",
  5: "praise5",
  7: "praise3",
  10: "praise4",
};

interface Ball {
  id: number;
  level: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  w: number;
  r: number;
  startR: number;
  targetR: number;
  grow: number;
  /** Inverse mass. */
  im: number;
  tilt: number;
  sq: number;
  sqV: number;
  sqNx: number;
  sqNy: number;
  mood: Mood;
  moodT: number;
  restT: number;
  sleepAt: number;
  blinkT: number;
  nextBlink: number;
  winkT: number;
  nextWink: number;
  age: number;
  /** Dropped but has not touched anything yet. */
  fresh: boolean;
  dead: boolean;
  contact: boolean;
  danger: boolean;
  /** Something is resting on top of this floofy. */
  covered: boolean;
  /** Support load in "g"s (1 = just its own weight). */
  load: number;
  loadInst: number;
  loadAcc: number;
  /** Visual flattening from being squeezed. */
  press: number;
  breathPh: number;
  breathRate: number;
  /** Time into the current hop, -1 when not hopping. */
  hopT: number;
  hopH: number;
  nextHop: number;
  wasSleepy: boolean;
  /** Cooldown before this floofy can react to being squeezed again. */
  squeezeCd: number;
  glintT: number;
  /** Rare sparkly floofy worth ×5. */
  golden: boolean;
  /** Wildcard: merges with whatever it touches first. */
  rainbow: boolean;
}

interface Visual {
  dy: number;
  sx: number;
  sy: number;
}

interface Particle {
  /** 0 = fluff puff, 1 = twinkle, 2 = ring, 3 = fur strand, 4 = heart, 5 = confetti, 6 = glint */
  kind: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  grow: number;
  life: number;
  max: number;
  color: string;
  rot: number;
  vr: number;
}

interface Popup {
  x: number;
  y: number;
  text: string;
  size: number;
  fill: string;
  stroke: string;
  life: number;
  max: number;
  rise: number;
}

/** Which level's look the rainbow wildcard borrows. */
const rainbowSkin = () => (getCollection() === "floofies" ? 16 : 17);
const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);
const normPan = (x: number) => clamp((x - WORLD_W / 2) / (WORLD_W / 2), -1, 1);
const easeOutBack = (t: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const p = t - 1;
  return 1 + c3 * p * p * p + c1 * p * p;
};

/** Traces the main body contour of the glass jar (below the neck/rim). */
function traceJarBody(ctx: CanvasRenderingContext2D, inset = 0) {
  const L = WALL - 2 + inset;
  const R = WORLD_W - WALL + 2 - inset;
  const B = WORLD_H - FLOOR_INSET - inset;
  const neckY = 92;
  const shoulderY = 128;
  const neckInset = 12;
  const cr = Math.max(12, JAR_CORNER_R - inset);

  ctx.beginPath();
  ctx.moveTo(L + neckInset, neckY);
  // Left shoulder curve out to left jar wall
  ctx.bezierCurveTo(L + neckInset, neckY + 14, L, shoulderY - 12, L, shoulderY);
  // Left wall down to rounded bottom-left corner
  ctx.lineTo(L, B - cr);
  ctx.quadraticCurveTo(L, B, L + cr, B);
  // Flat bottom across to bottom-right corner
  ctx.lineTo(R - cr, B);
  ctx.quadraticCurveTo(R, B, R, B - cr);
  // Right wall up to right shoulder
  ctx.lineTo(R, shoulderY);
  ctx.bezierCurveTo(R, shoulderY - 12, R - neckInset, neckY + 14, R - neckInset, neckY);
}

/**
 * Clip region for floofies: open air above the jar mouth, then strictly inside
 * the inner glass wall of the jar so fur never pokes outside the glass.
 */
function traceJarClip(ctx: CanvasRenderingContext2D) {
  const inset = 1.5;
  const L = WALL - 2 + inset;
  const R = WORLD_W - WALL + 2 - inset;
  const B = WORLD_H - FLOOR_INSET - inset;
  const neckY = 92;
  const shoulderY = 128;
  const neckInset = 12;
  const cr = Math.max(12, JAR_CORNER_R - inset);

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(WORLD_W, 0);
  ctx.lineTo(WORLD_W, 76);
  ctx.lineTo(R - neckInset, 76);
  ctx.lineTo(R - neckInset, neckY);
  ctx.bezierCurveTo(R - neckInset, neckY + 14, R, shoulderY - 12, R, shoulderY);
  ctx.lineTo(R, B - cr);
  ctx.quadraticCurveTo(R, B, R - cr, B);
  ctx.lineTo(L + cr, B);
  ctx.quadraticCurveTo(L, B, L, B - cr);
  ctx.lineTo(L, shoulderY);
  ctx.bezierCurveTo(L, shoulderY - 12, L + neckInset, neckY + 14, L + neckInset, neckY);
  ctx.lineTo(L + neckInset, 76);
  ctx.lineTo(0, 76);
  ctx.closePath();
}

export class FloofGame {
  phase: Phase = "menu";

  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly cb: GameCallbacks;
  private reduceMotion: boolean;
  private revived = false;

  private scale = 1;
  private dpr = 1;
  private lastDraw = 0;
  private raf = 0;
  private last = 0;
  private acc = 0;
  private time = 0;
  private dirty = true;
  private hudDirty = true;

  private balls: Ball[] = [];
  private mergeQueue: Ball[] = [];
  private particles: Particle[] = [];
  private popups: Popup[] = [];
  private nextId = 1;

  private score = 0;
  private combo = 0;
  private lastMergeAt = -99;
  private merges = 0;
  private bestCombo = 0;
  private drops = 0;
  private maxLevel = 0;

  private current: number | null = null;
  private nextLevel = 0;
  private cooldown = 0;
  private heldT = 1;
  private pendingDrop = false;
  private aimX = WORLD_W / 2;
  private heldX = WORLD_W / 2;
  private lastAimSoundX = WORLD_W / 2;
  private aiming = false;
  private pointerId = -1;
  private keyLeft = false;
  private keyRight = false;

  private dangerT = 0;
  private warnBeep = 0;
  private shake = 0;
  private saveTimer = 0;

  private decorLeft = 0;
  private decorTimer = 0;

  private endQueue: Ball[] = [];
  private endTimer = 0;
  private endGap = 0.05;
  private endCount = 0;
  private endDone = false;

  // Power-ups & Fluff Fever
  private currentGolden = false;
  private currentRainbow = false;
  private pendingRainbow = false;
  private popArmed = false;
  private meter = 0;
  /** Current level of the run (climbs with the score). */
  private stage = 1;
  /** Lifetime XP earned before this run (the Fluff Level spans every game). */
  private xpBase = 0;
  private fever = 0;
  private sentMeter = -1;
  private sentFever = false;

  // Contact buffers (re-used every sub-step, no garbage).
  private cap = 0;
  private cA = new Int32Array(0);
  private cB = new Int32Array(0);
  private cNx = new Float64Array(0);
  private cNy = new Float64Array(0);
  private cBias = new Float64Array(0);
  private cPn = new Float64Array(0);
  private cPt = new Float64Array(0);

  constructor(canvas: HTMLCanvasElement, cb: GameCallbacks) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D is not available");
    this.canvas = canvas;
    this.ctx = ctx;
    this.cb = cb;
    this.reduceMotion =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    canvas.addEventListener("pointerdown", this.onDown);
    canvas.addEventListener("pointermove", this.onMove);
    canvas.addEventListener("pointerup", this.onUp);
    canvas.addEventListener("pointercancel", this.onCancel);
    canvas.addEventListener("contextmenu", this.onContext);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    window.addEventListener("pagehide", this.onHide);
    document.addEventListener("visibilitychange", this.onVisibility);

    this.startDecor(12);
  }

  /* =====================================================================
   * Lifecycle
   * =================================================================== */

  setXpBase(v: number) {
    this.xpBase = Math.max(0, Math.floor(v || 0));
  }

  setReduceMotion(on: boolean) {
    this.reduceMotion = on;
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    const c = this.canvas;
    c.removeEventListener("pointerdown", this.onDown);
    c.removeEventListener("pointermove", this.onMove);
    c.removeEventListener("pointerup", this.onUp);
    c.removeEventListener("pointercancel", this.onCancel);
    c.removeEventListener("contextmenu", this.onContext);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    window.removeEventListener("pagehide", this.onHide);
    document.removeEventListener("visibilitychange", this.onVisibility);
  }

  /** Highest backing-store scale we allow; lowered automatically on slow devices. */
  private dprCap = 2.5;
  private cssW = 0;
  private cssH = 0;
  private perfFrames = 0;
  private perfTime = 0;

  resize(cssW: number, cssH: number) {
    this.cssW = cssW;
    this.cssH = cssH;
    const hw = Math.max(window.innerWidth, window.innerHeight) || 800;
    // Bigger phones don't need full DPR; cap 2 keeps the art crisp without wasting frames.
    this.dprCap = hw > 600 ? Math.min(2, this.dprCap) : 2.2;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    const w = Math.max(1, Math.round(cssW * this.dpr));
    const h = Math.max(1, Math.round(cssH * this.dpr));
    if (this.canvas.width !== w) this.canvas.width = w;
    if (this.canvas.height !== h) this.canvas.height = h;
    this.scale = cssW / WORLD_W;
    this.dirty = true;
  }

  newGame() {
    this.poofAll();
    this.resetRun();
    this.current = pickSpawnLevel(0, 1);
    this.nextLevel = pickSpawnLevel(0, 2);
    this.heldT = 0;
    clearSave();
    this.setPhase("playing");
  }

  /** Continue a saved run. */
  restore(save: SaveData) {
    this.poofAll();
    this.resetRun();
    this.score = save.score;
    this.maxLevel = save.maxLevel;
    this.merges = save.merges;
    this.bestCombo = save.bestCombo;
    this.drops = save.drops;
    this.stage = stageForScore(this.xpBase + save.score);
    for (const [level, x, y, angle] of save.balls) {
      const b = this.makeBall(level, clamp(x, WALL + 1, WORLD_W - WALL - 1), y);
      b.angle = angle;
      b.age = 5;
      this.balls.push(b);
    }
    this.current = save.current;
    this.nextLevel = save.next;
    this.heldT = 0;
    this.setPhase("playing");
  }

  pause() {
    if (this.phase !== "playing") return;
    this.aiming = false;
    this.keyLeft = false;
    this.keyRight = false;
    this.save();
    this.setPhase("paused");
  }

  resume() {
    if (this.phase !== "paused") return;
    this.last = performance.now();
    this.setPhase("playing");
  }

  toMenu() {
    this.poofAll();
    this.resetRun();
    this.current = null;
    this.startDecor(12);
    this.setPhase("menu");
  }

  private setPhase(p: Phase) {
    this.phase = p;
    this.dirty = true;
    this.hudDirty = true;
    this.cb.onPhase(p);
  }

  private resetRun() {
    this.stage = stageForScore(this.xpBase);
    this.revived = false;
    if (this.fever > 0) sfx.fever(false);
    this.fever = 0;
    this.meter = 0;
    this.currentGolden = false;
    this.currentRainbow = false;
    this.pendingRainbow = false;
    this.popArmed = false;
    this.score = 0;
    this.combo = 0;
    this.lastMergeAt = -99;
    this.merges = 0;
    this.bestCombo = 0;
    this.drops = 0;
    this.maxLevel = 0;
    this.cooldown = 0;
    this.pendingDrop = false;
    this.aimX = WORLD_W / 2;
    this.heldX = WORLD_W / 2;
    this.lastAimSoundX = WORLD_W / 2;
    this.aiming = false;
    this.keyLeft = false;
    this.keyRight = false;
    this.dangerT = 0;
    this.warnBeep = 0;
    this.shake = 0;
    this.saveTimer = 0;
    this.decorLeft = 0;
    this.mergeQueue.length = 0;
    this.endQueue.length = 0;
    this.endDone = false;
    this.popups.length = 0;
    this.hudDirty = true;
  }

  private snapshot(): SaveData | null {
    if (this.phase !== "playing" && this.phase !== "paused") return null;
    return {
      v: 1,
      score: this.score,
      maxLevel: this.maxLevel,
      merges: this.merges,
      bestCombo: this.bestCombo,
      drops: this.drops,
      current: this.current ?? this.nextLevel,
      next: this.nextLevel,
      balls: this.balls.map((b) => [
        b.level,
        Math.round(b.x * 10) / 10,
        Math.round(b.y * 10) / 10,
        Math.round(b.angle * 100) / 100,
      ]),
    };
  }

  private save() {
    const s = this.snapshot();
    if (s) writeSave(s);
  }

  /* =====================================================================
   * Input
   * =================================================================== */

  private toWorldX(e: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    return ((e.clientX - rect.left) / Math.max(1, rect.width)) * WORLD_W;
  }

  private clampAim() {
    const r = LEVELS[this.current ?? this.nextLevel].radius;
    // Keep aim within the open mouth/neck of the jar
    const margin = WALL + 8 + r;
    this.aimX = clamp(this.aimX, margin, WORLD_W - margin);
  }

  private maybeAimTick() {
    if (Math.abs(this.aimX - this.lastAimSoundX) >= 28) {
      this.lastAimSoundX = this.aimX;
      sfx.aim(normPan(this.aimX));
    }
  }

  private onDown = (e: PointerEvent) => {
    if (this.phase !== "playing") return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    e.preventDefault();
    if (this.popArmed) {
      sfx.unlock();
      const rect = this.canvas.getBoundingClientRect();
      const wx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * WORLD_W;
      const wy = ((e.clientY - rect.top) / Math.max(1, rect.height)) * WORLD_H;
      let best: Ball | null = null;
      let bestD = Infinity;
      for (const b of this.balls) {
        const d = Math.hypot(b.x - wx, b.y - wy) / b.r;
        if (d < 1.15 && d < bestD) {
          bestD = d;
          best = b;
        }
      }
      if (best) this.popBall(best);
      return;
    }
    sfx.unlock();
    this.aiming = true;
    this.pointerId = e.pointerId;
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* not critical */
    }
    this.aimX = this.toWorldX(e);
    this.clampAim();
    this.lastAimSoundX = this.aimX;
  };

  private onMove = (e: PointerEvent) => {
    if (this.phase !== "playing") return;
    if (e.pointerType === "mouse" || (this.aiming && e.pointerId === this.pointerId)) {
      this.aimX = this.toWorldX(e);
      this.clampAim();
      if (this.aiming) this.maybeAimTick();
    }
  };

  private onUp = (e: PointerEvent) => {
    if (!this.aiming || e.pointerId !== this.pointerId) return;
    this.aiming = false;
    if (this.phase !== "playing") return;
    this.aimX = this.toWorldX(e);
    this.clampAim();
    this.drop();
  };

  private onCancel = () => {
    this.aiming = false;
  };

  private onContext = (e: Event) => {
    e.preventDefault();
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key;
    if (key === "p" || key === "P" || key === "Escape") {
      if (!e.repeat) this.cb.onPauseKey();
      return;
    }
    if (this.phase !== "playing") return;
    const t = e.target as HTMLElement | null;
    const onControl = !!t && typeof t.tagName === "string" && /^(BUTTON|A|INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if (key === "ArrowLeft" || key === "a" || key === "A") {
      this.keyLeft = true;
      e.preventDefault();
    } else if (key === "ArrowRight" || key === "d" || key === "D") {
      this.keyRight = true;
      e.preventDefault();
    } else if (key === "ArrowDown" || key === "s" || key === "S") {
      e.preventDefault();
      if (!e.repeat) this.drop();
    } else if ((key === " " || key === "Enter") && !onControl) {
      e.preventDefault();
      if (!e.repeat) this.drop();
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    const key = e.key;
    if (key === "ArrowLeft" || key === "a" || key === "A") this.keyLeft = false;
    else if (key === "ArrowRight" || key === "d" || key === "D") this.keyRight = false;
  };

  private onBlur = () => {
    this.keyLeft = false;
    this.keyRight = false;
  };

  private onHide = () => {
    this.save();
  };

  private onVisibility = () => {
    if (document.hidden) {
      if (this.phase === "playing") this.pause();
      else this.save();
    } else {
      this.last = performance.now();
    }
  };

  /** Lets the current floofy go into the jar. */
  drop() {
    if (this.phase !== "playing") return;
    sfx.unlock();
    if (this.current === null) {
      // A tap slightly too early still counts.
      if (this.cooldown < 0.3) this.pendingDrop = true;
      return;
    }
    this.clampAim();
    const lv = this.current;
    const b = this.makeBall(lv, this.aimX, HOLD_Y);
    b.golden = this.currentGolden;
    b.rainbow = this.currentRainbow;
    this.currentGolden = false;
    this.currentRainbow = false;
    b.vy = 75;
    b.w = (Math.random() - 0.5) * 2.4;
    b.fresh = true;
    this.balls.push(b);
    this.heldX = this.aimX;
    this.current = null;
    this.cooldown = DROP_COOLDOWN;
    this.drops++;
    sfx.drop(lv, normPan(this.aimX));
    buzz("drop");
    sfx.critter(LEVELS[lv].voice, lv, normPan(this.aimX), 0.03);
  }

  /* =====================================================================
   * Simulation
   * =================================================================== */

  private makeBall(level: number, x: number, y: number): Ball {
    const r = LEVELS[level].radius;
    return {
      id: this.nextId++,
      level,
      x,
      y,
      vx: 0,
      vy: 0,
      angle: Math.random() * TAU,
      w: 0,
      r,
      startR: r,
      targetR: r,
      grow: 1,
      im: MASS_K / (r * r),
      tilt: 0,
      sq: 0,
      sqV: 0,
      sqNx: 0,
      sqNy: 1,
      mood: "happy",
      moodT: 0,
      restT: 0,
      sleepAt: 5 + Math.random() * 18,
      blinkT: 0,
      nextBlink: 0.8 + Math.random() * 4,
      winkT: 0,
      nextWink: 4 + Math.random() * 22,
      age: 0,
      fresh: false,
      dead: false,
      contact: false,
      danger: false,
      covered: false,
      load: 0,
      loadInst: 0,
      loadAcc: 0,
      press: 0,
      breathPh: Math.random() * TAU,
      breathRate: 2.6 + Math.random() * 1.2,
      hopT: -1,
      hopH: 0,
      nextHop: 2 + Math.random() * 6,
      wasSleepy: false,
      squeezeCd: 1,
      glintT: 1 + Math.random() * 5,
      golden: false,
      rainbow: false,
    };
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    let dt = (now - this.last) / 1000;
    this.last = now;
    if (!(dt > 0)) dt = 0;
    // Keep gameplay smooth on slower phones: if frames are consistently slow,
    // render at a slightly lower resolution (the art is soft, so it barely shows).
    if (this.phase === "playing" && dt < 0.25 && !document.hidden) {
      this.perfFrames++;
      this.perfTime += dt;
      if (this.perfFrames >= 150) {
        const avg = this.perfTime / this.perfFrames;
        if (avg > 0.024 && this.dprCap > 1.25 && (window.devicePixelRatio || 1) > 1.25) {
          this.dprCap = Math.max(1.25, Math.min(this.dprCap, window.devicePixelRatio || 1) - 0.35);
          if (this.cssW > 0) this.resize(this.cssW, this.cssH);
        }
        this.perfFrames = 0;
        this.perfTime = 0;
      }
    }
    if (dt > 0.05) dt = 0.05;

    if (this.phase !== "paused" && this.phase !== "revive") {
      this.acc += dt;
      let n = 0;
      while (this.acc >= STEP && n < 6) {
        this.physics();
        this.acc -= STEP;
        n++;
      }
      if (n === 6) this.acc = 0;
      this.logic(dt);
      this.animate(dt);
      this.dirty = true;
    }

    if (this.dirty && performance.now() - (this.lastDraw || 0) >= 33) {
      this.dirty = false;
      this.lastDraw = performance.now();
      this.render();
    }
    if (this.hudDirty) {
      this.hudDirty = false;
      this.cb.onHud({
        score: this.score,
        next: this.nextLevel,
        maxLevel: this.maxLevel,
        combo: this.combo,
        stage: this.stage,
      });
    }
  };

  private growContacts(size: number) {
    this.cap = size;
    this.cA = new Int32Array(size);
    this.cB = new Int32Array(size);
    this.cNx = new Float64Array(size);
    this.cNy = new Float64Array(size);
    this.cBias = new Float64Array(size);
    this.cPn = new Float64Array(size);
    this.cPt = new Float64Array(size);
  }

  /**
   * Circle physics inside the curved glass jar: sequential impulses with
   * friction + rolling, rounded jar bottom corners, and gentle squishy un-overlap.
   */
  private physics() {
    const balls = this.balls;
    const left = WALL + 3;
    const right = WORLD_W - WALL - 3;
    const floor = WORLD_H - FLOOR_INSET - WALL * 0.6;
    const cxL = left + JAR_CORNER_R;
    const cxR = right - JAR_CORNER_R;
    const cyB = floor - JAR_CORNER_R;
    const h = STEP / SUBSTEPS;
    const canMerge = this.phase === "playing";

    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      b.contact = false;
      b.covered = false;
      b.loadAcc = 0;
      if (b.grow < 1) {
        b.grow = Math.min(1, b.grow + STEP / GROW_TIME);
        const e = 1 - Math.pow(1 - b.grow, 3);
        b.r = b.startR + (b.targetR - b.startR) * e;
        b.im = MASS_K / (b.r * b.r);
      }
    }

    for (let s = 0; s < SUBSTEPS; s++) {
      const n = balls.length;
      for (let i = 0; i < n; i++) {
        const b = balls[i];
        b.vy += GRAVITY * h;
        b.vx *= LIN_DAMP;
        b.vy *= LIN_DAMP;
        b.w *= ANG_DAMP;
        if (b.w > MAX_SPIN) b.w = MAX_SPIN;
        else if (b.w < -MAX_SPIN) b.w = -MAX_SPIN;
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.angle += b.w * h;
      }

      /* ---- collect contacts ---- */
      if (this.cap < n * 8 + 16) this.growContacts(n * 12 + 64);
      const cap = this.cap;
      const cA = this.cA;
      const cB = this.cB;
      const cNx = this.cNx;
      const cNy = this.cNy;
      const cBias = this.cBias;
      const cPn = this.cPn;
      const cPt = this.cPt;
      let m = 0;
      let merged = false;

      for (let i = 0; i < n; i++) {
        const a = balls[i];
        if (a.dead) continue;
        for (let j = i + 1; j < n; j++) {
          const b = balls[j];
          if (b.dead) continue;
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const rs = a.r + b.r;
          if (dx > rs || dx < -rs || dy > rs || dy < -rs) continue;
          const d2 = dx * dx + dy * dy;
          if (d2 >= rs * rs) continue;

          if (canMerge && (a.level === b.level || a.rainbow !== b.rainbow) && a.grow >= MERGE_READY && b.grow >= MERGE_READY) {
            a.dead = true;
            b.dead = true;
            this.mergeQueue.push(a, b);
            merged = true;
            break;
          }

          const d = Math.sqrt(d2);
          let nx = 0;
          let ny = -1;
          if (d > 1e-4) {
            nx = dx / d;
            ny = dy / d;
          }
          // Approach speed of the two contact points (b relative to a).
          const rvx = b.vx + b.w * ny * b.r - (a.vx - a.w * ny * a.r);
          const rvy = b.vy - b.w * nx * b.r - (a.vy + a.w * nx * a.r);
          const vn = rvx * nx + rvy * ny;
          if (vn < -IMPACT_SPEED) {
            const ims = a.im + b.im;
            this.impact(a, nx, ny, -vn * (0.5 + a.im / ims), false);
            this.impact(b, -nx, -ny, -vn * (0.5 + b.im / ims), false);
          }
          if (a.fresh) this.landed(a, -vn, false);
          if (b.fresh) this.landed(b, -vn, false);
          a.contact = true;
          b.contact = true;
          if (ny > 0.45) b.covered = true;
          else if (ny < -0.45) a.covered = true;
          if (m < cap) {
            cA[m] = i;
            cB[m] = j;
            cNx[m] = nx;
            cNy[m] = ny;
            cBias[m] = vn < -REST_SPEED ? -RESTITUTION * vn : 0;
            cPn[m] = 0;
            cPt[m] = 0;
            m++;
          }
        }
        if (a.dead) continue;

        // Rounded bottom-left & bottom-right glass jar corners
        const inLeftCorner = a.x < cxL && a.y > cyB;
        const inRightCorner = a.x > cxR && a.y > cyB;

        if (inLeftCorner || inRightCorner) {
          const cx = inLeftCorner ? cxL : cxR;
          const dx = a.x - cx;
          const dy = a.y - cyB;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxDist = JAR_CORNER_R - a.r;
          if (dist > maxDist && dist > 1e-4) {
            const nx = dx / dist;
            const ny = dy / dist;
            const vn = -((a.vx - a.w * ny * a.r) * nx + (a.vy + a.w * nx * a.r) * ny);
            if (vn < -IMPACT_SPEED) this.impact(a, nx, ny, -vn, true);
            if (a.fresh) this.landed(a, -vn, true);
            a.contact = true;
            if (m < cap) {
              cA[m] = i;
              cB[m] = -1;
              cNx[m] = nx;
              cNy[m] = ny;
              cBias[m] = vn < -REST_SPEED ? -WALL_REST * vn : 0;
              cPn[m] = 0;
              cPt[m] = 0;
              m++;
            }
          }
        }

        // Straight glass walls & flat middle floor (normal points from ball into wall)
        for (let side = 0; side < 3; side++) {
          let nx = 0;
          let ny = 0;
          if (side === 0) {
            if (a.y > cyB || a.x - a.r >= left) continue;
            nx = -1;
          } else if (side === 1) {
            if (a.y > cyB || a.x + a.r <= right) continue;
            nx = 1;
          } else {
            if (a.x < cxL || a.x > cxR || a.y + a.r <= floor) continue;
            ny = 1;
          }
          const vn = -((a.vx - a.w * ny * a.r) * nx + (a.vy + a.w * nx * a.r) * ny);
          if (vn < -IMPACT_SPEED) this.impact(a, nx, ny, -vn, true);
          if (a.fresh && side === 2) this.landed(a, -vn, true);
          a.contact = true;
          if (m < cap) {
            cA[m] = i;
            cB[m] = -1;
            cNx[m] = nx;
            cNy[m] = ny;
            cBias[m] = vn < -REST_SPEED ? -WALL_REST * vn : 0;
            cPn[m] = 0;
            cPt[m] = 0;
            m++;
          }
        }
      }

      /* ---- solve velocities ---- */
      for (let it = 0; it < ITERATIONS; it++) {
        for (let c = 0; c < m; c++) {
          const a = balls[cA[c]];
          if (a.dead) continue;
          const nx = cNx[c];
          const ny = cNy[c];
          const tx = -ny;
          const ty = nx;
          const j = cB[c];
          const ar = a.r;

          if (j < 0) {
            const rvx = -(a.vx - a.w * ny * ar);
            const rvy = -(a.vy + a.w * nx * ar);
            const vn = rvx * nx + rvy * ny;
            const pn0 = cPn[c];
            let pn = pn0 + (cBias[c] - vn);
            if (pn < 0) pn = 0;
            const ln = pn - pn0;
            cPn[c] = pn;
            a.vx -= ln * nx;
            a.vy -= ln * ny;
            const vt = rvx * tx + rvy * ty;
            const maxF = WALL_FRICTION * pn;
            const pt0 = cPt[c];
            let pt = pt0 - vt / 3;
            if (pt > maxF) pt = maxF;
            else if (pt < -maxF) pt = -maxF;
            const lt = pt - pt0;
            cPt[c] = pt;
            a.vx -= lt * tx;
            a.vy -= lt * ty;
            a.w -= (2 * lt) / ar;
            continue;
          }

          const b = balls[j];
          if (b.dead) continue;
          const br = b.r;
          const ima = a.im;
          const imb = b.im;
          const ims = ima + imb;
          const rvx = b.vx + b.w * ny * br - (a.vx - a.w * ny * ar);
          const rvy = b.vy - b.w * nx * br - (a.vy + a.w * nx * ar);
          const vn = rvx * nx + rvy * ny;
          const pn0 = cPn[c];
          let pn = pn0 + (cBias[c] - vn) / ims;
          if (pn < 0) pn = 0;
          const ln = pn - pn0;
          cPn[c] = pn;
          a.vx -= ln * ima * nx;
          a.vy -= ln * ima * ny;
          b.vx += ln * imb * nx;
          b.vy += ln * imb * ny;
          const vt = rvx * tx + rvy * ty;
          const maxF = FRICTION * pn;
          const pt0 = cPt[c];
          let pt = pt0 - vt / (3 * ims);
          if (pt > maxF) pt = maxF;
          else if (pt < -maxF) pt = -maxF;
          const lt = pt - pt0;
          cPt[c] = pt;
          a.vx -= lt * ima * tx;
          a.vy -= lt * ima * ty;
          b.vx += lt * imb * tx;
          b.vy += lt * imb * ty;
          a.w -= (2 * lt * ima) / ar;
          b.w -= (2 * lt * imb) / br;
        }
      }

      /* ---- how hard is everyone being squeezed? ---- */
      for (let c = 0; c < m; c++) {
        const pn = cPn[c];
        if (pn <= 0) continue;
        const a = balls[cA[c]];
        const j = cB[c];
        if (j < 0) a.loadAcc += pn;
        else {
          const b = balls[j];
          a.loadAcc += pn * a.im;
          b.loadAcc += pn * b.im;
        }
      }

      /* ---- un-overlap ---- */
      for (let c = 0; c < m; c++) {
        const j = cB[c];
        if (j < 0) continue;
        const a = balls[cA[c]];
        const b = balls[j];
        if (a.dead || b.dead) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.sqrt(dx * dx + dy * dy);
        const pen = a.r + b.r - d - SLOP;
        if (pen <= 0) continue;
        let nx = cNx[c];
        let ny = cNy[c];
        if (d > 1e-4) {
          nx = dx / d;
          ny = dy / d;
        }
        const k = (pen * CORRECTION) / (a.im + b.im);
        a.x -= nx * k * a.im;
        a.y -= ny * k * a.im;
        b.x += nx * k * b.im;
        b.y += ny * k * b.im;
      }

      for (let i = 0; i < n; i++) {
        const b = balls[i];
        if (b.dead) continue;
        if (b.x < cxL && b.y > cyB) {
          const dx = b.x - cxL;
          const dy = b.y - cyB;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxD = JAR_CORNER_R - b.r;
          if (maxD > 0 && dist > maxD) {
            b.x = cxL + (dx / dist) * maxD;
            b.y = cyB + (dy / dist) * maxD;
          } else if (maxD <= 0) {
            if (b.x - b.r < left) b.x = left + b.r;
            if (b.y + b.r > floor) b.y = floor - b.r;
          }
        } else if (b.x > cxR && b.y > cyB) {
          const dx = b.x - cxR;
          const dy = b.y - cyB;
          const dist = Math.sqrt(dx * dx + dy * dy);
          const maxD = JAR_CORNER_R - b.r;
          if (maxD > 0 && dist > maxD) {
            b.x = cxR + (dx / dist) * maxD;
            b.y = cyB + (dy / dist) * maxD;
          } else if (maxD <= 0) {
            if (b.x + b.r > right) b.x = right - b.r;
            if (b.y + b.r > floor) b.y = floor - b.r;
          }
        } else {
          if (b.x - b.r < left) b.x = left + b.r;
          else if (b.x + b.r > right) b.x = right - b.r;
          if (b.y + b.r > floor) b.y = floor - b.r;
        }
      }

      if (merged) this.flushMerges();
    }

    const unit = GRAVITY * STEP;
    for (let i = 0; i < balls.length; i++) balls[i].loadInst = balls[i].loadAcc / unit;
  }

  private landed(b: Ball, speed: number, isGlass: boolean) {
    b.fresh = false;
    if (speed > 260 && b.hopT < 0) {
      // little springy rebound on top of the physical bounce
      b.hopT = HOP_PREP;
      b.hopH = b.r * Math.min(0.2, speed / 3200);
    }
    if (speed > 130 && this.phase === "playing") {
      sfx.land(Math.min(1, speed / 880), b.level, isGlass, normPan(b.x));
    }
  }

  /** Squish + reaction when something bumps into a floofy. */
  private impact(b: Ball, nx: number, ny: number, speed: number, isGlass: boolean) {
    const k = Math.min(1, (speed - 60) / 760);
    if (k <= 0) return;
    const kick = 1 + k * 7.2;
    if (Math.abs(b.sq) < 0.05 || kick > 3) {
      b.sqNx = nx;
      b.sqNy = ny;
    }
    b.sqV += kick;
    if (isGlass && speed > 220 && this.phase === "playing" && !b.fresh) {
      sfx.land(Math.min(0.75, speed / 1000), b.level, true, normPan(b.x));
    }
    if (b.restT > b.sleepAt) {
      b.mood = "surprised";
      b.moodT = 0.7;
    } else if (speed > 400 && b.moodT <= 0) {
      b.mood = "surprised";
      b.moodT = 0.26;
    }
    b.restT = 0;
  }

  private flushMerges() {
    const q = this.mergeQueue;
    const born: Ball[] = [];
    for (let i = 0; i + 1 < q.length; i += 2) {
      const nb = this.doMerge(q[i], q[i + 1]);
      if (nb) born.push(nb);
    }
    q.length = 0;
    const balls = this.balls;
    let w = 0;
    for (let i = 0; i < balls.length; i++) {
      const b = balls[i];
      if (!b.dead) balls[w++] = b;
    }
    balls.length = w;
    for (const nb of born) balls.push(nb);
  }

  private doMerge(a: Ball, b: Ball): Ball | null {
    const lv = a.rainbow && !b.rainbow ? b.level : a.level;
    const golden = a.golden || b.golden;
    const rainbow = a.rainbow || b.rainbow;
    const x = (a.x + b.x) / 2;
    const y = (a.y + b.y) / 2;

    if (this.time - this.lastMergeAt <= COMBO_WINDOW) this.combo++;
    else this.combo = 1;
    this.lastMergeAt = this.time;
    if (this.combo > this.bestCombo) this.bestCombo = this.combo;
    this.merges++;

    const top = lv >= MAX_LEVEL;
    const nl = top ? lv : lv + 1;
    const def = LEVELS[nl];
    const mult = (this.fever > 0 ? 2 : 1) * (golden ? 5 : 1);
    const pts = def.value * (top ? 4 : 1) * Math.min(this.combo, 10) * mult;
    if (golden) {
      this.popup(x, y - a.r * 0.4 - 30, t("golden"), 22, "#fff6b8", "#d18a00", 1.3, 50);
      this.goldBurst(x, y, def.radius);
      sfx.golden();
    }
    if (rainbow) this.popup(x, y - a.r * 0.4 - 30, t("wow"), 20, "#ffffff", "#b04fd6", 1.2, 50);
    if (this.fever <= 0 && this.phase === "playing") {
      this.meter = Math.min(1, this.meter + 0.045 + 0.02 * Math.min(this.combo, 6) + (golden ? 0.25 : 0) + (nl >= 6 ? 0.04 : 0));
      if (this.meter >= 1) this.startFever();
    }
    this.cb.onEvent?.({ type: "merge", level: nl, combo: this.combo, golden, rainbow });
    this.score += pts;
    this.hudDirty = true;

    this.burst(x, y, nl, def.radius);
    sfx.merge(nl, this.combo, normPan(x));
    buzz(nl >= 7 || this.combo >= 4 ? "big" : "merge");
    sfx.critter(def.voice, nl, normPan(x), 0.14);
    if (nl >= 7) this.shake = Math.min(9, 3 + (nl - 7) * 1.4);

    const size = clamp(17 + nl * 1.5, 17, 34);
    this.popup(x, y - a.r * 0.4, `+${pts.toLocaleString("en-US")}`, size, "#ffffff", def.deep, 0.95, 46);
    if (this.combo >= 2) {
      this.popup(x, y - a.r * 0.4 + size * 0.95, t("comboN", { n: this.combo }), 15, "#fff1a8", "#d6457a", 0.95, 46);
    }
    const praiseKey = PRAISE[this.combo];
    const praise = praiseKey ? t(praiseKey) : "";
    if (praise) {
      // Candy-style: a huge bouncing banner word in the middle of the jar.
      this.popup(WORLD_W / 2, DANGER_Y + 120, praise, 46, "#ff5d92", "#ffffff", 1.5, 26);
      this.shake = Math.max(this.shake, 2.5);
    }

    // The neighbours notice.
    const reach = def.radius + 44;
    const cheer = this.combo >= 3;
    for (const o of this.balls) {
      if (o.dead) continue;
      const dx = o.x - x;
      const dy = o.y - y;
      const rr = reach + o.r;
      if (dx * dx + dy * dy < rr * rr) {
        if (o.restT > o.sleepAt || o.moodT <= 0) {
          o.mood = cheer ? "joy" : "surprised";
          o.moodT = cheer ? 0.6 : 0.32;
        }
        o.restT = 0;
        if (!o.covered && o.hopT < 0) {
          o.hopT = 0;
          o.hopH = o.r * (cheer ? 0.2 : 0.11);
        }
      }
    }

    if (top) {
      this.checkStage(null, x, y);
      return null;
    }

    const nb = this.makeBall(nl, x, y);
    nb.vx = (a.vx + b.vx) * 0.25;
    nb.vy = (a.vy + b.vy) * 0.25 - 30;
    nb.w = (a.w + b.w) * 0.5;
    nb.angle = a.angle;
    nb.startR = a.r * 0.62;
    nb.r = nb.startR;
    nb.grow = 0;
    nb.im = MASS_K / (nb.r * nb.r);
    nb.mood = "joy";
    nb.moodT = 0.95;
    nb.sqV = -8.5;

    if (this.combo >= 3) {
      nb.mood = "love";
      nb.moodT = 1.1;
      sfx.love(normPan(x));
      this.hearts(x, y, 4 + Math.min(6, this.combo));
    }

    if (nl > this.maxLevel) {
      this.maxLevel = nl;
      if (nl >= 4) {
        this.popup(x, y - nb.r - 18, `${LEVELS[nl].name}!`, 17, "#ffffff", "#ff5d92", 1.3, 50);
        sfx.discover();
      }
    }
    this.checkStage(nb, x, y);
    return nb;
  }

  /** Continue after watching an ad: pop the plushies near the top and play on. */
  revive() {
    if (this.phase !== "revive") return;
    this.revived = true;
    const limit = DANGER_Y + 170;
    const doomed = this.balls.filter((b) => b.y - b.r < limit);
    // always clear at least a few, highest first
    if (doomed.length < 4) {
      for (const b of this.balls.slice().sort((a, c) => a.y - c.y)) {
        if (doomed.length >= 4) break;
        if (!doomed.includes(b)) doomed.push(b);
      }
    }
    let i = 0;
    for (const b of doomed) {
      const idx = this.balls.indexOf(b);
      if (idx < 0) continue;
      this.balls.splice(idx, 1);
      this.burst(b.x, b.y, b.level, b.r * 0.8);
      sfx.pop(i++);
    }
    for (const o of this.balls) {
      o.mood = "joy";
      o.moodT = 1;
      o.restT = 0;
    }
    this.dangerT = 0;
    this.warnBeep = 0;
    this.last = performance.now();
    sfx.yay();
    buzz("level");
    this.setPhase("playing");
  }

  /** The player chose not to continue. */
  declineRevive() {
    if (this.phase !== "revive") return;
    this.endGame();
  }

  /* =====================================================================
   * Power-ups & Fluff Fever
   * =================================================================== */

  /** Arms (or disarms) the Pop tool. Returns false if it can't be used now. */
  armPop(on: boolean): boolean {
    if (on && (this.phase !== "playing" || this.balls.length === 0)) return false;
    this.popArmed = on;
    if (on) sfx.click();
    return true;
  }

  get isPopArmed() {
    return this.popArmed;
  }

  /** Turns the held (or next) floofy into a rainbow wildcard. */
  useRainbow(): boolean {
    if (this.phase !== "playing" || this.currentRainbow || this.pendingRainbow) return false;
    if (this.current !== null) {
      this.currentRainbow = true;
      this.currentGolden = false;
      this.heldT = 0.3;
    } else {
      this.pendingRainbow = true;
    }
    sfx.rainbow();
    return true;
  }

  /** Gives the whole jar a good shake to shuffle stuck floofies. */
  useShake(): boolean {
    if (this.phase !== "playing" || this.balls.length === 0) return false;
    for (const b of this.balls) {
      b.vy -= 380 + Math.random() * 420;
      b.vx += (Math.random() - 0.5) * 520;
      b.w += (Math.random() - 0.5) * 8;
      b.mood = "surprised";
      b.moodT = 0.8;
      b.restT = 0;
      b.sqV += 4;
    }
    this.shake = 11;
    sfx.shakeJar();
    buzz("big");
    return true;
  }

  private popBall(b: Ball) {
    const idx = this.balls.indexOf(b);
    if (idx < 0) return;
    this.balls.splice(idx, 1);
    this.burst(b.x, b.y, b.level, b.r);
    this.hearts(b.x, b.y, 5);
    this.popup(b.x, b.y - b.r * 0.3, `${t("pop")}!`, 24, "#ffffff", "#ff4f8b", 0.9, 40);
    for (const o of this.balls) {
      if (Math.hypot(o.x - b.x, o.y - b.y) < o.r + b.r + 50) {
        o.mood = "surprised";
        o.moodT = 0.5;
        o.restT = 0;
      }
    }
    this.popArmed = false;
    sfx.popBall(b.level, normPan(b.x));
    buzz("pop");
    this.cb.onEvent?.({ type: "popped" });
  }

  private startFever() {
    this.fever = FEVER_TIME;
    this.meter = 1;
    this.popup(WORLD_W / 2, 380, t("feverTitle"), 38, "#ffffff", "#ff4f8b", 1.6, 30);
    this.popup(WORLD_W / 2, 420, t("double"), 20, "#fff6b8", "#8a4fd6", 1.6, 30);
    for (const o of this.balls) {
      o.mood = "joy";
      o.moodT = 1.2;
      if (!o.covered && o.hopT < 0) {
        o.hopT = 0;
        o.hopH = o.r * 0.2;
      }
    }
    sfx.fever(true);
    this.cb.onEvent?.({ type: "fever" });
  }

  private sendMeter() {
    const active = this.fever > 0;
    if (Math.abs(this.meter - this.sentMeter) > 0.004 || active !== this.sentFever) {
      this.sentMeter = this.meter;
      this.sentFever = active;
      this.cb.onMeter?.(this.meter, active);
    }
  }

  private goldBurst(x: number, y: number, r: number) {
    if (this.reduceMotion) return;
    for (let i = 0; i < 16 && this.particles.length < MAX_PARTICLES; i++) {
      const a = Math.random() * TAU;
      const sp = 120 + Math.random() * 220;
      const life = 0.6 + Math.random() * 0.4;
      this.particles.push({
        kind: 1,
        x: x + Math.cos(a) * r * 0.3,
        y: y + Math.sin(a) * r * 0.3,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 80,
        size: 5 + Math.random() * 5,
        grow: -4,
        life,
        max: life,
        color: Math.random() < 0.6 ? "#ffd84a" : "#fff6b8",
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 9,
      });
    }
  }

  /** Golden aura behind a floofy. */
  private drawGoldAura(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
    const pulse = 0.85 + 0.15 * Math.sin(this.time * 5 + seed);
    const g = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 1.55 * pulse);
    g.addColorStop(0, "rgba(255,214,60,0.55)");
    g.addColorStop(1, "rgba(255,214,60,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 1.6, 0, TAU);
    ctx.fill();
  }

  private drawGoldSparkles(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, seed: number) {
    ctx.fillStyle = "#fff3a0";
    for (let i = 0; i < 3; i++) {
      const a = this.time * 1.6 + (i * TAU) / 3 + seed;
      const s = (0.08 + 0.05 * Math.sin(this.time * 4 + i)) * r;
      drawStar(ctx, x + Math.cos(a) * r * 1.05, y + Math.sin(a) * r * 1.05, s, this.time * 2 + i);
    }
  }

  /** A level is cleared: bonus, confetti, hearts, cheering floofies and a fanfare. */
  /** Has the score climbed into a new level? */
  private checkStage(hero: Ball | null, x: number, y: number) {
    const s = stageForScore(this.xpBase + this.score);
    if (s <= this.stage) return;
    this.stage = s;
    this.levelUp(s, hero, x, y);
    this.cb.onEvent?.({ type: "levelup", stage: s });
  }

  private levelUp(stage: number, hero: Ball | null, x: number, y: number) {
    const bonus = stage * 10;
    this.score += bonus;
    this.hudDirty = true;
    this.popup(WORLD_W / 2, 240, t("levelUp"), 40, "#ffffff", "#ff4f8b", 1.8, 30);
    this.popup(WORLD_W / 2, 284, `${t("levelN", { n: stage })}  ·  +${bonus.toLocaleString("en-US")}`, 20, "#fff6b8", "#d6457a", 1.8, 30);
    if (stage % 5 === 0) {
      this.popup(WORLD_W / 2, 318, `🎁 ${t("giftEarned")}`, 18, "#fff6b8", "#8a4fd6", 1.9, 24);
    }
    if (hero) {
      hero.mood = "love";
      hero.moodT = 1.6;
    }
    for (const o of this.balls) {
      if (o.dead) continue;
      if (o.moodT <= 0.2) {
        o.mood = Math.random() < 0.5 ? "love" : "joy";
        o.moodT = 1 + Math.random() * 0.6;
      }
      if (!o.covered && o.hopT < 0) {
        o.hopT = 0;
        o.hopH = o.r * 0.22;
      }
    }
    if (!this.reduceMotion) {
      for (let i = 0; i < 90 && this.particles.length < MAX_PARTICLES; i++) {
        const life = 1.6 + Math.random() * 1.2;
        this.particles.push({
          kind: 5,
          x: 30 + Math.random() * (WORLD_W - 60),
          y: 90 + Math.random() * 40,
          vx: (Math.random() - 0.5) * 260,
          vy: -120 - Math.random() * 260,
          size: 4 + Math.random() * 4,
          grow: 0,
          life,
          max: life,
          color: CONFETTI[i % CONFETTI.length],
          rot: Math.random() * TAU,
          vr: (Math.random() - 0.5) * 14,
        });
      }
    }
    this.hearts(x, y, 10);
    this.shake = Math.max(this.shake, 6);
    sfx.levelUp(stage);
    buzz("level");
  }

  private hearts(x: number, y: number, n: number) {
    if (this.reduceMotion) return;
    for (let i = 0; i < n && this.particles.length < MAX_PARTICLES; i++) {
      const life = 0.9 + Math.random() * 0.6;
      this.particles.push({
        kind: 4,
        x: x + (Math.random() - 0.5) * 40,
        y: y - 10,
        vx: (Math.random() - 0.5) * 160,
        vy: -60 - Math.random() * 120,
        size: 6 + Math.random() * 6,
        grow: 2,
        life,
        max: life,
        color: Math.random() < 0.5 ? "#ff4f8b" : "#ff9fc4",
        rot: (Math.random() - 0.5) * 0.6,
        vr: (Math.random() - 0.5) * 2,
      });
    }
  }

  private logic(dt: number) {
    this.time += dt;
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 28);
    if (this.phase === "playing") this.tickPlay(dt);
    else if (this.phase === "ending") this.tickEnding(dt);
    else this.tickDecor(dt);
  }

  private tickPlay(dt: number) {
    if (this.current === null) {
      this.cooldown -= dt;
      if (this.cooldown <= 0) {
        this.current = this.nextLevel;
        this.nextLevel = pickSpawnLevel(this.maxLevel);
        this.heldT = 0;
        this.hudDirty = true;
        sfx.spawn(this.current);
        if (this.pendingRainbow) {
          this.pendingRainbow = false;
          this.currentRainbow = true;
        } else if (this.current <= 3 && this.drops > 3 && Math.random() < GOLDEN_CHANCE) {
          this.currentGolden = true;
          sfx.golden();
        }
        if (this.pendingDrop) {
          this.pendingDrop = false;
          this.drop();
        }
      }
    } else if (this.heldT < 1) {
      this.heldT = Math.min(1, this.heldT + dt / 0.2);
    }

    const dir = (this.keyRight ? 1 : 0) - (this.keyLeft ? 1 : 0);
    if (dir !== 0) {
      this.aimX += dir * 430 * dt;
      this.clampAim();
      this.maybeAimTick();
    } else {
      this.clampAim();
    }
    this.heldX += (this.aimX - this.heldX) * (1 - Math.exp(-30 * dt));

    if (this.fever > 0) {
      this.fever -= dt;
      this.meter = Math.max(0, this.fever / FEVER_TIME);
      if (!this.reduceMotion && Math.random() < dt * 14 && this.particles.length < MAX_PARTICLES) {
        this.particles.push({
          kind: 6,
          x: WALL + 20 + Math.random() * (WORLD_W - 2 * WALL - 40),
          y: WORLD_H - 40 - Math.random() * 200,
          vx: 0,
          vy: -50 - Math.random() * 60,
          size: 4 + Math.random() * 5,
          grow: 0,
          life: 1.2,
          max: 1.2,
          color: CONFETTI[Math.floor(Math.random() * CONFETTI.length)],
          rot: Math.random(),
          vr: 3,
        });
      }
      if (this.fever <= 0) {
        this.fever = 0;
        this.meter = 0;
        sfx.fever(false);
        this.popup(WORLD_W / 2, 380, t("feverOver"), 22, "#ffffff", "#8a4fd6", 1.1, 20);
      }
    }
    this.sendMeter();

    if (this.combo > 0 && this.time - this.lastMergeAt > COMBO_WINDOW) {
      this.combo = 0;
      this.hudDirty = true;
    }

    let over = false;
    for (const b of this.balls) {
      b.danger = b.age > DANGER_GRACE && b.y - b.r < DANGER_Y;
      if (b.danger) over = true;
    }
    if (over) {
      this.dangerT += dt;
      this.warnBeep -= dt;
      if (this.dangerT > 0.45 && this.warnBeep <= 0) {
        this.warnBeep = 0.5;
        sfx.warn();
      }
    } else {
      this.dangerT = Math.max(0, this.dangerT - dt * 1.5);
      this.warnBeep = 0;
    }
    if (this.dangerT >= DANGER_LIMIT) {
      if (!this.revived && this.balls.length > 0) {
        this.aiming = false;
        this.keyLeft = false;
        this.keyRight = false;
        buzz("over");
        sfx.warn();
        this.setPhase("revive");
      } else {
        this.endGame();
      }
      return;
    }

    this.saveTimer += dt;
    if (this.saveTimer > 2.5) {
      this.saveTimer = 0;
      this.save();
    }
  }

  private endGame() {
    this.cb.onEvent?.({ type: "gameover", score: this.score });
    if (this.fever > 0) sfx.fever(false);
    this.fever = 0;
    this.meter = 0;
    this.popArmed = false;
    this.sendMeter();
    this.current = null;
    this.pendingDrop = false;
    this.aiming = false;
    this.combo = 0;
    clearSave();
    this.cb.onGameOver({
      score: this.score,
      maxLevel: this.maxLevel,
      merges: this.merges,
      bestCombo: this.bestCombo,
      drops: this.drops,
    });
    sfx.gameOver();
    buzz("over");
    this.endQueue = this.balls.slice().sort((a, b) => a.y - b.y);
    this.endTimer = 0.75;
    this.endGap = Math.min(0.075, 1.7 / Math.max(1, this.endQueue.length));
    this.endCount = 0;
    this.endDone = false;
    for (const b of this.balls) {
      b.mood = "worried";
      b.moodT = 99;
    }
    this.setPhase("ending");
  }

  /** The jar empties itself, one pop at a time. */
  private tickEnding(dt: number) {
    this.endTimer -= dt;
    if (this.endDone) {
      if (this.endTimer <= 0) {
        this.dangerT = 0;
        this.startDecor(9);
        this.setPhase("over");
      }
      return;
    }
    while (this.endTimer <= 0 && this.endQueue.length > 0) {
      const b = this.endQueue.shift()!;
      const idx = this.balls.indexOf(b);
      if (idx >= 0) {
        this.balls.splice(idx, 1);
        this.burst(b.x, b.y, b.level, b.r * 0.8);
        sfx.pop(this.endCount++);
      }
      this.endTimer += this.endGap;
    }
    if (this.endQueue.length > 0) {
      this.endQueue[0].mood = "squeeze";
    } else {
      this.endDone = true;
      this.endTimer = 0.6;
    }
  }

  private startDecor(count: number) {
    this.decorLeft = count;
    this.decorTimer = 0.25;
  }

  /** Floofies tumbling into the jar behind the menus, just for company. */
  private tickDecor(dt: number) {
    if (this.decorLeft <= 0) return;
    this.decorTimer -= dt;
    if (this.decorTimer > 0) return;
    this.decorTimer = 0.24;
    this.decorLeft--;
    const level = Math.floor(Math.random() * 6.8);
    const r = LEVELS[level].radius;
    const margin = WALL + 18 + r;
    const b = this.makeBall(level, margin + Math.random() * (WORLD_W - 2 * margin), 100 + r * 0.35);
    b.vx = (Math.random() - 0.5) * 140;
    b.vy = 110;
    b.w = (Math.random() - 0.5) * 6;
    b.fresh = true;
    this.balls.push(b);
  }

  private poofAll() {
    const many = this.balls.length > 14;
    for (const b of this.balls) this.burst(b.x, b.y, b.level, b.r * (many ? 0.4 : 0.7));
    this.balls.length = 0;
  }

  private animate(dt: number) {
    const tiltDecay = Math.exp(-4.5 * dt);
    const hdt = dt / 2;
    for (const b of this.balls) {
      b.age += dt;
      // Squish spring (two half steps keep it stable on slow frames).
      for (let i = 0; i < 2; i++) {
        b.sqV += (-SQ_K * b.sq - SQ_C * b.sqV) * hdt;
        b.sq += b.sqV * hdt;
      }
      if (b.sq > 0.3) b.sq = 0.3;
      else if (b.sq < -0.24) b.sq = -0.24;

      const playing = this.phase === "playing";
      const pan = normPan(b.x);

      // Squeezed by the floofies on top of it.
      const prevLoad = b.load;
      b.load += (b.loadInst - b.load) * (1 - Math.exp(-10 * dt));
      const jump = b.loadInst - prevLoad;
      if (b.squeezeCd > 0) b.squeezeCd -= dt;
      if (jump > 4.5 && b.age > 0.8 && b.contact && b.covered && b.squeezeCd <= 0) {
        b.squeezeCd = 2.5 + Math.random() * 2;
        if (b.moodT <= 0) {
          b.mood = "squeeze";
          b.moodT = 0.32;
        }
        b.sqNx = 0;
        b.sqNy = 1;
        b.sqV += 2.2;
        if (playing) {
          sfx.squeak(b.level, pan, clamp(jump / 12, 0, 1));
          if (Math.random() < 0.45) sfx.critter(LEVELS[b.level].voice, b.level, pan, 0.12);
        }
      }
      const pressTarget = b.contact ? clamp(0.025 + (b.load - 1) * 0.013, 0, 0.09) : 0;
      b.press += (pressTarget - b.press) * (1 - Math.exp(-9 * dt));

      const sleepy = b.restT > b.sleepAt;
      b.breathPh += dt * b.breathRate * (sleepy ? 0.5 : 1);
      if (sleepy && !b.wasSleepy && playing) sfx.yawn(b.level, pan);
      b.wasSleepy = sleepy;

      // Happy little hops when nothing is sitting on it.
      if (b.hopT >= 0) {
        b.hopT += dt;
        if (b.hopT >= HOP_DUR) {
          b.hopT = -1;
          b.sqNx = 0;
          b.sqNy = 1;
          b.sqV += 3.4;
        }
      } else if (b.contact && !b.covered && !sleepy && !b.danger && b.restT > 0.5 && b.moodT <= 0) {
        b.nextHop -= dt;
        if (b.nextHop <= 0) {
          b.hopT = 0;
          b.hopH = b.r * (0.14 + Math.random() * 0.12);
          b.nextHop = 1.6 + Math.random() * 4.5;
          if (playing && Math.random() < 0.7) {
            sfx.hop(b.level, pan);
            if (Math.random() < 0.3) sfx.critter(LEVELS[b.level].voice, b.level, pan, 0.06);
          }
        }
      }

      // Sparkly glints on the fur.
      b.glintT -= dt;
      if (b.glintT <= 0) {
        b.glintT = 2 + Math.random() * 6;
        if (!this.reduceMotion && this.particles.length < MAX_PARTICLES) {
          const a = -2.3 + (Math.random() - 0.5) * 1.2;
          const d = b.r * (0.35 + Math.random() * 0.45);
          this.particles.push({
            kind: 6,
            x: b.x + Math.cos(a) * d,
            y: b.y + Math.sin(a) * d,
            vx: 0,
            vy: 0,
            size: 3 + b.r * 0.08,
            grow: 0,
            life: 0.55,
            max: 0.55,
            color: "#ffffff",
            rot: Math.random(),
            vr: 2,
          });
          if (playing && b.r > 40 && Math.random() < 0.3) sfx.glint(pan);
        }
      }

      // Rolling fur rustles.
      if (playing && b.contact && Math.abs(b.w * b.r) > 150) {
        sfx.rustle(pan, Math.abs(b.w * b.r) / 600);
      }

      b.tilt = (b.tilt + b.w * dt) * tiltDecay;
      if (b.moodT > 0) b.moodT -= dt;

      const sp2 = b.vx * b.vx + b.vy * b.vy;
      if (b.contact && sp2 < 1200) b.restT += dt;
      else if (sp2 > 4200) b.restT = 0;

      if (b.blinkT > 0) b.blinkT -= dt;
      b.nextBlink -= dt;
      if (b.nextBlink <= 0) {
        b.blinkT = 0.12;
        b.nextBlink = 1.6 + Math.random() * 4.5;
      }
      if (b.winkT > 0) b.winkT -= dt;
      b.nextWink -= dt;
      if (b.nextWink <= 0) {
        b.winkT = 0.75;
        b.nextWink = 9 + Math.random() * 22;
      }
    }

    const drag = Math.exp(-3.2 * dt);
    const ps = this.particles;
    let w = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      const g = p.kind === 1 ? 260 : p.kind === 3 ? 110 : p.kind === 5 ? 240 : p.kind === 4 ? -60 : p.kind === 6 ? 0 : 70;
      p.vy = p.vy * drag + g * dt;
      p.size += p.grow * dt;
      p.rot += p.vr * dt;
      ps[w++] = p;
    }
    ps.length = w;

    const pops = this.popups;
    w = 0;
    for (let i = 0; i < pops.length; i++) {
      const p = pops[i];
      p.life -= dt;
      if (p.life > 0) pops[w++] = p;
    }
    pops.length = w;
  }

  /* =====================================================================
   * Effects
   * =================================================================== */

  private burst(x: number, y: number, level: number, r: number) {
    const def = LEVELS[level];
    const ps = this.particles;
    if (ps.length > MAX_PARTICLES) return;
    const calm = this.reduceMotion;

    // 0. Fluffy puffs
    const puffs = calm ? 4 : Math.min(20, 7 + level * 2);
    for (let i = 0; i < puffs; i++) {
      const a = Math.random() * TAU;
      const sp = 50 + Math.random() * 170 + r * 1.2;
      const life = 0.4 + Math.random() * 0.4;
      ps.push({
        kind: 0,
        x: x + Math.cos(a) * r * 0.4,
        y: y + Math.sin(a) * r * 0.4,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 30,
        size: 2.6 + Math.random() * 3.6 + r * 0.035,
        grow: -3,
        life,
        max: life,
        color: Math.random() < 0.55 ? def.base : Math.random() < 0.6 ? def.light : "#ffffff",
        rot: 0,
        vr: 0,
      });
    }

    // 3. Flying fur hair strands!
    const hairs = calm ? 3 : Math.min(18, 6 + level * 2);
    for (let i = 0; i < hairs; i++) {
      const a = Math.random() * TAU;
      const sp = 65 + Math.random() * 195 + r * 1.1;
      const life = 0.48 + Math.random() * 0.42;
      ps.push({
        kind: 3,
        x: x + Math.cos(a) * r * 0.45,
        y: y + Math.sin(a) * r * 0.45,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 45,
        size: 6 + Math.random() * 6 + r * 0.05,
        grow: -2,
        life,
        max: life,
        color: Math.random() < 0.6 ? def.base : def.dark,
        rot: a + (Math.random() - 0.5) * 0.8,
        vr: (Math.random() - 0.5) * 11,
      });
    }

    // 1. Twinkle stars
    const stars = calm ? 0 : Math.min(8, 3 + Math.floor(level / 2));
    for (let i = 0; i < stars; i++) {
      const a = Math.random() * TAU;
      const sp = 110 + Math.random() * 200 + r * 1.4;
      const life = 0.45 + Math.random() * 0.4;
      ps.push({
        kind: 1,
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 70,
        size: 4 + Math.random() * 4 + r * 0.03,
        grow: -4,
        life,
        max: life,
        color: Math.random() < 0.5 ? "#fff6b8" : "#ffffff",
        rot: Math.random() * TAU,
        vr: (Math.random() - 0.5) * 9,
      });
    }

    // 2. Expanding shockwave ring
    ps.push({
      kind: 2,
      x,
      y,
      vx: 0,
      vy: 0,
      size: r * 0.7,
      grow: r * 2.4 + 60,
      life: 0.34,
      max: 0.34,
      color: def.light,
      rot: 0,
      vr: 0,
    });
  }

  private popup(
    x: number,
    y: number,
    text: string,
    size: number,
    fill: string,
    stroke: string,
    life: number,
    rise: number,
  ) {
    const halfW = text.length * size * 0.3 + 6;
    this.popups.push({
      x: clamp(x, halfW, WORLD_W - halfW),
      y: Math.max(y, 26),
      text,
      size,
      fill,
      stroke,
      life,
      max: life,
      rise,
    });
    if (this.popups.length > 40) this.popups.shift();
  }

  /** Where a floofy dropped at x would first come to rest inside the jar. */
  private landingY(x: number, r: number) {
    const left = WALL + 3;
    const right = WORLD_W - WALL - 3;
    const floor = WORLD_H - FLOOR_INSET - WALL * 0.6;
    const cxL = left + JAR_CORNER_R;
    const cxR = right - JAR_CORNER_R;
    const cyB = floor - JAR_CORNER_R;

    let y = floor - r;
    const maxD = Math.max(0, JAR_CORNER_R - r);
    if (x < cxL) {
      const dx = x - cxL;
      if (Math.abs(dx) <= maxD) y = cyB + Math.sqrt(maxD * maxD - dx * dx);
    } else if (x > cxR) {
      const dx = x - cxR;
      if (Math.abs(dx) <= maxD) y = cyB + Math.sqrt(maxD * maxD - dx * dx);
    }

    for (const b of this.balls) {
      if (b.fresh) continue;
      const dx = b.x - x;
      const rs = b.r + r;
      if (dx < rs && dx > -rs) {
        const hy = b.y - Math.sqrt(rs * rs - dx * dx);
        if (hy < y) y = hy;
      }
    }
    return y;
  }

  /** Breathing, squeeze, hop and fall-stretch, combined into one transform. */
  private visual(b: Ball): Visual {
    let sx = 1;
    let sy = 1;
    let dy = 0;
    const sleepy = b.restT > b.sleepAt;
    const br = Math.sin(b.breathPh) * (sleepy ? 0.05 : 0.038);
    sy *= 1 + br;
    sx *= 1 - br * 0.8;
    dy -= b.r * br;

    sy *= 1 - b.press;
    sx *= 1 + b.press * 0.9;
    dy += b.r * b.press * 0.5;

    if (b.hopT >= 0) {
      if (b.hopT < HOP_PREP) {
        const q = Math.sin((Math.PI * b.hopT) / HOP_PREP) * 0.12;
        sy *= 1 - q;
        sx *= 1 + q;
        dy += b.r * q;
      } else {
        const u = (b.hopT - HOP_PREP) / HOP_AIR;
        dy -= b.hopH * 4 * u * (1 - u);
        const st = 0.1 * Math.sin(Math.PI * u);
        sy *= 1 + st;
        sx *= 1 - st * 0.8;
      }
    }

    if (!b.contact) {
      const sp = Math.sqrt(b.vx * b.vx + b.vy * b.vy);
      const st = clamp((sp - 260) / 2800, 0, 0.12);
      sy *= 1 + st;
      sx *= 1 - st * 0.75;
    }
    return { dy, sx, sy };
  }

  private moodOf(b: Ball): Mood {
    if (b.moodT > 0) return b.mood;
    if (b.hopT >= HOP_PREP) return "joy";
    if (b.danger && this.dangerT > 0.35) return "worried";
    if (b.fresh) return "surprised";
    if (b.winkT > 0) return "wink";
    if (b.restT > b.sleepAt) return "sleepy";
    return "happy";
  }

  /* =====================================================================
   * Rendering (Glass Candy Jar + Hairy Floofies)
   * =================================================================== */

  private render() {
    const ctx = this.ctx;
    const k = this.scale * this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.imageSmoothingQuality = "high";

    if (this.shake > 0.2 && !this.reduceMotion) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }

    const phase = this.phase;
    const inRun = phase === "playing" || phase === "paused" || phase === "ending";
    const held = (phase === "playing" || phase === "paused") && this.current !== null;

    const bobPh = this.time * 3.4;
    const bob = Math.abs(Math.sin(bobPh)) * -7 + 3;
    const heldR = held ? LEVELS[this.current as number].radius * easeOutBack(this.heldT) : 0;
    if (held) this.drawSpotlight(ctx, this.heldX, HOLD_Y + bob, heldR);

    // Fluff Fever: shimmering rainbow light behind the jar
    if (this.fever > 0) {
      const a = Math.min(1, this.fever) * (0.26 + 0.06 * Math.sin(this.time * 6));
      const g = ctx.createLinearGradient(0, 0, WORLD_W, WORLD_H);
      for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsla(${(this.time * 140 + i * 60) % 360}, 100%, 70%, ${a.toFixed(3)})`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, WORLD_W, WORLD_H);
    }

    // 1. Back of the glass jar
    this.drawJarBack(ctx);

    if (inRun) this.drawDanger(ctx);
    if (held && phase === "playing") this.drawGuide(ctx, this.current as number);

    // 2. Floofies inside the jar (clipped to the inner glass wall)
    ctx.save();
    traceJarClip(ctx);
    ctx.clip();
    for (const b of this.balls) {
      let lookX = 0;
      let lookY = 0;
      if (held) {
        lookX = clamp((this.heldX - b.x) / 150, -1, 1);
        lookY = clamp((HOLD_Y - b.y) / 240, -1, 0.4);
      }
      const v = this.visual(b);
      const off = b.sq * b.r;
      if (b.golden) this.drawGoldAura(ctx, b.x, b.y + v.dy, b.r, b.id);
      if (this.popArmed) {
        ctx.strokeStyle = `rgba(255,79,139,${(0.5 + 0.4 * Math.sin(this.time * 8)).toFixed(2)})`;
        ctx.lineWidth = 2.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.arc(b.x, b.y + v.dy, b.r * 1.08, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      drawFloofy(ctx, b.level, b.x + b.sqNx * off, b.y + b.sqNy * off + v.dy, b.r, {
        skin: b.rainbow ? rainbowSkin() : undefined,
        wild: b.rainbow,
        rotation: b.angle,
        tilt: 0.85 * Math.tanh(b.tilt / 0.85),
        mood: this.moodOf(b),
        eyeOpen: b.blinkT > 0 ? 0.1 : 1,
        lookX,
        lookY,
        squish: b.sq,
        squishAngle: Math.atan2(b.sqNy, b.sqNx),
        scaleX: v.sx,
        scaleY: v.sy,
        time: this.time + b.id * 0.37,
      });
      if (b.level >= GOAL_LEVEL) this.drawTwinkles(ctx, b);
      if (b.golden) this.drawGoldSparkles(ctx, b.x, b.y + v.dy, b.r, b.id);
    }
    ctx.restore();

    // 3. The floofy waiting to drop – bouncing on the spot
    if (held) {
      const level = this.current as number;
      // squash at the bottom of each bounce, stretch on the way up
      const bp = Math.abs(Math.sin(bobPh));
      const sq = bp < 0.25 ? (0.25 - bp) * 0.44 : -0.035 * Math.sin(bp * Math.PI);
      if (this.currentGolden) this.drawGoldAura(ctx, this.heldX, HOLD_Y + bob, heldR, 0);
      drawFloofy(ctx, level, this.heldX, HOLD_Y + bob, heldR, {
        skin: this.currentRainbow ? rainbowSkin() : undefined,
        wild: this.currentRainbow,
        mood: this.dangerT > 0.35 ? "worried" : "happy",
        lookY: 1,
        eyeOpen: this.time % 3.6 < 0.12 ? 0.1 : 1,
        tilt: clamp((this.aimX - this.heldX) * 0.012, -0.35, 0.35),
        scaleX: 1 + sq,
        scaleY: 1 - sq,
        time: this.time,
      });
    }

    if (held && this.currentGolden) this.drawGoldSparkles(ctx, this.heldX, HOLD_Y + bob, heldR, 0);

    this.drawParticles(ctx);

    // 4. Front of the glass jar
    this.drawJarFront(ctx);

    if (this.popArmed && phase === "playing") {
      ctx.save();
      ctx.font = `700 19px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = 5;
      ctx.globalAlpha = 0.75 + 0.25 * Math.sin(this.time * 6);
      ctx.strokeStyle = "#ff4f8b";
      ctx.fillStyle = "#ffffff";
      const hint = t("tapPop");
      ctx.strokeText(hint, WORLD_W / 2, 140);
      ctx.fillText(hint, WORLD_W / 2, 140);
      ctx.restore();
    }

    this.drawPopups(ctx);
  }

  /** Soft glow + light arcs around the floofy about to drop (like the app icon). */
  private drawSpotlight(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
    if (r < 2) return;
    ctx.save();
    const g = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.4);
    g.addColorStop(0, "rgba(255,255,240,0.7)");
    g.addColorStop(0.5, "rgba(255,250,215,0.28)");
    g.addColorStop(1, "rgba(255,250,215,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r * 2.4, 0, TAU);
    ctx.fill();
    ctx.lineCap = "round";
    const drift = (this.time * 16) % 12;
    for (let i = 0; i < 3; i++) {
      const rad = r + 9 + i * 12 + drift;
      const a = 0.6 * (1 - (i * 12 + drift) / 40);
      if (a <= 0) continue;
      ctx.strokeStyle = `rgba(255,255,255,${a.toFixed(3)})`;
      ctx.lineWidth = 3 - i * 0.6;
      ctx.beginPath();
      ctx.arc(x, y + 4, rad, Math.PI * 1.13, Math.PI * 1.87);
      ctx.stroke();
    }
    ctx.restore();
  }

  /** Back of the jar: rim tube, translucent body, inner wall shading. */
  private drawJarBack(ctx: CanvasRenderingContext2D) {
    ctx.save();
    const L = WALL - 2;
    const R = WORLD_W - WALL + 2;
    const B = WORLD_H - FLOOR_INSET;
    const neckL = L + 12;
    const neckR = R - 12;

    // Back half of the thick glass rim
    const rim = ctx.createLinearGradient(0, 70, 0, 96);
    rim.addColorStop(0, "rgba(255,255,255,0.7)");
    rim.addColorStop(0.5, "rgba(255,226,150,0.35)");
    rim.addColorStop(1, "rgba(255,255,255,0.55)");
    ctx.fillStyle = rim;
    ctx.beginPath();
    ctx.roundRect(neckL - 8, 70, neckR - neckL + 16, 24, 12);
    ctx.fill();

    // Glass body – mostly clear so the golden background glows through
    traceJarBody(ctx, 0);
    ctx.closePath();
    const body = ctx.createLinearGradient(0, 92, 0, B);
    body.addColorStop(0, "rgba(255,255,255,0.26)");
    body.addColorStop(0.6, "rgba(255,250,235,0.2)");
    body.addColorStop(1, "rgba(206,188,255,0.34)");
    ctx.fillStyle = body;
    ctx.fill();

    ctx.save();
    ctx.clip();
    // Curved back wall: brighter at the edges like real glass
    const edge = ctx.createLinearGradient(L, 0, R, 0);
    edge.addColorStop(0, "rgba(255,255,255,0.42)");
    edge.addColorStop(0.12, "rgba(255,255,255,0.08)");
    edge.addColorStop(0.88, "rgba(255,255,255,0.08)");
    edge.addColorStop(1, "rgba(255,255,255,0.4)");
    ctx.fillStyle = edge;
    ctx.fillRect(L, 92, R - L, B - 92);
    // Back rim of the base
    ctx.strokeStyle = "rgba(255,255,255,0.45)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(WORLD_W / 2, B - 26, (R - L) / 2 - 16, 10, 0, Math.PI, TAU);
    ctx.stroke();
    ctx.restore();
    ctx.restore();
  }

  /** Front of the jar: lavender base, glossy streaks, outline and rim. */
  private drawJarFront(ctx: CanvasRenderingContext2D) {
    ctx.save();
    const L = WALL - 2;
    const R = WORLD_W - WALL + 2;
    const B = WORLD_H - FLOOR_INSET;
    const neckL = L + 12;
    const neckR = R - 12;
    const cr = JAR_CORNER_R;

    ctx.save();
    traceJarBody(ctx, 0);
    ctx.closePath();
    ctx.clip();

    // Thick lavender glass base
    const base = ctx.createLinearGradient(0, B - 30, 0, B);
    base.addColorStop(0, "rgba(196,170,255,0)");
    base.addColorStop(0.35, "rgba(184,156,255,0.5)");
    base.addColorStop(1, "rgba(146,112,236,0.78)");
    ctx.fillStyle = base;
    ctx.fillRect(L, B - 30, R - L, 32);
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(WORLD_W / 2, B - 26, (R - L) / 2 - 16, 10, 0, 0, Math.PI);
    ctx.stroke();

    // Glossy streaks
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.6)";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(L + 17, 150);
    ctx.lineTo(L + 17, B - cr - 30);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.4)";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(L + 31, 160);
    ctx.lineTo(L + 31, 300);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(R - 15, 160);
    ctx.lineTo(R - 15, B - cr - 20);
    ctx.stroke();
    // Shoulder highlight
    ctx.strokeStyle = "rgba(255,255,255,0.7)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(L + 26, 112);
    ctx.quadraticCurveTo(L + 14, 120, L + 14, 136);
    ctx.stroke();
    ctx.restore();

    // Outline: crisp white glass edge with a warm inner reflection
    traceJarBody(ctx, 0);
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.lineWidth = 3.4;
    ctx.stroke();
    traceJarBody(ctx, 3);
    ctx.strokeStyle = "rgba(255,196,80,0.38)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Front half of the thick rim
    ctx.lineCap = "round";
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.roundRect(neckL - 8, 70, neckR - neckL + 16, 24, 12);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,0.9)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(neckL + 4, 75);
    ctx.lineTo(neckR - 40, 75);
    ctx.stroke();
    ctx.strokeStyle = "rgba(255,186,60,0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(neckL + 2, 90);
    ctx.lineTo(neckR - 2, 90);
    ctx.stroke();

    ctx.restore();
  }

  private drawDanger(ctx: CanvasRenderingContext2D) {
    const warn = clamp(this.dangerT / DANGER_LIMIT, 0, 1);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 11);
    const x0 = WALL + 14;
    const x1 = WORLD_W - WALL - 14;
    const hot = warn > 0.04;
    if (hot) {
      const g = ctx.createLinearGradient(0, DANGER_Y - 24, 0, DANGER_Y + 70);
      g.addColorStop(0, `rgba(255,72,118,${(0.12 + 0.3 * warn + 0.08 * pulse * warn).toFixed(3)})`);
      g.addColorStop(1, "rgba(255,72,118,0)");
      ctx.fillStyle = g;
      ctx.fillRect(WALL, DANGER_Y - 24, WORLD_W - WALL * 2, 94);
    }
    ctx.save();
    ctx.lineCap = "round";
    ctx.setLineDash([8, 9]);
    ctx.lineDashOffset = -this.time * 10;
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = hot ? `rgba(255,72,118,${(0.6 + 0.4 * pulse).toFixed(2)})` : "rgba(255,140,174,0.58)";
    ctx.beginPath();
    ctx.moveTo(x0, DANGER_Y);
    ctx.lineTo(x1, DANGER_Y);
    ctx.stroke();
    if (hot) {
      // The neck line fills up as the jar overflow timer runs out.
      ctx.setLineDash([]);
      ctx.lineWidth = 4.8;
      ctx.strokeStyle = "#ff477e";
      ctx.beginPath();
      ctx.moveTo(x0, DANGER_Y);
      ctx.lineTo(x0 + (x1 - x0) * warn, DANGER_Y);
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawGuide(ctx: CanvasRenderingContext2D, level: number) {
    const r = LEVELS[level].radius;
    const x = this.heldX;
    const ly = this.landingY(x, r);
    const top = HOLD_Y + r + 7;
    ctx.save();
    ctx.lineCap = "round";
    if (ly - r - 3 > top) {
      ctx.strokeStyle = "rgba(255,122,162,0.58)";
      ctx.lineWidth = 3;
      ctx.setLineDash([1, 10]);
      ctx.lineDashOffset = -this.time * 26;
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x, ly - r - 3);
      ctx.stroke();
    }
    if (ly - r > HOLD_Y + r * 0.6) {
      ctx.setLineDash([5, 6]);
      ctx.lineDashOffset = 0;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(255,122,162,0.55)";
      ctx.fillStyle = "rgba(255,255,255,0.42)";
      ctx.beginPath();
      ctx.arc(x, ly, Math.max(1, r - 1.5), 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  }

  private drawTwinkles(ctx: CanvasRenderingContext2D, b: Ball) {
    ctx.fillStyle = "#fffbe3";
    for (let i = 0; i < 4; i++) {
      const a = this.time * 0.7 + (i * TAU) / 4 + b.id;
      const d = b.r * 1.02;
      const s = (0.05 + 0.05 * Math.abs(Math.sin(this.time * 2.6 + i * 1.7))) * b.r;
      drawStar(ctx, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, s, this.time + i);
    }
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    const ps = this.particles;
    if (ps.length === 0) return;
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      const t = p.life / p.max;
      if (p.size <= 0.3) continue;
      if (p.kind === 0) {
        ctx.globalAlpha = Math.min(1, t * 1.6);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.fill();
      } else if (p.kind === 1) {
        ctx.globalAlpha = Math.min(1, t * 2);
        ctx.fillStyle = p.color;
        drawStar(ctx, p.x, p.y, p.size, p.rot);
      } else if (p.kind === 2) {
        ctx.globalAlpha = t * 0.7;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2 + t * 5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, TAU);
        ctx.stroke();
      } else if (p.kind === 4) {
        ctx.globalAlpha = Math.min(1, t * 2);
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawHeart(ctx, 0, 0, p.size);
        ctx.restore();
      } else if (p.kind === 5) {
        ctx.globalAlpha = Math.min(1, t * 2.5);
        ctx.fillStyle = p.color;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.abs(Math.cos(p.rot * 1.7)) * 0.8 + 0.2);
        ctx.fillRect(-p.size / 2, -p.size * 0.3, p.size, p.size * 0.6);
        ctx.restore();
      } else if (p.kind === 6) {
        const k = Math.sin(Math.PI * (1 - t));
        ctx.globalAlpha = k;
        ctx.fillStyle = p.color;
        drawStar(ctx, p.x, p.y, p.size * (0.4 + k * 0.8), p.rot);
      } else {
        // Curved fur hair strand fluttering in the air
        ctx.globalAlpha = Math.min(1, t * 1.7);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.1;
        const c = Math.cos(p.rot);
        const s = Math.sin(p.rot);
        const len = p.size;
        ctx.beginPath();
        ctx.moveTo(p.x - c * len * 0.5, p.y - s * len * 0.5);
        ctx.quadraticCurveTo(p.x - s * len * 0.28, p.y + c * len * 0.28, p.x + c * len * 0.5, p.y + s * len * 0.5);
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  private drawPopups(ctx: CanvasRenderingContext2D) {
    const pops = this.popups;
    if (pops.length === 0) return;
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.lineJoin = "round";
    for (let i = 0; i < pops.length; i++) {
      const p = pops[i];
      const t = 1 - p.life / p.max;
      const scale = t < 0.16 ? easeOutBack(t / 0.16) : 1;
      const alpha = t > 0.7 ? (1 - t) / 0.3 : 1;
      const y = p.y - p.rise * (1 - Math.pow(1 - t, 2));
      const size = p.size * Math.max(0.05, scale);
      ctx.globalAlpha = clamp(alpha, 0, 1);
      ctx.font = `700 ${size.toFixed(1)}px ${FONT}`;
      ctx.lineWidth = Math.max(3, size * 0.26);
      ctx.strokeStyle = p.stroke;
      ctx.fillStyle = p.fill;
      ctx.strokeText(p.text, p.x, y);
      ctx.fillText(p.text, p.x, y);
    }
    ctx.restore();
  }
}
