import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { COLLECTIONS, LEVELS, formatScore, type Collection } from "../game/config";
import type { RunResult } from "../game/engine";
import { t } from "../i18n";
import { FloofyIcon } from "./FloofyIcon";
import { IconHome, IconMusic, IconPlay, IconRestart, IconTrophy, Wordmark } from "./ui";

interface MusicProps {
  music: boolean;
  onToggleMusic: () => void;
}

interface ExtraProps {
  stickerCount: number;
  stickerTotal: number;
  onStickers: () => void;
}

export const familyName = (c: Collection) =>
  t(
    (
      {
        plushies: "famPlushies",
        floofies: "famFloofies",
        forest: "famForest",
        ocean: "famOcean",
        sweets: "famSweets",
        safari: "famSafari",
        bugs: "famBugs",
        arctic: "famArctic",
        dino: "famDino",
        magic: "famMagic",
        space: "famSpace",
        tropical: "famTropical",
      } as const
    )[c] ?? "famPlushies",
  );

function ExtraRow({ music, onToggleMusic, stickerCount, stickerTotal, onStickers }: MusicProps & ExtraProps) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <button
        type="button"
        className="btn btn-soft h-9 gap-1.5 px-4 text-[14px]"
        aria-pressed={music}
        onClick={onToggleMusic}
      >
        <IconMusic off={!music} />
        {t("music")}
      </button>
      <button type="button" className="btn btn-soft h-9 gap-1.5 px-4 text-[14px]" onClick={onStickers}>
        <span aria-hidden="true">⭐</span>
        {t("stickers")} {stickerCount}/{stickerTotal}
      </button>
    </div>
  );
}

export interface ResultInfo extends RunResult {
  isBest: boolean;
  rank: number | null;
  date: number;
}

/** In-jar panel that shrinks its content until it fits, so nothing is ever cut off. */
function Shell({ children, label }: { children: ReactNode; label: string }) {
  const outer = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState({ s: 1, w: 0 });

  useLayoutEffect(() => {
    const o = outer.current;
    const i = inner.current;
    if (!o || !i) return;
    let frame = 0;
    const measure = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const W = o.clientWidth;
        const H = o.clientHeight - 14;
        if (W <= 0 || H <= 0) return;
        let s = Math.min(1, W / 300);
        for (let k = 0; k < 2; k++) {
          i.style.width = `${W / s}px`;
          s = Math.max(0.42, Math.min(1, W / 300, H / Math.max(1, i.offsetHeight)));
        }
        setFit((f) => (Math.abs(f.s - s) < 0.005 && f.w === W ? f : { s, w: W }));
      });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(o);
    ro.observe(i);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={outer}
      role="dialog"
      aria-label={label}
      className="jar-panel anim-fade absolute inset-x-[3.5%] bottom-[2%] top-[16.5%] flex items-center justify-center overflow-hidden rounded-b-[40px] rounded-t-[22px] text-center backdrop-blur-[2.5px]"
    >
      <div
        ref={inner}
        className="flex flex-none flex-col items-center gap-3 px-5 py-2"
        style={{ width: fit.w ? fit.w / fit.s : "100%", transform: `scale(${fit.s})` }}
      >
        {children}
      </div>
    </div>
  );
}

/* ---------- menu ---------- */

interface MenuProps extends MusicProps, ExtraProps {
  collection: Collection;
  onCollection: (c: Collection) => void;
  dailyReady: boolean;
  onDaily: () => void;
  best: number;
  level: number;
  isUnlocked: (c: Collection) => boolean;
  hasSave: boolean;
  onPlay: () => void;
  onContinue: () => void;
}

export function MenuOverlay({
  best,
  level,
  isUnlocked,
  hasSave,
  onPlay,
  onContinue,
  dailyReady,
  onDaily,
  collection,
  onCollection,
  ...extra
}: MenuProps) {
  return (
    <Shell label="Fluff Plush">
      <div className="anim-pop flex flex-col items-center gap-3">
        <Wordmark bounce stack className="wordmark-lg text-[52px]" />
        <p className="max-w-[260px] text-[15px] font-medium leading-snug text-ink">{t("tagline")}</p>
        <div className="mt-1 flex w-full max-w-[230px] flex-col gap-3">
          {hasSave && (
            <button type="button" className="btn btn-primary h-[52px] text-[20px]" onClick={onContinue}>
              <IconPlay />
              {t("cont")}
            </button>
          )}
          <button
            type="button"
            className={hasSave ? "btn btn-soft h-[46px] text-[17px]" : "btn btn-primary h-[56px] text-[22px]"}
            onClick={onPlay}
          >
            {!hasSave && <IconPlay />}
            {hasSave ? t("newGame") : t("play")}
          </button>
        </div>
        {best > 0 && (
          <p className="mt-1 rounded-full bg-white/80 px-3 py-1 text-[13.5px] font-semibold text-ink shadow-[inset_0_0_0_2px_var(--color-blush)]">
            {t("best")} <span className="tabular-nums text-petal-deep">{formatScore(best)}</span>
            {level > 1 && (
              <>
                {" · "}
                {t("levelN", { n: level })}
              </>
            )}
          </p>
        )}
        {dailyReady && (
          <button type="button" className="btn btn-gift h-11 gap-2 px-5 text-[16px]" onClick={onDaily}>
            <span aria-hidden="true" className="text-[20px]">
              🎁
            </span>
            {t("giftBtn")}
          </button>
        )}
        <div className="flex max-w-[310px] flex-wrap justify-center gap-1.5" role="radiogroup" aria-label={t("famPlushies")}>
          {COLLECTIONS.map((c) => {
            const locked = !isUnlocked(c.id);
            const on = collection === c.id;
            return (
              <button
                key={c.id}
                type="button"
                role="radio"
                aria-checked={on}
                disabled={locked}
                title={locked ? t("reach", { n: c.unlock }) : familyName(c.id)}
                onClick={() => onCollection(c.id)}
                className={
                  "rounded-full px-3 py-1.5 text-[13.5px] font-bold transition-colors " +
                  (on
                    ? "bg-petal text-[#fff] shadow-[0_2px_0_#c93a6e]"
                    : locked
                      ? "cursor-not-allowed bg-white/60 text-ink-soft shadow-[inset_0_0_0_2px_var(--color-blush)]"
                      : "cursor-pointer bg-white/90 text-ink shadow-[inset_0_0_0_2px_var(--color-blush)] hover:bg-white")
                }
              >
                {locked ? "🔒" : c.emoji} {familyName(c.id)}
                {locked && <span className="ms-1 text-[11px] font-semibold">{t("lv")} {c.unlock}</span>}
              </button>
            );
          })}
        </div>
        <ExtraRow {...extra} />
        <button
          type="button"
          className="btn btn-soft h-9 gap-1.5 px-4 text-[14px]"
          onClick={() => {
            void import("../game/apkData").then((m) => m.downloadPack());
          }}
        >
          📦 Download the full pack (ZIP)
        </button>
      </div>
    </Shell>
  );
}

/* ---------- pause ---------- */

interface PauseProps extends MusicProps, ExtraProps {
  onResume: () => void;
  onRestart: () => void;
  onMenu: () => void;
  onReport: () => void;
}

export function PauseOverlay({ onResume, onRestart, onMenu, onReport, ...extra }: PauseProps) {
  const [confirm, setConfirm] = useState(false);

  useEffect(() => {
    if (!confirm) return;
    const id = window.setTimeout(() => setConfirm(false), 3000);
    return () => window.clearTimeout(id);
  }, [confirm]);

  return (
    <Shell label={t("paused")}>
      <div className="anim-pop flex w-full flex-col items-center gap-3">
        <FloofyIcon level={5} size={84} mood="sleepy" number={false} className="anim-float" />
        <h2 className="text-[30px] font-bold leading-none">{t("paused")}</h2>
        <p className="text-[14px] text-ink-soft">{t("nap")}</p>
        <div className="mt-1 flex w-full max-w-[240px] flex-col gap-3">
          <button type="button" className="btn btn-primary h-[52px] text-[20px]" onClick={onResume} autoFocus>
            <IconPlay />
            {t("resume")}
          </button>
          <button
            type="button"
            className="btn btn-soft h-[44px] text-[16px]"
            onClick={() => (confirm ? onRestart() : setConfirm(true))}
          >
            <IconRestart />
            {confirm ? t("tapAgain") : t("restart")}
          </button>
          <button type="button" className="btn btn-soft h-[44px] text-[16px]" onClick={onMenu}>
            <IconHome />
            {t("saveQuit")}
          </button>
        </div>
        <ExtraRow {...extra} />
        <button
          type="button"
          onClick={onReport}
          className="cursor-pointer rounded-full px-3 py-1 text-[13px] font-semibold text-ink-soft underline decoration-blush-deep decoration-2 underline-offset-4"
        >
          🚩 {t("report")}
        </button>
      </div>
    </Shell>
  );
}

/* ---------- revive (continue after losing) ---------- */

export function ReviveOverlay({ onWatch, onDecline }: { onWatch: () => void; onDecline: () => void }) {
  return (
    <Shell label={t("jarFull")}>
      <div className="anim-pop flex w-full flex-col items-center gap-3">
        <FloofyIcon level={3} size={78} mood="worried" number={false} className="anim-float" />
        <h2 className="text-[26px] font-bold leading-tight">{t("jarFull")}</h2>
        <p className="max-w-[250px] text-[14.5px] leading-snug text-ink-soft">{t("reviveText")}</p>
        <div className="mt-1 flex w-full max-w-[250px] flex-col gap-3">
          <button type="button" className="btn btn-primary h-[54px] text-[18px]" onClick={onWatch} autoFocus>
            <span aria-hidden="true">▶</span>
            {t("watchAd")}
          </button>
          <button type="button" className="btn btn-soft h-[42px] text-[15px]" onClick={onDecline}>
            {t("noThanks")}
          </button>
        </div>
      </div>
    </Shell>
  );
}

/* ---------- game over ---------- */

interface GameOverProps {
  result: ResultInfo;
  level: number;
  onPlay: () => void;
  onMenu: () => void;
  onBoard: () => void;
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center justify-end rounded-2xl bg-white/85 px-1 py-1.5 shadow-[inset_0_0_0_2px_var(--color-blush)]">
      <div className="flex h-9 items-center text-[19px] font-bold leading-none tabular-nums">{children}</div>
      <div className="text-center text-[11px] font-medium uppercase leading-tight tracking-wide text-ink-soft">{label}</div>
    </div>
  );
}

export function GameOverOverlay({ result, level, onPlay, onMenu, onBoard }: GameOverProps) {
  const biggest = LEVELS[result.maxLevel];
  return (
    <Shell label={t("over")}>
      <div className="anim-pop flex w-full flex-col items-center gap-2.5">
        <h2 className="text-[30px] font-bold leading-none">{t("over")}</h2>
        <p className="text-[14px] text-ink-soft">{t("overflowed")}</p>

        <div className="relative mt-1 flex flex-col items-center">
          {result.isBest && (
            <span className="anim-float mb-1 rounded-full bg-butter px-3 py-1 text-[13px] font-bold uppercase tracking-wide text-[#7a4a00] shadow-[0_3px_0_#e6b020]">
              {t("newBest")}
            </span>
          )}
          <span className="text-[12px] font-semibold uppercase tracking-[0.14em] text-ink-soft">{t("score")}</span>
          <span className="text-[46px] font-bold leading-none tabular-nums text-petal-deep">
            {formatScore(result.score)}
          </span>
        </div>

        <div className="flex w-full max-w-[290px] gap-2">
          <Stat label={t("biggest")}>
            <FloofyIcon level={result.maxLevel} size={36} />
            <span className="sr-only">{biggest.value}</span>
          </Stat>
          <Stat label={t("bestCombo")}>×{Math.max(1, result.bestCombo)}</Stat>
          <Stat label={t("level")}>{level}</Stat>
        </div>

        {result.rank !== null && (
          <button
            type="button"
            onClick={onBoard}
            className="flex cursor-pointer items-center gap-1.5 rounded-full px-2 py-1 text-[14px] font-semibold text-ink underline decoration-blush-deep decoration-2 underline-offset-4"
          >
            <IconTrophy />
            {t("rank", { n: result.rank })}
          </button>
        )}

        <div className="mt-1 flex w-full max-w-[230px] flex-col gap-3">
          <button type="button" className="btn btn-primary h-[54px] text-[20px]" onClick={onPlay}>
            <IconRestart />
            {t("again")}
          </button>
          <button type="button" className="btn btn-soft h-[42px] text-[15px]" onClick={onMenu}>
            <IconHome />
            {t("menu")}
          </button>
        </div>
      </div>
    </Shell>
  );
}
