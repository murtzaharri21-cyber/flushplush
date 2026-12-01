// Port of the face, accessory and plush-part painters from sprites.ts/plush.ts.
// Plush parts are vector shapes (fast) with soft gradients so they stay plush.
import 'dart:math' as math;
import 'dart:ui';
import 'package:flutter/painting.dart' hide Gradient;
import 'config.dart';

const tau = math.pi * 2;
const ink = Color(0xFF24121C);
Color hsl(List<double> c, [double a = 1]) => hsla(c[0], c[1], c[2], a);
double clamp(double v, double lo, double hi) => v < lo ? lo : v > hi ? hi : v;

Paint fill(Color c) => Paint()..color = c;
Paint stroke(Color c, double w) => Paint()
  ..color = c
  ..style = PaintingStyle.stroke
  ..strokeWidth = w
  ..strokeCap = StrokeCap.round
  ..strokeJoin = StrokeJoin.round;

void dot(Canvas c, double x, double y, double rx, double ry, [double rot = 0]) {
  c.save();
  c.translate(x, y);
  if (rot != 0) c.rotate(rot);
  c.drawOval(Rect.fromCenter(center: Offset.zero, width: math.max(0.4, rx * 2), height: math.max(0.4, ry * 2)), fill(ink));
  c.restore();
}

Path tri(List<List<double>> pts, double u) {
  final p = Path()..moveTo(pts[0][0] * u, pts[0][1] * u);
  for (var i = 1; i < pts.length; i++) {
    p.lineTo(pts[i][0] * u, pts[i][1] * u);
  }
  p.close();
  return p;
}

List<List<double>> mirror(List<List<double>> pts) => [for (final p in pts) [-p[0], p[1]]];

void drawHeart(Canvas c, double x, double y, double s) {
  final p = Path()
    ..moveTo(x, y + s * 0.62)
    ..cubicTo(x - s * 1.15, y - s * 0.1, x - s * 0.55, y - s * 0.95, x, y - s * 0.32)
    ..cubicTo(x + s * 0.55, y - s * 0.95, x + s * 1.15, y - s * 0.1, x, y + s * 0.62)
    ..close();
  c.drawPath(p, fill(const Color(0xFFFF3D7F)));
}

Paint fillWith(Color col) => Paint()..color = col;

void star5(Canvas c, double x, double y, double r, Paint p, [double rot = 0]) {
  final path = Path();
  for (var i = 0; i < 10; i++) {
    final rr = i % 2 == 1 ? r * 0.45 : r;
    final a = rot - math.pi / 2 + (i * math.pi) / 5;
    final px = x + math.cos(a) * rr, py = y + math.sin(a) * rr;
    if (i == 0) {
      path.moveTo(px, py);
    } else {
      path.lineTo(px, py);
    }
  }
  path.close();
  c.drawPath(path, p);
}

void drawHeartAt(Canvas c, double x, double y, double s, Paint p) {
  final path = Path()
    ..moveTo(x, y + s * 0.62)
    ..cubicTo(x - s * 1.15, y - s * 0.1, x - s * 0.55, y - s * 0.95, x, y - s * 0.32)
    ..cubicTo(x + s * 0.55, y - s * 0.95, x + s * 1.15, y - s * 0.1, x, y + s * 0.62)
    ..close();
  c.drawPath(path, p);
}

/// Move the pen to a point on the head (`ang` from straight up).
void onHead(Canvas c, double u, double ang, [double dist = 0.86]) {
  c.translate(math.sin(ang) * u * dist, -math.cos(ang) * u * dist);
  c.rotate(ang);
}

void crown(Canvas c, double u, double w, double hgt, List<Color> gems) {
  final y0 = -0.74 * u;
  final p = Path()
    ..moveTo(-w, y0)
    ..lineTo(-w, y0 - hgt * 0.55)
    ..lineTo(-w * 0.5, y0 - hgt * 0.25)
    ..lineTo(0, y0 - hgt)
    ..lineTo(w * 0.5, y0 - hgt * 0.25)
    ..lineTo(w, y0 - hgt * 0.55)
    ..lineTo(w, y0)
    ..close();
  c.drawPath(p, fillWith(const Color(0xFFFFD23F)));
  c.drawPath(p, stroke(const Color(0xFFD18A00), math.max(0.8, 0.03 * u)));
  c.drawCircle(Offset(-w, y0 - hgt * 0.55), 0.05 * u, fillWith(const Color(0xFFFFF2A6)));
  c.drawCircle(Offset(0, y0 - hgt), 0.05 * u, fillWith(const Color(0xFFFFF2A6)));
  c.drawCircle(Offset(w, y0 - hgt * 0.55), 0.05 * u, fillWith(const Color(0xFFFFF2A6)));
  for (var i = 0; i < gems.length; i++) {
    c.drawCircle(Offset(-w * 0.55 + (i * w * 1.1) / math.max(1, gems.length - 1), y0 - hgt * 0.16), 0.055 * u, fillWith(gems[i]));
  }
}

/// Accessories that sit ON TOP of the fur, or behind it (ears, antennae).
void drawAccessory(Canvas c, LevelDef def, double u, bool back, double time) {
  final a = def.acc;
  final isBack = a == Acc.catEars || a == Acc.bunnyEars || a == Acc.bearEars || a == Acc.antenna;
  if (isBack != back) return;
  final furCol = hsla(def.h, def.s, def.l);
  final furDark = hsla(def.h, (def.s * 0.8).roundToDouble(), math.max(20, def.l - 16));
  const pinkCol = Color(0xFFFF9FBD);
  final lw = math.max(0.8, 0.035 * u);
  c.save();
  switch (a) {
    case Acc.sprout:
      final sway = math.sin(time * 2.4) * 0.12;
      c.translate(0, -0.84 * u);
      c.rotate(sway);
      c.drawPath(Path()..moveTo(0, 0)..quadraticBezierTo(0.04 * u, -0.16 * u, 0, -0.3 * u), stroke(const Color(0xFF4CAF50), math.max(1, 0.05 * u)));
      for (final s in [-1.0, 1.0]) {
        c.drawOval(Rect.fromCenter(center: Offset(s * 0.13 * u, -0.32 * u), width: 0.3 * u, height: 0.15 * u), fillWith(const Color(0xFF7ED957)));
      }
      break;
    case Acc.bow:
    case Acc.heart:
    case Acc.star:
    case Acc.cherry:
    case Acc.flower:
      onHead(c, u, a == Acc.flower ? -0.6 : 0.6, 0.8);
      if (a == Acc.bow) {
        for (final s in [-1.0, 1.0]) {
          c.save();
          c.rotate(s * 0.35);
          c.drawOval(Rect.fromCenter(center: Offset(s * 0.16 * u, 0), width: 0.34 * u, height: 0.22 * u), fillWith(const Color(0xFFFF5C9D)));
          c.restore();
        }
        c.drawCircle(Offset.zero, 0.065 * u, fillWith(const Color(0xFFFF8CBC)));
      } else if (a == Acc.heart) {
        drawHeartAt(c, 0, 0, 0.17 * u, fillWith(const Color(0xFFFF3D6E)));
        c.drawCircle(Offset(-0.06 * u, -0.05 * u), 0.025 * u, fillWith(const Color(0xB3FFFFFF)));
      } else if (a == Acc.star) {
        star5(c, 0, 0, 0.17 * u, fillWith(const Color(0xFFFFD84A)), math.sin(time * 2) * 0.15);
        star5(c, 0, 0, 0.17 * u, stroke(const Color(0xFFF29A00), lw), math.sin(time * 2) * 0.15);
      } else if (a == Acc.cherry) {
        c.drawPath(Path()
          ..moveTo(-0.1 * u, 0.05 * u)
          ..quadraticBezierTo(0, -0.18 * u, 0.04 * u, -0.22 * u)
          ..moveTo(0.1 * u, 0.06 * u)
          ..quadraticBezierTo(0.06 * u, -0.12 * u, 0.04 * u, -0.22 * u), stroke(const Color(0xFF3F8F3A), math.max(0.8, 0.03 * u)));
        c.drawOval(Rect.fromCenter(center: Offset(0.12 * u, -0.22 * u), width: 0.18 * u, height: 0.08 * u), fillWith(const Color(0xFF6FCF4E)));
        for (final s in [-1.0, 1.0]) {
          c.drawCircle(Offset(s * 0.1 * u, 0.08 * u), 0.085 * u, fillWith(const Color(0xFFE8193C)));
        }
      } else {
        for (var i = 0; i < 6; i++) {
          final pa = i * tau / 6;
          dot(c, math.cos(pa) * 0.1 * u, math.sin(pa) * 0.1 * u, 0.08 * u, 0.05 * u, pa);
        }
        c.drawCircle(Offset.zero, 0.065 * u, fillWith(const Color(0xFFFFCF33)));
      }
      break;
    case Acc.catEars:
    case Acc.bearEars:
    case Acc.bunnyEars:
      for (final s in [-1.0, 1.0]) {
        c.save();
        if (a == Acc.catEars) {
          onHead(c, u, s * 0.62, 0.78);
          final p = tri([[-0.22, 0.08], [-0.05 * s, -0.4], [0.02 * s, -0.4], [0.22, 0.08]], u);
          c.drawPath(p, fillWith(furCol));
          c.drawPath(p, stroke(furDark, lw));
          final inner = tri([[-0.11, 0.02], [-0.02 * s, -0.26], [0.01 * s, -0.26], [0.11, 0.02]], u);
          c.drawPath(inner, fillWith(pinkCol));
        } else if (a == Acc.bearEars) {
          onHead(c, u, s * 0.72, 0.8);
          c.drawCircle(Offset(0, -0.04 * u), 0.24 * u, fillWith(furCol));
          c.drawCircle(Offset(0, -0.04 * u), 0.24 * u, stroke(furDark, lw));
          c.drawCircle(Offset(0, -0.04 * u), 0.13 * u, fillWith(pinkCol));
        } else {
          final flop = math.sin(time * 2.2 + s) * 0.06;
          onHead(c, u, s * 0.32 + flop, 0.72);
          c.drawOval(Rect.fromCenter(center: Offset(0, -0.36 * u), width: 0.3 * u, height: 0.84 * u), fillWith(furCol));
          c.drawOval(Rect.fromCenter(center: Offset(0, -0.36 * u), width: 0.3 * u, height: 0.84 * u), stroke(furDark, lw));
          c.drawOval(Rect.fromCenter(center: Offset(0, -0.36 * u), width: 0.15 * u, height: 0.6 * u), fillWith(pinkCol));
        }
        c.restore();
      }
      break;
    case Acc.antenna:
      for (final s in [-1.0, 1.0]) {
        final wob = math.sin(time * 3 + s) * 0.08 * u;
        c.drawPath(Path()
          ..moveTo(s * 0.22 * u, -0.7 * u)
          ..quadraticBezierTo(s * 0.36 * u, -1.0 * u, s * 0.42 * u + wob, -1.18 * u), stroke(furDark, math.max(1, 0.04 * u)));
        final gr = Paint()
          ..shader = Gradient.radial(Offset(s * 0.42 * u + wob, -1.18 * u), 0.12 * u, [
            const Color(0xFFFFFFFF),
            hsla(def.h2, 95, 70),
            hsla(def.h2, 95, 60, 0),
          ], [0, 0.4, 1]);
        c.drawCircle(Offset(s * 0.42 * u + wob, -1.18 * u), 0.12 * u, gr);
      }
      break;
    case Acc.glasses:
      final pen = stroke(const Color(0xFF3A2030), math.max(1, 0.04 * u));
      for (final s in [-1.0, 1.0]) {
        c.drawCircle(Offset(s * 0.3 * u, -0.2 * u), 0.19 * u, pen);
        c.drawCircle(Offset(s * 0.3 * u, -0.2 * u), 0.19 * u, fillWith(const Color(0x38FFFFFF)));
      }
      c.drawPath(Path()..moveTo(-0.11 * u, -0.22 * u)..quadraticBezierTo(0, -0.28 * u, 0.11 * u, -0.22 * u), pen);
      break;
    case Acc.partyHat:
      c.translate(0, -0.72 * u);
      c.rotate(0.22);
      final hw = 0.26 * u, ht = 0.6 * u;
      final p = Path()..moveTo(-hw, 0)..lineTo(0, -ht)..lineTo(hw, 0)..close();
      c.drawPath(p, fillWith(const Color(0xFF5BC0FF)));
      c.save();
      c.clipPath(p);
      for (var i = -3; i < 4; i++) {
        c.drawLine(Offset(-hw, -i * 0.18 * u), Offset(hw, -i * 0.18 * u - 0.3 * u), stroke(const Color(0xFFFF6FA8), 0.09 * u));
      }
      c.restore();
      c.drawCircle(Offset(0, -ht), 0.08 * u, fillWith(const Color(0xFFFFF36B)));
      break;
    case Acc.wizard:
      c.translate(0, -0.7 * u);
      c.rotate(-0.15);
      c.drawOval(Rect.fromCenter(center: Offset.zero, width: 0.84 * u, height: 0.18 * u), fillWith(const Color(0xFF5B3CC4)));
      final p = Path()
        ..moveTo(-0.26 * u, 0)
        ..quadraticBezierTo(-0.05 * u, -0.45 * u, 0.22 * u, -0.72 * u)
        ..quadraticBezierTo(0.08 * u, -0.38 * u, 0.26 * u, 0)
        ..close();
      c.drawPath(p, fillWith(const Color(0xFF5B3CC4)));
      star5(c, -0.04 * u, -0.22 * u, 0.07 * u, fillWith(const Color(0xFFFFE066)));
      star5(c, 0.1 * u, -0.42 * u, 0.045 * u, fillWith(const Color(0xFFFFE066)));
      break;
    case Acc.crown:
      crown(c, u, 0.3 * u, 0.32 * u, [const Color(0xFFFF3D6E), const Color(0xFF3DBBFF), const Color(0xFFFF3D6E)]);
      break;
    case Acc.bigCrown:
      crown(c, u, 0.36 * u, 0.42 * u, [const Color(0xFFFF3D6E), const Color(0xFF3DBBFF), const Color(0xFF5EE08A), const Color(0xFFB26BFF)]);
      c.save();
      for (var i = 0; i < 3; i++) {
        final ph = time * 2 + i * 2.1;
        star5(c, math.cos(ph) * 0.55 * u, -1.05 * u + math.sin(ph * 1.3) * 0.08 * u, (0.05 + 0.03 * math.sin(ph * 3)) * u, fillWith(const Color(0xFFFFFBE0)), ph);
      }
      c.restore();
      break;
    case Acc.tiara:
      c.drawPath(Path()..addArc(Rect.fromCircle(center: Offset(0, -0.2 * u), radius: 0.6 * u), math.pi * 1.3, math.pi * 0.4), stroke(const Color(0xFFE9E3FF), math.max(1, 0.05 * u)));
      star5(c, 0, -0.86 * u, 0.12 * u, fillWith(const Color(0xFFFF7AC3)));
      for (final s in [-1.0, 1.0]) {
        c.drawCircle(Offset(s * 0.3 * u, -0.72 * u), 0.055 * u, fillWith(const Color(0xFF8FE3FF)));
      }
      break;
    case Acc.halo:
      final bob = math.sin(time * 2.2) * 0.04 * u;
      c.drawOval(Rect.fromCenter(center: Offset(0, -1.08 * u + bob), width: 0.76 * u, height: 0.2 * u), stroke(const Color(0x73FFDD78), 0.14 * u));
      c.drawOval(Rect.fromCenter(center: Offset(0, -1.08 * u + bob), width: 0.76 * u, height: 0.2 * u), stroke(const Color(0xFFFFD84A), 0.06 * u));
      break;
    case Acc.unicorn:
      c.translate(0, -0.78 * u);
      final p = Path()..moveTo(-0.11 * u, 0)..lineTo(0, -0.58 * u)..lineTo(0.11 * u, 0)..close();
      c.drawPath(p, fillWith(const Color(0xFFFFE08A)));
      c.drawPath(p, stroke(const Color(0xFFE0A800), lw));
      for (var i = 1; i < 4; i++) {
        final y = -i * 0.14 * u;
        final w = 0.11 * u * (1 - (i * 0.14 * u) / (0.58 * u));
        c.drawLine(Offset(-w, y + 0.03 * u), Offset(w, y - 0.03 * u), stroke(const Color(0xFFE0A800), lw));
      }
      break;
    default:
      break;
  }
  c.restore();
}

/// The face: blush, eyes, mouth, moods.
void drawFace(Canvas c, double u, String mood, double eyeOpen, double lookX, double lookY, double time, bool hasNumber, PlushFeat? f) {
  c.save();
  final ek = f?.eyeK ?? 1;
  final ex = (f?.eyeX ?? 0.3) * u;
  final ey = (f?.eyeY ?? -0.2) * u;
  final erx = math.max(1.4, 0.118 * u * ek);
  final ery = math.max(1.8, 0.152 * u * ek);
  final my = f?.mouthY != null && f!.mouthY >= 0 ? f.mouthY * u : ey + 0.17 * u;
  final by = ey > -0.5 * u ? ey + 0.16 * u : -0.12 * u;

  // blush
  final blush = mood == "joy" || mood == "squeeze" || mood == "love" ? 0.66 : 0.45;
  for (final s in [-1.0, 1.0]) {
    c.drawOval(Rect.fromCenter(center: Offset(s * 0.5 * u, by), width: 0.3 * u, height: 0.19 * u), fillWith(Color.fromRGBO(255, 110, 150, blush * 0.45)));
    c.drawOval(Rect.fromCenter(center: Offset(s * 0.5 * u, by), width: 0.2 * u, height: 0.12 * u), fillWith(Color.fromRGBO(255, 96, 140, blush)));
  }

  for (final s in [-1.0, 1.0]) {
    final cx = s * ex;
    String style = "open";
    if (mood == "joy") style = "happy";
    if (mood == "sleepy") style = "sleep";
    if (mood == "squeeze") style = "squeeze";
    if (mood == "surprised") style = "big";
    if (mood == "wink" && s == 1) style = "happy";

    if (mood == "love") {
      drawHeartAt(c, cx, ey + ery * 0.15, erx * 1.25, fillWith(const Color(0xFFFF3D7F)));
      c.drawCircle(Offset(cx - erx * 0.42, ey - ery * 0.2), erx * 0.24, fillWith(const Color(0xD9FFFFFF)));
      continue;
    }
    if (style == "open" || style == "big") {
      final k = style == "big" ? 1.2 : 1.0;
      final open = style == "big" ? 1.0 : math.max(0.1, eyeOpen);
      final rx = erx * k, ry = ery * k * open;
      if (f?.eyeRing ?? false) {
        c.drawOval(Rect.fromCenter(center: Offset(cx, ey), width: erx * k * 2.64, height: ery * k * 2.44), fillWith(const Color(0xFFFFFFFF)));
      }
      c.drawOval(Rect.fromCenter(center: Offset(cx, ey), width: rx * 2, height: ry * 2), fillWith(ink));
      if (open > 0.5 && u > 7) {
        c.drawCircle(Offset(cx - rx * 0.24, ey - ry * 0.34), rx * 0.44, fillWith(const Color(0xFFFFFFFF)));
        c.drawCircle(Offset(cx + rx * 0.34, ey + ry * 0.38), rx * 0.18, fillWith(const Color(0xFFFFFFFF)));
      }
    } else if (style == "happy") {
      c.drawArc(Rect.fromCircle(center: Offset(cx, ey + ery * 0.5), radius: erx * 1.2), math.pi * 1.15, math.pi * 0.7, false, stroke(ink, math.max(1, 0.048 * u)));
    } else if (style == "sleep") {
      c.drawArc(Rect.fromCircle(center: Offset(cx, ey - ery * 0.3), radius: erx * 1.15), math.pi * 0.18, math.pi * 0.64, false, stroke(ink, math.max(1, 0.048 * u)));
    } else {
      final pen = stroke(ink, math.max(1, 0.048 * u));
      c.drawPath(Path()
        ..moveTo(cx + s * erx * 1.1, ey - ery * 0.75)
        ..lineTo(cx - s * erx * 0.8, ey)
        ..lineTo(cx + s * erx * 1.1, ey + ery * 0.75), pen);
    }
  }

  if (mood == "worried") {
    final pen = stroke(ink, math.max(1, 0.048 * u));
    for (final s in [-1.0, 1.0]) {
      c.drawLine(Offset(s * (ex + erx * 1.3), ey - ery * 1.5), Offset(s * (ex - erx * 0.9), ey - ery * 2.2), pen);
    }
    c.drawPath(Path()
      ..moveTo(0.68 * u, -0.61 * u)
      ..cubicTo(0.79 * u, -0.48 * u, 0.76 * u, -0.38 * u, 0.68 * u, -0.38 * u)
      ..cubicTo(0.6 * u, -0.38 * u, 0.57 * u, -0.48 * u, 0.68 * u, -0.61 * u)
      ..close(), fillWith(const Color(0xFF86D6FF)));
  }

  final mw = 0.085 * u;
  final pen = stroke(ink, math.max(1, 0.048 * u));
  if (mood == "surprised") {
    c.drawOval(Rect.fromCenter(center: Offset(0, my + 0.02 * u), width: 0.11 * u, height: 0.144 * u), fillWith(ink));
  } else if (mood == "sleepy") {
    c.drawArc(Rect.fromCircle(center: Offset(0, my - 0.02 * u), radius: 0.05 * u), math.pi * 0.2, math.pi * 0.6, false, pen);
  } else if (mood == "worried" || mood == "squeeze") {
    final w = mw * (mood == "squeeze" ? 0.8 : 1);
    c.drawPath(Path()
      ..moveTo(-w, my)
      ..quadraticBezierTo(-w / 2, my - 0.05 * u, 0, my)
      ..quadraticBezierTo(w / 2, my + 0.05 * u, w, my), pen);
  } else {
    final big = mood == "joy" || mood == "wink" || mood == "love" ? 1.3 : 1.0;
    final w = mw * big * ((f?.wideMouth ?? false) ? 1.9 : 1.0);
    final dd = 0.1 * u * big;
    final p = Path()
      ..moveTo(-w, my)
      ..quadraticBezierTo(0, my + dd * 1.6, w, my)
      ..quadraticBezierTo(0, my + dd * 0.25, -w, my)
      ..close();
    c.drawPath(p, fillWith(ink));
    if (u > 10) {
      c.save();
      c.clipPath(p);
      c.drawOval(Rect.fromCenter(center: Offset(0, my + dd * 0.95), width: w * 1.24, height: dd * 0.84), fillWith(const Color(0xFFFF7D9C)));
      c.restore();
    }
  }

  if (mood == "sleepy" && u > 11) {
    final tp = TextPainter(textDirection: TextDirection.ltr);
    for (var i = 0; i < 2; i++) {
      final pp = (time * 0.42 + i * 0.5) % 1;
      final fs = math.max(7.0, (0.2 + pp * 0.16) * u);
      tp.text = TextSpan(text: "z", style: TextStyle(fontSize: fs, color: Color.fromRGBO(36, 18, 28, 0.65 * (1 - pp)), fontWeight: FontWeight.w700));
      tp.layout();
      tp.paint(c, Offset((0.56 + pp * 0.3) * u - tp.width / 2, (-0.62 - pp * 0.5) * u - tp.height / 2));
    }
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Plush animal body parts – simple soft shapes (bellies, ears, masks, extras).
// ---------------------------------------------------------------------------

Paint softFill(List<double> col, double cx, double cy, double r) => Paint()
  ..shader = Gradient.radial(Offset(cx - r * 0.25, cy - r * 0.3), r, [hsl([col[0], col[1], math.min(98, col[2] + 8)]), hsl(col), hsl([col[0], col[1], math.max(6, col[2] - 8)])], [0, 0.6, 1]);

void drawBelly(Canvas c, List<double> col, double u) {
  c.drawOval(Rect.fromCenter(center: Offset(0, 0.36 * u), width: 1.04 * u, height: 0.88 * u), softFill(col, 0, 0.36 * u, 0.55 * u));
}

void drawFeet(Canvas c, List<double> col, double u, bool pads) {
  for (final s in [-1.0, 1.0]) {
    c.drawOval(Rect.fromCenter(center: Offset(s * 0.34 * u, 0.88 * u), width: 0.44 * u, height: 0.28 * u), softFill(col, s * 0.34 * u, 0.88 * u, 0.26 * u));
  }
  if (pads && u > 14) {
    for (final s in [-1.0, 1.0]) {
      c.drawOval(Rect.fromCenter(center: Offset(s * 0.34 * u, 0.92 * u), width: 0.16 * u, height: 0.1 * u), fillWith(const Color(0xF0FF8FB0)));
      for (final dx in [-0.08, 0.0, 0.08]) {
        c.drawCircle(Offset((s * 0.34 + dx) * u, (0.81 + dx.abs() * 0.3) * u), 0.03 * u, fillWith(const Color(0xF0FF8FB0)));
      }
    }
  }
}

void drawEars(Canvas c, LevelDef def, double u, double time, bool front) {
  final f = def.plush;
  final kind = f?.ears;
  if (kind == null) return;
  final isFront = kind == Ear.floppy || kind == Ear.pig;
  if (isFront != front) return;
  final col = f?.earColor ?? [def.h, def.s, def.l];
  final inner = f?.earInner;

  if (kind == Ear.round || kind == Ear.koala || kind == Ear.frog || kind == Ear.mouse || kind == Ear.small) {
    final spec = kind == Ear.koala ? [0.74, -0.58, 0.34] : kind == Ear.frog ? [0.36, -0.8, 0.27] : kind == Ear.mouse ? [0.62, -0.74, 0.34] : kind == Ear.small ? [0.56, -0.8, 0.16] : [0.62, -0.72, 0.26];
    for (final s in [-1.0, 1.0]) {
      c.drawCircle(Offset(s * spec[0] * u, spec[1] * u), spec[2] * u, softFill(col, s * spec[0] * u, spec[1] * u, spec[2] * u));
    }
    if (inner != null && kind != Ear.frog) {
      for (final s in [-1.0, 1.0]) {
        c.drawCircle(Offset(s * spec[0] * u, spec[1] * u), spec[2] * 0.55 * u, fillWith(hsl(inner)));
      }
    }
    if (kind == Ear.frog) {
      c.drawCircle(Offset(-0.36 * u, -0.8 * u), 0.1 * u, fillWith(ink));
      c.drawCircle(Offset(0.36 * u, -0.8 * u), 0.1 * u, fillWith(ink));
    }
    return;
  }
  if (kind == Ear.bunny || kind == Ear.floppy || kind == Ear.sheep) {
    final spec = kind == Ear.bunny ? [0.3, -1.08, 0.17, 0.48, -0.12] : kind == Ear.floppy ? [0.76, -0.28, 0.19, 0.44, -0.32] : [0.84, -0.32, 0.26, 0.12, -0.35];
    for (final s in [-1.0, 1.0]) {
      c.save();
      if (kind == Ear.bunny) {
        c.translate(0, -0.7 * u);
        c.rotate(math.sin(time * 2.1) * 0.035);
        c.translate(0, 0.7 * u);
      }
      c.save();
      c.translate(s * spec[0] * u, spec[1] * u);
      c.rotate(s * spec[4]);
      c.drawOval(Rect.fromCenter(center: Offset.zero, width: spec[2] * 2 * u, height: spec[3] * 2 * u), softFill(col, 0, 0, spec[2] * u));
      if (inner != null && kind == Ear.bunny) {
        c.drawOval(Rect.fromCenter(center: Offset(0, 0.03 * u), width: spec[2] * 0.96 * u, height: spec[3] * 1.4 * u), fillWith(hsl(inner)));
      }
      c.restore();
      c.restore();
    }
    return;
  }
  // triangular ears
  final triL = kind == Ear.cat ? [[-0.78, -0.42], [-0.56, -1.12], [-0.2, -0.8]] :
      kind == Ear.fox ? [[-0.82, -0.36], [-0.62, -1.24], [-0.17, -0.78]] :
      kind == Ear.owl ? [[-0.64, -0.6], [-0.8, -1.14], [-0.28, -0.86]] :
      kind == Ear.pig ? [[-0.7, -0.58], [-0.66, -1.0], [-0.3, -0.8]] :
      kind == Ear.lynx ? [[-0.78, -0.42], [-0.56, -1.12], [-0.2, -0.8]] :
      [[-0.78, -0.42], [-0.56, -1.12], [-0.2, -0.8]];
  for (final side in [triL, mirror(triL)]) {
    final p = tri(side, u);
    c.drawPath(p, fillWith(hsl(col)));
    c.drawPath(p, stroke(hsl([col[0], col[1], math.max(14, col[2] - 20)]), math.max(0.8, 0.035 * u)));
    if (inner != null) {
      final innerPts = [for (final q in side) [q[0] * 0.72 + (side[0][0] + side[1][0] + side[2][0]) / 3 * 0.28, q[1] * 0.72 + (side[0][1] + side[1][1] + side[2][1]) / 3 * 0.28 + 0.04]];
      c.drawPath(tri(innerPts, u), fillWith(hsl(inner)));
    }
  }
  if (kind == Ear.lynx) {
    for (final side in [triL, mirror(triL)]) {
      final tx = side[1][0], ty = side[1][1];
      c.drawLine(Offset(tx * u, ty * u), Offset((tx + (tx > 0 ? 0.03 : -0.03)) * u, (ty - 0.2) * u), stroke(const Color(0xE0281919), math.max(1, 0.035 * u)));
    }
  }
  if (kind == Ear.fox) {
    for (final side in [triL, mirror(triL)]) {
      final tip = side[1];
      final a = side[0], b = side[2];
      final k = 0.34;
      c.drawPath(tri([[tip[0] + (a[0] - tip[0]) * k, tip[1] + (a[1] - tip[1]) * k], tip, [tip[0] + (b[0] - tip[0]) * k, tip[1] + (b[1] - tip[1]) * k]], u), fillWith(const Color(0xD93C1E19)));
    }
  }
}

void drawBackExtras(Canvas c, LevelDef def, double u, double time, bool front) {
  final f = def.plush;
  if (f == null) return;
  final dark = hsla(def.h2, def.s2, math.max(14, def.l2 - 4));
  final edge = hsla(def.h2, def.s2, math.max(8, def.l2 - 18));
  final isFront = f.extra == Extra.leafTop || f.extra == Extra.straw;
  if (isFront != front) return;

  switch (f.extra) {
    case Extra.spikes:
      for (var i = 0; i < 14; i++) {
        final a = math.pi * 0.95 + (math.pi * 1.1 * (i + 0.5)) / 14;
        final w = math.pi * 1.1 / 14 * 0.55;
        c.drawPath(Path()
          ..moveTo(math.cos(a - w) * 0.74 * u, math.sin(a - w) * 0.74 * u)
          ..lineTo(math.cos(a) * 1.46 * u, math.sin(a) * 1.46 * u)
          ..lineTo(math.cos(a + w) * 0.74 * u, math.sin(a + w) * 0.74 * u)
          ..close(), fillWith(dark));
      }
      break;
    case Extra.puffer:
      for (var i = 0; i < 18; i++) {
        final a = (i * tau) / 18;
        final w = tau / 18 * 0.55;
        c.drawPath(Path()
          ..moveTo(math.cos(a - w) * 0.86 * u, math.sin(a - w) * 0.86 * u)
          ..lineTo(math.cos(a) * 1.4 * u, math.sin(a) * 1.4 * u)
          ..lineTo(math.cos(a + w) * 0.86 * u, math.sin(a + w) * 0.86 * u)
          ..close(), fillWith(hsla(def.h, def.s, math.max(30, def.l - 22))));
      }
      drawFins(c, def, u, time, false);
      break;
    case Extra.fins:
      drawFins(c, def, u, time, true);
      break;
    case Extra.antlers:
    case Extra.moose:
      final gold = def.acc == Acc.halo;
      final col = gold ? const Color(0xFFE9B949) : const Color(0xFF8A5A30);
      final pen = stroke(col, 0.075 * u);
      for (final s in [-1.0, 1.0]) {
        if (f.extra == Extra.moose) {
          c.drawPath(Path()
            ..moveTo(s * 0.3 * u, -0.8 * u)
            ..quadraticBezierTo(s * 0.55 * u, -0.95 * u, s * 0.62 * u, -1.05 * u), pen);
          c.drawOval(Rect.fromCenter(center: Offset(s * 0.82 * u, -1.08 * u), width: 0.6 * u, height: 0.34 * u), fillWith(gold ? const Color(0xFFFFD86B) : const Color(0xFF9A7A50)));
          for (var k = 0; k < 4; k++) {
            final a = -math.pi / 2 + s * (0.2 + k * 0.3);
            c.drawCircle(Offset(s * 0.82 * u + math.cos(a) * 0.3 * u, -1.08 * u + math.sin(a) * 0.17 * u), 0.06 * u, fillWith(gold ? const Color(0xFFFFD86B) : const Color(0xFF9A7A50)));
          }
        } else {
          c.drawPath(Path()
            ..moveTo(s * 0.28 * u, -0.8 * u)
            ..quadraticBezierTo(s * 0.36 * u, -1.1 * u, s * 0.5 * u, -1.32 * u)
            ..moveTo(s * 0.34 * u, -1.02 * u)
            ..lineTo(s * 0.56 * u, -1.08 * u)
            ..moveTo(s * 0.42 * u, -1.2 * u)
            ..lineTo(s * 0.3 * u, -1.36 * u), pen);
        }
      }
      break;
    case Extra.tentacles:
    case Extra.jelly:
      final jelly = f.extra == Extra.jelly;
      final n = jelly ? 7 : 6;
      for (var i = 0; i < n; i++) {
        final x0 = (-0.6 + (1.2 * i) / (n - 1)) * u;
        final ph = time * (jelly ? 2.4 : 3) + i * 1.3;
        final len = (jelly ? 0.75 : 0.55) * u;
        c.drawPath(Path()
          ..moveTo(x0, 0.55 * u)
          ..cubicTo(x0 + math.sin(ph) * 0.15 * u, 0.55 * u + len * 0.4, x0 - math.sin(ph + 1) * 0.15 * u, 0.55 * u + len * 0.7, x0 + math.sin(ph + 2) * 0.18 * u, 0.55 * u + len), stroke(jelly ? hsla(def.h2, 80, 76, 0.75) : hsla(def.h, def.s, def.l - 4), (jelly ? 0.05 : 0.17) * u));
        if (!jelly) {
          for (var k = 1; k <= 3; k++) {
            c.drawCircle(Offset(x0 + math.sin(ph + k * 0.6) * 0.06 * u, 0.55 * u + len * (k / 3.6)), 0.035 * u, fillWith(hsla(def.h2, def.s2, math.min(95, def.l2 + 8))));
          }
        }
      }
      if (jelly) {
        c.drawCircle(Offset.zero, 1.3 * u, Paint()..shader = Gradient.radial(Offset.zero, 1.3 * u, [hsla(def.h2, 90, 85, 0.35), hsla(def.h2, 90, 85, 0)], [0.6, 1]));
      }
      break;
    case Extra.claws:
      final snap = math.sin(time * 3).abs() * 0.35;
      for (final s in [-1.0, 1.0]) {
        c.save();
        c.translate(s * 1.16 * u, -0.1 * u);
        final p = Path()
          ..moveTo(0, 0)
          ..arcTo(Rect.fromCircle(center: Offset.zero, radius: 0.3 * u), s > 0 ? -math.pi * 0.75 - snap : -math.pi * 0.25 + snap, s > 0 ? math.pi * 1.0 : math.pi * 1.5, false)
          ..close();
        c.drawPath(p, fillWith(hsla(def.h, def.s, def.l - 6)));
        c.drawPath(p, stroke(hsla(def.h, def.s, math.max(20, def.l - 26)), math.max(0.8, 0.03 * u)));
        c.restore();
      }
      break;
    case Extra.spout:
      for (var i = 0; i < 7; i++) {
        final k = (time * 1.2 + i / 7) % 1;
        final a = -math.pi / 2 + (i - 3) * 0.28;
        c.drawOval(Rect.fromCenter(center: Offset(math.cos(a) * k * 0.5 * u, -0.95 * u + math.sin(a) * k * 0.55 * u + k * k * 0.3 * u), width: 0.12 * u * (1 - k * 0.5), height: 0.16 * u * (1 - k * 0.5)), fillWith(const Color(0xD98CD2FF)));
      }
      break;
    case Extra.leafTop:
      for (var i = 0; i < 5; i++) {
        final a = -math.pi / 2 + (i - 2) * 0.55;
        c.save();
        c.translate(0, -0.9 * u);
        c.rotate(a + math.pi / 2);
        c.drawOval(Rect.fromCenter(center: Offset(0, -0.2 * u), width: 0.22 * u, height: 0.52 * u), fillWith(const Color(0xFF5FC24A)));
        c.drawOval(Rect.fromCenter(center: Offset(0, -0.2 * u), width: 0.22 * u, height: 0.52 * u), stroke(const Color(0xFF3D9A32), math.max(0.6, 0.02 * u)));
        c.restore();
      }
      c.drawPath(Path()..moveTo(0, -0.94 * u)..quadraticBezierTo(0.06 * u, -1.18 * u, 0.15 * u, -1.28 * u), stroke(const Color(0xFF4A8F2E), 0.05 * u));
      break;
    case Extra.straw:
      c.save();
      c.translate(0.2 * u, -0.7 * u);
      c.rotate(0.35);
      c.drawRect(Rect.fromLTWH(-0.06 * u, -0.75 * u, 0.12 * u, 0.8 * u), fillWith(const Color(0xFFFF7FB0)));
      for (var k = 0; k < 5; k++) {
        c.drawRect(Rect.fromLTWH(-0.06 * u, (-0.7 + k * 0.16) * u, 0.12 * u, 0.05 * u), fillWith(const Color(0xFFFFFFFF)));
      }
      c.restore();
      break;
    case Extra.cone:
      final p = Path()..moveTo(-0.66 * u, 0.4 * u)..lineTo(0.66 * u, 0.4 * u)..lineTo(0, 1.5 * u)..close();
      c.drawPath(p, fillWith(const Color(0xFFCDA45C)));
      c.save();
      c.clipPath(p);
      for (var k = -6; k <= 6; k++) {
        c.drawLine(Offset(k * 0.16 * u, 0.4 * u), Offset(k * 0.16 * u + 0.9 * u, 1.5 * u), stroke(const Color(0xB38C5C2E), math.max(0.8, 0.025 * u)));
        c.drawLine(Offset(k * 0.16 * u, 0.4 * u), Offset(k * 0.16 * u - 0.9 * u, 1.5 * u), stroke(const Color(0xB38C5C2E), math.max(0.8, 0.025 * u)));
      }
      c.restore();
      break;
    case Extra.glow:
      final pulse = 0.75 + 0.25 * math.sin(time * 3);
      c.drawCircle(Offset.zero, 1.45 * u, Paint()..shader = Gradient.radial(Offset.zero, 1.45 * u, [Color.fromRGBO(255, 250, 150, 0.45 * pulse), const Color(0x00FFFA96)], [0.7, 1]));
      for (final s in [-1.0, 1.0]) {
        c.drawPath(Path()..moveTo(s * 0.2 * u, -0.78 * u)..quadraticBezierTo(s * 0.3 * u, -1.05 * u, s * 0.42 * u, -1.15 * u), stroke(const Color(0xFF4A5A1E), math.max(1, 0.035 * u)));
        c.drawCircle(Offset(s * 0.42 * u, -1.15 * u), 0.13 * u, Paint()..shader = Gradient.radial(Offset(s * 0.42 * u, -1.15 * u), 0.13 * u, [const Color(0xFFFFFFFF), Color.fromRGBO(255, 240, 90, pulse), const Color(0x00FFF05A)], [0, 0.4, 1]));
      }
      break;
    case Extra.dragon:
      for (final s in [-1.0, 1.0]) {
        final flap = math.sin(time * 4 + s) * 0.06;
        c.save();
        c.translate(s * 0.55 * u, -0.1 * u);
        c.rotate(s * flap);
        final p = Path()
          ..moveTo(0, 0)
          ..lineTo(s * 0.72 * u, -0.66 * u)
          ..quadraticBezierTo(s * 0.62 * u, -0.38 * u, s * 0.74 * u, -0.22 * u)
          ..quadraticBezierTo(s * 0.52 * u, -0.12 * u, s * 0.58 * u, 0.06 * u)
          ..quadraticBezierTo(s * 0.32 * u, 0.02 * u, s * 0.2 * u, 0.24 * u)
          ..close();
        c.drawPath(p, fillWith(const Color(0xFFB39DF2)));
        c.drawPath(p, stroke(const Color(0xFF7A5BBF), math.max(1, 0.035 * u)));
        c.restore();
      }
      for (final s in [-1.0, 1.0]) {
        c.drawPath(Path()
          ..moveTo((s * 0.3 - 0.09) * u, -0.84 * u)
          ..quadraticBezierTo(s * 0.36 * u, -1.02 * u, s * 0.42 * u, -1.16 * u)
          ..lineTo((s * 0.3 + 0.1) * u, -0.84 * u)
          ..close(), fillWith(const Color(0xFFFFF1C9)));
      }
      break;
    default:
      break;
  }
}

void drawFins(Canvas c, LevelDef def, double u, double time, bool dorsal) {
  final col = hsla(def.h, def.s, math.max(25, def.l - 12), 0.95);
  final edge = hsla(def.h, def.s, math.max(12, def.l - 30), 0.9);
  final flap = math.sin(time * 4) * 0.12;
  for (final s in [-1.0, 1.0]) {
    c.save();
    c.translate(s * 0.82 * u, 0.12 * u);
    c.rotate(s * flap);
    final p = Path()
      ..moveTo(0, -0.12 * u)
      ..quadraticBezierTo(s * 0.42 * u, -0.22 * u, s * 0.4 * u, 0.12 * u)
      ..quadraticBezierTo(s * 0.25 * u, 0.08 * u, 0, 0.16 * u)
      ..close();
    c.drawPath(p, fillWith(col));
    c.drawPath(p, stroke(edge, math.max(0.8, 0.025 * u)));
    c.restore();
  }
  if (dorsal) {
    c.drawPath(Path()
      ..moveTo(-0.2 * u, -0.8 * u)
      ..quadraticBezierTo(0.05 * u, -1.32 * u, 0.3 * u, -1.28 * u)
      ..quadraticBezierTo(0.14 * u, -1.0 * u, 0.24 * u, -0.78 * u)
      ..close(), fillWith(col));
  }
}

void drawBodyParts(Canvas c, LevelDef def, double u, double time) {
  final f = def.plush;
  if (f == null) return;
  if (f.belly != null) drawBelly(c, f.belly!, u);
  if (f.mask == Mask.penguin && f.maskColor != null) {
    c.drawOval(Rect.fromCenter(center: Offset(0, 0.2 * u), width: 1.12 * u, height: 1.2 * u), softFill(f.maskColor!, 0, 0.2 * u, 0.6 * u));
    for (final s in [-1.0, 1.0]) {
      c.drawCircle(Offset(s * 0.26 * u, -0.18 * u), 0.3 * u, softFill(f.maskColor!, s * 0.26 * u, -0.18 * u, 0.3 * u));
    }
  }
  drawEars(c, def, u, time, true);
  if (f.arms != null) {
    final wave = math.sin(time * 2.5) * 0.05;
    c.save();
    c.rotate(wave);
    for (final s in [-1.0, 1.0]) {
      c.save();
      c.translate(s * 0.8 * u, 0.22 * u);
      c.rotate(s * 0.4);
      c.drawOval(Rect.fromCenter(center: Offset.zero, width: 0.34 * u, height: 0.6 * u), softFill(f.arms!, 0, 0, 0.2 * u));
      c.restore();
    }
    c.restore();
  }
  if (f.feet != null) drawFeet(c, f.feet!, u, f.pads);
}

void drawFaceParts(Canvas c, LevelDef def, double u) {
  final f = def.plush;
  if (f == null) return;
  if (f.mask != null && f.maskColor != null && f.mask != Mask.penguin) {
    final mc = f.maskColor!;
    if (f.mask == Mask.panda) {
      for (final s in [-1.0, 1.0]) {
        c.save();
        c.translate(s * 0.3 * u, -0.14 * u);
        c.rotate(s * 0.5);
        c.drawOval(Rect.fromCenter(center: Offset.zero, width: 0.34 * u, height: 0.48 * u), fillWith(hsl(mc)));
        c.restore();
      }
    } else if (f.mask == Mask.owl) {
      for (final s in [-1.0, 1.0]) {
        c.drawCircle(Offset(s * 0.31 * u, -0.2 * u), 0.27 * u, fillWith(hsl(mc)));
      }
    } else if (f.mask == Mask.fox) {
      for (final s in [-1.0, 1.0]) {
        c.drawOval(Rect.fromCenter(center: Offset(s * 0.3 * u, 0.05 * u), width: 0.64 * u, height: 0.5 * u), fillWith(hsl(mc)));
      }
      c.drawOval(Rect.fromCenter(center: Offset(0, 0.18 * u), width: 0.5 * u, height: 0.4 * u), fillWith(hsl(mc)));
    } else if (f.mask == Mask.raccoon) {
      for (final s in [-1.0, 1.0]) {
        c.save();
        c.translate(s * 0.3 * u, -0.2 * u);
        c.rotate(s * 0.18);
        c.drawOval(Rect.fromCenter(center: Offset.zero, width: 0.6 * u, height: 0.32 * u), fillWith(hsl(mc)));
        c.restore();
      }
      c.drawOval(Rect.fromCenter(center: Offset(0, -0.25 * u), width: 0.36 * u, height: 0.18 * u), fillWith(hsl(mc)));
    } else if (f.mask == Mask.stripe) {
      c.drawOval(Rect.fromCenter(center: Offset(0, -0.62 * u), width: 0.26 * u, height: 0.72 * u), fillWith(hsl(mc)));
    } else if (f.mask == Mask.redpanda) {
      for (final s in [-1.0, 1.0]) {
        c.drawOval(Rect.fromCenter(center: Offset(s * 0.3 * u, 0.02 * u), width: 0.44 * u, height: 0.36 * u), fillWith(hsl(mc)));
        c.drawOval(Rect.fromCenter(center: Offset(s * 0.28 * u, -0.44 * u), width: 0.18 * u, height: 0.12 * u), fillWith(hsl(mc)));
      }
      c.drawOval(Rect.fromCenter(center: Offset(0, 0.06 * u), width: 0.36 * u, height: 0.28 * u), fillWith(hsl(mc)));
    } else {
      c.drawOval(Rect.fromCenter(center: Offset(0, -0.08 * u), width: 1.0 * u, height: 0.92 * u), fillWith(hsl(mc)));
    }
  }
  if (f.muzzle != null) {
    c.drawOval(Rect.fromCenter(center: Offset(0, -0.02 * u), width: 0.58 * u, height: 0.38 * u), softFill(f.muzzle!, 0, -0.02 * u, 0.3 * u));
  }
  if (f.spots != null) {
    final rnd = math.Random(331 + def.value.toInt());
    final sh = f.spots!;
    for (var i = 0; i < 13; i++) {
      final a = rnd.nextDouble() * tau;
      final d = 0.3 + math.sqrt(rnd.nextDouble()) * 0.58;
      var x = math.cos(a) * d;
      final y = math.sin(a) * d;
      if (x.abs() < 0.55 && y > -0.48 && y < 0.62) x += x < 0 ? -0.42 : 0.42;
      if (x * x + y * y > 0.86) continue;
      final rx = 0.06 + rnd.nextDouble() * 0.07;
      c.drawOval(Rect.fromCenter(center: Offset(x * u, y * u), width: rx * 2 * u, height: rx * (0.75 + rnd.nextDouble() * 0.4) * 2 * u), fillWith(hsl(sh, 0.88)));
    }
  }
  if (f.band != null) {
    c.drawOval(Rect.fromCenter(center: Offset(0, 0.08 * u), width: 1.76 * u, height: 0.22 * u), fillWith(hsl(f.band!)));
  }
  if (f.topColor != null) {
    c.drawOval(Rect.fromCenter(center: Offset(0, -0.52 * u), width: 1.72 * u, height: 0.96 * u), softFill(f.topColor!, 0, -0.52 * u, 0.9 * u));
    for (final [x, r] in [[-0.62, 0.15], [-0.26, 0.13], [0.16, 0.15], [0.56, 0.13]]) {
      c.drawCircle(Offset(x * u, -0.16 * u), r * u, softFill(f.topColor!, x * u, -0.16 * u, r * u));
    }
  }
  if (f.sprinkles || f.seeds || f.chips) {
    final rnd = math.Random(13 + def.value.toInt());
    const cols = [Color(0xFFFF5C9D), Color(0xFFFFD84A), Color(0xFF5BC0FF), Color(0xFF7ED957), Color(0xFFB47BFF), Color(0xFFFFFFFF)];
    final n = f.chips ? 9 : f.seeds ? 18 : 16;
    for (var i = 0; i < n; i++) {
      final a = rnd.nextDouble() * tau;
      final d = math.sqrt(rnd.nextDouble()) * 0.82;
      var x = math.cos(a) * d;
      var y = math.sin(a) * d;
      if (f.sprinkles && f.topColor != null) y = -0.55 + math.sin(a) * d * 0.45;
      if (x.abs() < 0.5 && y > -0.38 && y < 0.05) x += x < 0 ? -0.35 : 0.35;
      c.save();
      c.translate(x * u, y * u);
      c.rotate(rnd.nextDouble() * tau);
      if (f.chips) {
        c.drawCircle(Offset.zero, 0.06 * u, fillWith(const Color(0xFF5A3520)));
      } else if (f.seeds) {
        c.drawOval(Rect.fromCenter(center: Offset.zero, width: 0.044 * u, height: 0.07 * u), fillWith(const Color(0xFFFFE27A)));
      } else {
        c.drawRRect(RRect.fromRectAndRadius(Rect.fromCenter(center: Offset.zero, width: 0.1 * u, height: 0.028 * u), const Radius.circular(0.014)), fillWith(cols[i % cols.length]));
      }
      c.restore();
    }
  }
  if (f.extra == Extra.trunk) {
    final col = hsla(def.h, def.s, math.max(20, def.l - 2));
    final darkC = hsla(def.h, def.s, math.max(12, def.l - 20));
    c.drawPath(Path()
      ..moveTo(0, -0.05 * u)
      ..cubicTo(0, 0.1 * u, 0.12 * u, 0.18 * u, 0.25 * u, 0.12 * u)
      ..quadraticBezierTo(0.33 * u, 0.08 * u, 0.32 * u, 0.01 * u), stroke(col, 0.2 * u));
    c.drawPath(Path()
      ..moveTo(0, -0.05 * u)
      ..cubicTo(0, 0.1 * u, 0.12 * u, 0.18 * u, 0.25 * u, 0.12 * u)
      ..quadraticBezierTo(0.33 * u, 0.08 * u, 0.32 * u, 0.01 * u), stroke(darkC, 0.13 * u));
    c.drawCircle(Offset(0.32 * u, 0.0), 0.035 * u, fillWith(darkC));
  }
}

void drawTeeth(Canvas c, LevelDef def, double u) {
  final f = def.plush;
  if (f == null) return;
  if (f.teeth == 'buck') {
    for (final s in [-1.0, 1.0]) {
      c.drawRRect(RRect.fromRectAndRadius(Rect.fromLTWH(s > 0 ? 0.004 * u : -0.064 * u, 0.0 * u, 0.06 * u, 0.09 * u), Radius.circular(0.015 * u)), fillWith(const Color(0xFFFFFFFF)));
    }
  } else if (f.teeth == 'tusks') {
    for (final s in [-1.0, 1.0]) {
      c.drawPath(Path()
        ..moveTo(s * 0.07 * u, 0.06 * u)
        ..quadraticBezierTo(s * 0.16 * u, 0.26 * u, s * 0.12 * u, 0.46 * u)
        ..quadraticBezierTo(s * 0.08 * u, 0.26 * u, s * 0.14 * u, 0.08 * u)
        ..close(), fillWith(const Color(0xFFFFFAF0)));
    }
  } else if (f.teeth == 'shark') {
    for (var i = -2; i <= 1; i++) {
      final x = i * 0.04 * u;
      c.drawPath(Path()
        ..moveTo(x, -0.035 * u)
        ..lineTo(x + 0.04 * u, -0.035 * u)
        ..lineTo(x + 0.02 * u, 0.01 * u)
        ..close(), fillWith(const Color(0xFFFFFFFF)));
    }
  }
}
