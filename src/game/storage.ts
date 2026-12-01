import { MAX_LEVEL, WORLD_H, WORLD_W, levelTarget } from "./config";

/** A game in progress, so a run survives closing the tab. */
export interface SaveData {
  v: 1;
  score: number;
  maxLevel: number;
  merges: number;
  bestCombo: number;
  drops: number;
  current: number;
  next: number;
  /** [level, x, y, angle] */
  balls: [number, number, number, number][];
}

export interface BoardEntry {
  score: number;
  maxLevel: number;
  combo: number;
  date: number;
}

const KEY = {
  best: "floofies.best",
  board: "floofies.board",
  sound: "floofies.sound",
  save: "floofies.save",
  seen: "floofies.seen",
  music: "floofies.music",
  stage: "floofies.stage",
  boosters: "floofies.boosters",
  stickers: "floofies.stickers",
  daily: "floofies.daily",
  merges: "floofies.merges",
  collection: "floofies.collection",
  xp: "floofies.xp",
  families: "floofies.families",
  gifts: "floofies.gifts",
};

const BOARD_SIZE = 10;

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null) {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* private mode / quota – the game still works, it just forgets */
  }
}

const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isLevel = (v: unknown): v is number => isNum(v) && Number.isInteger(v) && v >= 0 && v <= MAX_LEVEL;

function readInt(key: string, fallback: number): number {
  const n = Number(read(key));
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export const loadBest = () => readInt(KEY.best, 0);
export const saveBest = (n: number) => write(KEY.best, String(Math.floor(n)));

/** Highest floofy level ever discovered (level 0 is always known). */
export const loadSeen = () => Math.min(MAX_LEVEL, readInt(KEY.seen, 0));
export const saveSeen = (n: number) => write(KEY.seen, String(n));

export const loadBestStage = () => Math.max(1, readInt(KEY.stage, 1));
export const saveBestStage = (n: number) => write(KEY.stage, String(n));

export const loadMusic = () => read(KEY.music) !== "off";
export const saveMusic = (on: boolean) => write(KEY.music, on ? "on" : "off");

export const loadSound = () => read(KEY.sound) !== "off";
export const saveSound = (on: boolean) => write(KEY.sound, on ? "on" : "off");

export function loadBoard(): BoardEntry[] {
  try {
    const raw = JSON.parse(read(KEY.board) ?? "[]") as unknown;
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((e): e is BoardEntry => !!e && isNum(e.score) && isLevel(e.maxLevel) && isNum(e.combo) && isNum(e.date))
      .sort((a, b) => b.score - a.score)
      .slice(0, BOARD_SIZE);
  } catch {
    return [];
  }
}

/** Adds a run and returns the new board plus the 1-based rank (or null). */
export function addToBoard(entry: BoardEntry): { board: BoardEntry[]; rank: number | null } {
  const board = [...loadBoard(), entry].sort((a, b) => b.score - a.score).slice(0, BOARD_SIZE);
  const idx = board.indexOf(entry);
  write(KEY.board, JSON.stringify(board));
  return { board, rank: idx >= 0 ? idx + 1 : null };
}

export function loadSave(): SaveData | null {
  try {
    const raw = read(KEY.save);
    if (!raw) return null;
    const d = JSON.parse(raw) as Partial<SaveData> | null;
    if (!d || d.v !== 1 || !Array.isArray(d.balls)) return null;
    if (!isNum(d.score) || !isLevel(d.maxLevel) || !isLevel(d.current) || !isLevel(d.next)) return null;
    const balls = d.balls.filter(
      (b): b is [number, number, number, number] =>
        Array.isArray(b) &&
        isLevel(b[0]) &&
        isNum(b[1]) &&
        isNum(b[2]) &&
        isNum(b[3]) &&
        b[1] >= 0 &&
        b[1] <= WORLD_W &&
        b[2] <= WORLD_H,
    );
    if (balls.length === 0 && d.score === 0) return null;
    return {
      v: 1,
      score: d.score,
      maxLevel: d.maxLevel,
      merges: isNum(d.merges) ? d.merges : 0,
      bestCombo: isNum(d.bestCombo) ? d.bestCombo : 0,
      drops: isNum(d.drops) ? d.drops : 0,
      current: d.current,
      next: d.next,
      balls,
    };
  } catch {
    return null;
  }
}

export const writeSave = (data: SaveData) => write(KEY.save, JSON.stringify(data));
export const clearSave = () => write(KEY.save, null);

/* ---------- power-ups, stickers, daily gift ---------- */

export type BoosterKind = "pop" | "rainbow" | "shake";
export type Boosters = Record<BoosterKind, number>;

export function loadBoosters(): Boosters {
  try {
    const d = JSON.parse(read(KEY.boosters) ?? "null") as Partial<Boosters> | null;
    if (!d) return { pop: 1, rainbow: 1, shake: 1 };
    const n = (v: unknown) => (isNum(v) ? Math.max(0, Math.min(99, Math.floor(v))) : 0);
    return { pop: n(d.pop), rainbow: n(d.rainbow), shake: n(d.shake) };
  } catch {
    return { pop: 2, rainbow: 2, shake: 2 };
  }
}
export const saveBoosters = (b: Boosters) => write(KEY.boosters, JSON.stringify(b));

export function loadStickers(): string[] {
  try {
    const d = JSON.parse(read(KEY.stickers) ?? "[]") as unknown;
    return Array.isArray(d) ? d.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
export const saveStickers = (ids: string[]) => write(KEY.stickers, JSON.stringify(ids));

export const todayKey = () => new Date().toDateString();
export const dailyAvailable = () => read(KEY.daily) !== todayKey();
export const claimDaily = () => write(KEY.daily, todayKey());

export const loadLifetimeMerges = () => readInt(KEY.merges, 0);
export const saveLifetimeMerges = (n: number) => write(KEY.merges, String(Math.floor(n)));

const COLLECTION_IDS = ["plushies", "floofies", "forest", "ocean", "sweets", "safari", "bugs", "arctic", "dino", "magic", "space", "tropical"] as const;
export type CollectionId = (typeof COLLECTION_IDS)[number];
export const loadCollection = (): CollectionId => {
  const v = read(KEY.collection);
  return (COLLECTION_IDS as readonly string[]).includes(v ?? "") ? (v as CollectionId) : "plushies";
};
export const saveCollection = (c: CollectionId) => write(KEY.collection, c);

/* ---------- 7-day gift streak ---------- */

export interface Streak {
  /** Day of the 7-day cycle to claim next (1..7). */
  day: number;
  /** Date string of the last claim. */
  last: string;
}

const STREAK_KEY = "floofies.streak";

export function loadStreak(): Streak {
  try {
    const d = JSON.parse(localStorage.getItem(STREAK_KEY) ?? "null") as Partial<Streak> | null;
    if (d && typeof d.day === "number" && typeof d.last === "string") return { day: Math.min(7, Math.max(1, d.day)), last: d.last };
  } catch {
    /* ignore */
  }
  return { day: 1, last: "" };
}

/** Which streak day can be claimed today (null if already claimed). */
export function streakToday(): number | null {
  const s = loadStreak();
  const today = new Date().toDateString();
  if (s.last === today) return null;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  return s.last === y.toDateString() ? s.day : 1;
}

export function claimStreak(day: number) {
  const next = day >= 7 ? 1 : day + 1;
  try {
    localStorage.setItem(STREAK_KEY, JSON.stringify({ day: next, last: new Date().toDateString() }));
    localStorage.setItem("floofies.daily", new Date().toDateString());
  } catch {
    /* ignore */
  }
}

/* ---------- lifetime XP (Fluff Level) ---------- */

export function loadXp(): number {
  const raw = read(KEY.xp);
  if (raw !== null) {
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : 0;
  }
  // first run after the update: start from the best level reached before
  const old = readInt(KEY.stage, 1);
  return old > 1 ? levelTarget(old) : 0;
}
export const saveXp = (n: number) => write(KEY.xp, String(Math.floor(n)));

/** Families that stay unlocked forever (in addition to level-based unlocks). */
export function loadFamilies(): string[] {
  try {
    const d = JSON.parse(read(KEY.families) ?? "null") as unknown;
    if (Array.isArray(d)) return d.filter((x): x is string => typeof x === "string");
  } catch {
    /* ignore */
  }
  const old = readInt(KEY.stage, 1);
  const out = ["plushies", "floofies"];
  if (old >= 3) out.push("forest");
  if (old >= 6) out.push("ocean");
  if (old >= 9) out.push("sweets");
  return out;
}
export const saveFamilies = (ids: string[]) => write(KEY.families, JSON.stringify(ids));

/* ---------- gift boxes waiting to be opened ---------- */

export type GiftTier = 0 | 1 | 2 | 3;
export interface Gift {
  id: number;
  tier: GiftTier;
  why: "level" | "streak" | "family";
  n?: number;
  fam?: string;
  items: Partial<Boosters>;
}

export function loadGifts(): Gift[] {
  try {
    const d = JSON.parse(read(KEY.gifts) ?? "[]") as unknown;
    if (!Array.isArray(d)) return [];
    return d.filter(
      (g): g is Gift => !!g && typeof g === "object" && isNum((g as Gift).id) && isNum((g as Gift).tier) && typeof (g as Gift).items === "object",
    );
  } catch {
    return [];
  }
}
export const saveGifts = (g: Gift[]) => write(KEY.gifts, JSON.stringify(g.slice(0, 50)));
