import { t } from "../i18n";

export interface StickerDef {
  id: string;
  emoji: string;
  name: string;
  desc: () => string;
}

export const STICKERS: StickerDef[] = [
  { id: "first", emoji: "🐣", name: "First Fluff", desc: () => t("sdMerge") },
  { id: "combo3", emoji: "💞", name: "Combo Cutie", desc: () => t("sdCombo", { n: 3 }) },
  { id: "combo6", emoji: "🔥", name: "Chain Champ", desc: () => t("sdCombo", { n: 6 }) },
  { id: "make16", emoji: "💙", name: "Sweet Sixteen", desc: () => t("sdMake", { n: 16 }) },
  { id: "make256", emoji: "🧸", name: "Bear Hug", desc: () => t("sdMake", { n: 256 }) },
  { id: "make2048", emoji: "👑", name: "Royal Fluff", desc: () => t("sdMake", { n: 2048 }) },
  { id: "level5", emoji: "⭐", name: "Rising Star", desc: () => t("sdLevel", { n: 5 }) },
  { id: "level10", emoji: "🌟", name: "Superstar", desc: () => t("sdLevel", { n: 10 }) },
  { id: "level25", emoji: "🎖️", name: "Fluff Legend", desc: () => t("sdLevel", { n: 25 }) },
  { id: "level50", emoji: "💎", name: "Plush Master", desc: () => t("sdLevel", { n: 50 }) },
  { id: "level100", emoji: "🏅", name: "Centurion", desc: () => t("sdLevel", { n: 100 }) },
  { id: "level250", emoji: "🌠", name: "Shooting Star", desc: () => t("sdLevel", { n: 250 }) },
  { id: "level500", emoji: "👑", name: "Fluff Royalty", desc: () => t("sdLevel", { n: 500 }) },
  { id: "families", emoji: "🏡", name: "Big Family", desc: () => t("sdFamilies") },
  { id: "fever", emoji: "🌈", name: "Fever Dream", desc: () => t("sdFever") },
  { id: "golden", emoji: "✨", name: "Golden Touch", desc: () => t("sdGolden") },
  { id: "pop", emoji: "💥", name: "Pop Star", desc: () => t("sdPop") },
  { id: "rainbow", emoji: "🦄", name: "Rainbow Magic", desc: () => t("sdRainbow") },
  { id: "shake", emoji: "🌀", name: "Shake It Up", desc: () => t("sdShake") },
  { id: "score10k", emoji: "🏆", name: "High Scorer", desc: () => t("sdScore", { n: "10,000" }) },
  { id: "merges500", emoji: "💗", name: "Floof Collector", desc: () => t("sdTotal", { n: 500 }) },
  { id: "daily", emoji: "🎁", name: "Gift Getter", desc: () => t("sdGift") },
];
