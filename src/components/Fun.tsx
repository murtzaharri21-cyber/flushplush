import type { ComponentType } from "react";
import type { BoosterKind, Boosters } from "../game/storage";
import { STICKERS } from "../game/stickers";
import { t, type Key } from "../i18n";
import { cn } from "../utils/cn";

/* ---------- power-up icons ---------- */

export const PopIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
    <path
      d="M12 1.8l1.9 4.4 4.6-1.6-1.6 4.6 4.4 1.9-4.4 1.9 1.6 4.6-4.6-1.6L12 22.2l-1.9-4.4-4.6 1.6 1.6-4.6L2.7 12l4.4-1.9-1.6-4.6 4.6 1.6z"
      fill="#fff"
    />
    <circle cx="12" cy="12" r="3.2" fill="#ff4f8b" />
  </svg>
);

export const RainbowIcon = () => (
  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" strokeLinecap="round" aria-hidden="true">
    <path d="M3 17a9 9 0 0 1 18 0" stroke="#ff5c7a" strokeWidth="2.6" />
    <path d="M6 17a6 6 0 0 1 12 0" stroke="#ffd84a" strokeWidth="2.6" />
    <path d="M9 17a3 3 0 0 1 6 0" stroke="#5bc0ff" strokeWidth="2.6" />
  </svg>
);

export const ShakeIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="7.5" y="3.5" width="9" height="2.5" rx="1" />
    <path d="M8 6.5c-1 1-1.5 2-1.5 3.5v8a2.5 2.5 0 0 0 2.5 2.5h6a2.5 2.5 0 0 0 2.5-2.5v-8c0-1.5-.5-2.5-1.5-3.5" />
    <path d="M2.5 9.5l1.5 1.5-1.5 1.5M21.5 9.5L20 11l1.5 1.5" />
    <circle cx="10.5" cy="15" r="1.4" fill="#fff" stroke="none" />
    <circle cx="13.8" cy="12.5" r="1.4" fill="#fff" stroke="none" />
  </svg>
);

const BOOSTERS: { kind: BoosterKind; label: Key; icon: ComponentType; bg: string }[] = [
  { kind: "pop", label: "pop", icon: PopIcon, bg: "linear-gradient(180deg,#ff7ab0,#ec3f79)" },
  { kind: "rainbow", label: "rainbow", icon: RainbowIcon, bg: "linear-gradient(180deg,#b98bff,#7d55e8)" },
  { kind: "shake", label: "shake", icon: ShakeIcon, bg: "linear-gradient(180deg,#5cd2ff,#2f9be8)" },
];

interface BoosterBarProps {
  counts: Boosters;
  armedPop: boolean;
  enabled: boolean;
  onUse: (kind: BoosterKind) => void;
}

export function BoosterBar({ counts, armedPop, enabled, onUse }: BoosterBarProps) {
  return (
    <div className="booster-bar flex items-start justify-center gap-4" role="group" aria-label={t("powerups")}>
      {BOOSTERS.map((b, i) => {
        const n = counts[b.kind];
        const armed = b.kind === "pop" && armedPop;
        return (
          <div key={b.kind} className="flex flex-col items-center gap-0.5">
            <button
              type="button"
              className={cn("booster", armed && "booster-armed", (!enabled || n <= 0) && !armed && "booster-off")}
              style={{ background: b.bg }}
              onClick={() => onUse(b.kind)}
              aria-label={`${t(b.label)} (${n}) · ${i + 1}`}
              aria-pressed={b.kind === "pop" ? armed : undefined}
              title={`${t(b.label)} (${i + 1})`}
            >
              <b.icon />
              <span className={cn("booster-badge", n <= 0 && "booster-badge-empty")}>{n}</span>
            </button>
            <span className="text-[11px] font-semibold leading-none text-ink-soft">{armed ? t("cancel") : t(b.label)}</span>
          </div>
        );
      })}
    </div>
  );
}

/* ---------- toasts ---------- */

export interface Toast {
  id: number;
  emoji: string;
  title: string;
  text: string;
}

export function Toasts({ items }: { items: Toast[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-3 z-[60] flex flex-col items-center gap-2 px-3" aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          className="anim-toast flex items-center gap-2.5 rounded-full border-2 border-blush bg-white/95 py-1.5 pl-2 pr-4 shadow-[0_8px_24px_-8px_rgba(214,63,116,0.45)]"
        >
          <span className="grid h-9 w-9 place-items-center rounded-full bg-[#fff1b8] text-[20px]">{t.emoji}</span>
          <span className="leading-tight">
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-petal-deep">{t.title}</span>
            <span className="block text-[15px] font-bold">{t.text}</span>
          </span>
        </div>
      ))}
    </div>
  );
}

/* ---------- sticker book ---------- */

export function StickerBook({ unlocked, compact = false }: { unlocked: string[]; compact?: boolean }) {
  const have = new Set(unlocked);
  return (
    <div>
      <p className="mb-2 text-[13px] text-ink-soft">
        {t("collected", { n: STICKERS.filter((s) => have.has(s.id)).length, total: STICKERS.length })}
      </p>
      <ul className={cn("grid gap-2", compact ? "grid-cols-4" : "grid-cols-3 min-[400px]:grid-cols-4")}>
        {STICKERS.map((s) => {
          const on = have.has(s.id);
          return (
            <li
              key={s.id}
              title={`${s.name}: ${s.desc()}`}
              className={cn(
                "flex flex-col items-center rounded-2xl px-1 py-1.5 text-center",
                on ? "bg-[#fff6d6] shadow-[inset_0_0_0_2px_#ffd65c]" : "bg-white/70 shadow-[inset_0_0_0_2px_var(--color-blush)]",
              )}
            >
              <span className={cn("text-[26px] leading-none", !on && "opacity-30 grayscale")} aria-hidden="true">
                {on ? s.emoji : "🔒"}
              </span>
              {!compact && (
                <>
                  <span className="mt-1 text-[12px] font-bold leading-tight">{s.name}</span>
                  <span className="text-[10.5px] leading-tight text-ink-soft">{s.desc()}</span>
                </>
              )}
              <span className="sr-only">{on ? s.name : `🔒 ${s.name}: ${s.desc()}`}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
