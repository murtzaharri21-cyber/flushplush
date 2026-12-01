import { useEffect, useId, useMemo, useState, type ComponentType, type CSSProperties } from "react";
import { sfx } from "../game/audio";
import { buzz } from "../game/native";
import type { BoosterKind, Boosters, Gift, GiftTier } from "../game/storage";
import { t } from "../i18n";
import { cn } from "../utils/cn";
import { FloofyIcon } from "./FloofyIcon";
import { familyName } from "./Overlays";
import { PopIcon, RainbowIcon, ShakeIcon } from "./Fun";
import type { Collection } from "../game/config";

/** Look of each gift rarity. */
export const GIFT_TIERS = [
  { body: ["#ffc4dd", "#ff6fa8", "#d6457f"], ribbon: "#ffffff", edge: "#f3a9c8", glow: "rgba(255,120,180,0.6)" },
  { body: ["#b5e4ff", "#45a8f5", "#2474c9"], ribbon: "#ffd84a", edge: "#d9a300", glow: "rgba(90,180,255,0.65)" },
  { body: ["#dcc6ff", "#9165f2", "#6538c9"], ribbon: "#ff8cc0", edge: "#d6508a", glow: "rgba(175,120,255,0.65)" },
  { body: ["#fff3a8", "#ffc61f", "#e48a00"], ribbon: "#ff4f6d", edge: "#c22a48", glow: "rgba(255,205,60,0.8)" },
] as const;

const KINDS: BoosterKind[] = ["pop", "rainbow", "shake"];
const ICON: Record<BoosterKind, ComponentType> = { pop: PopIcon, rainbow: RainbowIcon, shake: ShakeIcon };
const CARD: Record<BoosterKind, string> = {
  pop: "linear-gradient(180deg,#ff8dbc,#ec3f79)",
  rainbow: "linear-gradient(180deg,#c3a2ff,#7d55e8)",
  shake: "linear-gradient(180deg,#7fdcff,#2f9be8)",
};

/** Rolls the contents of a new gift box. */
export function rollGift(tier: GiftTier, why: Gift["why"], n?: number, fam?: string): Gift {
  const items: Partial<Boosters> = {};
  const add = (k: BoosterKind, v: number) => (items[k] = (items[k] ?? 0) + v);
  const any = () => KINDS[Math.floor(Math.random() * KINDS.length)];
  if (tier === 0) {
    add(any(), 1);
    add(any(), 1);
  } else if (tier === 1) {
    add(any(), 2);
    add(any(), 1);
    add(any(), 1);
  } else {
    const each = tier === 2 ? 2 : 4;
    KINDS.forEach((k) => add(k, each));
  }
  return { id: Date.now() + Math.floor(Math.random() * 1000), tier, why, n, fam, items };
}

/** Tier of the gift earned for reaching a level (-1 = no gift). */
export const levelGiftTier = (lvl: number): GiftTier | -1 =>
  lvl % 200 === 0 ? 3 : lvl % 50 === 0 ? 2 : lvl % 10 === 0 ? 1 : -1;

/* ---------- the box itself ---------- */

export function GiftBox({ tier, className }: { tier: GiftTier; className?: string }) {
  const id = useId().replace(/:/g, "");
  const c = GIFT_TIERS[tier];
  return (
    <svg viewBox="0 0 200 210" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`b${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.body[0]} />
          <stop offset="0.55" stopColor={c.body[1]} />
          <stop offset="1" stopColor={c.body[2]} />
        </linearGradient>
        <linearGradient id={`l${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={c.body[0]} />
          <stop offset="1" stopColor={c.body[1]} />
        </linearGradient>
        <pattern id={`d${id}`} width="22" height="22" patternUnits="userSpaceOnUse">
          <circle cx="6" cy="6" r="3.2" fill="#fff" opacity="0.3" />
          <circle cx="17" cy="17" r="2.2" fill="#fff" opacity="0.22" />
        </pattern>
      </defs>
      <ellipse cx="100" cy="198" rx="72" ry="9" fill="rgba(0,0,0,0.2)" />
      <g className="gift-body">
        <rect x="34" y="96" width="132" height="98" rx="16" fill={`url(#b${id})`} />
        <rect x="34" y="96" width="132" height="98" rx="16" fill={`url(#d${id})`} />
        <rect x="88" y="96" width="24" height="98" fill={c.ribbon} />
        <rect x="88" y="96" width="3" height="98" fill={c.edge} opacity="0.7" />
        <rect x="109" y="96" width="3" height="98" fill={c.edge} opacity="0.7" />
        <rect x="34" y="96" width="132" height="10" fill="rgba(0,0,0,0.13)" />
        <rect x="44" y="114" width="10" height="62" rx="5" fill="#fff" opacity="0.38" />
      </g>
      <g className="gift-lid">
        <rect x="24" y="72" width="152" height="34" rx="12" fill={`url(#l${id})`} />
        <rect x="24" y="72" width="152" height="34" rx="12" fill={`url(#d${id})`} />
        <rect x="86" y="72" width="28" height="34" fill={c.ribbon} />
        <rect x="32" y="76" width="58" height="7" rx="3.5" fill="#fff" opacity="0.5" />
        <path d="M96 74 L78 100 L88 102 L99 80 Z" fill={c.ribbon} stroke={c.edge} strokeWidth="2" strokeLinejoin="round" />
        <path d="M104 74 L122 100 L112 102 L101 80 Z" fill={c.ribbon} stroke={c.edge} strokeWidth="2" strokeLinejoin="round" />
        <path d="M100 72 C 70 38, 40 50, 60 70 C 70 81, 92 77, 100 72 Z" fill={c.ribbon} stroke={c.edge} strokeWidth="2.5" />
        <path d="M100 72 C 130 38, 160 50, 140 70 C 130 81, 108 77, 100 72 Z" fill={c.ribbon} stroke={c.edge} strokeWidth="2.5" />
        <path d="M70 58 C 78 54, 88 60, 94 68" fill="none" stroke={c.edge} strokeWidth="2" opacity="0.6" />
        <path d="M130 58 C 122 54, 112 60, 106 68" fill="none" stroke={c.edge} strokeWidth="2" opacity="0.6" />
        <ellipse cx="100" cy="73" rx="11" ry="9" fill={c.ribbon} stroke={c.edge} strokeWidth="2.5" />
      </g>
      {tier === 3 && (
        <g className="gift-sparkles" fill="#fffbe0">
          <path d="M28 40 l4 10 l10 4 l-10 4 l-4 10 l-4 -10 l-10 -4 l10 -4z" />
          <path d="M172 30 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" />
          <path d="M178 120 l3 7 l7 3 l-7 3 l-3 7 l-3 -7 l-7 -3 l7 -3z" />
        </g>
      )}
    </svg>
  );
}

/* ---------- floating "you have gifts" button on the jar ---------- */

export function GiftFab({ gifts, onOpen }: { gifts: Gift[]; onOpen: () => void }) {
  if (gifts.length === 0) return null;
  const best = Math.max(...gifts.map((g) => g.tier)) as GiftTier;
  return (
    <button type="button" className="gift-fab" onClick={onOpen} aria-label={`${t("gifts")} (${gifts.length})`}>
      <GiftBox tier={best} className="h-full w-full" />
      <span className="gift-fab-badge">{gifts.length}</span>
    </button>
  );
}

/* ---------- the big opening moment ---------- */

interface OpenProps {
  gift: Gift;
  remaining: number;
  peekLevel: number;
  onCollect: (g: Gift) => void;
}

export function GiftOpen({ gift, remaining, peekLevel, onCollect }: OpenProps) {
  const [state, setState] = useState<"closed" | "opening" | "open">("closed");
  const tier = GIFT_TIERS[gift.tier];

  useEffect(() => {
    setState("closed");
  }, [gift.id]);

  const open = () => {
    if (state !== "closed") return;
    setState("opening");
    sfx.giftShake();
    buzz("pop");
    window.setTimeout(() => {
      setState("open");
      sfx.giftOpen(gift.tier);
      buzz(gift.tier >= 2 ? "level" : "big");
    }, 750);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Enter" && e.key !== " " && e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      if (state === "closed") open();
      else if (state === "open") onCollect(gift);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  });

  const items = (Object.entries(gift.items) as [BoosterKind, number][]).filter(([, v]) => v > 0);
  const reason =
    gift.why === "level"
      ? t("levelN", { n: gift.n ?? 1 })
      : gift.why === "streak"
        ? `${t("streak")} · ${t("day", { n: gift.n ?? 1 })}`
        : `${t("familyNew")} ${gift.fam ? familyName(gift.fam as Collection) : ""}`;

  const confetti = useMemo(() => {
    const cols = ["#ff5c9d", "#ffd84a", "#5bc0ff", "#7ed957", "#b47bff", "#ff8a4c", "#ffffff"];
    return Array.from({ length: 28 + gift.tier * 10 }, (_, i) => ({
      "--x": `${Math.random() * 100}%`,
      "--dx": `${(Math.random() - 0.5) * 40}vw`,
      "--r": `${(Math.random() - 0.5) * 1440}deg`,
      "--d": `${2.2 + Math.random() * 1.8}s`,
      "--delay": `${Math.random() * 0.5}s`,
      "--w": `${6 + Math.random() * 6}px`,
      "--h": `${8 + Math.random() * 8}px`,
      "--c": cols[i % cols.length],
    })) as CSSProperties[];
  }, [gift.id, gift.tier]);

  return (
    <div className="gift-overlay" role="dialog" aria-modal="true" aria-label={reason} style={{ "--glow": tier.glow } as CSSProperties}>
      {state === "open" && <div className="gift-rays" aria-hidden="true" />}
      {state === "open" && (
        <div className="gift-confetti" aria-hidden="true">
          {confetti.map((s, i) => (
            <span key={i} style={s} />
          ))}
        </div>
      )}
      <div className="gift-stars" aria-hidden="true">
        {"★".repeat(gift.tier + 1)}
      </div>
      <p className="gift-reason">{reason}</p>
      <button
        type="button"
        className={cn("gift-btn", state === "closed" && "gift-idle", state === "opening" && "gift-shake", state === "open" && "gift-opened")}
        onClick={open}
        aria-label={t("tapOpen")}
      >
        {state === "open" && (
          <span className="gift-peek">
            <FloofyIcon level={peekLevel} size={120} mood="love" number={false} />
          </span>
        )}
        <GiftBox tier={gift.tier} />
      </button>
      {state !== "open" ? (
        <p className="gift-hint">{t("tapOpen")}</p>
      ) : (
        <>
          <div className="gift-items">
            {items.map(([k, v], i) => {
              const Icon = ICON[k];
              return (
              <div key={k} className="gift-item" style={{ background: CARD[k], animationDelay: `${0.4 + i * 0.16}s` }}>
                <span className="gift-item-icon" aria-hidden="true">
                  <Icon />
                </span>
                <span className="text-[22px] font-bold leading-tight">+{v}</span>
                <span className="text-[12px] font-semibold leading-tight">{t(k)}</span>
              </div>
              );
            })}
          </div>
          <button type="button" className="btn btn-gift gift-claim" onClick={() => onCollect(gift)} autoFocus>
            {t("claim")}
            {remaining > 1 && <span className="text-[15px] opacity-80">· +{remaining - 1}</span>}
          </button>
        </>
      )}
    </div>
  );
}
