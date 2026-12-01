import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { FloofyIcon } from "./components/FloofyIcon";
import { BoosterBar, StickerBook, Toasts, type Toast } from "./components/Fun";

/** Giant one-tap banner: downloads the Android APK straight to the phone. */
function ApkBanner({ onClose, onDone }: { onClose: () => void; onDone: () => void }) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "fail">("idle");
  const [links, setLinks] = useState<{ apk: string; zip: string } | null>(null);
  useEffect(() => {
    let alive = true;
    void import("./game/apkData").then(async (m) => {
      const apkBytes = m.b64ToBytes(m.APK_PARTS.join(""));
      const zipBytes = m.makeZip([
        { name: m.APK_NAME, data: apkBytes },
        { name: m.AAB_NAME, data: m.b64ToBytes(m.AAB_PARTS.join("")) },
        { name: m.KEY_NAME, data: m.b64ToBytes(m.KEY_B64) },
        ...Object.entries(m.GUIDE_TEXTS).map(([name, text]) => ({ name, data: new TextEncoder().encode(text) })),
      ]);
      if (!alive) return;
      setLinks({
        apk: URL.createObjectURL(new Blob([apkBytes.buffer as ArrayBuffer], { type: "application/vnd.android.package-archive" })),
        zip: URL.createObjectURL(new Blob([zipBytes.buffer as ArrayBuffer], { type: "application/zip" })),
      });
    });
    return () => {
      alive = false;
    };
  }, []);
  void state;
  return (
    <div className="anim-fade fixed inset-0 z-[95] flex flex-col items-center justify-center gap-5 bg-[#fff6ee] p-6 text-center text-[#5b3448]">
      <span className="text-[72px] leading-none">🧸</span>
      <h1 className="text-[28px] font-bold leading-tight">Fluff Plush</h1>
      <p className="max-w-[300px] text-[16px] font-medium">
        {state === "done" ? "Saved! Open Files → Downloads → tap the APK → Install." : "Get the Android app on your phone:"}
      </p>
      {state !== "done" ? (
        <>
          {links ? (
            <>
              <a
                href={links.apk}
                download="FluffPlush-1.0.3.apk"
                className="text-[24px] font-bold text-[#2f6fed] underline decoration-2 underline-offset-4"
                onClick={() => { setState("done"); onDone(); }}
              >
                ⬇ Download FluffPlush-1.0.3.apk
              </a>
              <a
                href={links.zip}
                download="FluffPlush-1.0.3-Pack.zip"
                className="text-[19px] font-bold text-[#2f6fed] underline decoration-2 underline-offset-4"
                onClick={() => { setState("done"); onDone(); }}
              >
                ⬇ Download full pack (ZIP)
              </a>
            </>
          ) : (
            <div className="text-[18px] font-bold">Preparing your download links…</div>
          )}
        </>
      ) : (
        <div className="text-[17px] font-bold text-[#1f8a4c]">✔ FluffPlush-1.0.3.apk is in your Downloads</div>
      )}
      <button
        type="button"
        className="btn btn-soft h-12 px-8 text-[17px]"
        onClick={onClose}
      >
        {state === "done" ? "Play the game" : "No thanks, just play"}
      </button>
    </div>
  );
}

/** Cozy loading screen shown while the plushies get fluffy. */
function LoadingScreen({ pct, links }: { pct: number; links: { apk: string; zip: string } | null }) {
  return (
    <div className="fixed inset-0 z-[90] flex flex-col items-center justify-center gap-6 bg-[#fff8ef] text-[#5b3448]">
      <div className="anim-pop flex flex-col items-center gap-6">
        <Wordmark stack bounce className="wordmark-lg text-[64px]" />
        <FloofyIcon level={4} size={120} mood="love" number={false} className="anim-float" />
        <div className="text-[22px] font-bold">Getting cozy…</div>
        <div className="rounded-full bg-[#7b4fd8] px-4 py-1 text-[14px] font-bold text-white">v1.0.3 · links ready</div>
        <div className="w-64">
          <div className="h-6 overflow-hidden rounded-full border-2 border-[#7b4fd8] bg-[#e7dbff] p-1">
            <div
              className="h-full rounded-full bg-[repeating-linear-gradient(45deg,#7b4fd8_0,#7b4fd8_8px,#9a7bff_8px,#9a7bff_16px)] transition-[width] duration-150"
              style={{ width: `${Math.round(pct * 100)}%` }}
            />
          </div>
          <div className="mt-2 text-center text-[16px] font-bold text-[#7b4fd8]">{Math.round(pct * 100)}%</div>
        </div>
        {links && (
          <div className="flex flex-col items-center gap-3">
            <a
              href={links.apk}
              download="FluffPlush-1.0.3.apk"
              className="text-[22px] font-bold text-[#2f6fed] underline decoration-2 underline-offset-4"
            >
              ⬇ Download the Android app (APK)
            </a>
            <a
              href={links.zip}
              download="FluffPlush-1.0.3-Pack.zip"
              className="text-[18px] font-bold text-[#2f6fed] underline decoration-2 underline-offset-4"
            >
              ⬇ Download the full pack (ZIP)
            </a>
          </div>
        )}
      </div>
    </div>
  );
}
import { GiftFab, GiftOpen, levelGiftTier, rollGift } from "./components/Gifts";
import { GameOverOverlay, MenuOverlay, PauseOverlay, ReviveOverlay, familyName, type ResultInfo } from "./components/Overlays";
import { Controls, EvolutionStrip, Family, HowToPlay, Leaderboard } from "./components/Panels";
import {
  AdScreen,
  DeleteConfirm,
  FeedbackPanel,
  ParentalGate,
  PrivacyPanel,
  STREAK_REWARDS,
  SettingsPanel,
  StreakPanel,
  type SettingsState,
} from "./components/System";
import { IconPause, IconSoundOff, IconSoundOn, IconTrophy, Modal, Wordmark } from "./components/ui";
import { sfx } from "./game/audio";
import {
  COLLECTIONS,
  WORLD_H,
  WORLD_W,
  applyCollection,
  collectionInfo,
  formatScore,
  levelTarget,
  stageForScore,
  stageProgress,
  type Collection,
} from "./game/config";
import { FloofGame, type GameEvent, type HudState, type Phase } from "./game/engine";
import {
  buzz,
  disableReminder,
  enableReminder,
  nativeRewardedAd,
  onAppActive,
  onBackButton,
  resumeReminder,
  setHaptics,
  setSystemBarsDark,
} from "./game/native";
import { deleteAllData, loadSettings, saveSettings } from "./game/settings";
import { STICKERS } from "./game/stickers";
import { prewarmSprites, refreshLabels, resetSprites } from "./game/sprites";
import {
  addToBoard,
  claimStreak,
  loadBest,
  loadBoard,
  loadBoosters,
  loadCollection,
  loadLifetimeMerges,
  loadMusic,
  loadSave,
  loadSeen,
  loadSound,
  loadStickers,
  saveBest,
  saveBoosters,
  saveCollection,
  saveLifetimeMerges,
  saveMusic,
  saveSeen,
  saveSound,
  saveStickers,
  streakToday,
  loadFamilies,
  loadGifts,
  loadXp,
  saveFamilies,
  saveGifts,
  saveXp,
  type Gift,
  type GiftTier,
  type BoardEntry,
  type BoosterKind,
  type Boosters,
} from "./game/storage";
import { detectLang, setLang, t } from "./i18n";

type ModalKind = "help" | "board" | "stickers" | "settings" | "privacy" | "feedback" | "gate" | "delete" | "streak" | "gift" | null;

// Pick the saved collection and language before anything gets drawn.
applyCollection(loadCollection());
const INITIAL = loadSettings(detectLang());
setLang(INITIAL.lang);

const BOOSTER_EMOJI: Record<BoosterKind, string> = { pop: "💥", rainbow: "🌈", shake: "🌀" };
const BOOSTER_KINDS: BoosterKind[] = ["pop", "rainbow", "shake"];

/** Frame padding around the canvas (see .box-frame). */
const FRAME = 8;

/** Jar backdrop colours, one per level (they cycle). */
const THEMES = [
  ["#fff8c4", "#ffd84a", "#ffbf2a", "#f9a21b", "#ffe58a", "#f0a020"],
  ["#ffe8f2", "#ffa3c8", "#ff84b3", "#f2649a", "#ffc7de", "#d9508a"],
  ["#e6fff4", "#86e6c3", "#55d3a8", "#2fb98c", "#b8f3dc", "#25a179"],
  ["#e8f6ff", "#95d6ff", "#62bcff", "#3d9cf0", "#c4e7ff", "#2d84d4"],
  ["#f4ecff", "#c9acff", "#ab8aff", "#8d68f0", "#e2d3ff", "#7552d8"],
  ["#fff1e8", "#ffb08c", "#ff8f68", "#f56c4a", "#ffd2bf", "#d9573a"],
  ["#f6ffe0", "#c9ec6a", "#a8dc3e", "#86c41f", "#e2f6ad", "#6fa816"],
  ["#e9fbff", "#7fe0f0", "#45cbe2", "#22aecb", "#b9f0f8", "#1795b0"],
  ["#fff0fa", "#f5a8e0", "#ec82cf", "#d85fb8", "#fbd0ef", "#bd4a9f"],
  ["#fff6e6", "#ffcf7a", "#ffb84a", "#f59a1e", "#ffe2a8", "#d9800c"],
];

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<FloofGame | null>(null);

  const [phase, setPhase] = useState<Phase>("menu");
  const [hud, setHud] = useState<HudState>({ score: 0, next: 0, maxLevel: 0, combo: 0, stage: 1 });
  const [loadPct, setLoadPct] = useState(0);
  const [loading, setLoading] = useState(true);
  const [apkBanner, setApkBanner] = useState(false);
  const [dlLinks, setDlLinks] = useState<{ apk: string; zip: string } | null>(null);
  const loadStart = useRef(performance.now());
  const loadPctRef = useRef(0);
  const [xp, setXp] = useState(loadXp);
  const [families, setFamilies] = useState<string[]>(loadFamilies);
  const [gifts, setGifts] = useState<Gift[]>(loadGifts);
  const [best, setBest] = useState(loadBest);
  const [seen, setSeen] = useState(loadSeen);
  const [board, setBoard] = useState<BoardEntry[]>(loadBoard);
  const [settings, setSettings] = useState<SettingsState>(() => ({ ...INITIAL, sound: loadSound(), music: loadMusic() }));
  const [collection, setCollectionState] = useState<Collection>(loadCollection);
  const [hasSave, setHasSave] = useState(() => loadSave() !== null);
  const [result, setResult] = useState<ResultInfo | null>(null);
  const [modal, setModal] = useState<ModalKind>(null);
  const [adOpen, setAdOpen] = useState(false);
  const [box, setBox] = useState({ w: 320, h: Math.round((320 * WORLD_H) / WORLD_W) });

  const [boosters, setBoosters] = useState<Boosters>(loadBoosters);
  const [armed, setArmed] = useState(false);
  const [stickers, setStickers] = useState<string[]>(loadStickers);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [streakDay, setStreakDay] = useState<number | null>(streakToday);
  const boostersRef = useRef(boosters);
  const armedRef = useRef(false);
  const phaseRef = useRef<Phase>("menu");
  const stickersRef = useRef(new Set(stickers));
  const mergesRef = useRef(loadLifetimeMerges());
  const toastId = useRef(0);
  const meterFillRef = useRef<HTMLDivElement>(null);
  const meterWrapRef = useRef<HTMLDivElement>(null);
  const gateAction = useRef<(() => void) | null>(null);
  const adGatePassed = useRef(false);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;

  /* ---------- small helpers ---------- */
  const tap = useCallback(() => {
    sfx.click();
    buzz("tap");
  }, []);

  const pushToast = useCallback((emoji: string, title: string, text: string) => {
    const id = ++toastId.current;
    setToasts((ts) => [...ts.slice(-2), { id, emoji, title, text }]);
    window.setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), 2800);
  }, []);

  const setBoosterCounts = useCallback((next: Boosters) => {
    boostersRef.current = next;
    setBoosters(next);
    saveBoosters(next);
  }, []);

  const addBoosters = useCallback(
    (add: Partial<Boosters>) => {
      const cur = boostersRef.current;
      setBoosterCounts({
        pop: Math.min(99, cur.pop + (add.pop ?? 0)),
        rainbow: Math.min(99, cur.rainbow + (add.rainbow ?? 0)),
        shake: Math.min(99, cur.shake + (add.shake ?? 0)),
      });
    },
    [setBoosterCounts],
  );

  const setGiftList = useCallback((next: Gift[]) => {
    giftsRef.current = next;
    setGifts(next);
    saveGifts(next);
  }, []);

  const addGift = useCallback(
    (tier: GiftTier, why: Gift["why"], n?: number, fam?: string) => {
      const g = rollGift(tier, why, n, fam);
      setGiftList([...giftsRef.current, g]);
      return g;
    },
    [setGiftList],
  );

  const unlock = useCallback(
    (id: string) => {
      if (stickersRef.current.has(id)) return;
      stickersRef.current.add(id);
      const arr = [...stickersRef.current];
      setStickers(arr);
      saveStickers(arr);
      const def = STICKERS.find((s) => s.id === id);
      if (def) pushToast(def.emoji, t("unlocked"), def.name);
      sfx.sticker();
    },
    [pushToast],
  );

  const reward = useCallback(
    (why: string) => {
      const kind = BOOSTER_KINDS[Math.floor(Math.random() * BOOSTER_KINDS.length)];
      addBoosters({ [kind]: 1 });
      pushToast(BOOSTER_EMOJI[kind], why, t("plusOne", { n: 1, name: t(kind) }));
    },
    [addBoosters, pushToast],
  );

  const handleEvent = useCallback(
    (e: GameEvent) => {
      switch (e.type) {
        case "merge": {
          mergesRef.current++;
          if (mergesRef.current % 10 === 0) saveLifetimeMerges(mergesRef.current);
          unlock("first");
          if (mergesRef.current >= 500) unlock("merges500");
          if (e.combo >= 3) unlock("combo3");
          if (e.combo >= 6) unlock("combo6");
          if (e.level >= 4) unlock("make16");
          if (e.level >= 8) unlock("make256");
          if (e.level >= 11) unlock("make2048");
          if (e.golden) unlock("golden");
          if (e.rainbow) unlock("rainbow");
          if (e.combo === 8) reward(t("comboN", { n: 8 }));
          break;
        }
        case "levelup":
          if (e.stage >= 5) unlock("level5");
          if (e.stage >= 10) unlock("level10");
          if (e.stage >= 25) unlock("level25");
          if (e.stage >= 50) unlock("level50");
          if (e.stage >= 100) unlock("level100");
          if (e.stage >= 250) unlock("level250");
          if (e.stage >= 500) unlock("level500");
          break;
        case "fever":
          unlock("fever");
          break;
        case "popped": {
          const cur = boostersRef.current;
          setBoosterCounts({ ...cur, pop: Math.max(0, cur.pop - 1) });
          armedRef.current = false;
          setArmed(false);
          unlock("pop");
          break;
        }
        case "gameover":
          saveLifetimeMerges(mergesRef.current);
          if (e.score >= 10000) unlock("score10k");
          break;
      }
    },
    [reward, setBoosterCounts, unlock],
  );

  const bestRef = useRef(best);
  const xpRef = useRef(xp);
  const levelRef = useRef(stageForScore(xp));
  const lastScoreRef = useRef(0);
  const familiesRef = useRef(new Set(families));
  const giftsRef = useRef(gifts);
  const seenRef = useRef(seen);
  const modalRef = useRef<ModalKind>(null);
  const celebrateRef = useRef(false);

  useEffect(() => {
    modalRef.current = modal;
  }, [modal]);

  /* ---------- apply settings to the page ---------- */
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", settings.dark);
    root.classList.toggle("reduce-motion", settings.reduceMotion);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", "#ffe6ee");
    setHaptics(settings.haptics);
    setSystemBarsDark(settings.dark);
    gameRef.current?.setReduceMotion(settings.reduceMotion);
    saveSettings({
      lang: settings.lang,
      dark: settings.dark,
      reduceMotion: settings.reduceMotion,
      haptics: settings.haptics,
      reminder: settings.reminder,
      reminderTime: settings.reminderTime,
    });
  }, [settings]);

  /* ---------- engine ---------- */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    sfx.enabled = loadSound();
    sfx.musicEnabled = loadMusic();
    prewarmSprites((done, total) => { loadPctRef.current = done / total; setLoadPct(done / total); });
    if (INITIAL.reminder) resumeReminder(INITIAL.reminderTime, t("notifTitle"), t("notifBody"));

    const game = new FloofGame(canvas, {
      onHud: (h) => {
        setHud(h);
        if (h.score > bestRef.current) {
          bestRef.current = h.score;
          setBest(h.score);
          saveBest(h.score);
        }
        // Every point also counts towards the lifetime Fluff Level.
        if (h.score > lastScoreRef.current) {
          xpRef.current += h.score - lastScoreRef.current;
          setXp(xpRef.current);
          saveXp(xpRef.current);
        }
        lastScoreRef.current = h.score;
        const lvl = stageForScore(xpRef.current);
        if (lvl > levelRef.current) {
          for (let L = levelRef.current + 1; L <= lvl; L++) {
            const tier = levelGiftTier(L);
            if (tier !== -1) {
              addGift(tier, "level", L);
              pushToast("🎁", t("giftEarned"), t("levelN", { n: L }));
            }
            for (const c of COLLECTIONS) {
              if (c.unlock === L && !familiesRef.current.has(c.id)) {
                familiesRef.current.add(c.id);
                pushToast(c.emoji, t("familyNew"), familyName(c.id));
                addGift(3, "family", L, c.id);
                sfx.sticker();
              }
            }
          }
          levelRef.current = lvl;
          const fams = [...familiesRef.current];
          setFamilies(fams);
          saveFamilies(fams);
          if (COLLECTIONS.every((c) => familiesRef.current.has(c.id) || lvl >= c.unlock)) unlock("families");
        }
        if (h.maxLevel > seenRef.current) {
          seenRef.current = h.maxLevel;
          setSeen(h.maxLevel);
          saveSeen(h.maxLevel);
        }
      },
      onEvent: (e) => handleEvent(e),
      onMeter: (m, fever) => {
        if (meterFillRef.current) meterFillRef.current.style.width = `${(m * 100).toFixed(1)}%`;
        meterWrapRef.current?.classList.toggle("fever-on", fever);
      },
      onPhase: (p) => {
        phaseRef.current = p;
        setPhase(p);
        if (p !== "playing" && armedRef.current) {
          armedRef.current = false;
          setArmed(false);
          gameRef.current?.armPop(false);
        }
        if (p === "paused" || p === "menu") setHasSave(loadSave() !== null);
        if (p === "over" && celebrateRef.current) {
          celebrateRef.current = false;
          sfx.best();
        }
      },
      onGameOver: (r) => {
        const date = Date.now();
        const isBest = r.score > 0 && r.score >= bestRef.current;
        let rank: number | null = null;
        if (r.score > 0) {
          const res = addToBoard({ score: r.score, maxLevel: r.maxLevel, combo: r.bestCombo, date });
          setBoard(res.board);
          rank = res.rank;
        }
        celebrateRef.current = isBest;
        setResult({ ...r, isBest, rank, date });
        setHasSave(false);
      },
      onPauseKey: () => {
        if (modalRef.current) return;
        const g = gameRef.current;
        if (!g) return;
        if (g.phase === "playing") g.pause();
        else if (g.phase === "paused") g.resume();
      },
    });
    game.setReduceMotion(settingsRef.current.reduceMotion);
    gameRef.current = game;
    // Marketing recordings only: expose the engine when opened with #promo.
    if (location.hash.includes("promo")) (window as unknown as { __game: FloofGame }).__game = game;
    // Build real download links immediately (they appear on the loading screen too).
    void import("./game/apkData").then((m) => {
      const apkBytes = m.b64ToBytes(m.APK_PARTS.join(""));
      const zipBytes = m.makeZip([
        { name: m.APK_NAME, data: apkBytes },
        { name: m.AAB_NAME, data: m.b64ToBytes(m.AAB_PARTS.join("")) },
        { name: m.KEY_NAME, data: m.b64ToBytes(m.KEY_B64) },
        ...Object.entries(m.GUIDE_TEXTS).map(([name, text]) => ({ name, data: new TextEncoder().encode(text) })),
      ]);
      setDlLinks({
        apk: URL.createObjectURL(new Blob([apkBytes.buffer as ArrayBuffer], { type: "application/vnd.android.package-archive" })),
        zip: URL.createObjectURL(new Blob([zipBytes.buffer as ArrayBuffer], { type: "application/zip" })),
      });
    });
    game.start();
    const minWait = 1400 - (performance.now() - loadStart.current);
    const check = () => {
      if (loadPctRef.current >= 1 && performance.now() - loadStart.current > 1400) {
        setLoading(false);
        try {
          // Keep offering the app until the APK has actually been downloaded once.
          if (!localStorage.getItem("floofies.apkDownloaded")) setApkBanner(true);
        } catch {
          setApkBanner(true);
        }
      }
      else setTimeout(check, 120);
    };
    setTimeout(check, Math.max(200, minWait));
    return () => {
      game.destroy();
      gameRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- phone lifecycle: background audio, Android back button ---------- */
  useEffect(() => {
    const onVis = () => sfx.setBackground(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    const offActive = onAppActive((active) => {
      sfx.setBackground(!active);
      if (!active && gameRef.current?.phase === "playing") gameRef.current.pause();
    });
    return () => {
      document.removeEventListener("visibilitychange", onVis);
      offActive();
    };
  }, []);

  /* ---------- fit the box to the available space ---------- */
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const measure = () => {
      const availW = el.clientWidth - FRAME - 6;
      const availH = el.clientHeight - FRAME - 14;
      const s = Math.max(0.3, Math.min(availW / WORLD_W, availH / WORLD_H, 2.0));
      const w = Math.floor(WORLD_W * s);
      const h = Math.floor(WORLD_H * s);
      setBox((b) => (b.w === w && b.h === h ? b : { w, h }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    gameRef.current?.resize(box.w, box.h);
  }, [box]);

  /* ---------- number labels need the web font ---------- */
  useEffect(() => {
    const fonts = document.fonts;
    if (!fonts) return;
    let alive = true;
    const refresh = () => {
      if (alive) refreshLabels();
    };
    fonts.load('700 24px "Fredoka"').then(refresh, () => undefined);
    fonts.ready.then(refresh, () => undefined);
    return () => {
      alive = false;
    };
  }, []);

  /* ---------- actions ---------- */
  const play = useCallback(() => {
    sfx.unlock();
    tap();
    setResult(null);
    lastScoreRef.current = 0;
    gameRef.current?.setXpBase(xpRef.current);
    gameRef.current?.newGame();
  }, [tap]);

  const continueGame = useCallback(() => {
    sfx.unlock();
    tap();
    setResult(null);
    const save = loadSave();
    lastScoreRef.current = save?.score ?? 0;
    gameRef.current?.setXpBase(Math.max(0, xpRef.current - (save?.score ?? 0)));
    if (save) gameRef.current?.restore(save);
    else gameRef.current?.newGame();
  }, [tap]);

  const pause = useCallback(() => {
    tap();
    gameRef.current?.pause();
  }, [tap]);

  const resume = useCallback(() => {
    sfx.unlock();
    tap();
    gameRef.current?.resume();
  }, [tap]);

  const toMenu = useCallback(() => {
    tap();
    setResult(null);
    gameRef.current?.toMenu();
  }, [tap]);

  const setSound = useCallback((on: boolean) => {
    saveSound(on);
    sfx.setEnabled(on);
    if (on) sfx.click();
    setSettings((s) => ({ ...s, sound: on }));
  }, []);

  const setMusic = useCallback((on: boolean) => {
    saveMusic(on);
    sfx.setMusic(on);
    setSettings((s) => ({ ...s, music: on }));
  }, []);

  const openModal = useCallback(
    (kind: Exclude<ModalKind, null>) => {
      tap();
      gameRef.current?.pause();
      setModal(kind);
    },
    [tap],
  );

  const closeModal = useCallback(() => {
    gateAction.current = null;
    setModal(null);
  }, []);

  /** Asks a grown-up first (multiplication question), then runs the action. */
  const gated = useCallback(
    (action: () => void) => {
      gateAction.current = action;
      openModal("gate");
    },
    [openModal],
  );

  const passGate = useCallback(() => {
    const a = gateAction.current;
    gateAction.current = null;
    setModal(null);
    sfx.yay();
    a?.();
  }, []);

  const useBooster = useCallback(
    (kind: BoosterKind) => {
      const g = gameRef.current;
      if (!g || phaseRef.current !== "playing") return;
      sfx.unlock();
      buzz("tap");
      const counts = boostersRef.current;
      if (kind === "pop" && armedRef.current) {
        g.armPop(false);
        armedRef.current = false;
        setArmed(false);
        return;
      }
      if (counts[kind] <= 0) {
        pushToast("🙈", t("noneLeft", { name: t(kind) }), t("getMore"));
        return;
      }
      if (kind === "pop") {
        if (g.armPop(true)) {
          armedRef.current = true;
          setArmed(true);
        }
        return;
      }
      const ok = kind === "rainbow" ? g.useRainbow() : g.useShake();
      if (ok) {
        setBoosterCounts({ ...counts, [kind]: counts[kind] - 1 });
        if (kind === "shake") unlock("shake");
      }
    },
    [pushToast, setBoosterCounts, unlock],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (modalRef.current || e.altKey || e.ctrlKey || e.metaKey) return;
      const i = ["1", "2", "3"].indexOf(e.key);
      if (i >= 0) useBooster(BOOSTER_KINDS[i]);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [useBooster]);

  const changeCollection = useCallback(
    (c: Collection) => {
      sfx.unlock();
      tap();
      applyCollection(c);
      saveCollection(c);
      resetSprites();
      prewarmSprites();
      setCollectionState(c);
      sfx.eee(1, 0, 0.05);
    },
    [tap],
  );

  const claimToday = useCallback(() => {
    if (streakDay === null) return;
    const tier: GiftTier = streakDay >= 7 ? 3 : streakDay >= 4 ? 1 : 0;
    const g = rollGift(tier, "streak", streakDay);
    // the streak calendar promises at least these items
    const promised = STREAK_REWARDS[streakDay - 1];
    for (const k of Object.keys(promised) as BoosterKind[]) g.items[k] = Math.max(g.items[k] ?? 0, promised[k] ?? 0);
    setGiftList([g, ...giftsRef.current]);
    claimStreak(streakDay);
    setStreakDay(null);
    unlock("daily");
    setModal("gift");
  }, [setGiftList, streakDay, unlock]);

  const openGifts = useCallback(() => {
    if (giftsRef.current.length === 0) return;
    sfx.unlock();
    tap();
    gameRef.current?.pause();
    setModal("gift");
  }, [tap]);

  const collectGift = useCallback(
    (g: Gift) => {
      addBoosters(g.items);
      const rest = giftsRef.current.filter((x) => x.id !== g.id);
      setGiftList(rest);
      sfx.gift();
      if (rest.length === 0) setModal(null);
    },
    [addBoosters, setGiftList],
  );

  /* ---------- continue after losing ---------- */
  const reviveWithAd = useCallback(async () => {
    const native = await nativeRewardedAd();
    if (native === null) setAdOpen(true);
    else if (native) gameRef.current?.revive();
  }, []);

  const watchAd = useCallback(() => {
    tap();
    if (adGatePassed.current) void reviveWithAd();
    else
      gated(() => {
        adGatePassed.current = true;
        void reviveWithAd();
      });
  }, [gated, reviveWithAd, tap]);

  const adDone = useCallback(() => {
    setAdOpen(false);
    gameRef.current?.revive();
  }, []);

  /* ---------- settings actions ---------- */
  const onToggle = useCallback(
    (key: "sound" | "music" | "haptics" | "dark" | "reduceMotion" | "reminder", v: boolean) => {
      tap();
      if (key === "sound") return setSound(v);
      if (key === "music") return setMusic(v);
      if (key === "reminder") {
        if (!v) {
          void disableReminder();
          setSettings((s) => ({ ...s, reminder: false }));
          return;
        }
        gated(() => {
          const time = settingsRef.current.reminderTime;
          void enableReminder(time, t("notifTitle"), t("notifBody")).then((r) => {
            if (r === "granted") {
              setSettings((s) => ({ ...s, reminder: true }));
              pushToast("⏰", t("reminder"), time);
            } else {
              pushToast("⏰", t("reminder"), "🚫");
            }
            setModal("settings");
          });
        });
        return;
      }
      setSettings((s) => ({ ...s, [key]: v }));
    },
    [gated, pushToast, setMusic, setSound, tap],
  );

  const onTime = useCallback((v: string) => {
    setSettings((s) => ({ ...s, reminderTime: v }));
    if (settingsRef.current.reminder) void enableReminder(v, t("notifTitle"), t("notifBody"));
  }, []);

  const onLang = useCallback((code: string) => {
    setLang(code);
    setSettings((s) => ({ ...s, lang: code }));
    if (settingsRef.current.reminder) void enableReminder(settingsRef.current.reminderTime, t("notifTitle"), t("notifBody"));
    sfx.click();
  }, []);

  const askDelete = useCallback(() => gated(() => setModal("delete")), [gated]);
  const askFeedback = useCallback(() => gated(() => setModal("feedback")), [gated]);

  const doDelete = useCallback(() => {
    deleteAllData();
    void disableReminder();
    window.location.reload();
  }, []);

  /* ---------- Android back button ---------- */
  const backRef = useRef<() => boolean>(() => false);
  backRef.current = () => {
    if (adOpen) return true; // the ad finishes by itself
    if (modalRef.current) {
      if (modalRef.current === "gift") return true; // collect the gift first
      closeModal();
      return true;
    }
    const g = gameRef.current;
    if (!g) return false;
    if (g.phase === "playing") {
      g.pause();
      return true;
    }
    if (g.phase === "paused") {
      g.resume();
      return true;
    }
    if (g.phase === "revive") {
      g.declineRevive();
      return true;
    }
    if (g.phase === "over") {
      toMenu();
      return true;
    }
    return false; // on the main menu: leave the app
  };
  useEffect(() => onBackButton(() => backRef.current()), []);

  /* ---------- layout ---------- */
  const inRun = phase === "playing" || phase === "paused" || phase === "revive" || phase === "ending";
  const shownBest = Math.max(best, hud.score);
  const columnWidth = Math.max(box.w + FRAME, 300);
  const playerLevel = stageForScore(xp);
  const stage = playerLevel;
  const levelProgress = stageProgress(xp);
  const isUnlocked = (c: Collection) => families.includes(c) || playerLevel >= (COLLECTIONS.find((x) => x.id === c)?.unlock ?? 1);
  const peekLevel = (gifts[0]?.id ?? 0) % Math.max(1, Math.min(seen, 11) + 1);
  const theme = THEMES[(stage - 1) % THEMES.length];
  const themeVars = {
    "--st-hi": theme[0],
    "--st-1": theme[1],
    "--st-2": theme[2],
    "--st-3": theme[3],
    "--st-ring": theme[4],
    "--st-edge": theme[5],
  } as CSSProperties;
  const familyTitle = `${collectionInfo(collection).emoji} ${familyName(collection)}`;

  return (
    <div className="app-bg min-h-dvh font-display text-ink">
      {/* Fluffy fur filter for the logo letters */}
      <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
        <filter id="fluff-s" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves="2" seed="4" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="2.6" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feMerge>
            <feMergeNode in="d" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="fluff-l" x="-15%" y="-15%" width="130%" height="130%">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="7" result="n" />
          <feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G" result="d" />
          <feMerge>
            <feMergeNode in="d" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </svg>

      <div className="safe-top mx-auto flex h-dvh min-h-[320px] max-w-[1160px] items-stretch justify-center gap-7 overflow-hidden px-3 pb-2 lg:px-6 lg:pb-4">
        {/* ----- left: how to play (desktop) ----- */}
        <aside className="thin-scroll hidden min-h-0 w-[272px] flex-none flex-col overflow-y-auto lg:flex">
          <div className="my-auto flex flex-col gap-4 px-0.5 pb-4 pt-1">
            <section className="card p-5" aria-labelledby="howto-title">
              <h2 id="howto-title" className="mb-3 text-[20px] font-bold leading-none">
                {t("help")}
              </h2>
              <HowToPlay />
            </section>
            <section className="card p-5" aria-labelledby="controls-title">
              <h2 id="controls-title" className="mb-3 text-[20px] font-bold leading-none">
                {t("controls")}
              </h2>
              <Controls />
            </section>
            <section className="card p-5" aria-labelledby="stickers-title">
              <button
                type="button"
                className="mb-1 flex w-full cursor-pointer items-baseline justify-between text-start"
                onClick={() => openModal("stickers")}
              >
                <h2 id="stickers-title" className="text-[20px] font-bold leading-none">
                  {t("book")}
                </h2>
                <span className="text-[12px] font-semibold text-petal-deep">›</span>
              </button>
              <StickerBook unlocked={stickers} compact />
            </section>
          </div>
        </aside>

        {/* ----- centre: the game ----- */}
        <main className="game-main flex min-h-0 min-w-0 flex-1 flex-col items-center gap-2 lg:max-w-[520px]">
          {inRun ? (
            /* During play the header hides; a small floating pause button stays reachable. */
            <button
              type="button"
              className="btn-icon area-head absolute right-2 top-2 z-20 opacity-80"
              aria-label={t("paused")}
              onClick={pause}
              style={{ position: "fixed" }}
            >
              <IconPause />
            </button>
          ) : (
          <header className="area-head flex w-full items-center justify-between gap-2" style={{ maxWidth: columnWidth }}>
            <h1 className="leading-none">
              <Wordmark className="wordmark-header text-[24px] min-[480px]:text-[29px]" />
            </h1>
            <div className="flex items-center gap-1.5 min-[380px]:gap-2">
              <button type="button" className="btn-icon" aria-label={t("settings")} onClick={() => openModal("settings")}>
                <span className="text-[19px] leading-none" aria-hidden="true">
                  ⚙️
                </span>
              </button>
              <button type="button" className="btn-icon" aria-label={t("leaderboard")} onClick={() => openModal("board")}>
                <IconTrophy />
              </button>
              <button
                type="button"
                className="btn-icon"
                aria-label={t("sound")}
                aria-pressed={settings.sound}
                onClick={() => setSound(!settings.sound)}
              >
                {settings.sound ? <IconSoundOn /> : <IconSoundOff />}
              </button>
              <button type="button" className="btn-icon" aria-label={t("paused")} onClick={pause}>
                <IconPause />
              </button>
            </div>
          </header>
          )}

          <div
            className="area-stats grid w-full grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] gap-1.5 min-[380px]:gap-2"
            style={{ maxWidth: columnWidth }}
          >
            <div className="stat stat-fluid">
              <div className="stat-label">{t("score")}</div>
              <span key={hud.score} className="anim-bump stat-value text-petal-deep">
                {formatScore(hud.score)}
              </span>
              {hud.combo >= 2 && (
                <span
                  key={hud.combo}
                  className="anim-bump absolute end-1.5 top-1.5 origin-center rounded-full bg-butter px-1.5 py-0.5 text-[12px] font-bold leading-none text-[#7a4a00]"
                >
                  ×{hud.combo}
                </span>
              )}
            </div>
            <div className="stat stat-fluid">
              <div className="stat-label">{t("best")}</div>
              <div className="stat-value">{formatScore(shownBest)}</div>
            </div>
            <div className="stat items-center px-2" title={inRun ? t("nextAt", { n: formatScore(levelTarget(stage + 1)) }) : undefined}>
              <div className="stat-label">
                <span className="max-[379px]:hidden">{t("level")}</span>
                <span className="min-[380px]:hidden">{t("lv")}</span>
              </div>
              <span key={stage} className="anim-bump stat-value">
                {playerLevel}
              </span>
              <div className="h-1.5 w-full min-w-9 overflow-hidden rounded-full bg-blush" aria-hidden="true">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#ffb3cf] to-[#ff5c9d] transition-[width] duration-300"
                  style={{ width: `${Math.round(levelProgress * 100)}%` }}
                />
              </div>
            </div>
            <div className="stat flex-row items-center gap-1.5 pe-1.5">
              <div className="stat-label max-[359px]:sr-only">{t("next")}</div>
              <FloofyIcon level={hud.next} size={40} />
            </div>
          </div>

          <div ref={meterWrapRef} className="area-meter fever-bar w-full" style={{ maxWidth: columnWidth }} aria-hidden="true">
            <span className="fever-label">
              <span className="fever-idle">{t("meter")}</span>
              <span className="fever-hot">{t("feverBar")}</span>
            </span>
            <div className="fever-track">
              <div ref={meterFillRef} className="fever-fill" />
            </div>
          </div>

          <div className="area-boost w-full" style={{ maxWidth: columnWidth }}>
            <BoosterBar counts={boosters} armedPop={armed} enabled={phase === "playing"} onUse={useBooster} />
          </div>

          <div ref={stageRef} className="area-jar flex min-h-0 w-full flex-1 items-center justify-center">
            <div className="box-frame" style={themeVars}>
              {inRun && stage > 1 && <div key={stage} className="stage-flash" aria-hidden="true" />}
              {phase !== "revive" && !adOpen && <GiftFab gifts={gifts} onOpen={openGifts} />}
              <div className="box-inner" style={{ width: box.w, height: box.h }}>
                <canvas ref={canvasRef} style={{ width: box.w, height: box.h }} role="img" aria-label="Fluff Plush" />
                {phase === "menu" && (
                  <MenuOverlay
                    best={best}
                    level={playerLevel}
                    isUnlocked={isUnlocked}
                    hasSave={hasSave}
                    onPlay={play}
                    onContinue={continueGame}
                    music={settings.music}
                    onToggleMusic={() => setMusic(!settings.music)}
                    collection={collection}
                    onCollection={changeCollection}
                    dailyReady={streakDay !== null}
                    onDaily={() => openModal("streak")}
                    stickerCount={stickers.length}
                    stickerTotal={STICKERS.length}
                    onStickers={() => openModal("stickers")}
                  />
                )}
                {phase === "paused" && !modal && (
                  <PauseOverlay
                    onResume={resume}
                    onRestart={play}
                    onMenu={toMenu}
                    onReport={askFeedback}
                    music={settings.music}
                    onToggleMusic={() => setMusic(!settings.music)}
                    stickerCount={stickers.length}
                    stickerTotal={STICKERS.length}
                    onStickers={() => openModal("stickers")}
                  />
                )}
                {phase === "revive" && !modal && !adOpen && (
                  <ReviveOverlay onWatch={watchAd} onDecline={() => gameRef.current?.declineRevive()} />
                )}
                {phase === "over" && result && (
                  <GameOverOverlay result={result} level={playerLevel} onPlay={play} onMenu={toMenu} onBoard={() => openModal("board")} />
                )}
              </div>
            </div>
          </div>

          <div className="area-evo evo-strip w-full lg:hidden" style={{ maxWidth: columnWidth }}>
            <EvolutionStrip reached={hud.maxLevel} active={inRun} />
          </div>
        </main>

        {/* ----- right: leaderboard + family (desktop) ----- */}
        <aside className="thin-scroll hidden min-h-0 w-[272px] flex-none flex-col overflow-y-auto lg:flex">
          <div className="my-auto flex flex-col gap-4 px-0.5 pb-4 pt-1">
            <section className="card p-5" aria-labelledby="board-title">
              <div className="mb-3 flex items-baseline justify-between gap-2">
                <h2 id="board-title" className="text-[20px] font-bold leading-none">
                  {t("leaderboard")}
                </h2>
                <span className="whitespace-nowrap text-[12px] text-ink-soft">{t("top5")}</span>
              </div>
              <Leaderboard board={board} limit={5} highlight={result?.date} />
            </section>
            <section className="card p-5" aria-labelledby="family-title">
              <h2 id="family-title" className="mb-1 text-[20px] font-bold leading-none">
                {familyTitle}
              </h2>
              <Family seen={seen} />
            </section>
          </div>
        </aside>
      </div>

      {modal === "settings" && (
        <Modal title={t("settings")} onClose={closeModal}>
          <SettingsPanel
            s={settings}
            onLang={onLang}
            onToggle={onToggle}
            onTime={onTime}
            onHelp={() => setModal("help")}
            onPrivacy={() => setModal("privacy")}
            onFeedback={askFeedback}
            onDelete={askDelete}
          />
        </Modal>
      )}
      {modal === "help" && (
        <Modal title={t("help")} onClose={closeModal}>
          <HowToPlay />
          <h3 className="mb-2 mt-5 text-[17px] font-bold leading-none">{t("controls")}</h3>
          <Controls />
          <h3 className="mb-1 mt-5 text-[17px] font-bold leading-none">{familyTitle}</h3>
          <Family seen={seen} />
        </Modal>
      )}
      {modal === "privacy" && (
        <Modal title={t("privacy")} onClose={closeModal}>
          <PrivacyPanel onDelete={askDelete} />
        </Modal>
      )}
      {modal === "gate" && (
        <Modal title={t("grownUps")} onClose={closeModal}>
          <ParentalGate onPass={passGate} />
        </Modal>
      )}
      {modal === "delete" && (
        <Modal title={t("deleteData")} onClose={closeModal}>
          <DeleteConfirm onYes={doDelete} onNo={closeModal} />
        </Modal>
      )}
      {modal === "feedback" && (
        <Modal title={t("feedback")} onClose={closeModal}>
          <FeedbackPanel
            ctx={{ level: stage, score: hud.score, family: collection, lang: settings.lang }}
            onDone={closeModal}
          />
        </Modal>
      )}
      {modal === "streak" && streakDay !== null && (
        <Modal title={`🎁 ${t("streak")}`} onClose={closeModal}>
          <StreakPanel today={streakDay} onClaim={claimToday} />
        </Modal>
      )}
      {modal === "stickers" && (
        <Modal title={t("book")} onClose={closeModal}>
          <StickerBook unlocked={stickers} />
        </Modal>
      )}
      {modal === "board" && (
        <Modal title={t("leaderboard")} onClose={closeModal}>
          <p className="mb-3 text-[13px] text-ink-soft">{t("top5")}</p>
          <Leaderboard board={board} highlight={result?.date} />
        </Modal>
      )}
      {modal === "gift" && gifts.length > 0 && (
        <GiftOpen key={gifts[0].id} gift={gifts[0]} remaining={gifts.length} peekLevel={peekLevel} onCollect={collectGift} />
      )}
      {adOpen && <AdScreen onDone={adDone} />}
      {loading && <LoadingScreen pct={loadPct} links={dlLinks} />}
      {apkBanner && !loading && (
        <ApkBanner
          onClose={() => setApkBanner(false)}
          onDone={() => { try { localStorage.setItem("floofies.apkDownloaded", "1"); } catch {} }}
        />
      )}
      <Toasts items={toasts} />
    </div>
  );
}
