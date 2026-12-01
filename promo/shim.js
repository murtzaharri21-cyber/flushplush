// Virtual time: every clock, timer, rAF and CSS animation advances only when
// __vt.step(dt) is called, so recordings are perfectly smooth on any machine.
(() => {
  if (window.__vt) return;
  window.__realSetTimeout = window.setTimeout.bind(window);
  let now = 0;
  const T0 = 1762905600000;
  let raf = [], rafId = 1, tid = 1;
  const timers = new Map();
  window.requestAnimationFrame = (cb) => { const id = rafId++; raf.push([id, cb]); return id; };
  window.cancelAnimationFrame = (id) => { raf = raf.filter((r) => r[0] !== id); };
  Object.defineProperty(performance, 'now', { value: () => now, configurable: true });
  Date.now = () => T0 + now;
  window.setTimeout = (fn, ms = 0, ...a) => { const id = tid++; timers.set(id, { at: now + Math.max(0, +ms || 0), fn, a }); return id; };
  window.setInterval = (fn, ms = 0, ...a) => { const id = tid++; const every = Math.max(1, +ms || 1); timers.set(id, { at: now + every, fn, a, every }); return id; };
  window.clearTimeout = window.clearInterval = (id) => { timers.delete(id); };
  const started = new WeakMap();
  window.__vt = {
    get now() { return now; },
    step(dtSec) {
      const target = now + dtSec * 1000;
      for (let guard = 0; guard < 5000; guard++) {
        let best = null;
        for (const e of timers) if (e[1].at <= target && (!best || e[1].at < best[1].at)) best = e;
        if (!best) break;
        const [id, t] = best;
        now = Math.max(now, t.at);
        if (t.every) t.at += t.every; else timers.delete(id);
        try { typeof t.fn === 'function' ? t.fn(...t.a) : 0; } catch (e) { console.error(e); }
      }
      now = target;
      const q = raf; raf = [];
      for (const [, cb] of q) { try { cb(now); } catch (e) { console.error(e); } }
      for (const an of document.getAnimations()) {
        if (!started.has(an)) started.set(an, now);
        try { an.pause(); an.currentTime = now - started.get(an); } catch { /* ignore */ }
      }
    },
  };
})();
