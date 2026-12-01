"""Synthesises the promo soundtrack: a cheerful music-box tune (the game's own
melody) plus sound effects placed exactly on the logged video events."""
import json, math, random, struct, sys, wave

SR = 44100
ev_file, out_file = sys.argv[1], sys.argv[2]
data = json.load(open(ev_file))
total = data["total"]
N = int(SR * total)
buf = [0.0] * N
random.seed(7)

def tone(t0, dur, f0, f1=None, vol=0.2, attack=0.005, decay=None, partials=((1, 1.0),), shape="exp"):
    i0 = int(t0 * SR)
    n = int(dur * SR)
    if f1 is None:
        f1 = f0
    phase = [0.0] * len(partials)
    tau = decay if decay else dur / 4
    for k in range(n):
        i = i0 + k
        if i < 0 or i >= N:
            continue
        tt = k / SR
        f = f0 + (f1 - f0) * (k / n)
        env = min(1.0, tt / attack) * (math.exp(-tt / tau) if shape == "exp" else max(0.0, 1 - tt / dur))
        s = 0.0
        for j, (m, a) in enumerate(partials):
            phase[j] += 2 * math.pi * f * m / SR
            s += a * math.sin(phase[j])
        buf[i] += s * env * vol

def noise(t0, dur, vol=0.1, lp_from=0.2, lp_to=0.6, shape="bell"):
    i0 = int(t0 * SR)
    n = int(dur * SR)
    y = 0.0
    for k in range(n):
        i = i0 + k
        if i < 0 or i >= N:
            continue
        x = k / n
        a = lp_from + (lp_to - lp_from) * x
        y += a * (random.uniform(-1, 1) - y)
        env = math.sin(math.pi * x) if shape == "bell" else (1 - x) ** 3
        buf[i] += y * env * vol

BELL = ((1, 1.0), (2.0, 0.28), (3.0, 0.1), (5.4, 0.04))
NOTE = {"C5": 523.25, "D5": 587.33, "E5": 659.25, "G5": 783.99, "A5": 880.0, "C6": 1046.5}
MEL = ["E5", 0, "G5", 0, "A5", "G5", "E5", 0, "D5", 0, "E5", "G5", "E5", 0, "D5", 0,
       "C5", 0, "E5", 0, "G5", "A5", "G5", 0, "E5", "D5", "C5", 0, "D5", 0, 0, 0]
BASS = [(130.81, 196.0), (110.0, 164.81), (87.31, 130.81), (98.0, 146.83)]
STEP = 0.21

# --- music bed ---
step = 0
t = 0.15
while t < total - 0.3:
    m = MEL[step % len(MEL)]
    if m:
        tone(t, 0.7, NOTE[m], vol=0.11, decay=0.32, partials=BELL)
        tone(t, 0.4, NOTE[m] * 2, vol=0.025, decay=0.12)
    bar = (step // 8) % 4
    if step % 8 == 0:
        tone(t, 1.4, BASS[bar][0], vol=0.16, decay=0.6, partials=((1, 1), (2, 0.25)))
        for f in (BASS[bar][0] * 2, BASS[bar][0] * 2.52, BASS[bar][1] * 2):
            tone(t, 1.6, f, vol=0.018, attack=0.25, decay=1.2)
    if step % 8 == 4:
        tone(t, 1.0, BASS[bar][1], vol=0.12, decay=0.45, partials=((1, 1), (2, 0.25)))
    if step % 2 == 1:
        noise(t, 0.05, vol=0.03, lp_from=0.9, lp_to=0.9, shape="dec")
    step += 1
    t += STEP

# --- sound effects on events ---
PENTA = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0]
for e in data["events"]:
    t, kind = e["t"], e["type"]
    if kind == "drop":
        tone(t, 0.12, 620, 280, vol=0.16, decay=0.06)
        noise(t, 0.1, vol=0.05, lp_from=0.5, lp_to=0.1)
    elif kind == "merge":
        c = max(1, e.get("combo", 1))
        f = PENTA[min(len(PENTA) - 1, c - 1 + e.get("level", 0) // 4)]
        tone(t, 0.11, f * 0.45, f * 1.15, vol=0.22, decay=0.05)
        tone(t + 0.03, 0.45, f, vol=0.12, decay=0.18, partials=BELL)
        tone(t + 0.07, 0.4, f * 1.26, vol=0.08, decay=0.16, partials=BELL)
        tone(t, 0.18, 160, 60, vol=0.18, decay=0.07)
    elif kind == "pop":
        f = 500 + 60 * e.get("i", 0)
        tone(t, 0.09, f, f * 2.2, vol=0.14, decay=0.04)
    elif kind == "unlock":
        tone(t, 0.35, 1318.5, vol=0.07, decay=0.12, partials=BELL)
        tone(t + 0.05, 0.35, 1568, vol=0.06, decay=0.12, partials=BELL)
    elif kind == "whoosh":
        noise(t, 0.38, vol=0.16, lp_from=0.05, lp_to=0.5)
    elif kind == "giftShake":
        for k in range(14):
            noise(t + k * 0.052, 0.05, vol=0.09, lp_from=0.25, lp_to=0.25, shape="dec")
    elif kind == "giftOpen":
        tone(t, 0.14, 200, 950, vol=0.24, decay=0.07)
        noise(t, 0.35, vol=0.14, lp_from=0.2, lp_to=0.8)
        for k, f in enumerate([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98]):
            tone(t + 0.08 + k * 0.07, 0.8, f, vol=0.1, decay=0.3, partials=BELL)
        for k in range(10):
            tone(t + 0.4 + k * 0.05, 0.25, 2000 + random.random() * 1500, vol=0.03, decay=0.08)
    elif kind == "cta":
        for k, f in enumerate([523.25, 659.25, 783.99, 1046.5]):
            tone(t + k * 0.08, 0.6, f, vol=0.11, decay=0.25, partials=BELL)

# --- master: fades, soft clip, normalise ---
fade_in, fade_out = int(0.25 * SR), int(0.9 * SR)
for i in range(N):
    g = 1.0
    if i < fade_in:
        g = i / fade_in
    if i > N - fade_out:
        g = (N - i) / fade_out
    buf[i] = math.tanh(buf[i] * 1.3) * g
peak = max(1e-6, max(abs(x) for x in buf))
k = 0.89 / peak
with wave.open(out_file, "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(b"".join(struct.pack("<h", int(x * k * 32767)) for x in buf))
print("audio", out_file, round(total, 2), "s")
