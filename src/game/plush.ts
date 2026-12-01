import { LEVELS, hsla, type HSL, type LevelDef } from "./config";

/**
 * Plush animal parts. Fabric-like parts (ears, bellies, muzzles, masks, arms,
 * feet) are painted out of individual hairs exactly like the bodies, cached
 * per level. Tiny details (noses, beaks, whiskers, toe beans, wings, gills)
 * are drawn as vectors every frame. All coordinates are in "u" units, where
 * u = the floofy's radius and the body centre is (0, 0).
 */

const TAU = Math.PI * 2;

type Mapper = (x: number, y: number) => [number, number];
type Shape = (p: Path2D, m: Mapper, U: number) => void;

interface Part {
  c: HTMLCanvasElement;
  x0: number;
  y0: number;
  U: number;
}

const parts = new Map<string, Part>();

export function clearPlushParts() {
  parts.clear();
}

/** Marketing renders: build fabric parts at higher resolution. */
let partBoost = 1;
export function setPlushPartBoost(b: number) {
  if (b === partBoost) return;
  partBoost = b;
  parts.clear();
}

/** Small UI icons use cheap low-resolution parts. */
let iconMode = false;
export function setPlushIconMode(on: boolean) {
  iconMode = on;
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

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const clamp = (v: number, lo: number, hi: number) => (v < lo ? lo : v > hi ? hi : v);

/* ---------- shape helpers (u-space) ---------- */

function ell(p: Path2D, m: Mapper, U: number, x: number, y: number, rx: number, ry: number, rot = 0) {
  const [px, py] = m(x, y);
  p.moveTo(px + Math.cos(rot) * rx * U, py + Math.sin(rot) * rx * U);
  p.ellipse(px, py, rx * U, ry * U, rot, 0, TAU);
  p.closePath();
}

/** Triangle with softly rounded corners. */
function tri(p: Path2D, m: Mapper, U: number, pts: [number, number][], round = 0.07) {
  const P = pts.map(([x, y]) => m(x, y));
  const mid = (a: [number, number], b: [number, number]): [number, number] => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const start = mid(P[2], P[0]);
  p.moveTo(start[0], start[1]);
  for (let i = 0; i < 3; i++) {
    const v = P[i];
    const n = P[(i + 1) % 3];
    p.arcTo(v[0], v[1], n[0], n[1], round * U);
  }
  p.closePath();
}

/** Builds (once) a furry patch from one or more shapes. */
function furPart(
  level: number,
  key: string,
  color: HSL,
  bounds: [number, number, number, number],
  centers: [number, number][],
  shape: Shape,
  hairU = 0.07,
): Part {
  const id = `${level}:${key}:${iconMode ? "i" : "f"}`;
  const cached = parts.get(id);
  if (cached) return cached;
  const def = LEVELS[level];
  const U = iconMode ? 40 : clamp(def.radius * 2.2 * partBoost, 44, 200 * partBoost);
  const pad = hairU * 1.4;
  const [bx0, by0, bx1, by1] = bounds;
  const x0 = bx0 - pad;
  const y0 = by0 - pad;
  const W = Math.max(2, Math.ceil((bx1 - bx0 + 2 * pad) * U));
  const H = Math.max(2, Math.ceil((by1 - by0 + 2 * pad) * U));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const m: Mapper = (x, y) => [(x - x0) * U, (y - y0) * U];
  const path = new Path2D();
  shape(path, m, U);
  const [h, s, l] = color;

  const gr = g.createLinearGradient(0, 0, 0, H);
  gr.addColorStop(0, hsla(h, s, Math.min(98, l + 4)));
  gr.addColorStop(1, hsla(h, s, Math.max(6, l - 8)));
  g.fillStyle = gr;
  g.fill(path);
  // Read the filled shape back once: a fast "is this point inside?" lookup.
  const alpha = g.getImageData(0, 0, W, H).data;
  const inside = (x: number, y: number) => alpha[((y | 0) * W + (x | 0)) * 4 + 3] > 128;

  const rnd = rng(hash(id));
  const hair = hairU * U;
  const NB = 6;
  const P: Path2D[] = [];
  for (let i = 0; i < NB; i++) P.push(new Path2D());
  const C = centers.map(([x, y]) => m(x, y));
  const n = Math.min(28000, Math.round(W * H * 0.75));
  for (let i = 0; i < n; i++) {
    const x = rnd() * W;
    const y = rnd() * H;
    if (!inside(x, y)) continue;
    let cx = C[0][0];
    let cy = C[0][1];
    let best = Infinity;
    for (const [qx, qy] of C) {
      const d = (qx - x) ** 2 + (qy - y) ** 2;
      if (d < best) {
        best = d;
        cx = qx;
        cy = qy;
      }
    }
    const a = Math.atan2(y - cy, x - cx) + (rnd() - 0.5) * 1.3;
    const len = hair * (0.4 + rnd() * 1.0);
    const bend = (rnd() - 0.5) * len * 0.6;
    const ex = x + Math.cos(a) * len;
    const ey = y + Math.sin(a) * len;
    const pp = P[Math.floor(rnd() * NB)];
    pp.moveTo(x, y);
    pp.quadraticCurveTo((x + ex) / 2 - Math.sin(a) * bend, (y + ey) / 2 + Math.cos(a) * bend, ex, ey);
  }
  g.lineCap = "round";
  g.lineWidth = Math.max(0.75, U * 0.0105);
  for (let i = 0; i < NB; i++) {
    g.strokeStyle = hsla(h, s, clamp(l - 14 + i * 5.6, 5, 98), 0.9);
    g.stroke(P[i]);
  }
  // soft top light / bottom shade
  g.globalCompositeOperation = "source-atop";
  const sh = g.createLinearGradient(0, 0, 0, H);
  sh.addColorStop(0, "rgba(255,255,255,0.22)");
  sh.addColorStop(0.55, "rgba(255,255,255,0)");
  sh.addColorStop(1, "rgba(40,20,40,0.14)");
  g.fillStyle = sh;
  g.fillRect(0, 0, W, H);

  const part = { c, x0, y0, U };
  parts.set(id, part);
  return part;
}

function drawPart(ctx: CanvasRenderingContext2D, p: Part, u: number) {
  ctx.drawImage(p.c, p.x0 * u, p.y0 * u, (p.c.width / p.U) * u, (p.c.height / p.U) * u);
}

const furOf = (def: LevelDef): HSL => [def.h, def.s, def.l];
const css = ([h, s, l]: HSL, a = 1) => hsla(h, s, l, a);

function fillEll(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.2, rx), Math.max(0.2, ry), rot, 0, TAU);
  ctx.fill();
}

/* ---------- ears ---------- */

const EAR_TRI: Record<string, [number, number][]> = {
  cat: [
    [-0.78, -0.42],
    [-0.56, -1.12],
    [-0.2, -0.8],
  ],
  fox: [
    [-0.82, -0.36],
    [-0.62, -1.24],
    [-0.17, -0.78],
  ],
  owl: [
    [-0.64, -0.6],
    [-0.8, -1.14],
    [-0.28, -0.86],
  ],
  pig: [
    [-0.7, -0.58],
    [-0.66, -1.0],
    [-0.3, -0.8],
  ],
};

const mirror = (pts: [number, number][]): [number, number][] => pts.map(([x, y]) => [-x, y]);
const shrink = (pts: [number, number][], k: number, dy = 0.04): [number, number][] => {
  const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
  const cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
  return pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k + dy]);
};
const centroid = (pts: [number, number][]): [number, number] => [
  (pts[0][0] + pts[1][0] + pts[2][0]) / 3,
  (pts[0][1] + pts[1][1] + pts[2][1]) / 3,
];

function triPath(ctx: CanvasRenderingContext2D, pts: [number, number][], u: number) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * u, pts[0][1] * u);
  ctx.lineTo(pts[1][0] * u, pts[1][1] * u);
  ctx.lineTo(pts[2][0] * u, pts[2][1] * u);
  ctx.closePath();
}

function drawEars(ctx: CanvasRenderingContext2D, level: number, def: LevelDef, u: number, time: number, front: boolean) {
  const f = def.plush!;
  const kind = f.ears;
  if (!kind) return;
  const isFront = kind === "floppy" || kind === "pig";
  if (isFront !== front) return;
  const col = f.earColor ?? furOf(def);
  const inner = f.earInner;

  if (kind === "round" || kind === "koala" || kind === "frog" || kind === "mouse" || kind === "small") {
    const [x, y, r] =
      kind === "koala"
        ? [0.74, -0.58, 0.34]
        : kind === "frog"
          ? [0.36, -0.8, 0.27]
          : kind === "mouse"
            ? [0.62, -0.74, 0.34]
            : kind === "small"
              ? [0.56, -0.8, 0.16]
              : [0.62, -0.72, 0.26];
    const p = furPart(level, `ear-${kind}`, col, [-x - r, y - r, x + r, y + r], [[-x, y], [x, y]], (path, m, U) => {
      ell(path, m, U, -x, y, r, r);
      ell(path, m, U, x, y, r, r);
    });
    drawPart(ctx, p, u);
    if (kind === "koala" && inner) {
      const q = furPart(level, "ear-koala-in", inner, [-x - 0.2, y - 0.2, x + 0.2, y + 0.2], [[-x, y], [x, y]], (path, m, U) => {
        ell(path, m, U, -x - 0.04, y, 0.19, 0.2);
        ell(path, m, U, x + 0.04, y, 0.19, 0.2);
      }, 0.09);
      drawPart(ctx, q, u);
    } else if ((kind === "round" || kind === "mouse" || kind === "small") && inner) {
      ctx.fillStyle = css(inner);
      fillEll(ctx, -x * u, y * u, r * 0.55 * u, r * 0.55 * u);
      fillEll(ctx, x * u, y * u, r * 0.55 * u, r * 0.55 * u);
    }
    return;
  }

  if (kind === "bunny" || kind === "floppy" || kind === "sheep") {
    const spec =
      kind === "bunny"
        ? { x: 0.3, y: -1.08, rx: 0.17, ry: 0.48, rot: -0.12 }
        : kind === "floppy"
          ? { x: 0.76, y: -0.28, rx: 0.19, ry: 0.44, rot: -0.32 }
          : { x: 0.84, y: -0.32, rx: 0.26, ry: 0.12, rot: -0.35 };
    const { x, y, rx, ry, rot } = spec;
    const ext = Math.max(rx, ry);
    const p = furPart(level, `ear-${kind}`, col, [-x - ext, y - ext, x + ext, y + ext], [[-x, y], [x, y]], (path, m, U) => {
      ell(path, m, U, -x, y, rx, ry, -rot);
      ell(path, m, U, x, y, rx, ry, rot);
    });
    ctx.save();
    if (kind === "bunny") {
      ctx.translate(0, -0.7 * u);
      ctx.rotate(Math.sin(time * 2.1) * 0.035);
      ctx.translate(0, 0.7 * u);
    }
    drawPart(ctx, p, u);
    if (inner && kind === "bunny") {
      ctx.fillStyle = css(inner);
      fillEll(ctx, -x * u, (y + 0.03) * u, rx * 0.48 * u, ry * 0.7 * u, -rot);
      fillEll(ctx, x * u, (y + 0.03) * u, rx * 0.48 * u, ry * 0.7 * u, rot);
    }
    ctx.restore();
    return;
  }

  // triangular ears: cat, fox, owl, pig, lynx
  const L = EAR_TRI[kind === "lynx" ? "cat" : kind];
  const R = mirror(L);
  const xs = [...L, ...R].map((q) => q[0]);
  const ys = [...L, ...R].map((q) => q[1]);
  const p = furPart(
    level,
    `ear-${kind}`,
    col,
    [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
    [centroid(L), centroid(R)],
    (path, m, U) => {
      tri(path, m, U, L);
      tri(path, m, U, R);
    },
    0.06,
  );
  drawPart(ctx, p, u);
  if (inner) {
    ctx.fillStyle = css(inner);
    for (const side of [L, R]) {
      triPath(ctx, shrink(side, 0.55), u);
      ctx.fill();
    }
  }
  if (kind === "lynx") {
    ctx.strokeStyle = "rgba(40,25,25,0.9)";
    ctx.lineWidth = Math.max(1, 0.035 * u);
    ctx.lineCap = "round";
    for (const side of [L, R]) {
      const [tx, ty] = side[1];
      ctx.beginPath();
      ctx.moveTo(tx * u, ty * u);
      ctx.lineTo((tx + Math.sign(tx) * 0.03) * u, (ty - 0.2) * u);
      ctx.stroke();
    }
  }
  if (kind === "fox") {
    ctx.fillStyle = "rgba(60,30,25,0.85)";
    for (const side of [L, R]) {
      const tip = side[1];
      const a = side[0];
      const b = side[2];
      const k = 0.34;
      triPath(
        ctx,
        [
          [tip[0] + (a[0] - tip[0]) * k, tip[1] + (a[1] - tip[1]) * k],
          tip,
          [tip[0] + (b[0] - tip[0]) * k, tip[1] + (b[1] - tip[1]) * k],
        ],
        u,
      );
      ctx.fill();
    }
  }
}

/* ---------- public drawing ---------- */

/** Behind the body: ears, horns, wings, gills, tufts and manes. */
export function drawPlushBack(ctx: CanvasRenderingContext2D, level: number, def: LevelDef, u: number, time: number) {
  const f = def.plush;
  if (!f) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (f.extra === "dragon") {
    for (const s of [-1, 1]) {
      const flap = Math.sin(time * 4 + s) * 0.06;
      ctx.save();
      ctx.translate(s * 0.55 * u, -0.1 * u);
      ctx.rotate(s * flap);
      ctx.fillStyle = "hsla(280, 62%, 74%, 1)";
      ctx.strokeStyle = "hsla(280, 45%, 52%, 1)";
      ctx.lineWidth = Math.max(1, 0.035 * u);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(s * 0.72 * u, -0.66 * u);
      ctx.quadraticCurveTo(s * 0.62 * u, -0.38 * u, s * 0.74 * u, -0.22 * u);
      ctx.quadraticCurveTo(s * 0.52 * u, -0.12 * u, s * 0.58 * u, 0.06 * u);
      ctx.quadraticCurveTo(s * 0.32 * u, 0.02 * u, s * 0.2 * u, 0.24 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#fff1c9";
    ctx.strokeStyle = "#d9b77a";
    ctx.lineWidth = Math.max(0.8, 0.025 * u);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo((s * 0.3 - 0.09) * u, -0.84 * u);
      ctx.quadraticCurveTo((s * 0.36) * u, -1.02 * u, (s * 0.42) * u, -1.16 * u);
      ctx.lineTo((s * 0.3 + 0.1) * u, -0.84 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  if (f.extra === "gills") {
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const a = -0.55 + i * 0.5 + Math.sin(time * 3 + i + s) * 0.08;
        const bx = s * 0.62 * u;
        const by = (-0.42 + i * 0.12) * u;
        const ex = bx + s * Math.cos(a) * 0.44 * u;
        const ey = by + Math.sin(a) * 0.44 * u;
        ctx.strokeStyle = "hsla(332, 82%, 66%, 1)";
        ctx.lineWidth = 0.1 * u;
        ctx.beginPath();
        ctx.moveTo(bx, by);
        ctx.lineTo(ex, ey);
        ctx.stroke();
        ctx.fillStyle = "hsla(332, 90%, 78%, 1)";
        for (let k = 1; k <= 3; k++) {
          const t = k / 3.4;
          fillEll(ctx, bx + (ex - bx) * t, by + (ey - by) * t - 0.05 * u, 0.05 * u, 0.05 * u);
        }
      }
    }
  }
  if (f.extra === "chickTuft") {
    ctx.strokeStyle = css([def.h, def.s, Math.max(30, def.l - 10)]);
    ctx.lineWidth = Math.max(1, 0.07 * u);
    const sway = Math.sin(time * 3) * 0.06 * u;
    for (const [dx, h] of [
      [-0.1, 0.3],
      [0, 0.38],
      [0.1, 0.28],
    ]) {
      ctx.beginPath();
      ctx.moveTo(dx * u, -0.86 * u);
      ctx.quadraticCurveTo((dx * 2.2) * u + sway, (-0.9 - h * 0.6) * u, (dx * 1.6 + 0.12) * u + sway, (-0.86 - h) * u);
      ctx.stroke();
    }
  }
  if (f.extra === "unicornMane") {
    const cols = ["#ff9ec7", "#ffcf8a", "#fff08a", "#9ef0c4", "#9fd4ff", "#c9a6ff"];
    ctx.lineWidth = 0.15 * u;
    cols.forEach((c, i) => {
      const wav = Math.sin(time * 2 + i) * 0.04 * u;
      ctx.strokeStyle = c;
      ctx.beginPath();
      ctx.moveTo((0.12 - i * 0.08) * u, (-0.96 + i * 0.03) * u);
      ctx.quadraticCurveTo((-0.6 - i * 0.04) * u + wav, (-0.8 + i * 0.06) * u, (-0.9 - i * 0.02) * u + wav, (-0.1 + i * 0.12) * u);
      ctx.stroke();
    });
  }
  drawBackExtras(ctx, def, u, time);
  drawEars(ctx, level, def, u, time, false);
  ctx.restore();
}

function spikeRing(ctx: CanvasRenderingContext2D, u: number, from: number, to: number, n: number, r0: number, r1: number, col: string, edge: string) {
  ctx.fillStyle = col;
  ctx.strokeStyle = edge;
  ctx.lineWidth = Math.max(0.6, 0.02 * u);
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * (i + 0.5)) / n;
    const w = ((to - from) / n) * 0.55;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a - w) * r0 * u, Math.sin(a - w) * r0 * u);
    ctx.lineTo(Math.cos(a) * r1 * u, Math.sin(a) * r1 * u);
    ctx.lineTo(Math.cos(a + w) * r0 * u, Math.sin(a + w) * r0 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

function drawBackExtras(ctx: CanvasRenderingContext2D, def: LevelDef, u: number, time: number, front = false) {
  const f = def.plush!;
  const isFront = f.extra === "leafTop" || f.extra === "straw";
  if (isFront !== front) return;
  const dark = hsla(def.h2, def.s2, Math.max(14, def.l2 - 4));
  const edge = hsla(def.h2, def.s2, Math.max(8, def.l2 - 18));
  switch (f.extra) {
    case "spikes":
      spikeRing(ctx, u, Math.PI * 0.95, Math.PI * 2.05, 14, 0.74, 1.46, dark, edge);
      spikeRing(ctx, u, Math.PI * 1.0, Math.PI * 2.0, 12, 0.7, 1.3, hsla(def.h2, def.s2, def.l2 + 12), edge);
      break;
    case "puffer":
      spikeRing(ctx, u, 0, TAU, 18, 0.86, 1.4, hsla(def.h, def.s, Math.max(30, def.l - 22)), edge);
      // fall through to little fins
      drawFins(ctx, def, u, time, false);
      break;
    case "fins":
      drawFins(ctx, def, u, time, true);
      break;
    case "antlers":
    case "moose": {
      const gold = def.acc === "halo";
      ctx.strokeStyle = gold ? "#e9b949" : "hsla(28, 40%, 38%, 1)";
      ctx.fillStyle = gold ? "#ffd86b" : "hsla(30, 38%, 62%, 1)";
      ctx.lineCap = "round";
      ctx.lineWidth = 0.075 * u;
      for (const s of [-1, 1]) {
        if (f.extra === "moose") {
          ctx.beginPath();
          ctx.moveTo(s * 0.3 * u, -0.8 * u);
          ctx.quadraticCurveTo(s * 0.55 * u, -0.95 * u, s * 0.62 * u, -1.05 * u);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(s * 0.82 * u, -1.08 * u, 0.3 * u, 0.17 * u, s * -0.35, 0, TAU);
          ctx.fill();
          ctx.lineWidth = 0.035 * u;
          ctx.stroke();
          for (let k = 0; k < 4; k++) {
            const a = -Math.PI / 2 + s * (0.2 + k * 0.3);
            ctx.beginPath();
            ctx.arc(s * 0.82 * u + Math.cos(a) * 0.3 * u, -1.08 * u + Math.sin(a) * 0.17 * u, 0.06 * u, 0, TAU);
            ctx.fill();
          }
          ctx.lineWidth = 0.075 * u;
        } else {
          ctx.beginPath();
          ctx.moveTo(s * 0.28 * u, -0.8 * u);
          ctx.quadraticCurveTo(s * 0.36 * u, -1.1 * u, s * 0.5 * u, -1.32 * u);
          ctx.moveTo(s * 0.34 * u, -1.02 * u);
          ctx.lineTo(s * 0.56 * u, -1.08 * u);
          ctx.moveTo(s * 0.42 * u, -1.2 * u);
          ctx.lineTo(s * 0.3 * u, -1.36 * u);
          ctx.stroke();
        }
      }
      break;
    }
    case "tentacles":
    case "jelly": {
      const jelly = f.extra === "jelly";
      const n = jelly ? 7 : 6;
      ctx.lineCap = "round";
      for (let i = 0; i < n; i++) {
        const x0 = (-0.6 + (1.2 * i) / (n - 1)) * u;
        const ph = time * (jelly ? 2.4 : 3) + i * 1.3;
        const len = (jelly ? 0.75 : 0.55) * u;
        ctx.strokeStyle = jelly ? hsla(def.h2, 80, 76, 0.75) : hsla(def.h, def.s, def.l - 4);
        ctx.lineWidth = (jelly ? 0.05 : 0.17) * u;
        ctx.beginPath();
        ctx.moveTo(x0, 0.55 * u);
        ctx.bezierCurveTo(
          x0 + Math.sin(ph) * 0.15 * u,
          0.55 * u + len * 0.4,
          x0 - Math.sin(ph + 1) * 0.15 * u,
          0.55 * u + len * 0.7,
          x0 + Math.sin(ph + 2) * 0.18 * u,
          0.55 * u + len,
        );
        ctx.stroke();
        if (!jelly) {
          ctx.fillStyle = hsla(def.h2, def.s2, Math.min(95, def.l2 + 8));
          for (let k = 1; k <= 3; k++) fillEll(ctx, x0 + Math.sin(ph + k * 0.6) * 0.06 * u, 0.55 * u + len * (k / 3.6), 0.035 * u, 0.035 * u);
        }
      }
      if (jelly) {
        const g = ctx.createRadialGradient(0, 0, 0.6 * u, 0, 0, 1.3 * u);
        g.addColorStop(0, hsla(def.h2, 90, 85, 0.35));
        g.addColorStop(1, hsla(def.h2, 90, 85, 0));
        ctx.fillStyle = g;
        fillEll(ctx, 0, 0, 1.3 * u, 1.3 * u);
      }
      break;
    }
    case "claws": {
      const snap = Math.abs(Math.sin(time * 3)) * 0.35;
      ctx.fillStyle = hsla(def.h, def.s, def.l - 6);
      ctx.strokeStyle = hsla(def.h, def.s, Math.max(20, def.l - 26));
      ctx.lineWidth = Math.max(0.8, 0.03 * u);
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * 1.16 * u, -0.1 * u);
        ctx.beginPath();
        ctx.arc(0, 0, 0.3 * u, s > 0 ? -Math.PI * 0.75 - snap : -Math.PI * 0.25 + snap, s > 0 ? Math.PI * 0.25 : Math.PI * 1.25, s < 0);
        ctx.lineTo(0, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case "spout": {
      ctx.fillStyle = "rgba(140,210,255,0.85)";
      for (let i = 0; i < 7; i++) {
        const k = (time * 1.2 + i / 7) % 1;
        const a = -Math.PI / 2 + (i - 3) * 0.28;
        fillEll(ctx, Math.cos(a) * k * 0.5 * u, -0.95 * u + Math.sin(a) * k * 0.55 * u + k * k * 0.3 * u, 0.06 * u * (1 - k * 0.5), 0.08 * u * (1 - k * 0.5));
      }
      break;
    }
    case "leafTop": {
      ctx.fillStyle = "#5fc24a";
      ctx.strokeStyle = "#3d9a32";
      ctx.lineWidth = Math.max(0.6, 0.02 * u);
      for (let i = 0; i < 5; i++) {
        const a = -Math.PI / 2 + (i - 2) * 0.55;
        ctx.save();
        ctx.translate(0, -0.9 * u);
        ctx.rotate(a + Math.PI / 2);
        ctx.beginPath();
        ctx.ellipse(0, -0.2 * u, 0.11 * u, 0.26 * u, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.strokeStyle = "#4a8f2e";
      ctx.lineWidth = 0.05 * u;
      ctx.beginPath();
      ctx.moveTo(0, -0.94 * u);
      ctx.quadraticCurveTo(0.06 * u, -1.18 * u, 0.15 * u, -1.28 * u);
      ctx.stroke();
      break;
    }
    case "straw": {
      ctx.save();
      ctx.translate(0.2 * u, -0.7 * u);
      ctx.rotate(0.35);
      ctx.fillStyle = "#ff7fb0";
      ctx.fillRect(-0.06 * u, -0.75 * u, 0.12 * u, 0.8 * u);
      ctx.fillStyle = "#ffffff";
      for (let k = 0; k < 5; k++) ctx.fillRect(-0.06 * u, (-0.7 + k * 0.16) * u, 0.12 * u, 0.05 * u);
      ctx.restore();
      break;
    }
    case "cone": {
      ctx.fillStyle = "hsla(34, 72%, 62%, 1)";
      ctx.strokeStyle = "hsla(28, 60%, 42%, 1)";
      ctx.lineWidth = Math.max(0.8, 0.025 * u);
      ctx.beginPath();
      ctx.moveTo(-0.66 * u, 0.4 * u);
      ctx.lineTo(0.66 * u, 0.4 * u);
      ctx.lineTo(0, 1.5 * u);
      ctx.closePath();
      ctx.fill();
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = "hsla(28, 60%, 46%, 0.7)";
      for (let k = -6; k <= 6; k++) {
        ctx.beginPath();
        ctx.moveTo(k * 0.16 * u, 0.4 * u);
        ctx.lineTo(k * 0.16 * u + 0.9 * u, 1.5 * u);
        ctx.moveTo(k * 0.16 * u, 0.4 * u);
        ctx.lineTo(k * 0.16 * u - 0.9 * u, 1.5 * u);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }
    case "bugWings": {
      const flap = 1 - Math.abs(Math.sin(time * 13)) * 0.22;
      // Dark second colours (bee stripes) would make muddy wings – keep wings glassy and light.
      const light = def.l2 >= 55;
      const fill = light ? hsla(def.h2, Math.min(100, def.s2), Math.min(90, def.l2 + 14), 0.55) : "hsla(195, 85%, 92%, 0.62)";
      const line = light ? hsla(def.h2, def.s2, Math.max(28, def.l2 - 22), 0.85) : "hsla(205, 45%, 62%, 0.85)";
      for (const s of [-1, 1]) {
        ctx.save();
        ctx.translate(s * 0.4 * u, -0.3 * u);
        ctx.scale(flap, 1);
        ctx.fillStyle = fill;
        ctx.strokeStyle = line;
        ctx.lineWidth = Math.max(0.8, 0.025 * u);
        ctx.beginPath();
        ctx.ellipse(s * 0.5 * u, -0.34 * u, 0.52 * u, 0.32 * u, s * -0.5, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(s * 0.44 * u, 0.14 * u, 0.38 * u, 0.24 * u, s * 0.35, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.6)";
        ctx.lineWidth = Math.max(0.6, 0.015 * u);
        ctx.beginPath();
        ctx.moveTo(0, -0.05 * u);
        ctx.quadraticCurveTo(s * 0.4 * u, -0.3 * u, s * 0.85 * u, -0.48 * u);
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(s * 0.35 * u, 0.1 * u, s * 0.72 * u, 0.2 * u);
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.5)";
        fillEll(ctx, s * 0.44 * u, -0.46 * u, 0.15 * u, 0.06 * u, s * -0.5);
        ctx.restore();
      }
      break;
    }
    case "horns": {
      ctx.fillStyle = "#fff1c9";
      ctx.strokeStyle = "#c9a66b";
      ctx.lineWidth = Math.max(0.8, 0.025 * u);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo((s * 0.32 - 0.1) * u, -0.8 * u);
        ctx.quadraticCurveTo(s * 0.4 * u, -1.04 * u, s * 0.48 * u, -1.2 * u);
        ctx.lineTo((s * 0.32 + 0.1) * u, -0.8 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#e9c98a";
        fillEll(ctx, s * 0.48 * u, -1.19 * u, 0.045 * u, 0.045 * u);
        ctx.fillStyle = "#fff1c9";
      }
      break;
    }
    case "snailShell": {
      const cx = 0.66 * u;
      const cy = -0.08 * u;
      const r = 0.68 * u;
      const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
      g.addColorStop(0, hsla(def.h2, def.s2, Math.min(92, def.l2 + 18)));
      g.addColorStop(1, hsla(def.h2, def.s2, Math.max(20, def.l2 - 12)));
      ctx.fillStyle = g;
      ctx.strokeStyle = hsla(def.h2, def.s2, Math.max(15, def.l2 - 28));
      ctx.lineWidth = Math.max(1, 0.04 * u);
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = Math.max(1, 0.05 * u);
      ctx.beginPath();
      const turns = 3.1;
      for (let i = 0; i <= 80; i++) {
        const a = (i / 80) * turns * TAU;
        const rr = r * 0.92 * (1 - i / 80);
        const x = cx + Math.cos(a) * rr;
        const y = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.4)";
      fillEll(ctx, cx - r * 0.38, cy - r * 0.42, r * 0.2, r * 0.1, -0.6);
      break;
    }
    case "glow": {
      const pulse = 0.75 + 0.25 * Math.sin(time * 3);
      const g = ctx.createRadialGradient(0, 0, 0.7 * u, 0, 0, 1.45 * u);
      g.addColorStop(0, `rgba(255,250,150,${(0.45 * pulse).toFixed(2)})`);
      g.addColorStop(1, "rgba(255,250,150,0)");
      ctx.fillStyle = g;
      fillEll(ctx, 0, 0, 1.45 * u, 1.45 * u);
      for (const s of [-1, 1]) {
        ctx.strokeStyle = "hsla(80, 40%, 30%, 1)";
        ctx.lineWidth = Math.max(1, 0.035 * u);
        ctx.beginPath();
        ctx.moveTo(s * 0.2 * u, -0.78 * u);
        ctx.quadraticCurveTo(s * 0.3 * u, -1.05 * u, s * 0.42 * u, -1.15 * u);
        ctx.stroke();
        const b = ctx.createRadialGradient(s * 0.42 * u, -1.15 * u, 0, s * 0.42 * u, -1.15 * u, 0.13 * u);
        b.addColorStop(0, "#ffffff");
        b.addColorStop(0.4, `rgba(255,240,90,${pulse.toFixed(2)})`);
        b.addColorStop(1, "rgba(255,240,90,0)");
        ctx.fillStyle = b;
        fillEll(ctx, s * 0.42 * u, -1.15 * u, 0.13 * u, 0.13 * u);
      }
      break;
    }
  }
}

function drawFins(ctx: CanvasRenderingContext2D, def: LevelDef, u: number, time: number, dorsal: boolean) {
  const col = hsla(def.h, def.s, Math.max(25, def.l - 12), 0.95);
  const edge = hsla(def.h, def.s, Math.max(12, def.l - 30), 0.9);
  ctx.fillStyle = col;
  ctx.strokeStyle = edge;
  ctx.lineWidth = Math.max(0.8, 0.025 * u);
  const flap = Math.sin(time * 4) * 0.12;
  for (const s of [-1, 1]) {
    ctx.save();
    ctx.translate(s * 0.82 * u, 0.12 * u);
    ctx.rotate(s * flap);
    ctx.beginPath();
    ctx.moveTo(0, -0.12 * u);
    ctx.quadraticCurveTo(s * 0.42 * u, -0.22 * u, s * 0.4 * u, 0.12 * u);
    ctx.quadraticCurveTo(s * 0.25 * u, 0.08 * u, 0, 0.16 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
  if (dorsal) {
    ctx.beginPath();
    ctx.moveTo(-0.2 * u, -0.8 * u);
    ctx.quadraticCurveTo(0.05 * u, -1.32 * u, 0.3 * u, -1.28 * u);
    ctx.quadraticCurveTo(0.14 * u, -1.0 * u, 0.24 * u, -0.78 * u);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
}

/** On top of the fur but not following the gaze: belly, arms, feet, floppy ears. */
export function drawPlushBody(ctx: CanvasRenderingContext2D, level: number, def: LevelDef, u: number, time: number) {
  const f = def.plush;
  if (!f) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  drawBackExtras(ctx, def, u, time, true);
  ctx.restore();
  if (f.belly) {
    const p = furPart(level, "belly", f.belly, [-0.52, -0.08, 0.52, 0.8], [[0, 0.36]], (path, m, U) => {
      ell(path, m, U, 0, 0.36, 0.52, 0.44);
    });
    drawPart(ctx, p, u);
    if (f.extra === "dragon") {
      ctx.strokeStyle = "rgba(180,140,60,0.4)";
      ctx.lineWidth = Math.max(0.8, 0.025 * u);
      for (const y of [0.18, 0.34, 0.5, 0.66]) {
        const w = Math.sqrt(Math.max(0, 1 - ((y - 0.36) / 0.44) ** 2)) * 0.46;
        ctx.beginPath();
        ctx.moveTo(-w * u, y * u);
        ctx.quadraticCurveTo(0, (y + 0.05) * u, w * u, y * u);
        ctx.stroke();
      }
    }
  }
  if (f.band) {
    const p = furPart(level, "band", f.band, [-0.88, -0.04, 0.88, 0.2], [[0, 0.08]], (path, m, U) => {
      ell(path, m, U, 0, 0.08, 0.86, 0.11);
    }, 0.04);
    drawPart(ctx, p, u);
  }
  if (f.topColor) {
    const p = furPart(level, "frosting", f.topColor, [-0.9, -1.0, 0.9, 0.04], [[0, -0.5]], (path, m, U) => {
      ell(path, m, U, 0, -0.52, 0.86, 0.48);
      ell(path, m, U, -0.62, -0.16, 0.15, 0.15);
      ell(path, m, U, -0.26, -0.08, 0.13, 0.13);
      ell(path, m, U, 0.16, -0.12, 0.15, 0.15);
      ell(path, m, U, 0.56, -0.12, 0.13, 0.13);
    }, 0.05);
    drawPart(ctx, p, u);
  }
  if (f.spots) {
    const rnd = rng(level * 331 + 7);
    const [sh, ss, sl] = f.spots;
    ctx.save();
    for (let i = 0; i < 13; i++) {
      const a = rnd() * TAU;
      const d = 0.3 + Math.sqrt(rnd()) * 0.58;
      let x = Math.cos(a) * d;
      const y = Math.sin(a) * d;
      if (Math.abs(x) < 0.55 && y > -0.48 && y < 0.62) x += x < 0 ? -0.42 : 0.42; // keep face & number clear
      if (x * x + y * y > 0.86) continue;
      const rx = 0.06 + rnd() * 0.07;
      ctx.fillStyle = hsla(sh, ss, sl, 0.88);
      fillEll(ctx, x * u, y * u, rx * u, rx * (0.75 + rnd() * 0.4) * u, rnd() * TAU);
      ctx.fillStyle = "rgba(255,255,255,0.18)";
      fillEll(ctx, (x - rx * 0.3) * u, (y - rx * 0.3) * u, rx * 0.35 * u, rx * 0.22 * u, -0.6);
    }
    ctx.restore();
  }
  if (f.sprinkles || f.seeds || f.chips) {
    const rnd = rng(level * 977 + 13);
    const COLS = ["#ff5c9d", "#ffd84a", "#5bc0ff", "#7ed957", "#b47bff", "#ffffff"];
    const n = f.chips ? 9 : f.seeds ? 18 : 16;
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU;
      const d = Math.sqrt(rnd()) * 0.82;
      let x = Math.cos(a) * d;
      let y = Math.sin(a) * d;
      if (f.sprinkles && f.topColor) y = -0.55 + Math.sin(a) * d * 0.45;
      if (Math.abs(x) < 0.5 && y > -0.38 && y < 0.05) x += x < 0 ? -0.35 : 0.35; // keep the face clear
      ctx.save();
      ctx.translate(x * u, y * u);
      ctx.rotate(rnd() * TAU);
      if (f.chips) {
        ctx.fillStyle = "#5a3520";
        fillEll(ctx, 0, 0, 0.06 * u, 0.05 * u);
      } else if (f.seeds) {
        ctx.fillStyle = "#ffe27a";
        fillEll(ctx, 0, 0, 0.022 * u, 0.035 * u);
      } else {
        ctx.fillStyle = COLS[i % COLS.length];
        ctx.beginPath();
        ctx.roundRect(-0.05 * u, -0.014 * u, 0.1 * u, 0.028 * u, 0.014 * u);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  if (f.mask === "penguin" && f.maskColor) {
    const p = furPart(level, "mask-penguin", f.maskColor, [-0.58, -0.5, 0.58, 0.92], [[0, 0.2]], (path, m, U) => {
      ell(path, m, U, 0, 0.32, 0.56, 0.6);
      ell(path, m, U, -0.26, -0.18, 0.3, 0.3);
      ell(path, m, U, 0.26, -0.18, 0.3, 0.3);
    });
    drawPart(ctx, p, u);
  }
  drawEars(ctx, level, def, u, time, true);
  if (f.arms) {
    const wave = Math.sin(time * 2.5) * 0.05;
    const p = furPart(level, "arms", f.arms, [-0.98, -0.12, 0.98, 0.56], [[-0.8, 0.22], [0.8, 0.22]], (path, m, U) => {
      ell(path, m, U, -0.8, 0.22, 0.17, 0.3, 0.4);
      ell(path, m, U, 0.8, 0.22, 0.17, 0.3, -0.4);
    });
    ctx.save();
    ctx.rotate(wave);
    drawPart(ctx, p, u);
    ctx.restore();
  }
  if (f.feet) {
    const p = furPart(level, "feet", f.feet, [-0.58, 0.7, 0.58, 1.02], [[-0.34, 0.86], [0.34, 0.86]], (path, m, U) => {
      ell(path, m, U, -0.34, 0.86, 0.22, 0.14);
      ell(path, m, U, 0.34, 0.86, 0.22, 0.14);
    });
    drawPart(ctx, p, u);
    if (f.pads && u > 14) {
      ctx.fillStyle = "hsla(345, 75%, 78%, 0.95)";
      for (const s of [-1, 1]) {
        fillEll(ctx, s * 0.34 * u, 0.9 * u, 0.08 * u, 0.05 * u);
        for (const dx of [-0.08, 0, 0.08]) fillEll(ctx, (s * 0.34 + dx) * u, (0.81 + Math.abs(dx) * 0.3) * u, 0.03 * u, 0.03 * u);
      }
    }
  }
}

/** Face markings under the eyes (follow the gaze). */
export function drawPlushFaceUnder(ctx: CanvasRenderingContext2D, level: number, def: LevelDef, u: number) {
  const f = def.plush;
  if (!f) return;
  if (f.mask && f.maskColor && f.mask !== "penguin") {
    const mc = f.maskColor;
    let p: Part;
    if (f.mask === "panda") {
      p = furPart(level, "mask-panda", mc, [-0.54, -0.42, 0.54, 0.12], [[-0.3, -0.14], [0.3, -0.14]], (path, m, U) => {
        ell(path, m, U, -0.3, -0.14, 0.17, 0.24, 0.5);
        ell(path, m, U, 0.3, -0.14, 0.17, 0.24, -0.5);
      }, 0.05);
    } else if (f.mask === "owl") {
      p = furPart(level, "mask-owl", mc, [-0.6, -0.48, 0.6, 0.08], [[-0.31, -0.2], [0.31, -0.2]], (path, m, U) => {
        ell(path, m, U, -0.31, -0.2, 0.28, 0.27);
        ell(path, m, U, 0.31, -0.2, 0.28, 0.27);
      }, 0.05);
    } else if (f.mask === "raccoon") {
      p = furPart(level, "mask-raccoon", mc, [-0.64, -0.4, 0.64, -0.02], [[-0.3, -0.2], [0.3, -0.2]], (path, m, U) => {
        ell(path, m, U, -0.3, -0.2, 0.3, 0.16, 0.18);
        ell(path, m, U, 0.3, -0.2, 0.3, 0.16, -0.18);
        ell(path, m, U, 0, -0.25, 0.18, 0.09);
      }, 0.05);
    } else if (f.mask === "stripe") {
      p = furPart(level, "mask-stripe", mc, [-0.16, -1.0, 0.16, -0.26], [[0, -0.62]], (path, m, U) => {
        ell(path, m, U, 0, -0.62, 0.13, 0.36);
      }, 0.05);
    } else if (f.mask === "redpanda") {
      p = furPart(level, "mask-redpanda", mc, [-0.54, -0.5, 0.54, 0.22], [[-0.3, 0.02], [0.3, 0.02], [0, 0.06]], (path, m, U) => {
        ell(path, m, U, -0.3, 0.02, 0.22, 0.18);
        ell(path, m, U, 0.3, 0.02, 0.22, 0.18);
        ell(path, m, U, 0, 0.06, 0.18, 0.14);
        ell(path, m, U, -0.28, -0.44, 0.09, 0.06);
        ell(path, m, U, 0.28, -0.44, 0.09, 0.06);
      }, 0.05);
    } else if (f.mask === "fox") {
      p = furPart(level, "mask-fox", mc, [-0.62, -0.22, 0.62, 0.4], [[-0.3, 0.05], [0.3, 0.05], [0, 0.18]], (path, m, U) => {
        ell(path, m, U, -0.3, 0.05, 0.32, 0.25);
        ell(path, m, U, 0.3, 0.05, 0.32, 0.25);
        ell(path, m, U, 0, 0.18, 0.25, 0.2);
      });
    } else {
      p = furPart(level, "mask-face", mc, [-0.5, -0.56, 0.5, 0.38], [[0, -0.08]], (path, m, U) => {
        ell(path, m, U, 0, -0.08, 0.5, 0.46);
      }, 0.05);
    }
    drawPart(ctx, p, u);
  }
  if (f.muzzle) {
    const p = furPart(level, "muzzle", f.muzzle, [-0.3, -0.22, 0.3, 0.18], [[0, -0.02]], (path, m, U) => {
      ell(path, m, U, 0, -0.02, 0.29, 0.19);
    }, 0.05);
    drawPart(ctx, p, u);
  }
}

/** Noses, beaks and whiskers on top of everything. */
export function drawPlushFaceOver(ctx: CanvasRenderingContext2D, def: LevelDef, u: number) {
  const f = def.plush;
  if (!f) return;
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  if (f.whiskers && u > 12) {
    ctx.strokeStyle = "rgba(70,40,50,0.4)";
    ctx.lineWidth = Math.max(0.6, 0.016 * u);
    for (const s of [-1, 1]) {
      for (const dy of [-0.06, 0.0, 0.06]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.22 * u, (-0.03 + dy * 0.4) * u);
        ctx.lineTo(s * 0.58 * u, (-0.05 + dy * 1.4) * u);
        ctx.stroke();
      }
    }
  }
  if (f.extra === "trunk") {
    const col = hsla(def.h, def.s, Math.max(20, def.l - 2));
    const dark = hsla(def.h, def.s, Math.max(12, def.l - 20));
    const trunk = () => {
      ctx.beginPath();
      ctx.moveTo(0, -0.05 * u);
      ctx.bezierCurveTo(0, 0.1 * u, 0.12 * u, 0.18 * u, 0.25 * u, 0.12 * u);
      ctx.quadraticCurveTo(0.33 * u, 0.08 * u, 0.32 * u, 0.01 * u);
      ctx.stroke();
    };
    ctx.strokeStyle = dark;
    ctx.lineWidth = 0.17 * u;
    trunk();
    ctx.strokeStyle = col;
    ctx.lineWidth = 0.13 * u;
    trunk();
    ctx.strokeStyle = dark;
    ctx.lineWidth = Math.max(0.6, 0.014 * u);
    for (const [x, y] of [
      [0.0, 0.04],
      [0.05, 0.12],
      [0.14, 0.15],
    ]) {
      ctx.beginPath();
      ctx.moveTo((x - 0.05) * u, (y - 0.02) * u);
      ctx.lineTo((x + 0.05) * u, (y + 0.02) * u);
      ctx.stroke();
    }
    ctx.fillStyle = dark;
    fillEll(ctx, 0.32 * u, 0.0, 0.035 * u, 0.025 * u);
  }
  if (f.teeth === "buck") {
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(120,90,80,0.6)";
    ctx.lineWidth = Math.max(0.6, 0.012 * u);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.roundRect(s > 0 ? 0.004 * u : -0.064 * u, 0.0 * u, 0.06 * u, 0.09 * u, 0.015 * u);
      ctx.fill();
      ctx.stroke();
    }
  } else if (f.teeth === "tusks") {
    ctx.fillStyle = "#fffaf0";
    ctx.strokeStyle = "rgba(140,120,90,0.6)";
    ctx.lineWidth = Math.max(0.6, 0.014 * u);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(s * 0.07 * u, 0.06 * u);
      ctx.quadraticCurveTo(s * 0.16 * u, 0.26 * u, s * 0.12 * u, 0.46 * u);
      ctx.quadraticCurveTo(s * 0.08 * u, 0.26 * u, s * 0.14 * u, 0.08 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  } else if (f.teeth === "shark") {
    ctx.fillStyle = "#ffffff";
    for (let i = -2; i <= 1; i++) {
      const x = i * 0.04 * u;
      ctx.beginPath();
      ctx.moveTo(x, -0.035 * u);
      ctx.lineTo(x + 0.04 * u, -0.035 * u);
      ctx.lineTo(x + 0.02 * u, 0.01 * u);
      ctx.closePath();
      ctx.fill();
    }
  }
  switch (f.nose) {
    case "pink":
      ctx.fillStyle = "#ff8fb0";
      ctx.beginPath();
      ctx.moveTo(-0.06 * u, -0.1 * u);
      ctx.quadraticCurveTo(0, -0.13 * u, 0.06 * u, -0.1 * u);
      ctx.quadraticCurveTo(0.03 * u, -0.04 * u, 0, -0.035 * u);
      ctx.quadraticCurveTo(-0.03 * u, -0.04 * u, -0.06 * u, -0.1 * u);
      ctx.fill();
      break;
    case "black":
      ctx.fillStyle = "#2a1a22";
      fillEll(ctx, 0, -0.075 * u, 0.075 * u, 0.055 * u);
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      fillEll(ctx, -0.025 * u, -0.095 * u, 0.025 * u, 0.014 * u);
      break;
    case "koala":
      ctx.fillStyle = "#3a2f38";
      fillEll(ctx, 0, -0.03 * u, 0.11 * u, 0.15 * u);
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      fillEll(ctx, -0.035 * u, -0.1 * u, 0.03 * u, 0.04 * u);
      break;
    case "pig":
      ctx.fillStyle = "hsla(345, 75%, 74%, 1)";
      ctx.strokeStyle = "hsla(345, 60%, 62%, 1)";
      ctx.lineWidth = Math.max(0.8, 0.02 * u);
      ctx.beginPath();
      ctx.ellipse(0, 0.02 * u, 0.19 * u, 0.13 * u, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "hsla(345, 55%, 45%, 1)";
      fillEll(ctx, -0.06 * u, 0.02 * u, 0.028 * u, 0.045 * u);
      fillEll(ctx, 0.06 * u, 0.02 * u, 0.028 * u, 0.045 * u);
      break;
    case "beak":
      ctx.fillStyle = "#ffa12e";
      ctx.strokeStyle = "#e07a10";
      ctx.lineWidth = Math.max(0.8, 0.02 * u);
      ctx.beginPath();
      ctx.moveTo(-0.09 * u, -0.09 * u);
      ctx.quadraticCurveTo(0, -0.14 * u, 0.09 * u, -0.09 * u);
      ctx.quadraticCurveTo(0.03 * u, 0.02 * u, 0, 0.05 * u);
      ctx.quadraticCurveTo(-0.03 * u, 0.02 * u, -0.09 * u, -0.09 * u);
      ctx.fill();
      ctx.stroke();
      break;
    case "dots":
      ctx.fillStyle = "rgba(40,30,40,0.6)";
      fillEll(ctx, -0.05 * u, -0.07 * u, 0.022 * u, 0.018 * u);
      fillEll(ctx, 0.05 * u, -0.07 * u, 0.022 * u, 0.018 * u);
      break;
  }
  ctx.restore();
}
