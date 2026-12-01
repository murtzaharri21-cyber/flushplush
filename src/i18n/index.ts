import { EN, type Key, type Table } from "./en";
import { L1 } from "./l1";
import { L2 } from "./l2";
import { L3 } from "./l3";
import { L4 } from "./l4";
import { L5 } from "./l5";

export type { Key };

export interface LangInfo {
  code: string;
  name: string;
  rtl?: boolean;
}

/** The 25 supported languages, in the order they are offered. */
export const LANGS: LangInfo[] = [
  { code: "en", name: "English" },
  { code: "zh", name: "中文（普通话）" },
  { code: "hi", name: "हिन्दी" },
  { code: "es", name: "Español" },
  { code: "ar", name: "العربية", rtl: true },
  { code: "fr", name: "Français" },
  { code: "bn", name: "বাংলা" },
  { code: "pt", name: "Português" },
  { code: "id", name: "Bahasa Indonesia" },
  { code: "ur", name: "اردو", rtl: true },
  { code: "ru", name: "Русский" },
  { code: "de", name: "Deutsch" },
  { code: "ja", name: "日本語" },
  { code: "pcm", name: "Naijá (Pidgin)" },
  { code: "arz", name: "مصري", rtl: true },
  { code: "mr", name: "मराठी" },
  { code: "vi", name: "Tiếng Việt" },
  { code: "te", name: "తెలుగు" },
  { code: "sw", name: "Kiswahili" },
  { code: "ha", name: "Hausa" },
  { code: "tr", name: "Türkçe" },
  { code: "pnb", name: "پنجابی", rtl: true },
  { code: "tl", name: "Tagalog" },
  { code: "ta", name: "தமிழ்" },
  { code: "yue", name: "粵語（廣東話）" },
];

const TABLE: Record<string, Table> = { en: EN, ...L1, ...L2, ...L3, ...L4 };
for (const [code, extra] of Object.entries(L5)) TABLE[code] = { ...TABLE[code], ...extra };

let current = "en";
const listeners = new Set<() => void>();

export const getLang = () => current;
export const isRtl = (code = current) => !!LANGS.find((l) => l.code === code)?.rtl;

export function setLang(code: string) {
  current = TABLE[code] ? code : "en";
  try {
    document.documentElement.lang = current;
    document.documentElement.dir = isRtl() ? "rtl" : "ltr";
  } catch {
    /* not in a browser */
  }
  listeners.forEach((l) => l());
}

export function onLangChange(cb: () => void) {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

/** Translate a key, filling in {placeholders}. Falls back to English. */
export function t(key: Key, vars?: Record<string, string | number>): string {
  let s = TABLE[current]?.[key] ?? EN[key] ?? key;
  if (vars) for (const k in vars) s = s.split(`{${k}}`).join(String(vars[k]));
  return s;
}

/** Best match for the device language. */
export function detectLang(): string {
  const prefs = (typeof navigator !== "undefined" && (navigator.languages?.length ? navigator.languages : [navigator.language])) || [];
  for (const raw of prefs) {
    const p = (raw || "").toLowerCase();
    if (p.startsWith("zh-hk") || p.startsWith("zh-mo") || p.startsWith("yue")) return "yue";
    if (p.startsWith("ar-eg")) return "arz";
    if (p.startsWith("pa-pk") || p.startsWith("pnb") || p.startsWith("pa-arab")) return "pnb";
    if (p.startsWith("fil") || p.startsWith("tl")) return "tl";
    if (p.startsWith("en-ng") || p.startsWith("pcm")) return "pcm";
    const base = p.split("-")[0];
    if (TABLE[base]) return base;
  }
  return "en";
}

/** Keys that are missing in a language (used by the self-check). */
export function missingKeys(code: string): string[] {
  const tb = TABLE[code] ?? {};
  return (Object.keys(EN) as Key[]).filter((k) => !tb[k]);
}
