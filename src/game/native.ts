/**
 * Bridges to native phone features. Inside the Android app (Capacitor) the
 * real plugins are used; in a browser we fall back to web APIs that exist,
 * and quietly do nothing otherwise.
 */
import { Capacitor, SystemBars, SystemBarsStyle, registerPlugin } from "@capacitor/core";
import { App } from "@capacitor/app";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { LocalNotifications } from "@capacitor/local-notifications";

export const isNative = () => Capacitor.isNativePlatform();

/* ---------- haptics ---------- */

export type Buzz = "tap" | "drop" | "merge" | "pop" | "big" | "level" | "over";

const PATTERN: Record<Buzz, number | number[]> = {
  tap: 8,
  drop: 12,
  merge: 18,
  pop: 26,
  big: [22, 40, 30],
  level: [30, 50, 30, 50, 60],
  over: [80, 60, 120],
};

let hapticsOn = true;
let lastBuzz = 0;
export const setHaptics = (on: boolean) => {
  hapticsOn = on;
};

export function buzz(kind: Buzz) {
  if (!hapticsOn) return;
  const now = performance.now();
  if (now - lastBuzz < 45 && (kind === "merge" || kind === "drop" || kind === "tap")) return;
  lastBuzz = now;
  if (isNative()) {
    if (kind === "level" || kind === "over") {
      Haptics.vibrate({ duration: kind === "level" ? 120 : 220 }).catch(() => undefined);
    } else {
      const style = kind === "tap" || kind === "drop" ? ImpactStyle.Light : kind === "merge" || kind === "pop" ? ImpactStyle.Medium : ImpactStyle.Heavy;
      Haptics.impact({ style }).catch(() => undefined);
    }
    return;
  }
  try {
    navigator.vibrate?.(PATTERN[kind]);
  } catch {
    /* not supported */
  }
}

/* ---------- daily reminder ---------- */

export type ReminderResult = "granted" | "denied" | "unsupported";

const REMINDER_ID = 7001;
let webTimer = 0;

function msUntil(time: string) {
  const [h, m] = time.split(":").map(Number);
  const now = new Date();
  const at = new Date();
  at.setHours(h, m, 0, 0);
  if (at.getTime() <= now.getTime()) at.setDate(at.getDate() + 1);
  return at.getTime() - now.getTime();
}

function scheduleWeb(time: string, title: string, body: string) {
  window.clearTimeout(webTimer);
  webTimer = window.setTimeout(
    () => {
      try {
        if (Notification.permission === "granted") new Notification(title, { body, tag: "fluff-daily" });
      } catch {
        /* some mobile browsers only allow notifications from a service worker */
      }
      scheduleWeb(time, title, body);
    },
    Math.min(msUntil(time), 2 ** 31 - 1),
  );
}

export async function enableReminder(time: string, title: string, body: string): Promise<ReminderResult> {
  const [hour, minute] = time.split(":").map(Number);
  if (isNative()) {
    try {
      let perm = await LocalNotifications.checkPermissions();
      if (perm.display !== "granted") perm = await LocalNotifications.requestPermissions();
      if (perm.display !== "granted") return "denied";
      await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] }).catch(() => undefined);
      await LocalNotifications.schedule({
        notifications: [
          {
            id: REMINDER_ID,
            title,
            body,
            schedule: { on: { hour, minute }, allowWhileIdle: true },
            smallIcon: "ic_stat_icon",
            iconColor: "#FF5C9D",
          },
        ],
      });
      return "granted";
    } catch {
      return "unsupported";
    }
  }
  if (typeof Notification === "undefined") return "unsupported";
  try {
    const perm = Notification.permission === "default" ? await Notification.requestPermission() : Notification.permission;
    if (perm !== "granted") return "denied";
    scheduleWeb(time, title, body);
    return "granted";
  } catch {
    return "unsupported";
  }
}

export async function disableReminder() {
  window.clearTimeout(webTimer);
  if (!isNative()) return;
  try {
    await LocalNotifications.cancel({ notifications: [{ id: REMINDER_ID }] });
  } catch {
    /* ignore */
  }
}

/** Re-arms the in-browser reminder after a reload (no prompt). Native reminders persist on their own. */
export function resumeReminder(time: string, title: string, body: string) {
  if (isNative()) return;
  if (typeof Notification !== "undefined" && Notification.permission === "granted") scheduleWeb(time, title, body);
}

/* ---------- app lifecycle & back button ---------- */

/** Android back button. Return true if the app handled it, false to exit the app. */
export function onBackButton(handler: () => boolean) {
  if (!isNative()) return () => undefined;
  const sub = App.addListener("backButton", () => {
    if (!handler()) App.exitApp().catch(() => undefined);
  });
  return () => {
    sub.then((s) => s.remove()).catch(() => undefined);
  };
}

/** App sent to background / brought back. */
export function onAppActive(handler: (active: boolean) => void) {
  if (!isNative()) return () => undefined;
  const sub = App.addListener("appStateChange", ({ isActive }) => handler(isActive));
  return () => {
    sub.then((s) => s.remove()).catch(() => undefined);
  };
}

/** Status bar icons: dark on the light theme, light on the dark theme. */
export function setSystemBarsDark(dark: boolean) {
  if (!isNative()) return;
  SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => undefined);
}

/* ---------- rewarded ads ---------- */

interface AdMobPlugin {
  prepareRewardVideoAd(opts: Record<string, unknown>): Promise<unknown>;
  showRewardVideoAd(): Promise<{ amount?: number } | undefined>;
}

/**
 * Real rewarded ad if an AdMob plugin has been added to the Android project,
 * otherwise null (the game then shows its own safe "house ad" screen).
 */
export async function nativeRewardedAd(): Promise<boolean | null> {
  if (!isNative() || !Capacitor.isPluginAvailable("AdMob")) return null;
  try {
    const ad = registerPlugin<AdMobPlugin>("AdMob");
    // Child-directed, non-personalized requests – set your own ad unit id here.
    await ad.prepareRewardVideoAd({ adId: "REWARDED_AD_UNIT_ID", isTesting: false, npa: true });
    const r = await ad.showRewardVideoAd();
    return !!r;
  } catch {
    return false;
  }
}
