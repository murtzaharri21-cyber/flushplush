import { Component, useEffect, useMemo, useState, type ErrorInfo, type ReactNode } from "react";
import { LANGS, t } from "../i18n";
import { logError, recentErrors, saveFeedback } from "../game/errors";
import type { BoosterKind, Boosters } from "../game/storage";
import { FloofyIcon } from "./FloofyIcon";
import { cn } from "../utils/cn";

/** Replace with your real support address before publishing. */
export const SUPPORT_EMAIL = "support@fluffplush.app";

/* ---------- switch ---------- */

export function Toggle({ label, on, onChange, icon }: { label: string; on: boolean; onChange: (v: boolean) => void; icon: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="flex w-full cursor-pointer items-center gap-3 rounded-2xl bg-white/80 px-3 py-2.5 text-start shadow-[inset_0_0_0_2px_var(--color-blush)]"
    >
      <span className="text-[20px]" aria-hidden="true">
        {icon}
      </span>
      <span className="flex-1 text-[15px] font-semibold">{label}</span>
      <span className={cn("switch", on && "switch-on")} aria-hidden="true">
        <span className="switch-knob" />
      </span>
    </button>
  );
}

/* ---------- settings ---------- */

export interface SettingsState {
  lang: string;
  sound: boolean;
  music: boolean;
  haptics: boolean;
  dark: boolean;
  reduceMotion: boolean;
  reminder: boolean;
  reminderTime: string;
}

interface SettingsProps {
  s: SettingsState;
  onLang: (code: string) => void;
  onToggle: (key: "sound" | "music" | "haptics" | "dark" | "reduceMotion" | "reminder", v: boolean) => void;
  onTime: (v: string) => void;
  onHelp: () => void;
  onPrivacy: () => void;
  onFeedback: () => void;
  onDelete: () => void;
}

export function SettingsPanel({ s, onLang, onToggle, onTime, onHelp, onPrivacy, onFeedback, onDelete }: SettingsProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <label className="flex flex-col gap-1">
        <span className="text-[13px] font-semibold text-ink-soft">🌐 {t("language")}</span>
        <select
          className="h-11 w-full cursor-pointer rounded-2xl border-0 bg-white/90 px-3 text-[15px] font-semibold text-ink shadow-[inset_0_0_0_2px_var(--color-blush)]"
          value={s.lang}
          onChange={(e) => onLang(e.target.value)}
        >
          {LANGS.map((l) => (
            <option key={l.code} value={l.code} dir={l.rtl ? "rtl" : "ltr"}>
              {l.name}
            </option>
          ))}
        </select>
      </label>
      <Toggle icon="🔊" label={t("sound")} on={s.sound} onChange={(v) => onToggle("sound", v)} />
      <Toggle icon="🎵" label={t("music")} on={s.music} onChange={(v) => onToggle("music", v)} />
      <Toggle icon="📳" label={t("haptics")} on={s.haptics} onChange={(v) => onToggle("haptics", v)} />
      <Toggle icon="🌙" label={t("dark")} on={s.dark} onChange={(v) => onToggle("dark", v)} />
      <Toggle icon="🐢" label={t("motion")} on={s.reduceMotion} onChange={(v) => onToggle("reduceMotion", v)} />
      <Toggle icon="⏰" label={t("reminder")} on={s.reminder} onChange={(v) => onToggle("reminder", v)} />
      {s.reminder && (
        <label className="flex items-center justify-between gap-3 rounded-2xl bg-white/80 px-3 py-2 shadow-[inset_0_0_0_2px_var(--color-blush)]">
          <span className="text-[14px] font-semibold">{t("time")}</span>
          <input
            type="time"
            value={s.reminderTime}
            onChange={(e) => e.target.value && onTime(e.target.value)}
            className="h-9 rounded-xl bg-white px-2 text-[15px] font-semibold text-ink shadow-[inset_0_0_0_2px_var(--color-blush)]"
          />
        </label>
      )}
      <div className="mt-1 grid grid-cols-2 gap-2">
        <button type="button" className="btn btn-soft h-11 text-[14px]" onClick={onHelp}>
          ❓ {t("help")}
        </button>
        <button type="button" className="btn btn-soft h-11 text-[14px]" onClick={onPrivacy}>
          🔒 {t("privacy")}
        </button>
        <button type="button" className="btn btn-soft h-11 text-[14px]" onClick={onFeedback}>
          🚩 {t("feedback")}
        </button>
        <button type="button" className="btn btn-soft h-11 text-[14px] !text-[#d0315f]" onClick={onDelete}>
          🗑️ {t("deleteData")}
        </button>
      </div>
      <p className="mt-1 text-center text-[11.5px] text-ink-soft">Fluff Plush 1.0 · 3+ · {t("grownUps")}: {SUPPORT_EMAIL}</p>
    </div>
  );
}

/* ---------- parental gate ---------- */

export function ParentalGate({ onPass }: { onPass: () => void }) {
  const make = () => {
    const a = 3 + Math.floor(Math.random() * 7);
    const b = 3 + Math.floor(Math.random() * 7);
    const right = a * b;
    const set = new Set<number>([right]);
    while (set.size < 4) {
      const d = right + (Math.floor(Math.random() * 9) - 4) * (1 + Math.floor(Math.random() * 3));
      if (d > 0 && d !== right) set.add(d);
    }
    return { a, b, right, options: [...set].sort(() => Math.random() - 0.5) };
  };
  const [q, setQ] = useState(make);
  const [wrong, setWrong] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <span className="text-[34px]" aria-hidden="true">
        👨‍👩‍👧
      </span>
      <p className="text-[16px] font-semibold">{t("gateQ", { a: q.a, b: q.b })}</p>
      <div className="grid w-full max-w-[280px] grid-cols-2 gap-2.5">
        {q.options.map((o) => (
          <button
            key={o}
            type="button"
            className="btn btn-soft h-14 text-[22px] tabular-nums"
            onClick={() => {
              if (o === q.right) onPass();
              else {
                setWrong(true);
                setQ(make());
              }
            }}
          >
            {o}
          </button>
        ))}
      </div>
      <p className={cn("h-5 text-[14px] font-semibold text-[#d0315f]", !wrong && "invisible")} aria-live="polite">
        {t("gateWrong")}
      </p>
    </div>
  );
}

/* ---------- privacy ---------- */

export function PrivacyPanel({ onDelete }: { onDelete: () => void }) {
  const items = [t("p1"), t("p2"), t("p3"), t("p4"), t("p5")];
  const icons = ["🙈", "📱", "💬", "📺", "🗑️"];
  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-2xl bg-[#e9f9ef] px-3 py-2 text-[14.5px] font-semibold text-[#1f6b3d]">🧸 {t("p0")}</p>
      <ul className="flex flex-col gap-2">
        {items.map((s, i) => (
          <li key={i} className="flex gap-2.5 text-[14px] leading-snug">
            <span aria-hidden="true">{icons[i]}</span>
            <span>{s}</span>
          </li>
        ))}
      </ul>
      <button type="button" className="btn btn-soft h-11 text-[14px] !text-[#d0315f]" onClick={onDelete}>
        🗑️ {t("deleteData")}
      </button>
    </div>
  );
}

export function DeleteConfirm({ onYes, onNo }: { onYes: () => void; onNo: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <FloofyIcon level={6} size={70} mood="worried" number={false} />
      <p className="text-[15px] leading-snug">{t("deleteConfirm")}</p>
      <button type="button" className="btn h-12 w-full max-w-[280px] bg-[#e5395f] text-[16px] text-[#fff]" onClick={onYes}>
        {t("deleteYes")}
      </button>
      <button type="button" className="btn btn-soft h-11 w-full max-w-[280px] text-[15px]" onClick={onNo}>
        {t("cancel")}
      </button>
    </div>
  );
}

/* ---------- feedback / report ---------- */

export interface ReportContext {
  level: number;
  score: number;
  family: string;
  lang: string;
}

export function FeedbackPanel({ ctx, onDone }: { ctx: ReportContext; onDone: () => void }) {
  const cats = [
    { id: "bug", label: t("fbBug"), icon: "🐞" },
    { id: "level", label: t("fbLevel"), icon: "🚩" },
    { id: "idea", label: t("fbIdea"), icon: "💡" },
    { id: "other", label: t("fbOther"), icon: "💬" },
  ];
  const [cat, setCat] = useState("bug");
  const [msg, setMsg] = useState("");
  const [sent, setSent] = useState(false);

  const send = () => {
    const report = {
      at: new Date().toISOString(),
      category: cat,
      message: msg.slice(0, 1000),
      ...ctx,
      screen: `${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio || 1}`,
      device: navigator.userAgent.slice(0, 160),
      errors: recentErrors().slice(-3),
    };
    saveFeedback(report);
    setSent(true);
    try {
      const body = encodeURIComponent(JSON.stringify(report, null, 2));
      window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Fluff Plush – ${cat}`)}&body=${body}`;
    } catch {
      /* no mail app – the report is still saved on the device */
    }
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <FloofyIcon level={2} size={70} mood="love" number={false} />
        <p className="text-[16px] font-semibold">{t("fbThanks")}</p>
        <button type="button" className="btn btn-primary h-12 w-full max-w-[260px] text-[16px]" onClick={onDone}>
          {t("close")}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <p className="text-[14px] font-semibold">{t("fbWhat")}</p>
      <div className="grid grid-cols-2 gap-2" role="radiogroup">
        {cats.map((c) => (
          <button
            key={c.id}
            type="button"
            role="radio"
            aria-checked={cat === c.id}
            onClick={() => setCat(c.id)}
            className={cn(
              "flex cursor-pointer items-center gap-2 rounded-2xl px-3 py-2.5 text-start text-[14px] font-semibold",
              cat === c.id ? "bg-petal text-[#fff]" : "bg-white/85 shadow-[inset_0_0_0_2px_var(--color-blush)]",
            )}
          >
            <span aria-hidden="true">{c.icon}</span>
            {c.label}
          </button>
        ))}
      </div>
      <textarea
        value={msg}
        onChange={(e) => setMsg(e.target.value)}
        maxLength={1000}
        rows={3}
        placeholder={t("fbMsg")}
        className="w-full resize-none rounded-2xl bg-white/90 p-3 text-[15px] text-ink shadow-[inset_0_0_0_2px_var(--color-blush)] placeholder:text-ink-soft"
      />
      <p className="text-[12px] text-ink-soft">
        {t("level")} {ctx.level} · {t("score")} {ctx.score} · {ctx.family}
      </p>
      <button type="button" className="btn btn-primary h-12 text-[17px]" onClick={send}>
        {t("fbSend")}
      </button>
    </div>
  );
}

/* ---------- ad (demo screen when no native ad SDK is present) ---------- */

export function AdScreen({ onDone }: { onDone: () => void }) {
  const [n, setN] = useState(5);
  useEffect(() => {
    if (n <= 0) {
      onDone();
      return;
    }
    const id = window.setTimeout(() => setN((v) => v - 1), 1000);
    return () => window.clearTimeout(id);
  }, [n, onDone]);
  return (
    <div className="fixed inset-0 z-[70] flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-[#ffe9a8] to-[#ffb3cf] p-6 text-center text-[#5b3448]">
      <span className="absolute start-4 top-4 rounded-md bg-black/55 px-2 py-0.5 text-[12px] font-bold text-[#fff]">{t("ad")}</span>
      <div className="anim-float">
        <FloofyIcon level={11} size={150} mood="love" />
      </div>
      <p className="text-[26px] font-bold">Fluff Plush</p>
      <p className="text-[16px] font-semibold" aria-live="polite">
        {t("adCount", { n })}
      </p>
      <div className="h-2.5 w-64 overflow-hidden rounded-full bg-white/70">
        <div className="h-full bg-[#ff5c9d] transition-[width] duration-1000 ease-linear" style={{ width: `${((5 - n) / 5) * 100}%` }} />
      </div>
    </div>
  );
}

/* ---------- 7-day gift streak ---------- */

export const STREAK_REWARDS: Partial<Boosters>[] = [
  { pop: 1 },
  { rainbow: 1 },
  { shake: 1 },
  { pop: 2 },
  { rainbow: 2 },
  { shake: 2 },
  { pop: 2, rainbow: 2, shake: 2 },
];

const ICON: Record<BoosterKind, string> = { pop: "💥", rainbow: "🌈", shake: "🌀" };

export function StreakPanel({ today, onClaim }: { today: number; onClaim: () => void }) {
  const days = useMemo(() => STREAK_REWARDS.map((r, i) => ({ day: i + 1, r })), []);
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="grid w-full grid-cols-4 gap-2">
        {days.map(({ day, r }) => {
          const done = day < today;
          const now = day === today;
          return (
            <div
              key={day}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-2xl px-1 py-2 text-center",
                day === 7 && "col-span-2",
                now
                  ? "bg-[#fff1b8] shadow-[inset_0_0_0_3px_#ffc22e] dark-keep"
                  : done
                    ? "bg-white/60 opacity-60 shadow-[inset_0_0_0_2px_var(--color-blush)]"
                    : "bg-white/85 shadow-[inset_0_0_0_2px_var(--color-blush)]",
              )}
            >
              <span className="text-[12px] font-bold">{t("day", { n: day })}</span>
              <span className="text-[18px] leading-tight" aria-hidden="true">
                {done ? "✅" : (Object.keys(r) as BoosterKind[]).map((k) => ICON[k]).join("")}
              </span>
              <span className="text-[11px] font-semibold">
                {(Object.entries(r) as [BoosterKind, number][]).map(([, v]) => `+${v}`).join(" ")}
              </span>
            </div>
          );
        })}
      </div>
      <button type="button" className="btn btn-gift h-12 w-full max-w-[260px] text-[17px]" onClick={onClaim}>
        🎁 {t("claim")}
      </button>
    </div>
  );
}

/* ---------- crash safety ---------- */

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    logError(`${error.message} ${info.componentStack?.slice(0, 200) ?? ""}`);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[#fff6ee] p-6 text-center text-[#5b3448]">
        <span className="text-[60px]" aria-hidden="true">
          🧸
        </span>
        <p className="text-[20px] font-bold">{t("oops")}</p>
        <button type="button" className="btn btn-primary h-12 px-6 text-[17px]" onClick={() => window.location.reload()}>
          {t("tryAgain")}
        </button>
      </div>
    );
  }
}
