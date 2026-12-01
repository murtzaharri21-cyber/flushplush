// Storage on the device only (shared_preferences). Same keys as the web game.
import 'dart:convert';
import 'package:shared_preferences/shared_preferences.dart';
import 'config.dart' show maxStage;

class Store {
  static SharedPreferences? _p;
  static Future<void> init() async {
    _p = await SharedPreferences.getInstance();
  }

  static String? _get(String k) => _p?.getString(k);
  static void _set(String k, String v) => _p?.setString(k, v);

  static int get best => int.tryParse(_get('floofies.best') ?? '0') ?? 0;
  static set best(int v) => _set('floofies.best', '$v');

  static int get seen => int.tryParse(_get('floofies.seen') ?? '0') ?? 0;
  static set seen(int v) => _set('floofies.seen', '$v');

  static bool get sound => _get('floofies.sound') != 'off';
  static set sound(bool v) => _set('floofies.sound', v ? 'on' : 'off');

  static bool get music => _get('floofies.music') != 'off';
  static set music(bool v) => _set('floofies.music', v ? 'on' : 'off');

  static String get collection => _get('floofies.collection') ?? 'plushies';
  static set collection(String v) => _set('floofies.collection', v);

  static int get xp => int.tryParse(_get('floofies.xp') ?? '0') ?? 0;
  static set xp(int v) => _set('floofies.xp', '$v');

  static int get merges => int.tryParse(_get('floofies.merges') ?? '0') ?? 0;
  static set merges(int v) => _set('floofies.merges', '$v');

  static Set<String> get stickers {
    try {
      final d = jsonDecode(_get('floofies.stickers') ?? '[]');
      if (d is List) return d.map((e) => '$e').toSet();
    } catch (_) {}
    return {};
  }

  static set stickers(Set<String> v) => _set('floofies.stickers', jsonEncode(v.toList()));

  static Map<String, int> get boosters {
    try {
      final d = jsonDecode(_get('floofies.boosters') ?? '{}');
      if (d is Map) return {'pop': (d['pop'] ?? 1) as int, 'rainbow': (d['rainbow'] ?? 1) as int, 'shake': (d['shake'] ?? 1) as int};
    } catch (_) {}
    return {'pop': 1, 'rainbow': 1, 'shake': 1};
  }

  static set boosters(Map<String, int> v) => _set('floofies.boosters', jsonEncode(v));

  static List<Map<String, dynamic>> get gifts {
    try {
      final d = jsonDecode(_get('floofies.gifts') ?? '[]');
      if (d is List) return d.cast<Map<String, dynamic>>();
    } catch (_) {}
    return [];
  }

  static set gifts(List<Map<String, dynamic>> v) => _set('floofies.gifts', jsonEncode(v));

  static String get lastDaily => _get('floofies.daily') ?? '';
  static set lastDaily(String v) => _set('floofies.daily', v);

  static List<Map<String, dynamic>> get board {
    try {
      final d = jsonDecode(_get('floofies.board') ?? '[]');
      if (d is List) return d.cast<Map<String, dynamic>>();
    } catch (_) {}
    return [];
  }

  static set board(List<Map<String, dynamic>> v) => _set('floofies.board', jsonEncode(v));

  static Map<String, dynamic>? get saveGame {
    try {
      final d = jsonDecode(_get('floofies.save') ?? 'null');
      if (d is Map<String, dynamic> && d['v'] == 1) return d;
    } catch (_) {}
    return null;
  }

  static set saveGame(Map<String, dynamic>? v) => v == null ? _p?.remove('floofies.save') : _set('floofies.save', jsonEncode(v));

  static void clearSave() => _p?.remove('floofies.save');

  static void addToBoard(int score, int maxLevel, int combo) {
    final b = [...board, {'score': score, 'maxLevel': maxLevel, 'combo': combo, 'date': DateTime.now().millisecondsSinceEpoch}];
    b.sort((a, c) => (c['score'] as int).compareTo(a['score'] as int));
    board = b.take(10).toList();
  }

  static int get stage {
    final old = int.tryParse(_get('floofies.stage') ?? '1') ?? 1;
    return old.clamp(1, maxStage);
  }

  static set stage(int v) => _set('floofies.stage', '$v');

  static int get lifetimeMerges => merges;

  static String today() => DateTime.now().toIso8601String().substring(0, 10);

  static bool dailyAvailable() => lastDaily != today();

  static void claimDaily() => lastDaily = today();

  static int streakDay() {
    try {
      final d = jsonDecode(_get('floofies.streak') ?? '{"day":1,"last":""}');
      final last = d['last'] as String? ?? '';
      if (last == today()) return -1;
      final y = DateTime.now().subtract(const Duration(days: 1)).toIso8601String().substring(0, 10);
      if (last == y) return (d['day'] as num).toInt().clamp(1, 7);
      return 1;
    } catch (_) {
      return 1;
    }
  }

  static void claimStreak(int day) {
    _set('floofies.streak', jsonEncode({'day': day >= 7 ? 1 : day + 1, 'last': today()}));
    lastDaily = today();
  }

  static Map<String, dynamic> settings() {
    try {
      final d = jsonDecode(_get('floofies.settings') ?? '{}');
      if (d is Map<String, dynamic>) return d;
    } catch (_) {}
    return {};
  }

  static void saveSettings(Map<String, dynamic> v) => _set('floofies.settings', jsonEncode(v));
}
