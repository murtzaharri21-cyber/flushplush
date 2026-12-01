// Port of src/game/sprites.ts – builds each plushie's furry body once and
// caches it as an image, so per-frame drawing is a single fast drawImage.
import 'dart:math' as math;
import 'dart:ui' as ui;
import 'package:flutter/painting.dart';
import 'config.dart';
import 'faces.dart' as faces;

const tau = math.pi * 2;

class Sprite {
  final ui.Image img;
  final double size; // side in world units at the native radius
  const Sprite(this.img, this.size);
}

final _cache = <String, Sprite>{};

void resetSprites() => _cache.clear();

Sprite getSprite(int level) => _cache['$level'] ??= buildSprite(level, 1);

/// Deterministic per-level random source so every plushie always looks the same.
class Rng {
  int a;
  Rng(int seed) : a = seed & 0x7fffffff;
  double next() {
    a = (a * 1103515245 + 12345) & 0x7fffffff;
    return a / 0x80000000;
  }
}

double clamp(double v, double lo, double hi) => v < lo ? lo : v > hi ? hi : v;

/// Fur colours of a plushie: a short ramp between its two colours, or a rainbow.
List<List<double>> paletteOf(LevelDef d) {
  if (d.pattern == Pattern.rainbow) {
    return [for (var i = 0; i < 8; i++) [(d.h + i * 45) % 360, d.s, d.l]];
  }
  return [for (var i = 0; i < 4; i++) _mix(d.h, d.s, d.l, d.h2, d.s2, d.l2, i / 3)];
}

List<double> _mix(double h, double s, double l, double h2, double s2, double l2, double k) {
  final dh = ((h2 - h + 540) % 360) - 180;
  return [(h + dh * k + 360) % 360, s + (s2 - s) * k, l + (l2 - l) * k];
}

Sprite buildSprite(int level, double scale) {
  final d = levels[level];
  final R = d.radius * scale;
  final hairLen = clamp(R * 0.21, 5.0, 36.0);
  final size = ((R + hairLen * 1.75) * 2 + 6).ceil();
  final half = size / 2;
  final rnd = Rng(9001 + level * 7919);
  final width = clamp(R * 0.0088, 0.8, 1.6);
  final pal = paletteOf(d);
  final HS = pal.length;

  const NB = 8;
  const offMin = -28, offMax = 16;
  double offOf(int i) => offMin + (offMax - offMin) * i / (NB - 1);
  int bucketOf(double o) => clamp(((o - offMin) / (offMax - offMin) * (NB - 1)).round().toDouble(), 0, NB - 1).toInt();
  Color colour(int c, int b, double a) {
    final p = pal[c];
    return hsla(p[0].roundToDouble(), p[1].roundToDouble(), clamp((p[2] + offOf(b)).round().toDouble(), 8, 97), a);
  }

  // ---------- hair paths, bucketed by depth band × colour × shade ----------
  final patches = <List<double>>[];
  for (var i = 0; i < 6; i++) {
    final a = rnd.next() * tau;
    final dd = math.sqrt(rnd.next()) * R * 0.8;
    patches.add([math.cos(a) * dd, math.sin(a) * dd, R * (0.2 + rnd.next() * 0.2)]);
  }
  int colourOf(double x, double y, double rr) {
    final a = math.atan2(y, x);
    double m;
    switch (d.pattern) {
      case Pattern.tips:
        m = (rr - 0.4) / 0.5 + (rnd.next() - 0.5) * 0.4;
        break;
      case Pattern.patch:
        m = (rnd.next() - 0.5) * 0.4;
        for (final p in patches) {
          final dx = x - p[0], dy = y - p[1];
          if (dx * dx + dy * dy < p[2] * p[2] * (0.75 + rnd.next() * 0.5)) {
            m += 1;
            break;
          }
        }
        break;
      case Pattern.half:
        m = 0.5 + ((x * 0.55 + y * 0.83) / R) * 1.4 + (rnd.next() - 0.5) * 0.3;
        break;
      case Pattern.swirl:
        m = 0.5 + 0.5 * math.sin(a * 3 + rr * 6) + (rnd.next() - 0.5) * 0.25;
        break;
      case Pattern.stripes:
        m = (math.sin((x / R) * math.pi * 2.4) > 0.45 ? 1 : 0) + (rnd.next() - 0.5) * 0.3;
        break;
      case Pattern.bands:
        m = (math.sin((y / R) * math.pi * 2.3 + 0.6) > 0.3 ? 1 : 0) + (rnd.next() - 0.5) * 0.3;
        break;
      case Pattern.rainbow:
        final k = (((a / tau + rr * 0.35 + (rnd.next() - 0.5) * 0.05) % 1) + 1) % 1;
        return math.min(HS - 1, (k * HS).floor());
    }
    return clamp(m.round() * (HS - 1), 0, HS - 1).toInt();
  }

  List<List<ui.Path>> grid() {
    return [for (var c = 0; c < HS; c++) [for (var b = 0; b < NB; b++) ui.Path()]];
  }

  void quads(ui.Path p, double x, double y, double dir, double len, double bend) {
    final ex = x + math.cos(dir) * len, ey = y + math.sin(dir) * len;
    p.moveTo(x, y);
    p.quadraticBezierTo((x + ex) / 2 - math.sin(dir) * bend, (y + ey) / 2 + math.cos(dir) * bend, ex, ey);
  }

  // 0. soft aura of extra-long wisps
  final aura = grid();
  final auraCount = ((tau * R) / width * 0.9).round();
  for (var i = 0; i < auraCount; i++) {
    final a = rnd.next() * tau;
    final rho = R * (0.86 + rnd.next() * 0.12);
    final x = math.cos(a) * rho, y = math.sin(a) * rho;
    final dir = a + (rnd.next() - 0.5) * 0.9;
    final len = hairLen * (1.05 + rnd.next() * 0.65);
    quads(aura[colourOf(x, y, rho / R)][bucketOf(-4 + (rnd.next() - 0.5) * 20)], x, y, dir, len, (rnd.next() - 0.5) * len * 0.7);
  }

  // 1. fuzzy halo
  final haloO = grid(), haloI = grid();
  final haloCount = ((tau * R) / width * 3.4).round();
  for (var i = 0; i < haloCount; i++) {
    final a = rnd.next() * tau;
    final rho = R * (0.82 + rnd.next() * 0.17);
    final x = math.cos(a) * rho, y = math.sin(a) * rho;
    final dir = a + (rnd.next() - 0.5) * 0.75;
    final len = hairLen * (0.6 + rnd.next() * 0.95);
    final c = colourOf(x, y, rho / R);
    final b = bucketOf(-8 + (rnd.next() - 0.5) * 24);
    quads(haloO[c][b], x, y, dir, len, (rnd.next() - 0.5) * len * 0.6);
    quads(haloI[c][b], x, y, dir, len * 0.58, (rnd.next() - 0.5) * len * 0.4);
  }

  // 2. body hairs, rim → centre
  const BANDS = 5;
  final body = [for (var i = 0; i < BANDS; i++) grid()];
  final bodyCount = clamp(R * R * 0.7, 1400, 90000).round();
  for (var i = 0; i < bodyCount; i++) {
    final rr = math.sqrt(rnd.next()) * 0.995;
    final z = math.sqrt(1 - rr * rr);
    final a = rnd.next() * tau;
    final x = math.cos(a) * rr * R, y = math.sin(a) * rr * R;
    final dir = a + (rnd.next() - 0.5) * (0.55 + 2.4 * z);
    final len = hairLen * (0.2 + 0.8 * rr) * (0.6 + rnd.next() * 0.8);
    var o = 9 * (z - 0.55) + (rnd.next() - 0.5) * 24;
    if (rnd.next() < 0.12) o += 12;
    final band = math.min(BANDS - 1, ((1 - rr) * BANDS * 1.25).floor());
    quads(body[band][colourOf(x, y, rr)][bucketOf(o)], x, y, dir, len, (rnd.next() - 0.5) * len * 0.6);
  }

  // clumped tufts like plush fabric
  final tuftCount = clamp(R * R * 0.035, 60, 4600).round();
  for (var i = 0; i < tuftCount; i++) {
    final rr = math.sqrt(rnd.next()) * 0.97;
    final z = math.sqrt(1 - rr * rr);
    final a = rnd.next() * tau;
    final tx = math.cos(a) * rr * R, ty = math.sin(a) * rr * R;
    final dir = a + (rnd.next() - 0.5) * (0.5 + 2 * z);
    final curl = (rnd.next() - 0.5) * 0.9;
    final base = hairLen * (0.3 + 0.7 * rr) * (0.7 + rnd.next() * 0.5);
    final c = colourOf(tx, ty, rr);
    final band = math.min(BANDS - 1, ((1 - rr) * BANDS * 1.25).floor());
    final strands = 6 + (rnd.next() * 5).floor();
    for (var k = 0; k < strands; k++) {
      final x = tx + (rnd.next() - 0.5) * width * 7;
      final y = ty + (rnd.next() - 0.5) * width * 7;
      final len = base * (0.6 + rnd.next() * 0.5);
      final dd = dir + (rnd.next() - 0.5) * 0.25;
      quads(body[band][c][bucketOf(9 * (z - 0.55) + 4 + (rnd.next() - 0.5) * 16)], x, y, dd, len, curl * len * 0.5);
    }
  }

  // glossy strays
  final gloss = ui.Path();
  final glossCount = (bodyCount * 0.06).round();
  for (var i = 0; i < glossCount; i++) {
    final rr = math.sqrt(rnd.next()) * 0.97;
    final a = rnd.next() * tau;
    final x = math.cos(a) * rr * R, y = math.sin(a) * rr * R;
    final dir = a + (rnd.next() - 0.5) * 1.6;
    final len = hairLen * (0.3 + 0.7 * rr) * (0.5 + rnd.next() * 0.7);
    gloss.moveTo(x, y);
    gloss.lineTo(x + math.cos(dir) * len, y + math.sin(dir) * len);
  }

  // ---------- bake to one image ----------
  final rec = ui.PictureRecorder();
  final c = ui.Canvas(rec);
  c.translate(half, half);

  final core = ui.Paint()
    ..shader = ui.Gradient.radial(const ui.Offset(0, 0), R, [
      hsla(pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][0], pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][1], math.min(94, pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][2] + 4)),
      hsla(pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][0], pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][1], pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][2]),
      hsla(pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][0], (pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][1] * 0.92).roundToDouble(), math.max(16, pal[d.pattern == Pattern.tips ? 0 : HS ~/ 2][2] - 16)),
    ], [0, 0.7, 1]);
  c.drawCircle(ui.Offset.zero, R * 0.96, core);

  void stroke(List<List<ui.Path>> paths, double w, double alpha) {
    for (var ci = 0; ci < HS; ci++) {
      for (var bi = 0; bi < NB; bi++) {
        final p = ui.Paint()
          ..style = ui.PaintingStyle.stroke
          ..strokeWidth = w
          ..strokeCap = ui.StrokeCap.round
          ..color = colour(ci, bi, alpha);
        c.drawPath(paths[ci][bi], p);
      }
    }
  }

  stroke(aura, width * 0.75, 0.2);
  stroke(haloO, width * 0.85, 0.4);
  stroke(haloI, width, 0.95);
  for (var band = 0; band < BANDS; band++) {
    for (var ci = 0; ci < HS; ci++) {
      for (var bi = 0; bi < NB; bi++) {
        final p = ui.Paint()
          ..style = ui.PaintingStyle.stroke
          ..strokeWidth = width
          ..strokeCap = ui.StrokeCap.round
          ..color = colour(ci, bi, 0.92);
        c.drawPath(body[band][ci][bi], p);
      }
    }
  }
  c.drawPath(gloss, ui.Paint()
    ..style = ui.PaintingStyle.stroke
    ..strokeWidth = width * 0.7
    ..color = const Color.fromARGB(87, 255, 255, 255));

  // lighting baked in (multiply shadow + screen sheen)
  c.saveLayer(null, ui.Paint()..blendMode = ui.BlendMode.multiply);
  c.drawRect(ui.Rect.fromLTRB(-half, -half, half, half), ui.Paint()..shader = ui.Gradient.radial(ui.Offset(-R * 0.3, -R * 0.36), R * 1.42, [
    const Color(0xFFFFFFFF), const Color(0xFFFFFFFF),
    hsla(d.h, (d.s * 0.5).roundToDouble(), math.max(40, d.l - 10)),
    hsla(d.h, (d.s * 0.55).roundToDouble(), math.max(24, d.l - 30)),
  ], [0, 0.48, 0.8, 1]));
  c.restore();
  c.saveLayer(null, ui.Paint()..blendMode = ui.BlendMode.screen);
  c.drawRect(ui.Rect.fromLTRB(-half, -half, half, half), ui.Paint()..shader = ui.Gradient.radial(ui.Offset(-R * 0.34, -R * 0.42), R * 0.82, [
    const Color.fromARGB(140, 255, 255, 255), const Color.fromARGB(46, 255, 255, 255), const Color.fromARGB(0, 255, 255, 255)
  ], [0, 0.5, 1]));
  c.restore();
  // rim fade so the fluff melts into the background
  c.saveLayer(null, ui.Paint()..blendMode = ui.BlendMode.dstIn);
  c.drawRect(ui.Rect.fromLTRB(-half, -half, half, half), ui.Paint()..shader = ui.Gradient.radial(ui.Offset.zero, R * 1.06, [const Color(0xFF000000), const Color(0x00000000)], [0.9, 1]));
  c.restore();

  final img = rec.endRecording().toImageSync(size, size);
  return Sprite(img, size / scale);
}

// ---------------------------------------------------------------------------
// drawFloofy – assembles sprite image + plush parts + face + number.
// ---------------------------------------------------------------------------

void drawFloofy(
  Canvas ctx,
  int level,
  double x,
  double y,
  double r, {
  double rotation = 0,
  double tilt = 0,
  String mood = "happy",
  double eyeOpen = 1,
  double lookX = 0,
  double lookY = 0,
  double squish = 0,
  double squishAngle = math.pi / 2,
  double scaleX = 1,
  double scaleY = 1,
  double time = 0,
  double alpha = 1,
  bool plain = false,
  bool number = true,
  int? skin,
  bool wild = false,
}) {
  if (r <= 0.5) return;
  final def = levels[skin ?? level];
  final sp = getSprite(skin ?? level);
  final k = r / def.radius;
  final size = sp.size * k;
  final hs = size / 2;

  ctx.save();
  ctx.translate(x, y);
  if (alpha != 1) ctx.drawImage(sp.img, Offset(-hs, -hs), Paint()..color = Color.fromRGBO(255, 255, 255, alpha));

  final sq = squish;
  if (sq.abs() > 0.004) {
    ctx.rotate(squishAngle);
    ctx.scale(1 - sq, 1 + sq);
    ctx.rotate(-squishAngle);
  }
  if (scaleX != 1 || scaleY != 1) ctx.scale(scaleX, scaleY);

  if (rotation != 0) {
    ctx.save();
    ctx.rotate(rotation);
    ctx.drawImageRect(sp.img, Rect.fromLTWH(0, 0, sp.img.width.toDouble(), sp.img.height.toDouble()), Rect.fromLTWH(-hs, -hs, size, size), Paint());
    ctx.restore();
  } else {
    ctx.drawImageRect(sp.img, Rect.fromLTWH(0, 0, sp.img.width.toDouble(), sp.img.height.toDouble()), Rect.fromLTWH(-hs, -hs, size, size), Paint());
  }

  if (!plain) {
    final showNumber = number;
    if (tilt != 0) ctx.rotate(tilt);
    faces.drawBackExtras(ctx, def, r, time, false);
    faces.drawBodyParts(ctx, def, r, time);
    ctx.save();
    ctx.translate(lookX * 0.07 * r, (showNumber ? 0 : 0.12 * r) + lookY * 0.05 * r);
    faces.drawFaceParts(ctx, def, r);
    faces.drawFace(ctx, r, mood, eyeOpen, lookX, lookY, time, showNumber, def.plush);
    faces.drawTeeth(ctx, def, r);
    ctx.restore();
    faces.drawAccessory(ctx, def, r, true, time);
    faces.drawBackExtras(ctx, def, r, time, true);
    faces.drawAccessory(ctx, def, r, false, time);
    if (showNumber && wild) {
      final fs = r * 0.62;
      final tp = TextPainter(
        text: TextSpan(text: "?", style: TextStyle(fontSize: fs, fontWeight: FontWeight.w700, color: const Color(0xFFFFFFFF))),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(ctx, Offset(-tp.width / 2, r * 0.38 - tp.height / 2));
    } else if (showNumber) {
      final text = "${def.value.toInt()}";
      final fs = r * [0, 0.64, 0.56, 0.48, 0.4, 0.34][text.length].toDouble();
      final tp = TextPainter(
        text: TextSpan(text: text, style: TextStyle(fontSize: fs, fontWeight: FontWeight.w700, foreground: Paint()
          ..color = const Color(0xFFFFFFFF)
          ..strokeWidth = math.max(2.8, fs * 0.28)
          ..strokeJoin = StrokeJoin.round, backgroundColor: hsla(def.h, (def.s * 0.55).roundToDouble(), math.max(20, def.l - 44), 0.72))),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(ctx, Offset(-tp.width / 2, r * 0.43 - tp.height / 2));
      final tp2 = TextPainter(text: TextSpan(text: text, style: TextStyle(fontSize: fs, fontWeight: FontWeight.w700, color: const Color(0xFFFFFFFF))), textDirection: TextDirection.ltr)..layout();
      tp2.paint(ctx, Offset(-tp2.width / 2, r * 0.43 - tp2.height / 2));
    }
  }
  ctx.restore();
}
