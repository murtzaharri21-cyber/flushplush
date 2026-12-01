// Port of src/game/engine.ts – physics, rules, particles and the jar.
import 'dart:math' as math;
import 'dart:ui';
import 'package:flutter/painting.dart' hide Gradient;
import 'config.dart';
import 'faces.dart';
import 'sprites.dart' show Sprite, drawFloofy, getSprite, resetSprites;
import 'audio.dart';
import 'i18n.dart';

const tau = math.pi * 2;
const step = 1 / 120;
const substeps = 4;
const iterations = 3;
const gravity = 1900.0;
const restitution = 0.3;
const wallRest = 0.34;
const restSpeed = 90.0;
const impactSpeed = 115.0;
const friction = 0.45;
const wallFriction = 0.38;
const correction = 0.6;
const slop = 0.15;
final linDamp = math.exp((-0.22 * step) / substeps);
final angDamp = math.exp((-1.4 * step) / substeps);
const maxSpin = 30.0;
const massK = 400.0;
const growTime = 0.2;
const mergeReady = 0.7;
const comboWindow = 0.6;
const dropCooldown = 0.42;
const dangerLimit = 3.0;
const dangerGrace = 1.1;
const sqK = 520.0;
const sqC = 6.2;
const maxParticles = 460;
const floorInset = 6.0;
const hopPrep = 0.11;
const hopAir = 0.46;
const hopDur = hopPrep + hopAir;
const feverTime = 10.0;
const goldenChance = 0.05;

double hypot(double x, double y) => math.sqrt(x * x + y * y);
double tanh(double x) {
  final e = math.exp(2 * x);
  return (e - 1) / (e + 1);
}
double clampv(double v, double lo, double hi) => v < lo ? lo : v > hi ? hi : v;
double normPan(double x) => clampv((x - worldW / 2) / (worldW / 2), -1, 1);
double easeOutBack(double t) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  final p = t - 1;
  return 1 + c3 * p * p * p + c1 * p * p;
}

class Ball {
  int id, level;
  double x, y, vx, vy, angle, w, r, startR, targetR, grow, im, tilt, sq, sqV, sqNx, sqNy;
  String mood;
  double moodT, restT, sleepAt, blinkT, nextBlink, winkT, nextWink, age;
  bool fresh, dead, contact, danger, covered;
  double load, loadInst, loadAcc, press, breathPh, breathRate, hopT, hopH, nextHop;
  bool wasSleepy, golden, rainbow;
  double squeezeCd, glintT;
  Ball(this.id, this.level, this.x, this.y)
      : vx = 0, vy = 0, angle = math.Random().nextDouble() * tau, w = 0, grow = 1, im = massK / (levels[level].radius * levels[level].radius),
        tilt = 0, sq = 0, sqV = 0, sqNx = 0, sqNy = 1, mood = "happy", moodT = 0, restT = 0,
        sleepAt = 5 + math.Random().nextDouble() * 18, blinkT = 0, nextBlink = 0.8 + math.Random().nextDouble() * 4,
        winkT = 0, nextWink = 4 + math.Random().nextDouble() * 22, age = 0, fresh = false, dead = false, contact = false,
        danger = false, covered = false, load = 0, loadInst = 0, loadAcc = 0, press = 0,
        breathPh = math.Random().nextDouble() * tau, breathRate = 2.6 + math.Random().nextDouble() * 1.2,
        hopT = -1, hopH = 0, nextHop = 1.6 + math.Random().nextDouble() * 4.5, wasSleepy = false,
        golden = false, rainbow = false, squeezeCd = 1, glintT = 1 + math.Random().nextDouble() * 5,
        r = levels[level].radius, startR = levels[level].radius, targetR = levels[level].radius;
}

class Particle {
  int kind; // 0 puff 1 twinkle 2 ring 3 hair 4 heart 5 confetti 6 glint
  double x, y, vx, vy, size, grow, life, max, rot, vr;
  Color color;
  Particle(this.kind, this.x, this.y, this.vx, this.vy, this.size, this.grow, this.life, this.color, this.rot, this.vr) : max = life;
}

class Popup {
  double x, y, size, life, max, rise;
  String text;
  Color fill, stroke;
  Popup(this.x, this.y, this.text, this.size, this.fill, this.stroke, this.life, this.rise) : max = life;
}

class HitZone {
  double x0, y0, x1, y1;
  void Function() onTap;
  HitZone(this.x0, this.y0, this.x1, this.y1, this.onTap);
}

/// All draw / logic state. One instance per app.
class Engine {
  String phase = "menu"; // menu, playing, paused, revive, ending, over
  final void Function(String phase) onPhase;
  final void Function() onGameOver;
  final void Function(String type, {int? n, String? fam}) onEvent;

  double time = 0;
  int score = 0, combo = 0, merges = 0, bestCombo = 0, drops = 0, maxLevel = 0, stage = 1, nextLevel = 0;
  int xpBase = 0;
  bool currentGolden = false, currentRainbow = false, pendingRainbow = false, popArmed = false;
  double meter = 0, fever = 0;
  double dangerT = 0, warnBeep = 0, shake = 0, saveTimer = 0, decorTimer = 0;
  int decorLeft = 0;
  double aimX = worldW / 2, heldX = worldW / 2, heldT = 1, cooldown = 0;
  bool pendingDrop = false, aiming = false;
  int pointerId = -1;
  double lastAimSoundX = worldW / 2;
  double scale = 1;
  bool revived = false;
  final rnd = math.Random();

  final balls = <Ball>[];
  final particles = <Particle>[];
  final popups = <Popup>[];
  final zones = <HitZone>[];
  final mergeQueue = <Ball>[];
  var endQueue = <Ball>[];
  double endTimer = 0, endGap = 0.05;
  int endCount = 0;
  bool endDone = false;

  Engine({required this.onPhase, required this.onGameOver, required this.onEvent}) {
    startDecor(12);
  }

  void start() => setPhase("menu");

  void setPhase(String p) {
    phase = p;
    onPhase(p);
  }

  void resize(double w, double h) {
    scale = w / worldW;
  }

  Ball makeBall(int level, double x, double y) {
    final b = Ball(++_nextId, level, x, y);
    return b;
  }

  int _nextId = 0;

  void setXpBase(int value) {
    xpBase = math.max(0, value);
  }

  void newGame() {
    poofAll();
    resetRun();
    nextLevel = pickSpawnLevel(0, 2);
    currentLevel = pickSpawnLevel(0, 1);
    heldT = 0;
    setPhase("playing");
  }

  int? currentLevel;

  void restore(Map<String, dynamic> save) {
    poofAll();
    resetRun();
    score = save["score"] as int;
    maxLevel = save["maxLevel"] as int;
    merges = save["merges"] as int;
    bestCombo = save["bestCombo"] as int;
    drops = save["drops"] as int;
    stage = stageForScore(xpBase + score);
    for (final b in (save["balls"] as List)) {
      final list = b as List;
      final bb = makeBall(list[0] as int, clampv((list[1] as num).toDouble(), wall + 1, worldW - wall - 1), (list[2] as num).toDouble());
      bb.angle = (list[3] as num).toDouble();
      bb.age = 5;
      balls.add(bb);
    }
    currentLevel = save["current"] as int;
    nextLevel = save["next"] as int;
    heldT = 0;
    setPhase("playing");
  }

  void pause() {
    if (phase != "playing") return;
    aiming = false;
    save();
    setPhase("paused");
  }

  void resume() {
    if (phase != "paused") return;
    setPhase("playing");
  }

  void toMenu() {
    poofAll();
    resetRun();
    currentLevel = null;
    startDecor(12);
    setPhase("menu");
  }

  void resetRun() {
    if (fever > 0) sfx.fever(false);
    fever = 0;
    meter = 0;
    stage = stageForScore(xpBase);
    currentGolden = currentRainbow = pendingRainbow = popArmed = false;
    score = 0;
    combo = 0;
    merges = 0;
    bestCombo = 0;
    drops = 0;
    maxLevel = 0;
    cooldown = 0;
    pendingDrop = false;
    aimX = worldW / 2;
    heldX = worldW / 2;
    lastAimSoundX = worldW / 2;
    aiming = false;
    dangerT = 0;
    warnBeep = 0;
    shake = 0;
    saveTimer = 0;
    decorLeft = 0;
    mergeQueue.clear();
    endQueue = [];
    endDone = false;
    popups.clear();
    revived = false;
  }

  Map<String, dynamic>? snapshot() {
    if (phase != "playing" && phase != "paused") return null;
    return {
      "score": score,
      "maxLevel": maxLevel,
      "merges": merges,
      "bestCombo": bestCombo,
      "drops": drops,
      "current": currentLevel ?? nextLevel,
      "next": nextLevel,
      "balls": [for (final b in balls) [b.level, b.x, b.y, b.angle]],
    };
  }

  void save() {
    final s = snapshot();
    if (s != null) onEvent("save");
  }

  /* ---------------------------------------------------------- input */

  double toWorldX(double x) => x / scale;

  void clampAim() {
    final r = levels[currentLevel ?? nextLevel].radius;
    final margin = wall + 8 + r;
    aimX = clampv(aimX, margin, worldW - margin);
  }

  void onDown(double x, double y, int id) {
    if (phase != "playing") return;
    if (popArmed) {
      sfx.unlock();
      Ball? best;
      var bestD = double.infinity;
      for (final b in balls) {
        final d = hypot(b.x - x, b.y - y) / b.r;
        if (d < 1.15 && d < bestD) {
          bestD = d;
          best = b;
        }
      }
      if (best != null) popBall(best);
      return;
    }
    sfx.unlock();
    aiming = true;
    pointerId = id;
    aimX = x;
    clampAim();
    lastAimSoundX = aimX;
  }

  void onMove(double x, int id) {
    if (phase != "playing") return;
    if (aiming && id == pointerId) {
      aimX = x;
      clampAim();
      maybeAimTick();
    }
  }

  void onUp(int id) {
    if (!aiming || id != pointerId) return;
    aiming = false;
    if (phase != "playing") return;
    clampAim();
    drop();
  }

  void onCancel() => aiming = false;

  void maybeAimTick() {
    if ((aimX - lastAimSoundX).abs() >= 28) {
      lastAimSoundX = aimX;
      sfx.aim(normPan(aimX));
    }
  }

  void drop() {
    if (phase != "playing") return;
    sfx.unlock();
    if (currentLevel == null) {
      if (cooldown < 0.3) pendingDrop = true;
      return;
    }
    clampAim();
    final lv = currentLevel!;
    final b = makeBall(lv, aimX, holdY);
    b.golden = currentGolden;
    b.rainbow = currentRainbow;
    currentGolden = currentRainbow = false;
    b.vy = 75;
    b.w = (rnd.nextDouble() - 0.5) * 2.4;
    b.fresh = true;
    balls.add(b);
    heldX = aimX;
    currentLevel = null;
    cooldown = dropCooldown;
    drops++;
    sfx.drop(lv, normPan(aimX));
    sfx.critter(levels[lv].voice ?? Critter.eee, lv, normPan(aimX), 0.03);
  }

  /* ------------------------------------------------------- physics */

  void physics() {
    const left = wall + 3, right = worldW - wall - 3, floor = worldH - floorInset - wall * 0.6;
    const cxL = left + jarCornerR, cxR = right - jarCornerR;
    const cyB = floor - jarCornerR;
    const h = step / substeps;
    final canMerge = phase == "playing";

    for (final b in balls) {
      b.contact = false;
      b.covered = false;
      b.loadAcc = 0;
      if (b.grow < 1) {
        b.grow = math.min(1.0, b.grow + step / growTime);
        final e = 1 - math.pow(1 - b.grow, 3);
        b.r = b.startR + (b.targetR - b.startR) * e;
        b.im = massK / (b.r * b.r);
      }
    }

    for (var s = 0; s < substeps; s++) {
      final n = balls.length;
      for (final b in balls) {
        b.vy += gravity * h;
        b.vx *= linDamp;
        b.vy *= linDamp;
        b.w *= angDamp;
        b.w = clampv(b.w, -maxSpin, maxSpin);
        b.x += b.vx * h;
        b.y += b.vy * h;
        b.angle += b.w * h;
      }

      var merged = false;
      // contacts stored in parallel lists
      final cA = <int>[], cB = <int>[], cNx = <double>[], cNy = <double>[], cBias = <double>[], cPn = <double>[], cPt = <double>[];

      for (var i = 0; i < n; i++) {
        final a = balls[i];
        if (a.dead) continue;
        for (var j = i + 1; j < n; j++) {
          final b = balls[j];
          if (b.dead) continue;
          final dx = b.x - a.x, dy = b.y - a.y;
          final rs = a.r + b.r;
          if (dx > rs || dx < -rs || dy > rs || dy < -rs) continue;
          final d2 = dx * dx + dy * dy;
          if (d2 >= rs * rs) continue;
          if (canMerge && (a.level == b.level || a.rainbow != b.rainbow) && a.grow >= mergeReady && b.grow >= mergeReady) {
            a.dead = true;
            b.dead = true;
            mergeQueue.addAll([a, b]);
            merged = true;
            break;
          }
          final d = math.sqrt(d2);
          var nx = 0.0, ny = -1.0;
          if (d > 1e-4) {
            nx = dx / d;
            ny = dy / d;
          }
          final rvx = b.vx + b.w * ny * b.r - (a.vx - a.w * ny * a.r);
          final rvy = b.vy - b.w * nx * b.r - (a.vy + a.w * nx * a.r);
          final vn = rvx * nx + rvy * ny;
          if (vn < -impactSpeed) {
            final ims = a.im + b.im;
            impact(a, nx, ny, -vn * (0.5 + a.im / ims), false);
            impact(b, -nx, -ny, -vn * (0.5 + b.im / ims), false);
          }
          if (a.fresh) landed(a, -vn, false);
          if (b.fresh) landed(b, -vn, false);
          a.contact = true;
          b.contact = true;
          if (ny > 0.45) b.covered = true;
          else if (ny < -0.45) a.covered = true;
          cA.add(i); cB.add(j); cNx.add(nx); cNy.add(ny);
          cBias.add(vn < -restSpeed ? -restitution * vn : 0);
          cPn.add(0);
          cPt.add(0);
        }
        if (a.dead) continue;
        final inLeft = a.x < cxL && a.y > cyB;
        final inRight = a.x > cxR && a.y > cyB;
        if (inLeft || inRight) {
          final cx = inLeft ? cxL : cxR;
          final dx = a.x - cx, dy = a.y - cyB;
          final dist = math.sqrt(dx * dx + dy * dy);
          final maxD = jarCornerR - a.r;
          if (dist > maxD && dist > 1e-4) {
            final nx = dx / dist, ny = dy / dist;
            final vn = -((a.vx - a.w * ny * a.r) * nx + (a.vy + a.w * nx * a.r) * ny);
            if (vn < -impactSpeed) impact(a, nx, ny, -vn, true);
            if (a.fresh) landed(a, -vn, true);
            a.contact = true;
            cA.add(i); cB.add(-1); cNx.add(nx); cNy.add(ny);
            cBias.add(vn < -restSpeed ? -wallRest * vn : 0);
            cPn.add(0); cPt.add(0);
          }
        }
        for (var side = 0; side < 3; side++) {
          double nx = 0, ny = 0;
          if (side == 0) {
            if (a.y > cyB || a.x - a.r >= left) continue;
            nx = -1;
          } else if (side == 1) {
            if (a.y > cyB || a.x + a.r <= right) continue;
            nx = 1;
          } else {
            if (a.x < cxL || a.x > cxR || a.y + a.r <= floor) continue;
            ny = 1;
          }
          final vn = -((a.vx - a.w * ny * a.r) * nx + (a.vy + a.w * nx * a.r) * ny);
          if (vn < -impactSpeed) impact(a, nx, ny, -vn, true);
          if (a.fresh && side == 2) landed(a, -vn, true);
          a.contact = true;
          cA.add(i); cB.add(-1); cNx.add(nx); cNy.add(ny);
          cBias.add(vn < -restSpeed ? -wallRest * vn : 0);
          cPn.add(0); cPt.add(0);
        }
      }

      for (var it = 0; it < iterations; it++) {
        for (var cc = 0; cc < cA.length; cc++) {
          final a = balls[cA[cc]];
          if (a.dead) continue;
          final nx = cNx[cc], ny = cNy[cc];
          final tx = -ny, ty = nx;
          final j = cB[cc];
          final ar = a.r;
          if (j < 0) {
            final rvx = -(a.vx - a.w * ny * ar);
            final rvy = -(a.vy + a.w * nx * ar);
            final vn = rvx * nx + rvy * ny;
            final pn0 = cPn[cc];
            var pn = pn0 + (cBias[cc] - vn);
            if (pn < 0) pn = 0;
            final ln = pn - pn0;
            cPn[cc] = pn;
            a.vx -= ln * nx;
            a.vy -= ln * ny;
            final vt = rvx * tx + rvy * ty;
            final maxF = wallFriction * pn;
            final pt0 = cPt[cc];
            var pt = pt0 - vt / 3;
            pt = clampv(pt, -maxF, maxF);
            final lt = pt - pt0;
            cPt[cc] = pt;
            a.vx -= lt * tx;
            a.vy -= lt * ty;
            a.w -= (2 * lt) / ar;
            continue;
          }
          final b = balls[j];
          if (b.dead) continue;
          final br = b.r;
          final ims = a.im + b.im;
          final rvx = b.vx + b.w * ny * br - (a.vx - a.w * ny * ar);
          final rvy = b.vy - b.w * nx * br - (a.vy + a.w * nx * ar);
          final vn = rvx * nx + rvy * ny;
          final pn0 = cPn[cc];
          var pn = pn0 + (cBias[cc] - vn) / ims;
          if (pn < 0) pn = 0;
          final ln = pn - pn0;
          cPn[cc] = pn;
          a.vx -= ln * a.im * nx;
          a.vy -= ln * a.im * ny;
          b.vx += ln * b.im * nx;
          b.vy += ln * b.im * ny;
          final vt = rvx * tx + rvy * ty;
          final maxF = friction * pn;
          final pt0 = cPt[cc];
          var pt = pt0 - vt / (3 * ims);
          pt = clampv(pt, -maxF, maxF);
          final lt = pt - pt0;
          cPt[cc] = pt;
          a.vx -= lt * a.im * tx;
          a.vy -= lt * a.im * ty;
          b.vx += lt * b.im * tx;
          b.vy += lt * b.im * ty;
          a.w -= (2 * lt * a.im) / ar;
          b.w -= (2 * lt * b.im) / br;
        }
      }

      for (var cc = 0; cc < cA.length; cc++) {
        final j = cB[cc];
        if (j < 0) continue;
        final a = balls[cA[cc]], b = balls[j];
        if (a.dead || b.dead) continue;
        final dx = b.x - a.x, dy = b.y - a.y;
        final d = math.sqrt(dx * dx + dy * dy);
        final pen = a.r + b.r - d - slop;
        if (pen <= 0) continue;
        var nx = cNx[cc], ny = cNy[cc];
        if (d > 1e-4) {
          nx = dx / d;
          ny = dy / d;
        }
        final k = (pen * correction) / (a.im + b.im);
        a.x -= nx * k * a.im;
        a.y -= ny * k * a.im;
        b.x += nx * k * b.im;
        b.y += ny * k * b.im;
      }
      for (var i = 0; i < n; i++) {
        final b = balls[i];
        if (b.dead) continue;
        if (b.x < cxL && b.y > cyB) {
          final dx = b.x - cxL, dy = b.y - cyB;
          final dist = math.sqrt(dx * dx + dy * dy);
          final maxD = jarCornerR - b.r;
          if (maxD > 0 && dist > maxD) {
            b.x = cxL + (dx / dist) * maxD;
            b.y = cyB + (dy / dist) * maxD;
          } else if (maxD <= 0) {
            if (b.x - b.r < left) b.x = left + b.r;
            if (b.y + b.r > floor) b.y = floor - b.r;
          }
        } else if (b.x > cxR && b.y > cyB) {
          final dx = b.x - cxR, dy = b.y - cyB;
          final dist = math.sqrt(dx * dx + dy * dy);
          final maxD = jarCornerR - b.r;
          if (maxD > 0 && dist > maxD) {
            b.x = cxR + (dx / dist) * maxD;
            b.y = cyB + (dy / dist) * maxD;
          } else if (maxD <= 0) {
            if (b.x + b.r > right) b.x = right - b.r;
            if (b.y + b.r > floor) b.y = floor - b.r;
          }
        } else {
          if (b.x - b.r < left) b.x = left + b.r;
          else if (b.x + b.r > right) b.x = right - b.r;
          if (b.y + b.r > floor) b.y = floor - b.r;
        }
      }
      if (merged) flushMerges();
    }
    const unit = gravity * step;
    for (final b in balls) {
      b.loadInst = b.loadAcc / unit;
    }
  }

  void landed(Ball b, double speed, bool isGlass) {
    b.fresh = false;
    if (speed > 130 && phase == "playing") sfx.land(math.min(1.0, speed / 880), b.level, isGlass, normPan(b.x));
  }

  void impact(Ball b, double nx, double ny, double speed, bool isGlass) {
    final k = math.min(1.0, (speed - 60) / 760);
    if (k <= 0) return;
    final kick = 1 + k * 6.2;
    if (b.sq.abs() < 0.05 || kick > 3) {
      b.sqNx = nx;
      b.sqNy = ny;
    }
    b.sqV += kick;
    if (isGlass && speed > 220 && phase == "playing" && !b.fresh) sfx.land(math.min(0.75, speed / 1000), b.level, true, normPan(b.x));
    if (b.restT > b.sleepAt) {
      b.mood = "surprised";
      b.moodT = 0.7;
    } else if (speed > 400 && b.moodT <= 0) {
      b.mood = "surprised";
      b.moodT = 0.26;
    }
    b.restT = 0;
  }

  void flushMerges() {
    final q = mergeQueue;
    final born = <Ball>[];
    for (var i = 0; i + 1 < q.length; i += 2) {
      final nb = doMerge(q[i], q[i + 1]);
      if (nb != null) born.add(nb);
    }
    q.clear();
    balls.removeWhere((b) => b.dead);
    balls.addAll(born);
  }

  Ball? doMerge(Ball a, Ball b) {
    final lv = a.rainbow && !b.rainbow ? b.level : a.level;
    final golden = a.golden || b.golden;
    final rainbow = a.rainbow || b.rainbow;
    final x = (a.x + b.x) / 2, y = (a.y + b.y) / 2;
    if (time - lastMergeAt <= comboWindow) combo++;
    else combo = 1;
    lastMergeAt = time;
    if (combo > bestCombo) bestCombo = combo;
    merges++;
    final top = lv >= 17;
    final nl = top ? lv : lv + 1;
    final def = levels[nl];
    final mult = (fever > 0 ? 2 : 1) * (golden ? 5 : 1);
    final pts = (def.value * (top ? 4 : 1) * math.min(combo, 10) * mult).round();
    score += pts;
    if (golden) {
      popup(x, y - a.r * 0.4 - 30, t("golden"), 22, const Color(0xFFFFF6B8), const Color(0xFFD18A00), 1.3, 50);
      goldBurst(x, y, def.radius);
      sfx.golden();
    }
    if (rainbow) popup(x, y - a.r * 0.4 - 30, t("wow"), 20, const Color(0xFFFFFFFF), const Color(0xFFB04FD6), 1.2, 50);
    if (fever <= 0 && phase == "playing") {
      meter = math.min(1.0, meter + 0.045 + 0.02 * math.min(combo, 6) + (golden ? 0.25 : 0) + (nl >= 6 ? 0.04 : 0));
      if (meter >= 1) startFever();
    }
    onEvent("merge", n: nl);
    burst(x, y, nl, def.radius);
    sfx.merge(nl, combo, normPan(x));
    sfx.critter(def.voice ?? Critter.eee, nl, normPan(x), 0.14);
    if (nl >= 7) shake = math.min(9.0, 3 + (nl - 7) * 1.4);
    final size = clampv(17 + nl * 1.5, 17, 34);
    popup(x, y - a.r * 0.4, "+${formatScore(pts)}", size, const Color(0xFFFFFFFF), hsla(def.h, (def.s * 0.55).roundToDouble(), math.max(20, def.l - 44)), 0.95, 46);
    if (combo >= 2) popup(x, y - a.r * 0.4 + size * 0.95, t("comboN", {"n": combo}), 15, const Color(0xFFFFF1A8), const Color(0xFFD6457A), 0.95, 46);
    const praise = {3: "praise1", 5: "praise2", 7: "praise3", 10: "praise4"};
    if (praise[combo] != null) popup(worldW / 2, dangerY + 60, t(praise[combo]!), 30, const Color(0xFFFF5D92), const Color(0xFFFFFFFF), 1.25, 20);
    final reach = def.radius + 44;
    final cheer = combo >= 3;
    for (final o in balls) {
      if (o.dead) continue;
      final dx = o.x - x, dy = o.y - y;
      final rr = reach + o.r;
      if (dx * dx + dy * dy < rr * rr) {
        if (o.restT > o.sleepAt || o.moodT <= 0) {
          o.mood = cheer ? "joy" : "surprised";
          o.moodT = cheer ? 0.6 : 0.32;
        }
        o.restT = 0;
        if (!o.covered && o.hopT < 0) {
          o.hopT = 0;
          o.hopH = o.r * (cheer ? 0.2 : 0.11);
        }
      }
    }
    if (combo >= 3) {
      sfx.love(normPan(x));
      hearts(x, y, 4 + math.min(6, combo));
    }
    if (top) {
      checkStage(null, x, y);
      return null;
    }
    final nb = makeBall(nl, x, y);
    nb.vx = (a.vx + b.vx) * 0.25;
    nb.vy = (a.vy + b.vy) * 0.25 - 30;
    nb.w = (a.w + b.w) * 0.5;
    nb.angle = a.angle;
    nb.startR = a.r * 0.62;
    nb.r = nb.startR;
    nb.grow = 0;
    nb.im = massK / (nb.r * nb.r);
    nb.mood = "joy";
    nb.moodT = 0.95;
    nb.sqV = -8.5;
    if (nl > maxLevel) {
      maxLevel = nl;
      if (nl >= 4) {
        popup(x, y - nb.r - 18, "${levels[nl].name}!", 17, const Color(0xFFFFFFFF), const Color(0xFFFF5D92), 1.3, 50);
        sfx.discover();
      }
    }
    checkStage(nb, x, y);
    return nb;
  }

  double lastMergeAt = -99;

  void checkStage(Ball? hero, double x, double y) {
    final s = stageForScore(xpBase + score);
    if (s <= stage) return;
    stage = s;
    levelUp(s, hero, x, y);
    onEvent("levelup", n: s);
  }

  void levelUp(int s, Ball? hero, double x, double y) {
    final bonus = s * 10;
    score += bonus;
    popup(worldW / 2, 240, t("levelUp"), 40, const Color(0xFFFFFFFF), const Color(0xFFFF4F8B), 1.8, 30);
    popup(worldW / 2, 284, "${t("levelN", {"n": s})}  ·  +${formatScore(bonus)}", 20, const Color(0xFFFFF6B8), const Color(0xFFD6457A), 1.8, 30);
    if (s % 5 == 0) popup(worldW / 2, 318, "🎁 ${t("giftEarned")}", 18, const Color(0xFFFFF6B8), const Color(0xFF8A4FD6), 1.9, 24);
    if (hero != null) {
      hero.mood = "love";
      hero.moodT = 1.6;
    }
    for (final o in balls) {
      if (o.dead) continue;
      if (o.moodT <= 0.2) {
        o.mood = rnd.nextBool() ? "love" : "joy";
        o.moodT = 1 + rnd.nextDouble() * 0.6;
      }
      if (!o.covered && o.hopT < 0) {
        o.hopT = 0;
        o.hopH = o.r * 0.22;
      }
    }
    hearts(x, y, 10);
    shake = math.max(shake, 6.0);
    sfx.levelUp(s);
  }

  /* ---------------------------------------------------------- loop */

  void tick(double dt) {
    if (phase == "paused" || phase == "revive") return;
    time += dt;
    if (shake > 0) shake = math.max(0.0, shake - dt * 28);
    physics();
    if (phase == "playing") tickPlay(dt);
    else if (phase == "ending") tickEnding(dt);
    else tickDecor(dt);
    animate(dt);
  }

  void tickPlay(double dt) {
    if (currentLevel == null) {
      cooldown -= dt;
      if (cooldown <= 0) {
        currentLevel = nextLevel;
        nextLevel = pickSpawnLevel(maxLevel);
        heldT = 0;
        sfx.spawn(currentLevel!);
        if (pendingRainbow) {
          pendingRainbow = false;
          currentRainbow = true;
        } else if (currentLevel! <= 3 && drops > 3 && rnd.nextDouble() < goldenChance) {
          currentGolden = true;
          sfx.golden();
        }
        if (pendingDrop) {
          pendingDrop = false;
          drop();
        }
      }
    } else if (heldT < 1) heldT = math.min(1.0, heldT + dt / 0.2);
    heldX += (aimX - heldX) * (1 - math.exp(-30 * dt));
    if (combo > 0 && time - lastMergeAt > comboWindow) combo = 0;
    if (fever > 0) {
      fever -= dt;
      meter = math.max(0.0, fever / feverTime);
      if (rnd.nextDouble() < dt * 14 && particles.length < maxParticles) {
        particles.add(Particle(6, wall + 20 + rnd.nextDouble() * (worldW - 2 * wall - 40), worldH - 40 - rnd.nextDouble() * 200, 0, -50 - rnd.nextDouble() * 60, 4 + rnd.nextDouble() * 5, 0, 1.2, confetti[rnd.nextInt(confetti.length)], rnd.nextDouble(), 3));
      }
      if (fever <= 0) {
        fever = 0;
        meter = 0;
        sfx.fever(false);
        popup(worldW / 2, 380, t("feverOver"), 22, const Color(0xFFFFFFFF), const Color(0xFF8A4FD6), 1.1, 20);
      }
    }
    var over = false;
    for (final b in balls) {
      b.danger = b.age > dangerGrace && b.y - b.r < dangerY;
      if (b.danger) over = true;
    }
    if (over) {
      dangerT += dt;
      warnBeep -= dt;
      if (dangerT > 0.45 && warnBeep <= 0) {
        warnBeep = 0.5;
        sfx.warn();
      }
    } else {
      dangerT = math.max(0.0, dangerT - dt * 1.5);
      warnBeep = 0;
    }
    if (dangerT >= dangerLimit) {
      if (!revived && balls.isNotEmpty) {
        aiming = false;
        setPhase("revive");
      } else {
        endGame();
      }
      return;
    }
    saveTimer += dt;
    if (saveTimer > 2.5) {
      saveTimer = 0;
      save();
    }
  }

  void endGame() {
    onEvent("gameover");
    if (fever > 0) sfx.fever(false);
    fever = 0;
    meter = 0;
    popArmed = false;
    currentLevel = null;
    pendingDrop = false;
    aiming = false;
    combo = 0;
    sfx.gameOver();
    endQueue = [...balls]..sort((a, b) => a.y.compareTo(b.y));
    endTimer = 0.75;
    endGap = math.min(0.075, 1.7 / math.max(1, endQueue.length));
    endCount = 0;
    endDone = false;
    for (final b in balls) {
      b.mood = "worried";
      b.moodT = 99;
    }
    setPhase("ending");
  }

  void tickEnding(double dt) {
    endTimer -= dt;
    if (endDone) {
      if (endTimer <= 0) {
        dangerT = 0;
        startDecor(9);
        setPhase("over");
      }
      return;
    }
    while (endTimer <= 0 && endQueue.isNotEmpty) {
      final b = endQueue.removeAt(0);
      balls.remove(b);
      burst(b.x, b.y, b.level, b.r * 0.8);
      sfx.pop(endCount++);
      endTimer += endGap;
    }
    if (endQueue.isNotEmpty) {
      endQueue[0].mood = "squeeze";
    } else {
      endDone = true;
      endTimer = 0.6;
    }
  }

  void startDecor(int count) {
    decorLeft = count;
    decorTimer = 0.25;
  }

  void tickDecor(double dt) {
    if (decorLeft <= 0) return;
    decorTimer -= dt;
    if (decorTimer > 0) return;
    decorTimer = 0.24;
    decorLeft--;
    final level = rnd.nextInt(7);
    final r = levels[level].radius;
    final margin = wall + 18 + r;
    final b = makeBall(level, margin + rnd.nextDouble() * (worldW - 2 * margin), 100 + r * 0.35);
    b.vx = (rnd.nextDouble() - 0.5) * 140;
    b.vy = 110;
    b.w = (rnd.nextDouble() - 0.5) * 6;
    b.fresh = true;
    balls.add(b);
  }

  void animate(double dt) {
    final tiltDecay = math.exp(-4.5 * dt);
    final hdt = dt / 2;
    for (final b in balls) {
      b.age += dt;
      for (var i = 0; i < 2; i++) {
        b.sqV += (-sqK * b.sq - sqC * b.sqV) * hdt;
        b.sq += b.sqV * hdt;
      }
      b.sq = clampv(b.sq, -0.24, 0.3);
      final playing = phase == "playing";
      final pan = normPan(b.x);
      final prevLoad = b.load;
      b.load += (b.loadInst - b.load) * (1 - math.exp(-10 * dt));
      final jump = b.loadInst - prevLoad;
      if (b.squeezeCd > 0) b.squeezeCd -= dt;
      if (jump > 4.5 && b.age > 0.8 && b.contact && b.covered && b.squeezeCd <= 0) {
        b.squeezeCd = 2.5 + rnd.nextDouble() * 2;
        if (b.moodT <= 0) {
          b.mood = "squeeze";
          b.moodT = 0.32;
        }
        b.sqNx = 0;
        b.sqNy = 1;
        b.sqV += 2.2;
        if (playing) {
          sfx.squeak(b.level, pan, clampv(jump / 12, 0, 1));
          if (rnd.nextDouble() < 0.45) sfx.critter(levels[b.level].voice ?? Critter.eee, b.level, pan, 0.12);
        }
      }
      final pressTarget = b.contact ? clampv(0.025 + (b.load - 1) * 0.013, 0, 0.09) : 0.0;
      b.press += (pressTarget - b.press) * (1 - math.exp(-9 * dt));
      final sleepy = b.restT > b.sleepAt;
      b.breathPh += dt * b.breathRate * (sleepy ? 0.5 : 1);
      if (sleepy && !b.wasSleepy && playing) sfx.yawn(b.level, pan);
      b.wasSleepy = sleepy;
      if (b.hopT >= 0) {
        b.hopT += dt;
        if (b.hopT >= hopDur) {
          b.hopT = -1;
          b.sqNx = 0;
          b.sqNy = 1;
          b.sqV += 3.4;
        }
      } else if (b.contact && !b.covered && !sleepy && !b.danger && b.restT > 0.5 && b.moodT <= 0) {
        b.nextHop -= dt;
        if (b.nextHop <= 0) {
          b.hopT = 0;
          b.hopH = b.r * (0.14 + rnd.nextDouble() * 0.12);
          b.nextHop = 1.6 + rnd.nextDouble() * 4.5;
          if (playing && rnd.nextDouble() < 0.7) {
            sfx.hop(b.level, pan);
            if (rnd.nextDouble() < 0.3) sfx.critter(levels[b.level].voice ?? Critter.eee, b.level, pan, 0.06);
          }
        }
      }
      if (playing && b.contact && (b.w * b.r).abs() > 150) sfx.rustle(pan, (b.w * b.r).abs() / 600);
      b.glintT -= dt;
      if (b.glintT <= 0) {
        b.glintT = 2 + rnd.nextDouble() * 6;
        if (particles.length < maxParticles) {
          final a = -2.3 + (rnd.nextDouble() - 0.5) * 1.2;
          final d = b.r * (0.35 + rnd.nextDouble() * 0.45);
          particles.add(Particle(6, b.x + math.cos(a) * d, b.y + math.sin(a) * d, 0, 0, 3 + b.r * 0.08, 0, 0.55, const Color(0xFFFFFFFF), rnd.nextDouble(), 2));
          if (playing && b.r > 40 && rnd.nextDouble() < 0.3) sfx.glint(pan);
        }
      }
      b.tilt = (b.tilt + b.w * dt) * tiltDecay;
      if (b.moodT > 0) b.moodT -= dt;
      final sp2 = b.vx * b.vx + b.vy * b.vy;
      if (b.contact && sp2 < 1200) b.restT += dt;
      else if (sp2 > 4200) b.restT = 0;
      if (b.blinkT > 0) b.blinkT -= dt;
      b.nextBlink -= dt;
      if (b.nextBlink <= 0) {
        b.blinkT = 0.12;
        b.nextBlink = 1.6 + rnd.nextDouble() * 4.5;
      }
      if (b.winkT > 0) b.winkT -= dt;
      b.nextWink -= dt;
      if (b.nextWink <= 0) {
        b.winkT = 0.75;
        b.nextWink = 9 + rnd.nextDouble() * 22;
      }
    }
    final drag = math.exp(-3.2 * dt);
    particles.removeWhere((p) {
      p.life -= dt;
      if (p.life <= 0) return true;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= drag;
      p.vy = p.vy * drag + (p.kind == 1 ? 260 : p.kind == 3 ? 110 : p.kind == 5 ? 240 : p.kind == 4 ? -60 : p.kind == 6 ? 0 : 70) * dt;
      p.size += p.grow * dt;
      p.rot += p.vr * dt;
      return false;
    });
    popups.removeWhere((p) => (p.life -= dt) <= 0);
  }

  /* ---------------------------------------------------------- fx */

  void burst(double x, double y, int level, double r) {
    final def = levels[level];
    if (particles.length > maxParticles) return;
    final puffs = math.min(20, 7 + level * 2);
    for (var i = 0; i < puffs; i++) {
      final a = rnd.nextDouble() * tau;
      final sp = 50 + rnd.nextDouble() * 170 + r * 1.2;
      particles.add(Particle(0, x + math.cos(a) * r * 0.4, y + math.sin(a) * r * 0.4, math.cos(a) * sp, math.sin(a) * sp - 30, 2.6 + rnd.nextDouble() * 3.6 + r * 0.035, -3, 0.4 + rnd.nextDouble() * 0.4, rnd.nextDouble() < 0.55 ? hsla(def.h, def.s, def.l) : rnd.nextDouble() < 0.6 ? hsla(def.h, def.s, math.min(96, def.l + 10)) : const Color(0xFFFFFFFF), 0, 0));
    }
    final hairs = math.min(18, 6 + level * 2);
    for (var i = 0; i < hairs; i++) {
      final a = rnd.nextDouble() * tau;
      final sp = 65 + rnd.nextDouble() * 195 + r * 1.1;
      particles.add(Particle(3, x + math.cos(a) * r * 0.45, y + math.sin(a) * r * 0.45, math.cos(a) * sp, math.sin(a) * sp - 45, 6 + rnd.nextDouble() * 6 + r * 0.05, -2, 0.48 + rnd.nextDouble() * 0.42, rnd.nextDouble() < 0.6 ? hsla(def.h, def.s, def.l) : hsla(def.h, (def.s * 0.65).roundToDouble(), math.max(28, def.l - 24)), a + (rnd.nextDouble() - 0.5) * 0.8, (rnd.nextDouble() - 0.5) * 11));
    }
    final stars = math.min(8, 3 + level ~/ 2);
    for (var i = 0; i < stars; i++) {
      final a = rnd.nextDouble() * tau;
      final sp = 110 + rnd.nextDouble() * 200 + r * 1.4;
      particles.add(Particle(1, x, y, math.cos(a) * sp, math.sin(a) * sp - 70, 4 + rnd.nextDouble() * 4 + r * 0.03, -4, 0.45 + rnd.nextDouble() * 0.4, rnd.nextDouble() < 0.5 ? const Color(0xFFFFF6B8) : const Color(0xFFFFFFFF), rnd.nextDouble() * tau, (rnd.nextDouble() - 0.5) * 9));
    }
    particles.add(Particle(2, x, y, 0, 0, r * 0.7, r * 2.4 + 60, 0.34, hsla(def.h, def.s, math.min(96, def.l + 10)), 0, 0));
  }

  void goldBurst(double x, double y, double r) {
    for (var i = 0; i < 16 && particles.length < maxParticles; i++) {
      final a = rnd.nextDouble() * tau;
      final sp = 120 + rnd.nextDouble() * 220;
      particles.add(Particle(1, x + math.cos(a) * r * 0.3, y + math.sin(a) * r * 0.3, math.cos(a) * sp, math.sin(a) * sp - 80, 5 + rnd.nextDouble() * 5, -4, 0.6 + rnd.nextDouble() * 0.4, rnd.nextDouble() < 0.6 ? const Color(0xFFFFD84A) : const Color(0xFFFFF6B8), rnd.nextDouble() * tau, (rnd.nextDouble() - 0.5) * 9));
    }
  }

  void hearts(double x, double y, int n) {
    for (var i = 0; i < n && particles.length < maxParticles; i++) {
      particles.add(Particle(4, x + (rnd.nextDouble() - 0.5) * 40, y - 10, (rnd.nextDouble() - 0.5) * 160, -60 - rnd.nextDouble() * 120, 6 + rnd.nextDouble() * 6, 2, 0.9 + rnd.nextDouble() * 0.6, rnd.nextDouble() < 0.5 ? const Color(0xFFFF4F8B) : const Color(0xFFFF9FC4), (rnd.nextDouble() - 0.5) * 0.6, (rnd.nextDouble() - 0.5) * 2));
    }
  }

  void popup(double x, double y, String text, double size, Color fill, Color stroke, double life, double rise) {
    final halfW = text.length * size * 0.3 + 6;
    popups.add(Popup(clampv(x, halfW, worldW - halfW), math.max(y, 26), text, size, fill, stroke, life, rise));
    if (popups.length > 40) popups.removeAt(0);
  }

  /* ------------------------------------------------------- power-ups */

  bool armPop(bool on) {
    if (on && (phase != "playing" || balls.isEmpty)) return false;
    popArmed = on;
    if (on) sfx.click();
    return true;
  }

  bool get isPopArmed => popArmed;

  bool useRainbow() {
    if (phase != "playing" || currentRainbow || pendingRainbow) return false;
    if (currentLevel != null) {
      currentRainbow = true;
      currentGolden = false;
      heldT = 0.3;
    } else {
      pendingRainbow = true;
    }
    sfx.rainbow();
    return true;
  }

  bool useShake() {
    if (phase != "playing" || balls.isEmpty) return false;
    for (final b in balls) {
      b.vy -= 380 + rnd.nextDouble() * 420;
      b.vx += (rnd.nextDouble() - 0.5) * 520;
      b.w += (rnd.nextDouble() - 0.5) * 8;
      b.mood = "surprised";
      b.moodT = 0.8;
      b.restT = 0;
      b.sqV += 4;
    }
    shake = 11;
    sfx.shakeJar();
    return true;
  }

  void popBall(Ball b) {
    balls.remove(b);
    burst(b.x, b.y, b.level, b.r);
    hearts(b.x, b.y, 5);
    popup(b.x, b.y - b.r * 0.3, t("pop"), 24, const Color(0xFFFFFFFF), const Color(0xFFFF4F8B), 0.9, 40);
    for (final o in balls) {
      if (hypot(o.x - b.x, o.y - b.y) < o.r + b.r + 50) {
        o.mood = "surprised";
        o.moodT = 0.5;
        o.restT = 0;
      }
    }
    popArmed = false;
    sfx.popBall(b.level, normPan(b.x));
    onEvent("popped");
  }

  void startFever() {
    fever = feverTime;
    meter = 1;
    popup(worldW / 2, 380, t("feverTitle"), 38, const Color(0xFFFFFFFF), const Color(0xFFFF4F8B), 1.6, 30);
    popup(worldW / 2, 420, t("double"), 20, const Color(0xFFFFF6B8), const Color(0xFF8A4FD6), 1.6, 30);
    for (final o in balls) {
      o.mood = "joy";
      o.moodT = 1.2;
      if (!o.covered && o.hopT < 0) {
        o.hopT = 0;
        o.hopH = o.r * 0.2;
      }
    }
    sfx.fever(true);
    onEvent("fever");
  }

  /* ---------------------------------------------------------- revive */

  void revive() {
    if (phase != "revive") return;
    revived = true;
    const limit = dangerY + 170;
    final doomed = balls.where((b) => b.y - b.r < limit).toList();
    if (doomed.length < 4) {
      for (final b in [...balls]..sort((a, c) => a.y.compareTo(c.y))) {
        if (doomed.length >= 4) break;
        if (!doomed.contains(b)) doomed.add(b);
      }
    }
    var i = 0;
    for (final b in doomed) {
      balls.remove(b);
      burst(b.x, b.y, b.level, b.r * 0.8);
      sfx.pop(i++);
    }
    for (final o in balls) {
      o.mood = "joy";
      o.moodT = 1;
      o.restT = 0;
    }
    dangerT = 0;
    warnBeep = 0;
    sfx.yay();
    setPhase("playing");
  }

  void declineRevive() {
    if (phase != "revive") return;
    endGame();
  }

  /* ---------------------------------------------------------- moods */

  String moodOf(Ball b) {
    if (b.moodT > 0) return b.mood;
    if (b.danger && dangerT > 0.35) return "worried";
    if (b.fresh) return "surprised";
    if (b.hopT >= hopPrep) return "joy";
    if (b.winkT > 0) return "wink";
    if (b.restT > b.sleepAt) return "sleepy";
    return "happy";
  }

  /* ---------------------------------------------------------- render */

  double landingY(double x, double r) {
    const left = wall + 3, right = worldW - wall - 3, floor = worldH - floorInset - wall * 0.6;
    const cxL = left + jarCornerR, cxR = right - jarCornerR;
    const cyB = floor - jarCornerR;
    var y = floor - r;
    final maxD = math.max(0.0, jarCornerR - r);
    if (x < cxL) {
      final dx = x - cxL;
      if (dx.abs() <= maxD) y = cyB + math.sqrt(maxD * maxD - dx * dx);
    } else if (x > cxR) {
      final dx = x - cxR;
      if (dx.abs() <= maxD) y = cyB + math.sqrt(maxD * maxD - dx * dx);
    }
    for (final b in balls) {
      if (b.fresh) continue;
      final dx = b.x - x;
      final rs = b.r + r;
      if (dx < rs && dx > -rs) {
        final hy = b.y - math.sqrt(rs * rs - dx * dx);
        if (hy < y) y = hy;
      }
    }
    return y;
  }

  void render(Canvas ctx, double k) {
    ctx.save();
    ctx.scale(k, k);
    if (shake > 0.2) ctx.translate((rnd.nextDouble() - 0.5) * shake, (rnd.nextDouble() - 0.5) * shake);
    final inRun = phase == "playing" || phase == "paused" || phase == "revive" || phase == "ending";
    final held = (phase == "playing" || phase == "paused") && currentLevel != null;
    final bobPh = time * 3.4;
    final bob = -7 * math.sin(bobPh).abs() + 3;
    final heldR = held ? levels[currentLevel!].radius * easeOutBack(heldT) : 0.0;
    if (held) drawSpotlight(ctx, heldX, holdY + bob, heldR);
    drawJarBack(ctx);
    if (inRun) drawDanger(ctx);
    if (held && phase == "playing") drawGuide(ctx, currentLevel!);
    ctx.save();
    traceJarClip(ctx);
    ctx.clipPath(_jarClipPath);
    for (final b in balls) {
      var lookX = 0.0, lookY = 0.0;
      if (held) {
        lookX = clampv((heldX - b.x) / 150, -1, 1);
        lookY = clampv((holdY - b.y) / 240, -1, 0.4);
      }
      final v = visual(b);
      final off = b.sq * b.r;
      if (b.golden) drawGoldAura(ctx, b.x, b.y + v.dy, b.r, b.id);
      if (popArmed) {
        ctx.drawCircle(Offset(b.x, b.y + v.dy), b.r * 1.08, stroke(const Color(0xFFFF4F8B), 2.5));
      }
      drawFloofy(ctx, b.level, b.x + b.sqNx * off, b.y + b.sqNy * off + v.dy, b.r,
          rotation: b.angle, tilt: 0.85 * tanh(b.tilt / 0.85), mood: moodOf(b), eyeOpen: b.blinkT > 0 ? 0.1 : 1, lookX: lookX, lookY: lookY, squish: b.sq, squishAngle: math.atan2(b.sqNy, b.sqNx), scaleX: v.sx, scaleY: v.sy, time: time + b.id * 0.37, skin: b.rainbow ? rainbowSkin() : null, wild: b.rainbow);
      if (b.golden) drawGoldSparkles(ctx, b.x, b.y + v.dy, b.r, b.id);
    }
    ctx.restore();
    if (held) {
      final level = currentLevel!;
      final sq = () { final bp = math.sin(bobPh).abs(); return bp < 0.25 ? (0.25 - bp) * 0.44 : -0.035 * math.sin(bp * math.pi); }();
      if (currentGolden) drawGoldAura(ctx, heldX, holdY + bob, heldR, 0);
      drawFloofy(ctx, level, heldX, holdY + bob, heldR,
          mood: dangerT > 0.35 ? "worried" : "happy", lookY: 1, eyeOpen: time % 3.6 < 0.12 ? 0.1 : 1, tilt: clampv((aimX - heldX) * 0.012, -0.35, 0.35), scaleX: 1 + sq, scaleY: 1 - sq, time: time, skin: currentRainbow ? rainbowSkin() : null, wild: currentRainbow);
      if (currentGolden) drawGoldSparkles(ctx, heldX, holdY + bob, heldR, 0);
    }
    drawParticles(ctx);
    drawJarFront(ctx);
    if (popArmed && phase == "playing") {
      final hint = t("tapPop");
      popupText(ctx, hint, worldW / 2, 140, 19, const Color(0xFFFFFFFF), const Color(0xFFFF4F8B), 0.75 + 0.25 * math.sin(time * 6));
    }
    drawPopups(ctx);
    ctx.restore();
  }

  /* ---------------------------------------------------------- visual helpers */

  ({double dy, double sx, double sy}) visual(Ball b) {
    var sx = 1.0, sy = 1.0, dy = 0.0;
    final sleepy = b.restT > b.sleepAt;
    final br = math.sin(b.breathPh) * (sleepy ? 0.05 : 0.038);
    sy *= 1 + br;
    sx *= 1 - br * 0.8;
    dy -= b.r * br;
    sy *= 1 - b.press;
    sx *= 1 + b.press * 0.9;
    dy += b.r * b.press * 0.5;
    if (b.hopT >= 0) {
      if (b.hopT < hopPrep) {
        final q = math.sin(math.pi * b.hopT / hopPrep) * 0.12;
        sy *= 1 - q;
        sx *= 1 + q;
        dy += b.r * q;
      } else {
        final u = (b.hopT - hopPrep) / hopAir;
        dy -= b.hopH * 4 * u * (1 - u);
        final st = 0.1 * math.sin(math.pi * u);
        sy *= 1 + st;
        sx *= 1 - st * 0.8;
      }
    }
    if (!b.contact) {
      final sp = math.sqrt(b.vx * b.vx + b.vy * b.vy);
      final st = clampv((sp - 260) / 2800, 0, 0.12);
      sy *= 1 + st;
      sx *= 1 - st * 0.75;
    }
    return (dy: dy, sx: sx, sy: sy);
  }

  int rainbowSkin() => activeCollection == "floofies" ? 16 : 17;

  final _jarClipPath = Path();
  void traceJarClip(Canvas ctx) {
    const inset = 1.5, L = wall - 2 + inset, R = worldW - wall + 2 - inset, B = worldH - floorInset - inset;
    const neckY = 92.0, shoulderY = 128.0, neckInset = 12.0;
    final cr = math.max(12.0, jarCornerR - inset);
    _jarClipPath.reset();
    _jarClipPath
      ..moveTo(0, 0)
      ..lineTo(worldW, 0)
      ..lineTo(worldW, 76)
      ..lineTo(R - neckInset, 76)
      ..lineTo(R - neckInset, neckY)
      ..cubicTo(R - neckInset, neckY + 14, R, shoulderY - 12, R, shoulderY)
      ..lineTo(R, B - cr)
      ..quadraticBezierTo(R, B, R - cr, B)
      ..lineTo(L + cr, B)
      ..quadraticBezierTo(L, B, L, B - cr)
      ..lineTo(L, shoulderY)
      ..cubicTo(L, shoulderY - 12, L + neckInset, neckY + 14, L + neckInset, neckY)
      ..lineTo(L + neckInset, 76)
      ..lineTo(0, 76)
      ..close();
  }

  void drawSpotlight(Canvas ctx, double x, double y, double r) {
    if (r < 2) return;
    ctx.save();
    ctx.drawCircle(Offset(x, y), r * 2.4, Paint()..shader = Gradient.radial(Offset(x, y), r * 2.4, [const Color(0xB3FFFFF0), const Color(0x47FFFAD7), const Color(0x00FFFAD7)], [0, 0.5, 1]));
    final drift = (time * 16) % 12;
    for (var i = 0; i < 3; i++) {
      final rad = r + 9 + i * 12 + drift;
      final a = 0.6 * (1 - (i * 12 + drift) / 40);
      if (a <= 0) continue;
      ctx.drawArc(Rect.fromCircle(center: Offset(x, y + 4), radius: rad), math.pi * 1.13, math.pi * 0.74, false, stroke(Color.fromRGBO(255, 255, 255, a), 3 - i * 0.6));
    }
    ctx.restore();
  }

  void drawJarBack(Canvas ctx) {
    ctx.save();
    const L = wall - 2, R = worldW - wall + 2, B = worldH - floorInset;
    const neckL = L + 12, neckR = R - 12;
    ctx.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(neckL - 8, 70, neckR - neckL + 16, 24), const Radius.circular(12)),
        Paint()..shader = Gradient.linear(Offset(0, 70), Offset(0, 96), [const Color(0xB3FFFFFF), const Color(0x59FFE296), const Color(0x8CFFFFFF)], [0, 0.5, 1]));
    traceJarBody(ctx, 0);
    ctx.drawPath(_jarBodyPath, Paint()..shader = Gradient.linear(Offset(0, 92), Offset(0, B), [const Color(0x42FFFFFF), const Color(0x33FFFAEB), const Color(0x57CEBCFF)], [0, 0.6, 1]));
    ctx.save();
    ctx.clipPath(_jarBodyPath);
    ctx.drawRect(Rect.fromLTWH(L, 92, R - L, B - 92), Paint()..shader = Gradient.linear(Offset(L, 0), Offset(R, 0), [const Color(0x6BFFFFFF), const Color(0x14FFFFFF), const Color(0x14FFFFFF), const Color(0x66FFFFFF)], [0, 0.12, 0.88, 1]));
    ctx.drawArc(Rect.fromCenter(center: Offset(worldW / 2, B - 26), width: (R - L) / 2 - 16, height: 20), math.pi, math.pi, false, stroke(const Color(0x73FFFFFF), 2));
    ctx.restore();
    ctx.restore();
  }

  final _jarBodyPath = Path();
  void traceJarBody(Canvas ctx, double inset) {
    final L = wall - 2 + inset, R = worldW - wall + 2 - inset, B = worldH - floorInset - inset;
    const neckY = 92.0, shoulderY = 128.0, neckInset = 12.0;
    final cr = math.max(12.0, jarCornerR - inset);
    _jarBodyPath.reset();
    _jarBodyPath
      ..moveTo(L + neckInset, neckY)
      ..cubicTo(L + neckInset, neckY + 14, L, shoulderY - 12, L, shoulderY)
      ..lineTo(L, B - cr)
      ..quadraticBezierTo(L, B, L + cr, B)
      ..lineTo(R - cr, B)
      ..quadraticBezierTo(R, B, R, B - cr)
      ..lineTo(R, shoulderY)
      ..cubicTo(R, shoulderY - 12, R - neckInset, neckY + 14, R - neckInset, neckY);
  }

  void drawJarFront(Canvas ctx) {
    ctx.save();
    const L = wall - 2, R = worldW - wall + 2, B = worldH - floorInset;
    const neckL = L + 12, neckR = R - 12;
    const cr = jarCornerR;
    ctx.save();
    traceJarBody(ctx, 0);
    ctx.clipPath(_jarBodyPath);
    ctx.drawRect(Rect.fromLTWH(L, B - 30, R - L, 32), Paint()..shader = Gradient.linear(Offset(0, B - 30), Offset(0, B), [const Color(0x00C4AAFF), const Color(0x80B89CFF), const Color(0xC79270EC)], [0, 0.35, 1]));
    ctx.drawArc(Rect.fromCenter(center: Offset(worldW / 2, B - 26), width: (R - L) / 2 - 16, height: 20), 0, math.pi, false, stroke(const Color(0xBFFFFFFF), 2.2));
    ctx.drawLine(Offset(L + 17, 150), Offset(L + 17, B - cr - 30), stroke(const Color(0x99FFFFFF), 9));
    ctx.drawLine(Offset(L + 31, 160), Offset(L + 31, 300), stroke(const Color(0x66FFFFFF), 3.5));
    ctx.drawLine(Offset(R - 15, 160), Offset(R - 15, B - cr - 20), stroke(const Color(0x59FFFFFF), 4));
    ctx.drawArc(Rect.fromLTWH(L + 10, 100, 30, 46), math.pi * 0.5, math.pi * 0.8, false, stroke(const Color(0xB3FFFFFF), 4));
    ctx.restore();
    traceJarBody(ctx, 0);
    ctx.drawPath(_jarBodyPath, stroke(const Color(0xEBFFFFFF), 3.4));
    traceJarBody(ctx, 3);
    ctx.drawPath(_jarBodyPath, stroke(const Color(0x61FFC450), 1.6));
    ctx.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(neckL - 8, 70, neckR - neckL + 16, 24), const Radius.circular(12)), stroke(const Color(0xF5FFFFFF), 2.6));
    ctx.drawLine(Offset(neckL + 4, 75), Offset(neckR - 40, 75), stroke(const Color(0xE6FFFFFF), 3));
    ctx.drawLine(Offset(neckL + 2, 90), Offset(neckR - 2, 90), stroke(const Color(0x8CFFBA3C), 2));
    ctx.restore();
  }

  void drawDanger(Canvas ctx) {
    final warn = clampv(dangerT / dangerLimit, 0, 1);
    final pulse = 0.5 + 0.5 * math.sin(time * 11);
    const x0 = wall + 14, x1 = worldW - wall - 14;
    final hot = warn > 0.04;
    if (hot) {
      ctx.drawRect(Rect.fromLTWH(wall, dangerY - 24, worldW - wall * 2, 94), Paint()..shader = Gradient.linear(Offset(0, dangerY - 24), Offset(0, dangerY + 70), [Color.fromRGBO(255, 72, 118, 0.12 + 0.3 * warn + 0.08 * pulse * warn), const Color(0x00FF4876)], [0, 1]));
    }
    ctx.save();
    final p = stroke(hot ? Color.fromRGBO(255, 72, 118, 0.6 + 0.4 * pulse) : const Color(0x94FF8CAE), 2.6);
    final dash = Path();
    for (var x = x0; x < x1; x += 17) {
      dash.moveTo(x, dangerY);
      dash.lineTo(x + 8, dangerY);
    }
    ctx.drawPath(dash, p);
    if (hot) {
      ctx.drawLine(Offset(x0, dangerY), Offset(x0 + (x1 - x0) * warn, dangerY), stroke(const Color(0xFFFF477E), 4.8));
    }
    ctx.restore();
  }

  void drawGuide(Canvas ctx, int level) {
    final r = levels[level].radius;
    final x = heldX;
    final ly = landingY(x, r);
    final top = holdY + r + 7;
    ctx.save();
    if (ly - r - 3 > top) {
      final p = Path();
      for (var y = top; y < ly - r - 3; y += 11) {
        p.addOval(Rect.fromCircle(center: Offset(x, y), radius: 1.5));
      }
      ctx.drawPath(p, fillWith(const Color(0x94FF7AA2)));
    }
    if (ly - r > holdY + r * 0.6) {
      ctx.drawCircle(Offset(x, ly), math.max(1.0, r - 1.5), fillWith(const Color(0x6BFFFFFF)));
      ctx.drawCircle(Offset(x, ly), math.max(1.0, r - 1.5), stroke(const Color(0x8CFF7AA2), 2));
    }
    ctx.restore();
  }

  void drawGoldAura(Canvas ctx, double x, double y, double r, int seed) {
    final pulse = 0.85 + 0.15 * math.sin(time * 5 + seed);
    ctx.drawCircle(Offset(x, y), r * 1.6, Paint()..shader = Gradient.radial(Offset(x, y), r * 1.55 * pulse, [const Color(0x8CFFD63C), const Color(0x00FFD63C)], [0, 1]));
  }

  void drawGoldSparkles(Canvas ctx, double x, double y, double r, int seed) {
    for (var i = 0; i < 3; i++) {
      final a = time * 1.6 + (i * tau) / 3 + seed;
      final s = (0.08 + 0.05 * math.sin(time * 4 + i)) * r;
      star5(ctx, x + math.cos(a) * r * 1.05, y + math.sin(a) * r * 1.05, s, fillWith(const Color(0xFFFFF3A0)), time * 2 + i);
    }
  }

  void drawParticles(Canvas ctx) {
    if (particles.isEmpty) return;
    ctx.save();
    for (final p in particles) {
      final t2 = p.life / p.max;
      if (p.size <= 0.3) continue;
      if (p.kind == 0) {
        ctx.drawCircle(Offset(p.x, p.y), p.size, fillWith(p.color.withOpacity(math.min(1.0, t2 * 1.6))));
      } else if (p.kind == 1) {
        star5(ctx, p.x, p.y, p.size, fillWith(p.color.withOpacity(math.min(1.0, t2 * 2))), p.rot);
      } else if (p.kind == 2) {
        ctx.drawCircle(Offset(p.x, p.y), p.size, stroke(p.color.withOpacity(t2 * 0.7), 2 + t2 * 5));
      } else if (p.kind == 4) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        drawHeartAt(ctx, 0, 0, p.size, fillWith(p.color.withOpacity(math.min(1.0, t2 * 2))));
        ctx.restore();
      } else if (p.kind == 5) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, (math.cos(p.rot * 1.7)).abs() * 0.8 + 0.2);
        ctx.drawRect(Rect.fromCenter(center: Offset.zero, width: p.size, height: p.size * 0.6), fillWith(p.color.withOpacity(math.min(1.0, t2 * 2.5))));
        ctx.restore();
      } else if (p.kind == 6) {
        final k = math.sin(math.pi * (1 - t2));
        star5(ctx, p.x, p.y, p.size * (0.4 + k * 0.8), fillWith(p.color.withOpacity(k)), p.rot);
      } else {
        ctx.drawPath(Path()
          ..moveTo(p.x - math.cos(p.rot) * p.size * 0.5, p.y - math.sin(p.rot) * p.size * 0.5)
          ..quadraticBezierTo(p.x - math.sin(p.rot) * p.size * 0.28, p.y + math.cos(p.rot) * p.size * 0.28, p.x + math.cos(p.rot) * p.size * 0.5, p.y + math.sin(p.rot) * p.size * 0.5), stroke(p.color.withOpacity(math.min(1.0, t2 * 1.7)), 2.1));
      }
    }
    ctx.restore();
  }

  void drawPopups(Canvas ctx) {
    if (popups.isEmpty) return;
    for (final p in popups) {
      final t2 = 1 - p.life / p.max;
      final scale = t2 < 0.16 ? easeOutBack(t2 / 0.16) : 1.0;
      final alpha = t2 > 0.7 ? (1 - t2) / 0.3 : 1.0;
      final y = p.y - p.rise * (1 - math.pow(1 - t2, 2));
      final size = p.size * math.max(0.05, scale);
      popupText(ctx, p.text, p.x, y, size, p.fill, p.stroke, clampv(alpha, 0, 1));
    }
  }

  void popupText(Canvas ctx, String text, double x, double y, double size, Color fill, Color strokeCol, double alpha) {
    final tp = TextPainter(
      text: TextSpan(text: text, style: TextStyle(fontSize: size, fontWeight: FontWeight.w700, foreground: Paint()
        ..color = fill
        ..strokeWidth = math.max(3, size * 0.26)
        ..strokeJoin = StrokeJoin.round, backgroundColor: strokeCol)),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(ctx, Offset(x - tp.width / 2, y - tp.height / 2));
    final tp2 = TextPainter(text: TextSpan(text: text, style: TextStyle(fontSize: size, fontWeight: FontWeight.w700, color: fill)), textDirection: TextDirection.ltr)..layout();
    tp2.paint(ctx, Offset(x - tp2.width / 2, y - tp2.height / 2));
  }

  void poofAll() {
    final many = balls.length > 14;
    for (final b in balls) {
      burst(b.x, b.y, b.level, b.r * (many ? 0.4 : 0.7));
    }
    balls.clear();
  }
}

const confetti = [Color(0xFFFF5C9D), Color(0xFFFFD84A), Color(0xFF5BC0FF), Color(0xFF7ED957), Color(0xFFB47BFF), Color(0xFFFF8A4C), Color(0xFFFFFFFF)];
