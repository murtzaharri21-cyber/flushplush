/** Player preferences that live on the device only. */
export interface Settings {
  lang: string;
  dark: boolean;
  reduceMotion: boolean;
  haptics: boolean;
  reminder: boolean;
  reminderTime: string;
}

const KEY = "floofies.settings";

function systemReduceMotion() {
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export function loadSettings(defaultLang: string): Settings {
  const base: Settings = {
    lang: defaultLang,
    // Light theme by default – dark mode is only on when the player turns it on.
    dark: false,
    reduceMotion: systemReduceMotion(),
    haptics: true,
    reminder: false,
    reminderTime: "17:00",
  };
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "null") as (Partial<Settings> & { v?: number }) | null;
    if (!raw || typeof raw !== "object") return base;
    // Older versions copied the phone's dark setting automatically – start those players on light.
    if (raw.v !== 2) raw.dark = false;
    return {
      lang: typeof raw.lang === "string" ? raw.lang : base.lang,
      dark: typeof raw.dark === "boolean" ? raw.dark : base.dark,
      reduceMotion: typeof raw.reduceMotion === "boolean" ? raw.reduceMotion : base.reduceMotion,
      haptics: typeof raw.haptics === "boolean" ? raw.haptics : base.haptics,
      reminder: typeof raw.reminder === "boolean" ? raw.reminder : base.reminder,
      reminderTime: typeof raw.reminderTime === "string" && /^\d{2}:\d{2}$/.test(raw.reminderTime) ? raw.reminderTime : base.reminderTime,
    };
  } catch {
    return base;
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...s, v: 2 }));
  } catch {
    /* storage full / private mode */
  }
}

/** Wipes everything the game ever stored on this device. */
export function deleteAllData() {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith("floofies.")) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    /* ignore */
  }
}
