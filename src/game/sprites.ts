import { LEVELS, hsla, type LevelDef, type PlushFeat } from "./config";
import { clearPlushParts, drawPlushBack, drawPlushBody, drawPlushFaceOver, drawPlushFaceUnder, setPlushIconMode, setPlushPartBoost } from "./plush";

export type Mood = "happy" | "joy" | "surprised" | "sleepy" | "wink" | "worried" | "squeeze" | "love";

export interface FloofyDraw {
  /** Rotation of the fur (follows the physics so rolling is visible). */
  rotation?: number;
  /** Tilt of the face + number. */
  tilt?: number;
  mood?: Mood;
  /** 0 = closed, 1 = open. Used for blinking. */
  eyeOpen?: number;
  /** -1..1, where the floofy is looking. */
  lookX?: number;
  lookY?: number;
  /** Squash amount along `squishAngle` (positive = compressed). */
  squish?: number;
  squishAngle?: number;
  /** Extra axis-aligned scale (breathing, hopping, being squeezed). */
  scaleX?: number;
  scaleY?: number;
  time?: number;
  alpha?: number;
  /** Only the fluffy body – no face, no number. */
  plain?: boolean;
  /** Draw the number label (default true). */
  number?: boolean;
  /** Small UI icon: use the low-resolution sprite. */
  icon?: boolean;
  /** Draw this level's fur + accessory instead (rainbow wildcard). */
  skin?: number;
  /** Show a "?" instead of the number. */
  wild?: boolean;
}

export const FONT = '"Fredoka", "Baloo 2", ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';

const TAU = Math.PI * 2;
/** Sprite pixels per world unit. */
const S = 2.2;
const INK = "#24121c";

interface Sprite {
  /** Fully finished plush image: fur with the shadow and sheen already baked in.
   *  The body is roughly symmetric, so this can roll without the light looking wrong.
   *  One normal drawImage per frame per plushie – no per-frame blending. */
  img: HTMLCanvasElement;
  /** Side of the sprite in world units at the native radius. */
  size: number;
}

interface Label {
  c: HTMLCanvasElement;
  w: number;
  h: number;
}

const sprites: (Sprite | undefined)[] = [];
const labels: (Label | undefined)[] = [];

let version = 0;
const listeners = new Set<() => void>();

export function subscribeSprites(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function spriteVersion() {
  return version;
}

/** Call when web fonts finish loading so the number labels are re-rendered. */
export function refreshLabels() {
  labels.length = 0;
  version++;
  listeners.forEach((l) => l());
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

function canvasOf(size: number) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  return c;
}

const lerpHue = (a: number, b: number, k: number) => {
  const d = ((b - a + 540) % 360) - 180;
  return (a + d * k + 360) % 360;
};

/** The fur colours of a floofy: a short ramp between its two colours, or a full rainbow. */
function paletteOf(def: LevelDef): [number, number, number][] {
  if (def.pattern === "rainbow") {
    const out: [number, number, number][] = [];
    for (let i = 0; i < 8; i++) out.push([(def.h + i * 45) % 360, def.s, def.l]);
    return out;
  }
  const out: [number, number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const k = i / 3;
    // a touch more saturation so colours read as bold candy solids
    out.push([lerpHue(def.h, def.h2, k), Math.min(100, def.s + (def.s2 - def.s) * k + 8), def.l + (def.l2 - def.l) * k]);
  }
  return out;
}

/**
 * Paints a plush pom-pom out of tens of thousands of individual hairs.
 *
 * Every hair grows straight out of a sphere, so seen from the front the hairs
 * in the middle look short (they point at you) and the ones at the rim look
 * long – which is what makes a real pom-pom look so fuzzy. Each hair picks its
 * colour from the floofy's fur pattern (two-tone tips, patches, halves, swirls
 * or rainbow). Hairs are batched by depth band × colour × shade so even the
 * biggest floofy is built in a few hundred stroke calls.
 */
/** Extra quality multiplier for large offline renders (marketing art). 1 = normal game quality. */
let hq = 1;

/**
 * Builds a single extra-large, extra-detailed sprite for marketing renders.
 * `px` is the wanted body diameter in pixels. Not used by the game itself.
 */
function buildPosterSprite(level: number, px: number): Sprite {
  const def = LEVELS[level];
  const scale = px / (def.radius * 2);
  hq = Math.max(1, scale / 2.2);
  try {
    return runSync(buildSprite(level, scale));
  } finally {
    hq = 1;
  }
}

function* buildSprite(level: number, S: number): Generator<void, Sprite, void> {
  const def = LEVELS[level];
  const R = def.radius * S;
  const hairLen = clamp(R * 0.16, 4, 26 * hq);
  const size = Math.ceil((R + hairLen * 1.75) * 2 + 6);
  const half = size / 2;
  const rnd = rng(9001 + level * 7919);
  const width = clamp(R * 0.0088, 0.8, 1.6 * Math.sqrt(hq));
  const pal = paletteOf(def);
  const HS = pal.length;

  const fur = canvasOf(size);
  const g = fur.getContext("2d")!;
  g.translate(half, half);
  g.lineCap = "round";

  // Plush core so there are never holes between the hairs.
  const [ch, cs, cl] = pal[def.pattern === "tips" ? 0 : Math.floor(HS / 2)];
  const core = g.createRadialGradient(0, 0, 0, 0, 0, R);
  core.addColorStop(0, hsla(ch, cs, Math.min(94, cl + 4)));
  core.addColorStop(0.7, hsla(ch, cs, cl));
  core.addColorStop(1, hsla(ch, Math.round(cs * 0.92), Math.max(16, cl - 16)));
  g.fillStyle = core;
  g.beginPath();
  g.arc(0, 0, R * 0.96, 0, TAU);
  g.fill();
  // Bold outline ring – a strong candy-style silhouette.
  g.strokeStyle = hsla(def.h, Math.min(100, Math.round(def.s * 1.1)), Math.max(18, def.l - 30), 0.9);
  g.lineWidth = clamp(R * 0.045, 1.6, 5);
  g.lineCap = "round";
  g.beginPath();
  g.arc(0, 0, R * 0.965, 0, TAU);
  g.stroke();

  // Patch centres for calico-style floofies.
  const patches: [number, number, number][] = [];
  for (let i = 0; i < 6; i++) {
    const a = rnd() * TAU;
    const d = Math.sqrt(rnd()) * R * 0.8;
    patches.push([Math.cos(a) * d, Math.sin(a) * d, R * (0.2 + rnd() * 0.2)]);
  }
  const colourOf = (x: number, y: number, rr: number) => {
    const a = Math.atan2(y, x);
    let m: number;
    switch (def.pattern) {
      case "tips":
        m = (rr - 0.4) / 0.5 + (rnd() - 0.5) * 0.4;
        break;
      case "patch": {
        m = (rnd() - 0.5) * 0.4;
        for (const [px, py, pr] of patches) {
          const dx = x - px;
          const dy = y - py;
          if (dx * dx + dy * dy < pr * pr * (0.75 + rnd() * 0.5)) {
            m += 1;
            break;
          }
        }
        break;
      }
      case "half":
        m = 0.5 + ((x * 0.55 + y * 0.83) / R) * 1.4 + (rnd() - 0.5) * 0.3;
        break;
      case "bands":
        m = (Math.sin((y / R) * Math.PI * 2.3 + 0.6) > 0.3 ? 1 : 0) + (rnd() - 0.5) * 0.3;
        break;
      case "stripes":
        m = (Math.sin((x / R) * Math.PI * 2.4) > 0.45 ? 1 : 0) + (rnd() - 0.5) * 0.3;
        break;
      case "swirl":
        m = 0.5 + 0.5 * Math.sin(a * 3 + rr * 6) + (rnd() - 0.5) * 0.25;
        break;
      default: {
        const k = (((a / TAU + rr * 0.35 + (rnd() - 0.5) * 0.05) % 1) + 1) % 1;
    void k;
        return Math.min(HS - 1, Math.floor(k * HS));
      }
    }
    return clamp(Math.round(m * (HS - 1)), 0, HS - 1);
  };

  const NB = 8;
  const OFF_MIN = -16;
  const OFF_MAX = 12;
  const offOf = (i: number) => OFF_MIN + ((OFF_MAX - OFF_MIN) * i) / (NB - 1);
  const bucketOf = (o: number) => clamp(Math.round(((o - OFF_MIN) / (OFF_MAX - OFF_MIN)) * (NB - 1)), 0, NB - 1);
  const colour = (c: number, b: number, a: number) => {
    const [hh, ss, ll] = pal[c];
    return hsla(Math.round(hh), Math.round(ss), clamp(Math.round(ll + offOf(b)), 8, 97), a);
  };
  const grid = (): Path2D[][] => {
    const out: Path2D[][] = [];
    for (let c = 0; c < HS; c++) {
      const row: Path2D[] = [];
      for (let b = 0; b < NB; b++) row.push(new Path2D());
      out.push(row);
    }
    return out;
  };

  /* ---- 0. soft aura: a few extra-long, very light wisps for a plush glow ---- */
  const aura = grid();
  const auraCount = Math.round(((TAU * R) / width) * 0.9);
  for (let i = 0; i < auraCount; i++) {
    if ((i & 2047) === 2047) yield;
    const a = rnd() * TAU;
    const rho = R * (0.86 + rnd() * 0.12);
    const x = Math.cos(a) * rho;
    const y = Math.sin(a) * rho;
    const dir = a + (rnd() - 0.5) * 0.9;
    const len = hairLen * (1.05 + rnd() * 0.65);
    const bend = (rnd() - 0.5) * len * 0.7;
    const ex = x + Math.cos(dir) * len;
    const ey = y + Math.sin(dir) * len;
    const pth = aura[colourOf(x, y, rho / R)][bucketOf(-4 + (rnd() - 0.5) * 20)];
    pth.moveTo(x, y);
    pth.quadraticCurveTo((x + ex) / 2 - Math.sin(dir) * bend, (y + ey) / 2 + Math.cos(dir) * bend, ex, ey);
  }
  g.lineWidth = width * 0.75;
  for (let c = 0; c < HS; c++)
    for (let b = 0; b < NB; b++) {
      g.strokeStyle = colour(c, b, 0.2);
      g.stroke(aura[c][b]);
    }

  /* ---- 1. fuzzy halo: long wisps sticking out of the silhouette ---- */
  const haloOuter = grid();
  const haloInner = grid();
  const haloCount = Math.round(((TAU * R) / width) * 3.4);
  for (let i = 0; i < haloCount; i++) {
    if ((i & 2047) === 2047) yield;
    const a = rnd() * TAU;
    const rho = R * (0.82 + rnd() * 0.17);
    const x = Math.cos(a) * rho;
    const y = Math.sin(a) * rho;
    const dir = a + (rnd() - 0.5) * 0.75;
    const len = hairLen * (0.6 + rnd() * 0.95);
    const bend = (rnd() - 0.5) * len * 0.6;
    const ex = x + Math.cos(dir) * len;
    const ey = y + Math.sin(dir) * len;
    const cx = (x + ex) / 2 - Math.sin(dir) * bend;
    const cy = (y + ey) / 2 + Math.cos(dir) * bend;
    const c = colourOf(x, y, rho / R);
    const b = bucketOf(-8 + (rnd() - 0.5) * 24);
    haloOuter[c][b].moveTo(x, y);
    haloOuter[c][b].quadraticCurveTo(cx, cy, ex, ey);
    const k = 0.58;
    haloInner[c][b].moveTo(x, y);
    haloInner[c][b].quadraticCurveTo(x + (cx - x) * k, y + (cy - y) * k, x + (ex - x) * k, y + (ey - y) * k);
  }
  g.lineWidth = width * 0.85;
  for (let c = 0; c < HS; c++)
    for (let b = 0; b < NB; b++) {
      g.strokeStyle = colour(c, b, 0.4);
      g.stroke(haloOuter[c][b]);
    }
  g.lineWidth = width;
  for (let c = 0; c < HS; c++)
    for (let b = 0; b < NB; b++) {
      g.strokeStyle = colour(c, b, 0.95);
      g.stroke(haloInner[c][b]);
    }

  /* ---- 2. dense body hairs, painted from the rim inwards (back to front) ---- */
  const BANDS = 5;
  const body: Path2D[][][] = [];
  for (let i = 0; i < BANDS; i++) body.push(grid());
  const bodyCount = Math.round(clamp(R * R * 0.7, 2200, 90000 * Math.min(hq, 3)));
  for (let i = 0; i < bodyCount; i++) {
    if ((i & 2047) === 2047) yield;
    const rr = Math.sqrt(rnd()) * 0.995;
    const rho = rr * R;
    const z = Math.sqrt(1 - rr * rr);
    const a = rnd() * TAU;
    const x = Math.cos(a) * rho;
    const y = Math.sin(a) * rho;
    const dir = a + (rnd() - 0.5) * (0.55 + 2.4 * z);
    const len = hairLen * (0.2 + 0.8 * rr) * (0.6 + rnd() * 0.8);
    const bend = (rnd() - 0.5) * len * 0.6;
    const ex = x + Math.cos(dir) * len;
    const ey = y + Math.sin(dir) * len;
    const cx = (x + ex) / 2 - Math.sin(dir) * bend;
    const cy = (y + ey) / 2 + Math.cos(dir) * bend;
    let o = 9 * (z - 0.55) + (rnd() - 0.5) * 24;
    if (rnd() < 0.12) o += 12;
    const band = Math.min(BANDS - 1, Math.floor((1 - rr) * BANDS * 1.25));
    const pth = body[band][colourOf(x, y, rr)][bucketOf(o)];
    pth.moveTo(x, y);
    pth.quadraticCurveTo(cx, cy, ex, ey);
  }
  // Clumped tufts give the fur that plush-fabric texture.
  const tuftCount = Math.round(clamp(R * R * 0.035, 60, 4600 * Math.min(hq, 3)));
  for (let i = 0; i < tuftCount; i++) {
    if ((i & 255) === 255) yield;
    const rr = Math.sqrt(rnd()) * 0.97;
    const z = Math.sqrt(1 - rr * rr);
    const a = rnd() * TAU;
    const tx = Math.cos(a) * rr * R;
    const ty = Math.sin(a) * rr * R;
    const dir = a + (rnd() - 0.5) * (0.5 + 2 * z);
    const curl = (rnd() - 0.5) * 0.9;
    const base = hairLen * (0.3 + 0.7 * rr) * (0.7 + rnd() * 0.5);
    const c = colourOf(tx, ty, rr);
    const band = Math.min(BANDS - 1, Math.floor((1 - rr) * BANDS * 1.25));
    const strands = 6 + Math.floor(rnd() * 5);
    for (let k = 0; k < strands; k++) {
      const x = tx + (rnd() - 0.5) * width * 7;
      const y = ty + (rnd() - 0.5) * width * 7;
      const len = base * (0.6 + rnd() * 0.5);
      const d = dir + (rnd() - 0.5) * 0.25;
      const ex = x + Math.cos(d) * len;
      const ey = y + Math.sin(d) * len;
      const bend = curl * len * 0.5;
      const pth = body[band][c][bucketOf(9 * (z - 0.55) + 4 + (rnd() - 0.5) * 16)];
      pth.moveTo(x, y);
      pth.quadraticCurveTo((x + ex) / 2 - Math.sin(d) * bend, (y + ey) / 2 + Math.cos(d) * bend, ex, ey);
    }
  }

  g.lineWidth = width;
  for (let band = 0; band < BANDS; band++)
    for (let c = 0; c < HS; c++) {
      for (let b = 0; b < NB; b++) {
        g.strokeStyle = colour(c, b, 0.92);
        g.stroke(body[band][c][b]);
      }
      yield;
    }

  /* ---- 3. glossy stray hairs ---- */
  const glossy = new Path2D();
  const glossCount = Math.round(bodyCount * 0.06);
  for (let i = 0; i < glossCount; i++) {
    const rr = Math.sqrt(rnd()) * 0.97;
    const a = rnd() * TAU;
    const x = Math.cos(a) * rr * R;
    const y = Math.sin(a) * rr * R;
    const dir = a + (rnd() - 0.5) * 1.6;
    const len = hairLen * (0.3 + 0.7 * rr) * (0.5 + rnd() * 0.7);
    glossy.moveTo(x, y);
    glossy.lineTo(x + Math.cos(dir) * len, y + Math.sin(dir) * len);
  }
  g.strokeStyle = "rgba(255,255,255,0.34)";
  g.lineWidth = width * 0.7;
  g.stroke(glossy);

  /* ---- light layers (never rotate) ---- */
  const { h, s, l } = def;
  const shade = canvasOf(size);
  const sg = shade.getContext("2d")!;
  sg.translate(half, half);
  let gr = sg.createRadialGradient(-R * 0.3, -R * 0.36, 0, -R * 0.3, -R * 0.36, R * 1.42);
  gr.addColorStop(0, "#ffffff");
  gr.addColorStop(0.48, "#ffffff");
  gr.addColorStop(0.8, hsla(h, Math.round(s * 0.5), Math.max(40, l - 10)));
  gr.addColorStop(1, hsla(h, Math.round(s * 0.55), Math.max(24, l - 30)));
  sg.fillStyle = gr;
  sg.beginPath();
  sg.arc(0, 0, R * 1.08, 0, TAU);
  sg.fill();
  sg.globalCompositeOperation = "destination-in";
  gr = sg.createRadialGradient(0, 0, R * 0.9, 0, 0, R * 1.06);
  gr.addColorStop(0, "rgba(0,0,0,1)");
  gr.addColorStop(1, "rgba(0,0,0,0)");
  sg.fillStyle = gr;
  sg.fillRect(-half, -half, size, size);

  const sheen = canvasOf(size);
  const hg = sheen.getContext("2d")!;
  hg.translate(half, half);
  gr = hg.createRadialGradient(-R * 0.34, -R * 0.42, 0, -R * 0.34, -R * 0.42, R * 0.82);
  gr.addColorStop(0, "rgba(255,255,255,0.55)");
  gr.addColorStop(0.5, "rgba(255,255,255,0.18)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  hg.fillStyle = gr;
  hg.fillRect(-half, -half, size, size);
  gr = hg.createRadialGradient(R * 0.55, R * 0.62, R * 0.1, R * 0.5, R * 0.55, R * 0.62);
  gr.addColorStop(0, "rgba(255,236,190,0.16)");
  gr.addColorStop(1, "rgba(255,236,190,0)");
  hg.fillStyle = gr;
  hg.fillRect(-half, -half, size, size);

  // Bake fur + shade + sheen into ONE image now, so in-game drawing is a single
  // normal drawImage (this is what keeps crowded jars smooth on phones).
  const img = canvasOf(size);
  const bg = img.getContext("2d")!;
  bg.drawImage(fur, 0, 0);
  bg.globalCompositeOperation = "multiply";
  bg.drawImage(shade, 0, 0);
  bg.globalCompositeOperation = "screen";
  bg.drawImage(sheen, 0, 0);
  bg.globalCompositeOperation = "source-over";

  return { img, size: size / S };
}

const iconSprites: (Sprite | undefined)[] = [];
/** Icons are tiny on screen, so they use a cheap low-resolution build. */
const ICON_R = 64;

function runSync<T>(gen: Generator<void, T, void>): T {
  let r = gen.next();
  while (!r.done) r = gen.next();
  return r.value;
}

let posterPx = 0;

/**
 * Marketing renders only: build full-size sprites so a plush body is `px`
 * pixels wide (0 = normal game quality). Clears the sprite cache.
 */
export function setPosterQuality(px: number) {
  posterPx = px;
  sprites.length = 0;
  setPlushPartBoost(px ? Math.max(1, px / 220) : 1);
}

function getSprite(level: number, icon = false): Sprite {
  const cache = icon ? iconSprites : sprites;
  let sp = cache[level];
  if (!sp && !icon && posterPx) {
    sp = buildPosterSprite(level, posterPx);
    cache[level] = sp;
  }
  if (!sp) {
    sp = runSync(buildSprite(level, icon ? ICON_R / LEVELS[level].radius : S));
    cache[level] = sp;
  }
  return sp;
}

/**
 * Builds the full-size sprites in small time slices between frames, so the
 * first big merge never stutters and the page never freezes while loading.
 */
let epoch = 0;

/** Throws away every cached sprite (after switching collection). */
export function resetSprites() {
  epoch++;
  sprites.length = 0;
  iconSprites.length = 0;
  labels.length = 0;
  clearPlushParts();
  version++;
  listeners.forEach((l) => l());
}

export function prewarmSprites(onProgress?: (done: number, total: number) => void) {
  const myEpoch = epoch;
  let level = 0;
  let gen: Generator<void, Sprite, void> | null = null;
  const tick = () => {
    if (myEpoch !== epoch) return;
    const t0 = performance.now();
    while (performance.now() - t0 < 7) {
      if (level >= LEVELS.length) { onProgress?.(1, 1); return; }
      if (sprites[level]) {
        level++;
        gen = null;
        continue;
      }
      if (!gen) gen = buildSprite(level, S);
      const r = gen.next();
      if (r.done) {
        if (!sprites[level]) sprites[level] = r.value;
        level++;
        gen = null;
      }
      onProgress?.(level, LEVELS.length);
    }
    setTimeout(tick, 16);
  };
  setTimeout(tick, 40);
}

const LABEL_SIZE = [0, 0.66, 0.6, 0.5, 0.41, 0.34];

function makeLabel(level: number): Label {
  const def = LEVELS[level];
  const text = String(def.value);
  const fs = def.radius * (LABEL_SIZE[text.length] ?? 0.32) * S;
  const font = `700 ${fs}px ${FONT}`;
  const c = document.createElement("canvas");
  const g = c.getContext("2d")!;
  g.font = font;
  const tw = g.measureText(text).width;
  const pad = fs * 0.32;
  c.width = Math.ceil(tw + pad * 2);
  c.height = Math.ceil(fs * 1.3 + pad * 1.4);
  // Resizing resets the context state.
  g.font = font;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.lineJoin = "round";
  const cx = c.width / 2;
  const cy = c.height / 2;
  const dark = hsla(def.h, Math.round(def.s * 0.6), Math.min(40, Math.max(12, def.l - 48)), 0.72);

  // Soft drop shadow + thin rim so the white number pops on any fur colour.
  g.shadowColor = dark;
  g.shadowBlur = fs * 0.12;
  g.shadowOffsetY = fs * 0.06;
  g.lineWidth = fs * 0.1;
  g.strokeStyle = dark;
  g.strokeText(text, cx, cy);
  g.shadowColor = "transparent";
  g.fillStyle = "#ffffff";
  g.fillText(text, cx, cy);
  return { c, w: c.width / S, h: c.height / S };
}

function getLabel(level: number): Label {
  let lb = labels[level];
  if (!lb) {
    lb = makeLabel(level);
    labels[level] = lb;
  }
  return lb;
}

function dot(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.2, rx), Math.max(0.2, ry), rot, 0, TAU);
  ctx.fill();
}

function drawFace(
  ctx: CanvasRenderingContext2D,
  u: number,
  mood: Mood,
  eyeOpen: number,
  time: number,
  f?: PlushFeat,
) {
  ctx.save();
  const ek = f?.eyeK ?? 1;
  const ex = (f?.eyeX ?? 0.3) * u;
  const ey = (f?.eyeY ?? -0.2) * u;
  const erx = Math.max(1.4, 0.118 * u * ek);
  const ery = Math.max(1.8, 0.152 * u * ek);
  const my = f?.mouthY !== undefined ? f.mouthY * u : ey + 0.17 * u;
  const by = ey > -0.5 * u ? ey + 0.16 * u : -0.12 * u;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = Math.max(1.0, 0.05 * u);
  ctx.strokeStyle = INK;

  // Soft pink cheeks.
  const blush = mood === "joy" || mood === "squeeze" || mood === "love" ? 0.66 : 0.45;
  for (let side = -1; side <= 1; side += 2) {
    ctx.fillStyle = `rgba(255, 110, 150, ${(blush * 0.45).toFixed(2)})`;
    dot(ctx, side * 0.5 * u, by, 0.15 * u, 0.095 * u);
    ctx.fillStyle = `rgba(255, 96, 140, ${blush.toFixed(2)})`;
    dot(ctx, side * 0.5 * u, by, 0.1 * u, 0.06 * u);
  }

  // Eyes
  for (let side = -1; side <= 1; side += 2) {
    const cx = side * ex;
    let style: "open" | "big" | "happy" | "sleep" | "squeeze" = "open";
    if (mood === "love") {
      ctx.fillStyle = "#ff3d7f";
      drawHeart(ctx, cx, ey + ery * 0.15, erx * 1.25);
      ctx.fillStyle = "rgba(255,255,255,0.85)";
      dot(ctx, cx - erx * 0.42, ey - ery * 0.2, erx * 0.24, erx * 0.2);
      continue;
    }
    if (mood === "joy") style = "happy";
    else if (mood === "sleepy") style = "sleep";
    else if (mood === "squeeze") style = "squeeze";
    else if (mood === "surprised") style = "big";
    else if (mood === "wink" && side === 1) style = "happy";

    if (style === "open" || style === "big") {
      const k = style === "big" ? 1.2 : 1;
      const open = style === "big" ? 1 : Math.max(0.1, eyeOpen);
      const rx = erx * k;
      const ry = ery * k * open;
      if (f?.eyeRing) {
        ctx.fillStyle = "#ffffff";
        dot(ctx, cx, ey, erx * k * 1.32, ery * k * 1.22);
      }
      ctx.fillStyle = INK;
      dot(ctx, cx, ey, rx, ry);
      if (open > 0.5 && u > 7) {
        ctx.fillStyle = "#ffffff";
        dot(ctx, cx - rx * 0.24, ey - ry * 0.34, rx * 0.44, ry * 0.4);
        dot(ctx, cx + rx * 0.34, ey + ry * 0.38, rx * 0.18, ry * 0.16);
      }
    } else if (style === "happy") {
      ctx.beginPath();
      ctx.arc(cx, ey + ery * 0.5, erx * 1.2, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
    } else if (style === "sleep") {
      ctx.beginPath();
      ctx.arc(cx, ey - ery * 0.3, erx * 1.15, Math.PI * 0.18, Math.PI * 0.82);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(cx + side * erx * 1.1, ey - ery * 0.75);
      ctx.lineTo(cx - side * erx * 0.8, ey);
      ctx.lineTo(cx + side * erx * 1.1, ey + ery * 0.75);
      ctx.stroke();
    }
  }

  if (mood === "worried") {
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(side * (ex + erx * 1.3), ey - ery * 1.5);
      ctx.lineTo(side * (ex - erx * 0.9), ey - ery * 2.2);
      ctx.stroke();
    }
    const sx = 0.64 * u;
    const sy = -0.46 * u;
    ctx.fillStyle = "#86d6ff";
    ctx.beginPath();
    ctx.moveTo(sx, sy - 0.13 * u);
    ctx.bezierCurveTo(sx + 0.11 * u, sy, sx + 0.08 * u, sy + 0.1 * u, sx, sy + 0.1 * u);
    ctx.bezierCurveTo(sx - 0.08 * u, sy + 0.1 * u, sx - 0.11 * u, sy, sx, sy - 0.13 * u);
    ctx.fill();
  }

  // Mouth
  const mw = 0.085 * u;
  if (mood === "surprised") {
    ctx.fillStyle = INK;
    dot(ctx, 0, my + 0.02 * u, 0.055 * u, 0.072 * u);
  } else if (mood === "sleepy") {
    ctx.beginPath();
    ctx.arc(0, my - 0.02 * u, 0.05 * u, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
  } else if (mood === "worried" || mood === "squeeze") {
    const w = mw * (mood === "squeeze" ? 0.8 : 1);
    ctx.beginPath();
    ctx.moveTo(-w, my);
    ctx.quadraticCurveTo(-w / 2, my - 0.05 * u, 0, my);
    ctx.quadraticCurveTo(w / 2, my + 0.05 * u, w, my);
    ctx.stroke();
  } else {
    // Little open smile with a pink tongue, like the reference.
    const big = mood === "joy" || mood === "wink" || mood === "love" ? 1.3 : 1;
    const w = mw * big * (f?.wideMouth ? 1.9 : 1);
    const d = 0.1 * u * big;
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.moveTo(-w, my);
    ctx.quadraticCurveTo(0, my + d * 1.6, w, my);
    ctx.quadraticCurveTo(0, my + d * 0.25, -w, my);
    ctx.fill();
    if (u > 10) {
      ctx.save();
      ctx.clip();
      ctx.fillStyle = "#ff7d9c";
      dot(ctx, 0, my + d * 0.95, w * 0.62, d * 0.42);
      ctx.restore();
    }
  }

  if (mood === "sleepy" && u > 11) {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let i = 0; i < 2; i++) {
      const p = (time * 0.42 + i * 0.5) % 1;
      const fs = Math.max(7, (0.2 + p * 0.16) * u);
      ctx.font = `700 ${fs.toFixed(1)}px ${FONT}`;
      ctx.fillStyle = `rgba(36,18,28,${(0.65 * (1 - p)).toFixed(2)})`;
      ctx.fillText("z", (0.56 + p * 0.3) * u, (-0.62 - p * 0.5) * u);
    }
  }

  ctx.restore();
}


/** Classic heart, centred roughly on (x, y). */
export function drawHeart(ctx: CanvasRenderingContext2D, x: number, y: number, s: number) {
  ctx.beginPath();
  ctx.moveTo(x, y + s * 0.62);
  ctx.bezierCurveTo(x - s * 1.15, y - s * 0.1, x - s * 0.55, y - s * 0.95, x, y - s * 0.32);
  ctx.bezierCurveTo(x + s * 0.55, y - s * 0.95, x + s * 1.15, y - s * 0.1, x, y + s * 0.62);
  ctx.fill();
}

function star5(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, rot = 0) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? r * 0.45 : r;
    const a = rot - Math.PI / 2 + (i * Math.PI) / 5;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

/** Moves the origin to a point on the head, `ang` radians from straight up. */
function onHead(ctx: CanvasRenderingContext2D, u: number, ang: number, dist = 0.86) {
  ctx.translate(Math.sin(ang) * u * dist, -Math.cos(ang) * u * dist);
  ctx.rotate(ang);
}

function crown(ctx: CanvasRenderingContext2D, u: number, w: number, hgt: number, gems: string[]) {
  const y0 = -0.74 * u;
  ctx.fillStyle = "#ffd23f";
  ctx.strokeStyle = "#d18a00";
  ctx.lineWidth = Math.max(0.8, 0.03 * u);
  ctx.beginPath();
  ctx.moveTo(-w, y0);
  ctx.lineTo(-w, y0 - hgt * 0.55);
  ctx.lineTo(-w * 0.5, y0 - hgt * 0.25);
  ctx.lineTo(0, y0 - hgt);
  ctx.lineTo(w * 0.5, y0 - hgt * 0.25);
  ctx.lineTo(w, y0 - hgt * 0.55);
  ctx.lineTo(w, y0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#fff2a6";
  for (const [px, py] of [
    [-w, y0 - hgt * 0.55],
    [0, y0 - hgt],
    [w, y0 - hgt * 0.55],
  ]) {
    ctx.beginPath();
    ctx.arc(px, py, 0.05 * u, 0, TAU);
    ctx.fill();
  }
  gems.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(-w * 0.55 + (i * w * 1.1) / Math.max(1, gems.length - 1), y0 - hgt * 0.16, 0.055 * u, 0, TAU);
    ctx.fill();
  });
}

/** Cute accessories. "back" ones sit behind the fur (ears, antennae), "front" ones on top. */
function drawAccessory(ctx: CanvasRenderingContext2D, def: LevelDef, u: number, layer: "back" | "front", time: number) {
  const a = def.acc;
  const back = a === "catEars" || a === "bunnyEars" || a === "bearEars" || a === "antenna";
  if (back !== (layer === "back")) return;
  const furCol = hsla(def.h, def.s, def.l);
  const furDark = hsla(def.h, Math.round(def.s * 0.8), Math.max(20, def.l - 16));
  const pink = "#ff9fbd";
  const lw = Math.max(0.8, 0.035 * u);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  switch (a) {
    case "sprout": {
      const sway = Math.sin(time * 2.4) * 0.12;
      ctx.translate(0, -0.84 * u);
      ctx.rotate(sway);
      ctx.strokeStyle = "#4caf50";
      ctx.lineWidth = Math.max(1, 0.05 * u);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(0.04 * u, -0.16 * u, 0, -0.3 * u);
      ctx.stroke();
      ctx.fillStyle = "#7ed957";
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.ellipse(s * 0.13 * u, -0.32 * u, 0.15 * u, 0.075 * u, s * -0.5, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case "bow":
    case "heart":
    case "star":
    case "cherry":
    case "flower": {
      onHead(ctx, u, a === "flower" ? -0.6 : 0.6, 0.8);
      if (a === "bow") {
        ctx.fillStyle = "#ff5c9d";
        ctx.strokeStyle = "#d63a7a";
        ctx.lineWidth = lw;
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(s * 0.16 * u, 0, 0.17 * u, 0.11 * u, s * 0.35, 0, TAU);
          ctx.fill();
          ctx.stroke();
        }
        ctx.fillStyle = "#ff8cbc";
        ctx.beginPath();
        ctx.arc(0, 0, 0.065 * u, 0, TAU);
        ctx.fill();
        ctx.stroke();
      } else if (a === "heart") {
        ctx.fillStyle = "#ff3d6e";
        drawHeart(ctx, 0, 0, 0.17 * u);
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        dot(ctx, -0.06 * u, -0.05 * u, 0.035 * u, 0.025 * u);
      } else if (a === "star") {
        ctx.fillStyle = "#ffd84a";
        ctx.strokeStyle = "#f29a00";
        ctx.lineWidth = lw;
        star5(ctx, 0, 0, 0.17 * u, Math.sin(time * 2) * 0.15);
        ctx.fill();
        ctx.stroke();
      } else if (a === "cherry") {
        ctx.strokeStyle = "#3f8f3a";
        ctx.lineWidth = Math.max(0.8, 0.03 * u);
        ctx.beginPath();
        ctx.moveTo(-0.1 * u, 0.05 * u);
        ctx.quadraticCurveTo(0, -0.18 * u, 0.04 * u, -0.22 * u);
        ctx.moveTo(0.1 * u, 0.06 * u);
        ctx.quadraticCurveTo(0.06 * u, -0.12 * u, 0.04 * u, -0.22 * u);
        ctx.stroke();
        ctx.fillStyle = "#6fcf4e";
        ctx.beginPath();
        ctx.ellipse(0.12 * u, -0.22 * u, 0.09 * u, 0.04 * u, -0.4, 0, TAU);
        ctx.fill();
        ctx.fillStyle = "#e8193c";
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(s * 0.1 * u, 0.08 * u, 0.085 * u, 0, TAU);
          ctx.fill();
        }
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        dot(ctx, -0.13 * u, 0.05 * u, 0.025 * u, 0.02 * u);
      } else {
        ctx.fillStyle = "#ffffff";
        for (let i = 0; i < 6; i++) {
          const pa = (i * TAU) / 6;
          dot(ctx, Math.cos(pa) * 0.1 * u, Math.sin(pa) * 0.1 * u, 0.08 * u, 0.05 * u, pa);
        }
        ctx.fillStyle = "#ffcf33";
        ctx.beginPath();
        ctx.arc(0, 0, 0.065 * u, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case "catEars":
    case "bearEars":
    case "bunnyEars": {
      for (const s of [-1, 1]) {
        ctx.save();
        if (a === "catEars") {
          onHead(ctx, u, s * 0.62, 0.78);
          ctx.fillStyle = furCol;
          ctx.strokeStyle = furDark;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.moveTo(-0.22 * u, 0.08 * u);
          ctx.quadraticCurveTo(-0.05 * u, -0.38 * u, 0.02 * u * s, -0.4 * u);
          ctx.quadraticCurveTo(0.1 * u, -0.3 * u, 0.22 * u, 0.08 * u);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = pink;
          ctx.beginPath();
          ctx.moveTo(-0.11 * u, 0.02 * u);
          ctx.quadraticCurveTo(-0.02 * u, -0.24 * u, 0.01 * u * s, -0.26 * u);
          ctx.quadraticCurveTo(0.06 * u, -0.18 * u, 0.11 * u, 0.02 * u);
          ctx.closePath();
          ctx.fill();
        } else if (a === "bearEars") {
          onHead(ctx, u, s * 0.72, 0.8);
          ctx.fillStyle = furCol;
          ctx.strokeStyle = furDark;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.arc(0, -0.04 * u, 0.24 * u, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = pink;
          ctx.beginPath();
          ctx.arc(0, -0.04 * u, 0.13 * u, 0, TAU);
          ctx.fill();
        } else {
          const flop = Math.sin(time * 2.2 + s) * 0.06;
          onHead(ctx, u, s * 0.32 + flop, 0.72);
          ctx.fillStyle = furCol;
          ctx.strokeStyle = furDark;
          ctx.lineWidth = lw;
          ctx.beginPath();
          ctx.ellipse(0, -0.36 * u, 0.15 * u, 0.42 * u, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = pink;
          ctx.beginPath();
          ctx.ellipse(0, -0.36 * u, 0.075 * u, 0.3 * u, 0, 0, TAU);
          ctx.fill();
        }
        ctx.restore();
      }
      break;
    }
    case "antenna": {
      for (const s of [-1, 1]) {
        const wob = Math.sin(time * 3 + s) * 0.08 * u;
        ctx.strokeStyle = furDark;
        ctx.lineWidth = Math.max(1, 0.04 * u);
        ctx.beginPath();
        ctx.moveTo(s * 0.22 * u, -0.7 * u);
        ctx.quadraticCurveTo(s * 0.36 * u, -1.0 * u, s * 0.42 * u + wob, -1.18 * u);
        ctx.stroke();
        const gl = ctx.createRadialGradient(s * 0.42 * u + wob, -1.18 * u, 0, s * 0.42 * u + wob, -1.18 * u, 0.12 * u);
        gl.addColorStop(0, "#ffffff");
        gl.addColorStop(0.4, hsla(def.h2, 95, 70));
        gl.addColorStop(1, hsla(def.h2, 95, 60, 0));
        ctx.fillStyle = gl;
        ctx.beginPath();
        ctx.arc(s * 0.42 * u + wob, -1.18 * u, 0.12 * u, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case "glasses": {
      ctx.strokeStyle = "#3a2030";
      ctx.lineWidth = Math.max(1, 0.04 * u);
      ctx.fillStyle = "rgba(255,255,255,0.22)";
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * 0.3 * u, -0.2 * u, 0.19 * u, 0, TAU);
        ctx.fill();
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-0.11 * u, -0.22 * u);
      ctx.quadraticCurveTo(0, -0.28 * u, 0.11 * u, -0.22 * u);
      ctx.stroke();
      break;
    }
    case "partyHat": {
      ctx.translate(0, -0.72 * u);
      ctx.rotate(0.22);
      const hw = 0.26 * u;
      const ht = 0.6 * u;
      ctx.beginPath();
      ctx.moveTo(-hw, 0);
      ctx.lineTo(0, -ht);
      ctx.lineTo(hw, 0);
      ctx.closePath();
      ctx.fillStyle = "#5bc0ff";
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "#ff6fa8";
      ctx.lineWidth = 0.09 * u;
      for (let i = -3; i < 4; i++) {
        ctx.beginPath();
        ctx.moveTo(-hw, -i * 0.18 * u);
        ctx.lineTo(hw, -i * 0.18 * u - 0.3 * u);
        ctx.stroke();
      }
      ctx.restore();
      ctx.fillStyle = "#fff36b";
      ctx.beginPath();
      ctx.arc(0, -ht, 0.08 * u, 0, TAU);
      ctx.fill();
      break;
    }
    case "wizard": {
      ctx.translate(0, -0.7 * u);
      ctx.rotate(-0.15);
      ctx.fillStyle = "#5b3cc4";
      ctx.beginPath();
      ctx.ellipse(0, 0, 0.42 * u, 0.09 * u, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-0.26 * u, 0);
      ctx.quadraticCurveTo(-0.05 * u, -0.45 * u, 0.22 * u, -0.72 * u);
      ctx.quadraticCurveTo(0.08 * u, -0.38 * u, 0.26 * u, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#ffe066";
      star5(ctx, -0.04 * u, -0.22 * u, 0.07 * u);
      ctx.fill();
      star5(ctx, 0.1 * u, -0.42 * u, 0.045 * u);
      ctx.fill();
      break;
    }
    case "crown":
      crown(ctx, u, 0.3 * u, 0.32 * u, ["#ff3d6e", "#3dbbff", "#ff3d6e"]);
      break;
    case "bigCrown":
      crown(ctx, u, 0.36 * u, 0.42 * u, ["#ff3d6e", "#3dbbff", "#5ee08a", "#b26bff"]);
      ctx.fillStyle = "#fffbe0";
      for (let i = 0; i < 3; i++) {
        const ph = time * 2 + i * 2.1;
        drawStar(ctx, Math.cos(ph) * 0.55 * u, -1.05 * u + Math.sin(ph * 1.3) * 0.08 * u, (0.05 + 0.03 * Math.sin(ph * 3)) * u, ph);
      }
      break;
    case "tiara": {
      ctx.strokeStyle = "#e9e3ff";
      ctx.lineWidth = Math.max(1, 0.05 * u);
      ctx.beginPath();
      ctx.arc(0, -0.2 * u, 0.6 * u, Math.PI * 1.3, Math.PI * 1.7);
      ctx.stroke();
      ctx.fillStyle = "#ff7ac3";
      star5(ctx, 0, -0.86 * u, 0.12 * u);
      ctx.fill();
      ctx.fillStyle = "#8fe3ff";
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.arc(s * 0.3 * u, -0.72 * u, 0.055 * u, 0, TAU);
        ctx.fill();
      }
      break;
    }
    case "halo": {
      const bob = Math.sin(time * 2.2) * 0.04 * u;
      ctx.strokeStyle = "rgba(255,230,120,0.45)";
      ctx.lineWidth = 0.14 * u;
      ctx.beginPath();
      ctx.ellipse(0, -1.08 * u + bob, 0.38 * u, 0.1 * u, 0, 0, TAU);
      ctx.stroke();
      ctx.strokeStyle = "#ffd84a";
      ctx.lineWidth = 0.06 * u;
      ctx.stroke();
      break;
    }
    case "unicorn": {
      ctx.translate(0, -0.78 * u);
      ctx.fillStyle = "#ffe08a";
      ctx.strokeStyle = "#e0a800";
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(-0.11 * u, 0);
      ctx.lineTo(0, -0.58 * u);
      ctx.lineTo(0.11 * u, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      for (let i = 1; i < 4; i++) {
        const y = -i * 0.14 * u;
        const w = 0.11 * u * (1 - (i * 0.14 * u) / (0.58 * u));
        ctx.moveTo(-w, y + 0.03 * u);
        ctx.lineTo(w, y - 0.03 * u);
      }
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}

/**
 * Draws one floofy. `r` is the physical radius in the current coordinate
 * system – the fuzzy fur sticks out a little beyond it.
 */
export function drawFloofy(
  ctx: CanvasRenderingContext2D,
  level: number,
  x: number,
  y: number,
  r: number,
  o: FloofyDraw = {},
) {
  if (r <= 0.5) return;
  const skin = o.skin ?? level;
  const def = LEVELS[skin];
  setPlushIconMode(!!o.icon);
  const sp = getSprite(skin, o.icon);
  const k = r / def.radius;
  const size = sp.size * k;
  const hs = size / 2;

  ctx.save();
  ctx.translate(x, y);
  if (o.alpha !== undefined) ctx.globalAlpha *= o.alpha;

  const sq = o.squish ?? 0;
  if (sq > 0.004 || sq < -0.004) {
    const sa = o.squishAngle ?? Math.PI / 2;
    ctx.rotate(sa);
    ctx.scale(1 - sq, 1 + sq);
    ctx.rotate(-sa);
  }
  const sx = o.scaleX ?? 1;
  const sy = o.scaleY ?? 1;
  if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);

  if (!o.plain && def.acc) {
    ctx.save();
    if (o.tilt) ctx.rotate(o.tilt);
    drawAccessory(ctx, def, r, "back", o.time ?? 0);
    if (def.plush) drawPlushBack(ctx, skin, def, r, o.time ?? 0);
    ctx.restore();
  }

  if (o.rotation) {
    ctx.save();
    ctx.rotate(o.rotation);
    ctx.drawImage(sp.img, -hs, -hs, size, size);
    ctx.restore();
  } else {
    ctx.drawImage(sp.img, -hs, -hs, size, size);
  }

  if (!o.plain) {
    const showNumber = o.number !== false;
    if (o.tilt) ctx.rotate(o.tilt);
    if (def.plush) drawPlushBody(ctx, skin, def, r, o.time ?? 0);
    ctx.save();
    ctx.translate((o.lookX ?? 0) * 0.07 * r, (showNumber ? 0 : 0.12 * r) + (o.lookY ?? 0) * 0.05 * r);
    if (def.plush) drawPlushFaceUnder(ctx, skin, def, r);
    drawFace(ctx, r, o.mood ?? "happy", o.eyeOpen ?? 1, o.time ?? 0, def.plush);
    if (def.plush) drawPlushFaceOver(ctx, def, r);
    ctx.restore();
    if (showNumber && o.wild) {
      const fs = r * 0.62;
      ctx.font = `700 ${fs.toFixed(1)}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineJoin = "round";
      ctx.lineWidth = fs * 0.16;
      ctx.strokeStyle = "rgba(120,40,140,0.7)";
      ctx.strokeText("?", 0, r * 0.38);
      ctx.fillStyle = "#ffffff";
      ctx.fillText("?", 0, r * 0.38);
    } else if (showNumber) {
      const lb = getLabel(level);
      const kl = r / LEVELS[level].radius;
      const lw = lb.w * kl;
      const lh = lb.h * kl;
      ctx.drawImage(lb.c, -lw / 2, r * 0.36 - lh / 2, lw, lh);
    }
    drawAccessory(ctx, def, r, "front", o.time ?? 0);
  }
  ctx.restore();
}

/** Four-pointed twinkle. */
export function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rot: number) {
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const rr = i % 2 ? size * 0.36 : size;
    const a = rot + (i * Math.PI) / 4;
    const px = x + Math.cos(a) * rr;
    const py = y + Math.sin(a) * rr;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}
