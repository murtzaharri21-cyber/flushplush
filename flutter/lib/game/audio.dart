// Port of src/game/audio.ts – every sound is synthesized into WAV bytes in
// memory and played with audioplayers. No audio files needed.
import 'dart:async';
import 'dart:math' as math;
import 'dart:typed_data';
import 'package:audioplayers/audioplayers.dart';
import 'config.dart' show Critter;

const sr = 22050; // sample rate – small buffers, still bright
const tau = math.pi * 2;
double tanh(double x) {
  final e = math.exp(2 * x);
  return (e - 1) / (e + 1);
}

class _Buf {
  final Float64List d;
  int n = 0;
  _Buf(double seconds) : d = Float64List((seconds * sr).ceil());
  void add(int i, double v) {
    if (i >= 0 && i < d.length) {
      d[i] += v;
      if (i >= n) n = i;
    }
  }
}

class _Tone {
  final double f, f2, dur, vol, at, attack, vib, vibRate;
  final int wave; // 0 sine 1 triangle 2 square 3 saw
  final double? mid, lp;
  _Tone(num f, this.dur, {num f2 = 0, this.vol = 0.2, this.at = 0, this.attack = 0.006, this.vib = 0, this.vibRate = 22, this.mid, this.lp, this.wave = 0})
      : f = f.toDouble(),
        f2 = f2.toDouble();
}

class _Noise {
  final double dur, vol, at, freq, freq2, q;
  final int type; // 0 band 1 lowpass 2 highpass
  _Noise(this.dur, {this.vol = 0.1, this.at = 0, this.freq = 900, this.freq2 = 0, this.q = 1.3, this.type = 0});
}

class Sfx {
  bool enabled = true;
  bool musicEnabled = true;
  bool _bg = false;
  final _players = <AudioPlayer>[];
  AudioPlayer? _music;
  Timer? _musicTimer;
  final _gates = <String, double>{};
  final _cache = <String, Uint8List>{};
  double _clock = 0;

  bool get _live => enabled && !_bg;

  void unlock() {}
  void setBackground(bool bg) {
    _bg = bg;
    if (bg) _music?.pause();
  }

  void setEnabled(bool on) {
    enabled = on;
    if (!on) {
      _music?.pause();
    } else {
      _startMusic();
    }
  }

  void setMusic(bool on) {
    musicEnabled = on;
    if (!on) _music?.pause();
    else _startMusic();
  }

  bool _gate(String k, double ms) {
    final last = _gates[k] ?? -1e9;
    if (_clock * 1000 - last < ms) return false;
    _gates[k] = _clock * 1000;
    return true;
  }

  void _advance(double dt) => _clock += dt;

  /* ------------------------------------------------ synthesis */

  double _osc(int wave, double ph) {
    switch (wave) {
      case 1: // triangle
        return (ph % 1) < 0.5 ? (ph % 1) * 4 - 1 : 3 - (ph % 1) * 4;
      case 2: // square
        return (ph % 1) < 0.5 ? 1 : -1;
      case 3: // saw
        return (ph % 1) * 2 - 1;
      default:
        return math.sin(ph * tau);
    }
  }

  Uint8List _render(String key, List<_Tone> tones, List<_Noise> noises, double dur) {
    final cached = _cache[key];
    if (cached != null) return cached;
    final b = _Buf(dur + 0.1);
    final rng = math.Random(7);
    for (final t in tones) {
      final i0 = (t.at * sr).round(), n = (t.dur * sr).round();
      final f0 = math.max(24.0, t.f), f1 = t.f2 > 0 ? math.max(24.0, t.f2) : f0;
      final fm = t.mid ?? 0;
      final tm = i0 + (n * 0.45).round();
      var ph = 0.0, lv = 0.0;
      for (var k = 0; k < n; k++) {
        final tt = k / sr;
        double f;
        if (fm > 0 && k < tm - i0) {
          f = f0 + (fm - f0) * (k / (tm - i0));
        } else {
          f = fm > 0 ? fm + (f1 - fm) * ((k - (tm - i0)) / math.max(1, n - (tm - i0))) : f0 + (f1 - f0) * k / n;
        }
        ph += f / sr;
        var s = _osc(t.wave, ph);
        if (t.vib > 0) s = _osc(t.wave, ph + math.sin(tt * t.vibRate * tau) * t.vib / math.max(1, f) * 0.25);
        if (t.lp != null) {
          lv += (s - lv) * math.min(1.0, t.lp! / sr * 4);
          s = lv;
        }
        final env = math.min(1.0, tt / math.max(0.001, t.attack)) * math.exp(-tt / (t.dur / 3.2));
        b.add(i0 + k, s * env * t.vol);
      }
    }
    for (final nz in noises) {
      final i0 = (nz.at * sr).round(), n = (nz.dur * sr).round();
      var lp = 0.0, bp = 0.0, hp = 0.0;
      final f0 = nz.freq / (sr / 2), f1 = nz.freq2 > 0 ? nz.freq2 / (sr / 2) : f0;
      for (var k = 0; k < n; k++) {
        final x = k / n, w = rng.nextDouble() * 2 - 1;
        final f = f0 + (f1 - f0) * x;
        lp += f * (w - lp);
        bp = f * (lp - hp) * nz.q;
        hp = w - lp;
        final out = nz.type == 1 ? lp : nz.type == 2 ? hp : bp;
        b.add(i0 + k, out * math.sin(math.pi * x) * nz.vol * 0.9);
      }
    }
    // normalise + 16-bit PCM wav
    final n = math.max(1, b.n + 512);
    var peak = 1e-6;
    for (var i = 0; i < n; i++) {
      final v = tanh(b.d[i] * 1.2);
      b.d[i] = v;
      if (v.abs() > peak) peak = v.abs();
    }
    final gain = 0.86 / peak;
    final bytes = _wav(n, (i) => b.d[i] * gain);
    _cache[key] = bytes;
    return bytes;
  }

  Uint8List _wav(int n, double Function(int) sample) {
    final out = ByteData(44 + n * 2);
    void wStr(int o, String s) {
      for (var i = 0; i < s.length; i++) {
        out.setUint8(o + i, s.codeUnitAt(i));
      }
    }

    wStr(0, 'RIFF');
    out.setUint32(4, 36 + n * 2, Endian.little);
    wStr(8, 'WAVEfmt ');
    out.setUint32(16, 16, Endian.little);
    out.setUint16(20, 1, Endian.little);
    out.setUint16(22, 1, Endian.little);
    out.setUint32(24, sr, Endian.little);
    out.setUint32(28, sr * 2, Endian.little);
    out.setUint16(32, 2, Endian.little);
    out.setUint16(34, 16, Endian.little);
    wStr(36, 'data');
    out.setUint32(40, n * 2, Endian.little);
    for (var i = 0; i < n; i++) {
      out.setInt16(44 + i * 2, (sample(i) * 32767).round().clamp(-32768, 32767), Endian.little);
    }
    return out.buffer.asUint8List();
  }

  Future<void> _play(Uint8List bytes, {double vol = 1}) async {
    if (!_live) return;
    try {
      final p = AudioPlayer();
      p.setReleaseMode(ReleaseMode.stop);
      _players.add(p);
      if (_players.length > 14) _players.removeAt(0).dispose();
      p.onPlayerComplete.first.then((_) {
        p.dispose();
        _players.remove(p);
      });
      await p.setVolume(vol);
      await p.play(BytesSource(bytes));
    } catch (_) {}
  }

  /* ------------------------------------------------ music box loop */

  static const _melody = [659.25, 0.0, 783.99, 0.0, 880.0, 783.99, 659.25, 0.0, 587.33, 0.0, 659.25, 783.99, 659.25, 0.0, 587.33, 0.0, 523.25, 0.0, 659.25, 0.0, 783.99, 880.0, 783.99, 0.0, 659.25, 587.33, 523.25, 0.0, 587.33, 0.0, 0.0, 0.0];
  static const _bass = [130.81, 196.0, 110.0, 164.81, 87.31, 130.81, 98.0, 146.83];
  double _musicRate = 1, _musicKey = 1;
  Uint8List? _musicBuf, _musicBufFever;

  Uint8List _buildMusic(double rate, double key) {
    final stepDur = 0.3 / rate;
    final loopDur = stepDur * _melody.length;
    final tones = <_Tone>[], noises = <_Noise>[];
    var t = 0.0;
    for (var i = 0; i < _melody.length; i++) {
      final f = _melody[i] * key;
      if (f > 0) {
        tones.add(_Tone(f, 0.55 / rate, vol: 0.09, at: t, attack: 0.004));
        tones.add(_Tone(f * 2, 0.32 / rate, vol: 0.024, at: t, attack: 0.003));
        if (i % 2 == 0) tones.add(_Tone(f * 0.6, 0.5 / rate, vol: 0.032, at: t, lp: 1800, wave: 1));
      }
      final bar = (i ~/ 8) % 4;
      final root = _bass[bar * 2] * key, fifth = _bass[bar * 2 + 1] * key;
      if (i % 8 == 0) {
        for (final pf in [root * 2, root * 2.52, fifth * 2]) {
          tones.add(_Tone(pf, 2.3 / rate, vol: 0.02, at: t, attack: 0.4, lp: 1000, wave: 1));
        }
      }
      if (i % 2 == 1) noises.add(_Noise(0.05 / rate, vol: 0.016, at: t, freq: 6000, type: 2));
      if (i % 8 == 0) tones.add(_Tone(root, 0.9 / rate, vol: 0.08, at: t, lp: 700, wave: 1));
      if (i % 8 == 4) tones.add(_Tone(fifth, 0.7 / rate, vol: 0.06, at: t, lp: 700, wave: 1));
      t += stepDur;
    }
    return _render('music-$rate-$key', tones, noises, loopDur);
  }

  void _startMusic() {
    if (!enabled || !musicEnabled) return;
    _musicBuf ??= _buildMusic(1, 1);
    _musicBufFever ??= _buildMusic(1.5, 1.1225);
    if (_music != null) return;
    _music = AudioPlayer()..setReleaseMode(ReleaseMode.loop);
    _music!.setVolume(0.5);
    _music!.play(BytesSource(_musicBuf!));
  }

  void _swapMusic(bool fever) {
    if (_music == null) return;
    final buf = fever ? _musicBufFever : _musicBuf;
    if (buf == null) return;
    _music!.play(BytesSource(buf));
  }

  /* ------------------------------------------------ the sounds */

  void click() => _play(_render('click', [_Tone(540, 0.055, f2: 1180, vol: 0.14, attack: 0.003)], [_Noise(0.03, freq: 1800, freq2: 2800, q: 2, vol: 0.04)], 0.2));

  void aim(double pan) {
    if (!_gate('aim', 80)) return;
    _play(_render('aim', [], [_Noise(0.035, freq: 1100, freq2: 1500, q: 1.6, vol: 0.03)], 0.1));
  }

  void spawn(int level) {
    if (!_gate('spawn', 60)) return;
    final k = math.pow(0.95, level).toDouble();
    _play(_render('spawn$level', [_Tone(320 * k, 0.11, mid: 760 * k, f2: 640 * k, vol: 0.07)], [_Noise(0.05, freq: 2000, freq2: 3200, q: 1.5, vol: 0.025)], 0.2));
  }

  void drop(int level, double pan) {
    final k = math.pow(0.95, math.min(level, 8)).toDouble();
    _play(_render('drop$level', [_Tone(560 * k, 0.13, mid: 660 * k, f2: 210 * k, vol: 0.16), _Tone(1120 * k, 0.08, f2: 430 * k, vol: 0.04, wave: 1)], [_Noise(0.12, freq: 1300 * k, freq2: 360 * k, q: 1.2, vol: 0.09, at: 0.008)], 0.2));
    eee(level, pan, 0.03);
  }

  void land(double strength, int level, bool glass, double pan) {
    final s = strength.clamp(0.08, 1.0);
    if (glass && _gate('glass', 65)) {
      final gf = 1860.0 + ((level * 73) % 320);
      final gv = (0.022 + s * 0.055) * math.pow(0.96, level * 0.5);
      _play(_render('glass$level', [_Tone(gf, 0.09, f2: gf * 0.992, vol: gv.toDouble(), attack: 0.002), _Tone(gf * 2.76, 0.05, vol: gv * 0.4, attack: 0.002)], [], 0.2));
    }
    if (!_gate('land', 58)) return;
    final k = math.pow(0.91, math.min(level, 11)).toDouble();
    final base = (165 + s * 35) * k;
    _play(_render('land$level${(s * 4).round()}', [_Tone(base, 0.1 + (1 - k) * 0.05, f2: math.max(36, base * 0.44), vol: 0.09 + s * 0.15, attack: 0.004)], [_Noise(0.06, freq: 520 * k, freq2: 240 * k, q: 1.1, vol: 0.035 + s * 0.06)], 0.25));
    if (s > 0.28) {
      final f = 250 * math.pow(0.93, level).toDouble();
      _play(_render('boing$level', [_Tone(f, 0.18, mid: f * 1.7, f2: f * 1.05, vol: 0.05 * s, vib: f * 0.05, vibRate: 16)], [], 0.25));
    }
  }

  void squeak(int level, double pan, double strength) {
    if (!_gate('squeak', 140)) return;
    final s = strength.clamp(0.1, 1.0);
    final f = (1150 * math.pow(0.94, level)).clamp(420.0, 1250.0) * (0.94 + math.Random().nextDouble() * 0.12);
    _play(_render('squeak$level', [_Tone(f, 0.11, mid: f * 1.45, f2: f * 1.1, vol: 0.028 + s * 0.03, wave: 2, lp: 2600, vib: 45, vibRate: 34), _Tone(f * 0.5, 0.11, mid: f * 0.72, f2: f * 0.55, vol: 0.05 + s * 0.04, wave: 1)], [_Noise(0.05, freq: 2800, freq2: 3800, q: 3, vol: 0.02 + s * 0.02)], 0.3));
    if (math.Random().nextDouble() < 0.4) {
      final k = math.pow(0.95, level).toDouble();
      _play(_voice(420 * k, 0.16, 'u', 'o', to2: 320 * k, vol: 0.2, at: 0.05));
    }
  }

  void hop(int level, double pan) {
    if (!_gate('hop', 150)) return;
    final f = 330 * math.pow(0.94, level).toDouble() * (0.95 + math.Random().nextDouble() * 0.1);
    _play(_render('hop$level', [_Tone(f, 0.2, mid: f * 1.9, f2: f * 1.25, vol: 0.045, vib: f * 0.06, vibRate: 18)], [], 0.3));
    if (math.Random().nextDouble() < 0.25) eee(level, pan * 0.6, 0.05);
  }

  void rustle(double pan, double amount) {
    if (!_gate('rustle', 110)) return;
    _play(_render('rustle', [], [_Noise(0.07, freq: 2400, freq2: 1500, q: 0.8, vol: 0.018 + amount.clamp(0, 1) * 0.03)], 0.12));
  }

  void yawn(int level, double pan) {
    if (!_gate('yawn', 2600)) return;
    final f = 520 * math.pow(0.95, level).toDouble();
    _play(_voice(f, 0.65, 'u', 'u', mid: f * 1.25, to2: f * 0.58, vol: 0.05, vib: 12, vibRate: 6, at: 0.08));
  }

  void giggle(double pan) {
    if (!_gate('giggle', 450)) return;
    for (var i = 0; i < 3; i++) {
      final f = [900.0, 840.0, 780.0][i];
      _play(_voice(f, 0.09, 'e', 'i', mid: f * 1.25, to2: f, vol: 0.2, at: i * 0.085, pan: pan * 0.5));
    }
  }

  Uint8List _voice(double f0, double dur, String from, String to, {double? mid, double? to2, double vol = 0.3, double at = 0, double pan = 0, double vib = 0, double vibRate = 26}) {
    final vowels = {'a': [850.0, 1350.0], 'e': [480.0, 2250.0], 'i': [330.0, 2750.0], 'o': [560.0, 950.0], 'u': [380.0, 900.0]};
    final va = vowels[from] ?? vowels['a']!, vb = vowels[to] ?? va;
    final tones = <_Tone>[_Tone(f0, dur, mid: mid, f2: to2 ?? 0, vol: vol, at: at, vib: vib, vibRate: vibRate, wave: 3, lp: 2600)];
    // two formant band-pass layers make it sound like a little voice
    for (var k = 0; k < 2; k++) {
      tones.add(_Tone(va[k] * 1.4, dur, f2: vb[k] * 1.4, vol: vol * 0.5, at: at, wave: 3));
    }
    return _render('v$f0$from$to$vol', tones, [], dur + 0.2);
  }

  void eee(int level, double pan, double at) {
    if (!_gate('eee', 200)) return;
    final k = math.pow(0.96, math.min(level, 10)).toDouble() * (0.94 + math.Random().nextDouble() * 0.12);
    final kind = math.Random().nextInt(4);
    if (kind == 3) {
      _play(_voice(880 * k, 0.26, 'i', 'i', mid: 1240 * k, to2: 1180 * k, vol: 0.23, vib: 26, pan: pan, at: at));
      _play(_voice(1050 * k, 0.09, 'e', 'i', to2: 1200 * k, vol: 0.18, pan: pan, at: at + 0.28));
      return;
    }
    if (kind == 0) {
      _play(_voice(820 * k, 0.34, 'i', 'i', mid: 1180 * k, to2: 1320 * k, vol: 0.24, vib: 22, pan: pan, at: at));
    } else if (kind == 1) {
      _play(_voice(980 * k, 0.3, 'e', 'i', to2: 1240 * k, vol: 0.22, vib: 60, pan: pan, at: at));
    } else {
      _play(_voice(900 * k, 0.12, 'i', 'i', to2: 1150 * k, vol: 0.22, pan: pan, at: at));
      _play(_voice(1000 * k, 0.16, 'i', 'i', to2: 1300 * k, vol: 0.22, vib: 30, pan: pan, at: at + 0.14));
    }
  }

  void golden() {
    final tones = [for (var i = 0; i < 4; i++) _Tone([1318.51, 1567.98, 2093, 2637][i], 0.45, vol: 0.06, at: i * 0.05, attack: 0.002)];
    _play(_render('golden', tones, [_Noise(0.5, freq: 6000, vol: 0.04, type: 2, at: 0.05)], 0.7));
    eee(0, 0, 0.12);
  }

  void rainbow() {
    final tones = [for (var i = 0; i < 7; i++) _Tone([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98, 2093][i], 0.3, vol: 0.07, at: i * 0.04, wave: 1)];
    _play(_render('rainbow', tones, [], 0.5));
    eee(2, 0, 0.25);
  }

  void shakeJar() {
    final tones = [for (var i = 0; i < 9; i++) _Tone(1700 + math.Random().nextDouble() * 900, 0.07, vol: 0.04, at: i * 0.045, attack: 0.001)];
    _play(_render('shake', [...tones, _Tone(90, 0.4, f2: 60, vol: 0.14)], [_Noise(0.45, freq: 900, freq2: 1600, q: 0.7, vol: 0.09, at: 0.02)], 0.6));
    _play(_voice(520, 0.4, 'o', 'a', mid: 700, to2: 480, vol: 0.2, at: 0.05));
  }

  void popBall(int level, double pan) {
    final f = 700 * math.pow(0.93, level).toDouble();
    _play(_render('pop$level', [_Tone(f * 0.5, 0.12, mid: f * 0.4, f2: f * 1.6, vol: 0.3, attack: 0.002), _Tone(160, 0.15, f2: 60, vol: 0.18)], [_Noise(0.18, freq: 900, freq2: 3800, q: 1.2, vol: 0.14)], 0.4));
    eee(level, pan, 0.06);
  }

  void fever(bool on) {
    _musicRate = on ? 1.5 : 1;
    _musicKey = on ? 1.1225 : 1;
    _swapMusic(on);
    if (on) {
      final tones = [for (var i = 0; i < 12; i++) _Tone(400 * math.pow(1.12, i).toDouble(), 0.12, vol: 0.06, at: i * 0.035, wave: 1)];
      _play(_render('feverOn', tones, [_Noise(0.6, freq: 600, freq2: 5000, q: 0.8, vol: 0.08, at: 0.3)], 0.8));
      eee(0, 0, 0.4);
    } else {
      _play(_render('feverOff', [for (var i = 0; i < 3; i++) _Tone([1046.5, 783.99, 659.25][i], 0.3, vol: 0.07, at: i * 0.08, wave: 1)], [], 0.5));
    }
  }

  void levelUp(int stage) {
    final key = math.pow(2, ((stage * 2) % 7) / 12).toDouble();
    _play(_render('levelUp$stage', [
      ...[for (var i = 0; i < 4; i++) _Tone([523.25, 659.25, 783.99, 1046.5][i] * key, 0.9, vol: 0.05, at: 0.42 + i * 0.07, attack: 0.02, lp: 2200, wave: 3)],
      ...[for (var i = 0; i < 4; i++) _Tone([523.25, 659.25, 783.99, 1046.5][i] * key, 1.1, vol: 0.08, at: 0.42 + i * 0.07, wave: 1)],
      _Tone(523.25 * key / 2, 1.0, vol: 0.12, at: 0.42, wave: 1),
    ], [_Noise(0.45, freq: 220, freq2: 420, q: 0.8, vol: 0.16, at: 0.35), _Noise(1.2, freq: 5000, vol: 0.07, type: 2, at: 0.42)], 1.6));
    yay();
    Future.delayed(const Duration(milliseconds: 420), () => eee(0, 0, 0));
  }

  void merge(int level, int combo, double pan) {
    final scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    final idx = math.min(scale.length - 1, math.max(0, combo - 1 + level ~/ 4));
    final f = scale[idx];
    final sub = math.max(65, 195 - level * 8).toDouble();
    _play(_render('merge$level$combo', [
      _Tone(sub, 0.17, f2: math.max(38, sub * 0.38), vol: 0.24, attack: 0.004),
      _Tone(f * 0.48, 0.11, mid: f * 0.42, f2: f * 1.18, vol: 0.27, attack: 0.003),
      _Tone(f, 0.25, vol: 0.14, at: 0.035, wave: 1, lp: 3200),
      _Tone(f * 1.5, 0.22, vol: 0.08, at: 0.055),
      ...[for (var i = 0; i < math.min(5, combo + 1); i++) _Tone(scale[math.min(scale.length - 1, idx + i)] * 2, 0.18, vol: 0.055 * math.pow(0.88, i).toDouble(), at: 0.17 + i * 0.045)],
    ], [_Noise(0.1, freq: 680, freq2: 2400, q: 1.5, vol: 0.11, at: 0.004)], 0.6));
    if (combo >= 3) giggle(pan);
  }

  void discover() {
    _play(_render('discover', [
      ...[for (var i = 0; i < 5; i++) _Tone([523.25, 659.25, 783.99, 987.77, 1318.51][i], 0.28, vol: 0.13, at: 0.06 + i * 0.065, wave: 1, lp: 3600)],
      ...[for (var i = 0; i < 5; i++) _Tone([523.25, 659.25, 783.99, 987.77, 1318.51][i] * 2, 0.22, vol: 0.05, at: 0.07 + i * 0.065)],
    ], [], 0.8));
  }

  void yay() => _play(_voice(620, 0.36, 'i', 'a', mid: 860, to2: 720, vol: 0.26, vib: 24));

  void love(double pan) {
    if (!_gate('love', 300)) return;
    _play(_render('love', [for (var i = 0; i < 3; i++) _Tone([1318.51, 1567.98, 2093][i], 0.4, vol: 0.06, at: i * 0.06, attack: 0.002)], [], 0.5));
    _play(_voice(700, 0.16, 'u', 'a', mid: 900, to2: 760, vol: 0.18, pan: pan, at: 0.05));
  }

  void glint(double pan) {
    if (!_gate('glint', 700)) return;
    _play(_render('glint', [_Tone(2637 + math.Random().nextDouble() * 600, 0.18, vol: 0.018, attack: 0.002)], [], 0.3));
  }

  void sticker() {
    _play(_render('sticker', [for (var i = 0; i < 4; i++) _Tone([783.99, 987.77, 1174.66, 1567.98][i], 0.4, vol: 0.08, at: i * 0.07, attack: 0.002), _Tone(3135.96, 0.5, vol: 0.03, at: 0.3)], [], 0.8));
  }

  void gift() {
    _play(_render('gift', [for (var i = 0; i < 4; i++) _Tone([659.25, 783.99, 1046.5, 1318.51][i], 0.35, vol: 0.1, at: 0.1 + i * 0.06, wave: 1)], [_Noise(0.25, freq: 1500, freq2: 4000, q: 0.9, vol: 0.08)], 0.6));
    yay();
  }

  void warn() {
    _play(_render('warn', [_Tone(540, 0.14, f2: 500, vol: 0.11, wave: 1, lp: 1500, vib: 9, vibRate: 7), _Tone(410, 0.22, f2: 350, vol: 0.12, at: 0.085, wave: 1, lp: 1400, vib: 9, vibRate: 7)], [], 0.4));
  }

  void pop(int i) {
    final f = 340 * math.pow(1.055, math.min(i, 28)).toDouble();
    final pan = ((i % 5) - 2) * 0.22;
    _play(_render('pop$i', [_Tone(f * 0.62, 0.075, mid: f * 0.55, f2: f * 1.48, vol: 0.15, attack: 0.003)], [_Noise(0.045, freq: f * 1.2, freq2: f * 2.4, q: 1.8, vol: 0.055)], 0.2));
  }

  void gameOver() {
    _play(_render('over', [for (var i = 0; i < 4; i++) _Tone([659.25, 587.33, 493.88, 392][i], 0.34, vol: 0.15, at: i * 0.14, wave: 1, lp: 2000), for (var i = 0; i < 4; i++) _Tone([659.25, 587.33, 493.88, 392][i] * 0.5, 0.36, vol: 0.09, at: i * 0.14)], [], 1.2));
  }

  void best() {
    _play(_render('best', [for (var i = 0; i < 6; i++) _Tone([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98][i], 0.32, vol: 0.15, at: i * 0.078, wave: 1, lp: 3800)], [], 1.0));
  }

  void critter(Critter kind, int level, double pan, double at) {
    if (kind == Critter.eee) {
      eee(level, pan, at);
      return;
    }
    if (!_gate('critter', 180)) return;
    final k = math.pow(0.965, math.min(level, 14)).toDouble() * (0.95 + math.Random().nextDouble() * 0.1);
    switch (kind) {
      case Critter.peep:
        _play(_render('peep', [for (var i = 0; i < 3; i++) _Tone(2500 * k, 0.06, mid: 3300 * k, f2: 2800 * k, vol: 0.08, at: at + i * 0.08)], [], 0.35));
        break;
      case Critter.squeak:
        _play(_render('squeak2', [_Tone(1900 * k, 0.07, mid: 2500 * k, f2: 2100 * k, vol: 0.08, wave: 1), _Tone(2100 * k, 0.07, mid: 2700 * k, f2: 2200 * k, vol: 0.07, at: at + 0.09, wave: 1)], [], 0.25));
        break;
      case Critter.mew:
        _play(_voice(720 * k, 0.34, 'i', 'u', mid: 980 * k, to2: 620 * k, vol: 0.24, vib: 14, vibRate: 7, pan: pan, at: at));
        break;
      case Critter.yip:
        _play(_voice(820 * k, 0.09, 'a', 'u', to2: 560 * k, vol: 0.24, pan: pan, at: at));
        _play(_voice(880 * k, 0.1, 'a', 'u', to2: 600 * k, vol: 0.24, pan: pan, at: at + 0.13));
        break;
      case Critter.ribbit:
        _play(_voice(240 * k, 0.12, 'i', 'u', to2: 210 * k, vol: 0.26, vib: 70, vibRate: 38, pan: pan, at: at));
        _play(_voice(300 * k, 0.14, 'i', 'i', to2: 260 * k, vol: 0.26, vib: 70, vibRate: 38, pan: pan, at: at + 0.16));
        break;
      case Critter.oink:
        _play(_render('oink', [], [_Noise(0.08, freq: 700, q: 2, vol: 0.08, type: 1)], 0.15));
        _play(_voice(320 * k, 0.2, 'o', 'i', mid: 440 * k, to2: 280 * k, vol: 0.26, vib: 40, vibRate: 30, pan: pan, at: at + 0.04));
        break;
      case Critter.hum:
        _play(_voice(260 * k, 0.4, 'u', 'u', mid: 320 * k, to2: 280 * k, vol: 0.22, vib: 10, vibRate: 5, pan: pan, at: at));
        _play(_render('hum2', [_Tone(520 * k, 0.4, mid: 640 * k, f2: 560 * k, vol: 0.03)], [], 0.5));
        break;
      case Critter.grr:
        _play(_voice(210 * k, 0.32, 'o', 'u', mid: 260 * k, to2: 190 * k, vol: 0.24, vib: 22, vibRate: 34, pan: pan, at: at));
        _play(_render('grr2', [], [_Noise(0.25, freq: 500, q: 1, vol: 0.05, type: 1)], 0.35));
        break;
      case Critter.honk:
        _play(_voice(520 * k, 0.14, 'a', 'a', to2: 480 * k, vol: 0.24, vib: 12, pan: pan, at: at));
        _play(_voice(600 * k, 0.16, 'a', 'o', to2: 520 * k, vol: 0.24, vib: 12, pan: pan, at: at + 0.17));
        break;
      case Critter.hoo:
        for (var i = 0; i < 2; i++) {
          _play(_voice(440 * k, 0.24, 'u', 'u', to2: 380 * k, vol: 0.24, pan: pan, at: at + i * 0.3));
        }
        break;
      case Critter.rawr:
        _play(_voice(380 * k, 0.38, 'a', 'o', mid: 540 * k, to2: 300 * k, vol: 0.26, vib: 24, vibRate: 30, pan: pan, at: at));
        _play(_render('rawr2', [], [_Noise(0.3, freq: 600, freq2: 300, q: 0.8, vol: 0.06)], 0.45));
        break;
      case Critter.neigh:
        _play(_voice(980 * k, 0.5, 'i', 'e', mid: 1150 * k, to2: 620 * k, vol: 0.22, vib: 90, vibRate: 16, pan: pan, at: at));
        _play(_render('neigh2', [for (var i = 0; i < 3; i++) _Tone([1568.0, 2093.0, 2637.0][i], 0.3, vol: 0.04, at: at + 0.35 + i * 0.05)], [], 0.9));
        break;
      case Critter.blub:
        for (var i = 0; i < 3; i++) {
          final f = (320 + math.Random().nextDouble() * 200) * k;
          _play(_render('blub$i', [_Tone(f, 0.07, f2: f * 2.6, vol: 0.14, attack: 0.003)], [], 0.12));
        }
        break;
      case Critter.baa:
        _play(_voice(440 * k, 0.5, 'e', 'a', to2: 400 * k, vol: 0.24, vib: 40, vibRate: 9, pan: pan, at: at));
        break;
      case Critter.chime:
        _play(_render('chime', [for (var i = 0; i < 4; i++) _Tone([1046.5, 1318.51, 1567.98, 2093.0][i] * k, 0.5, vol: 0.06, at: i * 0.06, attack: 0.002)], [_Noise(0.4, freq: 6000, vol: 0.03, type: 2)], 0.8));
        break;
      case Critter.chirp:
        for (var i = 0; i < 4; i++) {
          _play(_render('chirp$i', [_Tone(1700 * k, 0.04, f2: 2300 * k, vol: 0.05, wave: 1)], [_Noise(0.025, freq: 3500, q: 4, vol: 0.06)], 0.1));
        }
        break;
      case Critter.sniff:
        for (var i = 0; i < 3; i++) {
          _play(_render('sniff$i', [], [_Noise(0.06, freq: 2200, freq2: 3200, q: 1.5, vol: 0.08)], 0.1));
        }
        _play(_voice(700 * k, 0.12, 'e', 'i', to2: 900 * k, vol: 0.16, pan: pan, at: at + 0.3));
        break;
      case Critter.seal:
        _play(_voice(520 * k, 0.12, 'a', 'o', to2: 420 * k, vol: 0.24, pan: pan, at: at));
        _play(_voice(560 * k, 0.12, 'a', 'o', to2: 440 * k, vol: 0.24, pan: pan, at: at + 0.15));
        break;
      case Critter.whale:
        _play(_render('whale', [_Tone(380 * k, 0.7, mid: 680 * k, f2: 460 * k, vol: 0.1, wave: 1, vib: 8, vibRate: 5, attack: 0.08, lp: 1800)], [], 1.0));
        _play(_voice(400 * k, 0.6, 'u', 'o', mid: 620 * k, to2: 480 * k, vol: 0.12, pan: pan, at: at));
        break;
      case Critter.yum:
        _play(_voice(520 * k, 0.14, 'u', 'u', to2: 560 * k, vol: 0.22, pan: pan, at: at));
        _play(_voice(620 * k, 0.24, 'i', 'u', mid: 760 * k, to2: 560 * k, vol: 0.24, pan: pan, at: at + 0.15));
        break;
      case Critter.nom:
        for (var i = 0; i < 2; i++) {
          _play(_voice(480 * k, 0.11, 'o', 'u', to2: 420 * k, vol: 0.22, pan: pan, at: at + i * 0.15));
        }
        break;
      case Critter.fizz:
        _play(_render('fizz', [], [_Noise(0.25, freq: 4500, vol: 0.05, type: 2)], 0.35));
        for (var i = 0; i < 5; i++) {
          final f = (900 + math.Random().nextDouble() * 900) * k;
          _play(_render('fizzT$i', [_Tone(f, 0.05, f2: f * 1.8, vol: 0.06, attack: 0.002)], [], 0.08));
        }
        break;
      case Critter.eee:
        break;
    }
  }
}

final sfx = Sfx();
