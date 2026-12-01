import { GOAL_LEVEL, LEVELS, formatScore } from "../game/config";
import type { Mood } from "../game/sprites";
import type { BoardEntry } from "../game/storage";
import { cn } from "../utils/cn";
import { t, type Key } from "../i18n";
import { FloofyIcon } from "./FloofyIcon";

/* ---------- how to play ---------- */

const STEPS: { level: number; mood: Mood; title: Key; text: Key }[] = [
  { level: 0, mood: "surprised", title: "s1t", text: "s1" },
  { level: 1, mood: "joy", title: "s2t", text: "s2" },
  { level: 4, mood: "wink", title: "s3t", text: "s3" },
  {
    level: 9,
    mood: "worried",
    title: "s4t",
    text: "s4",
  },
  {
    level: 11,
    mood: "love",
    title: "s5t",
    text: "s5b",
  },
];

export function HowToPlay() {
  return (
    <ol className="flex flex-col gap-3">
      {STEPS.map((s, i) => (
        <li key={s.title} className="flex items-center gap-3">
          <FloofyIcon level={s.level} size={46} mood={s.mood} number={false} />
          <div className="min-w-0">
            <div className="text-[15px] font-semibold leading-tight">
              <span className="text-petal-deep">{i + 1}.</span> {t(s.title)}
            </div>
            <p className="text-[13.5px] leading-snug text-ink-soft">{t(s.text)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

const Key = ({ children }: { children: string }) => (
  <kbd className="inline-flex h-7 min-w-7 items-center justify-center rounded-lg border-2 border-blush-deep bg-white px-1.5 font-display text-[13px] font-semibold shadow-[0_2px_0_var(--color-blush-deep)]">
    {children}
  </kbd>
);

export function Controls() {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 text-[13.5px]">
      <dt className="flex gap-1">
        <Key>←</Key>
        <Key>→</Key>
      </dt>
      <dd className="text-ink-soft">{t("aim")}</dd>
      <dt>
        <Key>Space</Key>
      </dt>
      <dd className="text-ink-soft">{t("drop")}</dd>
      <dt>
        <Key>P</Key>
      </dt>
      <dd className="text-ink-soft">{t("paused")}</dd>
      <dt className="flex gap-1">
        <Key>1</Key>
        <Key>2</Key>
        <Key>3</Key>
      </dt>
      <dd className="text-ink-soft">{t("powerups")}</dd>
    </dl>
  );
}

/* ---------- leaderboard ---------- */

const MEDAL = ["bg-[#ffd65c] text-[#7a5200]", "bg-[#dfe6ee] text-[#4b5a6b]", "bg-[#f4c19a] text-[#7a4418]"];

const dateFmt = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" });

interface LeaderboardProps {
  board: BoardEntry[];
  limit?: number;
  /** `date` of the run to highlight (the one just finished). */
  highlight?: number | null;
}

export function Leaderboard({ board, limit = 10, highlight }: LeaderboardProps) {
  const rows = board.slice(0, limit);
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-4 text-center">
        <FloofyIcon level={2} size={54} mood="sleepy" number={false} />
        <p className="max-w-[220px] text-[14px] leading-snug text-ink-soft">
          {t("noRuns")}
        </p>
      </div>
    );
  }
  return (
    <ol className="flex flex-col gap-1.5">
      {rows.map((e, i) => {
        const mine = highlight != null && e.date === highlight;
        return (
          <li
            key={`${e.date}-${i}`}
            className={cn(
              "flex items-center gap-2.5 rounded-2xl px-2 py-1",
              mine ? "bg-[#fff1b8] shadow-[inset_0_0_0_2px_#ffd65c]" : "bg-white/70",
            )}
          >
            <span
              className={cn(
                "grid h-7 w-7 flex-none place-items-center rounded-full text-[13px] font-bold",
                MEDAL[i] ?? "bg-blush text-ink",
              )}
            >
              {i + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[17px] font-bold leading-none tabular-nums">{formatScore(e.score)}</span>
              <span className="block text-[12px] leading-tight text-ink-soft">
                {dateFmt.format(e.date)}
                {e.combo >= 2 ? ` · ×${e.combo}` : ""}
                {mine && <span className="sr-only"> (this run)</span>}
              </span>
            </span>
            <span className="sr-only">Biggest floofy {LEVELS[e.maxLevel].value}</span>
            <FloofyIcon level={e.maxLevel} size={34} />
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- family ---------- */

export function Family({ seen }: { seen: number }) {
  const last = LEVELS.length - 1;
  const found = Math.min(seen, last) + 1;
  return (
    <div>
      <p className="mb-2 text-[13px] text-ink-soft">
        {t("discovered", { n: found, total: last + 1 })}
      </p>
      <ul className="grid grid-cols-4 gap-x-1 gap-y-2">
        {LEVELS.slice(0, last + 1).map((def, i) => {
          const locked = i > seen;
          return (
            <li key={def.value} className="flex flex-col items-center text-center">
              <FloofyIcon level={i} size={44} locked={locked} number={false} />
              <span className="text-[12.5px] font-semibold leading-tight">{locked ? "???" : def.name}</span>
              <span className="text-[11.5px] leading-tight text-ink-soft tabular-nums">{def.value}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- evolution strip (under the box) ---------- */

export function EvolutionStrip({ reached, active }: { reached: number; active: boolean }) {
  return (
    <ul
      className="flex w-full items-end justify-between rounded-[18px] border-2 border-blush bg-white/80 px-1.5 py-1"
      aria-label={t("next")}
    >
      {LEVELS.slice(0, GOAL_LEVEL + 1).map((def, i) => {
        const on = !active || i <= reached;
        return (
          <li
            key={def.value}
            className={cn(
              "flex min-w-0 flex-1 flex-col items-center transition-opacity duration-300",
              on ? "opacity-100" : "opacity-40",
            )}
          >
            <FloofyIcon level={i} size={22} number={false} />
            <span className="text-[9px] font-semibold leading-none tracking-tight tabular-nums">{def.value}</span>
          </li>
        );
      })}
    </ul>
  );
}
