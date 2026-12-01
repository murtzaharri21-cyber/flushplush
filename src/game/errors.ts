/** Small local error log so problems can be reported (never sent automatically). */
const KEY = "floofies.errors";

export interface LoggedError {
  t: number;
  msg: string;
}

export function logError(msg: string) {
  try {
    const list = recentErrors();
    list.push({ t: Date.now(), msg: msg.slice(0, 300) });
    localStorage.setItem(KEY, JSON.stringify(list.slice(-10)));
  } catch {
    /* ignore */
  }
}

export function recentErrors(): LoggedError[] {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? "[]") as unknown;
    return Array.isArray(d) ? (d as LoggedError[]).filter((e) => e && typeof e.msg === "string") : [];
  } catch {
    return [];
  }
}

export function installErrorHandlers() {
  window.addEventListener("error", (e) => logError(e.message || "error"));
  window.addEventListener("unhandledrejection", (e) => logError(String((e as PromiseRejectionEvent).reason ?? "rejection")));
}

/* ---------- feedback reports (saved on the device) ---------- */

const FB_KEY = "floofies.feedback";

export function saveFeedback(report: Record<string, unknown>) {
  try {
    const list = JSON.parse(localStorage.getItem(FB_KEY) ?? "[]") as unknown[];
    const arr = Array.isArray(list) ? list : [];
    arr.push(report);
    localStorage.setItem(FB_KEY, JSON.stringify(arr.slice(-20)));
  } catch {
    /* ignore */
  }
}
