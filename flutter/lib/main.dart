// Fluff Plush – Flutter port. Same game, same look, same sounds as the web version.
import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/scheduler.dart';
import 'package:flutter/services.dart';
import 'game/config.dart' as cfg;
import 'game/engine.dart';
import 'game/storage.dart';
import 'game/audio.dart';
import 'game/i18n.dart';
import 'game/sprites.dart' show drawFloofy, resetSprites;

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await Store.init();
  final saved = Store.settings();
  final deviceLang = WidgetsBinding.instance.platformDispatcher.locale.toString();
  setLang(saved['lang'] as String? ?? detectLang(deviceLang));
  cfg.applyCollection(Store.collection);
  SystemChrome.setEnabledSystemUIMode(SystemUiMode.edgeToEdge);
  SystemChrome.setSystemUIOverlayStyle(const SystemUiOverlayStyle(
    statusBarColor: Colors.transparent,
    statusBarIconBrightness: Brightness.dark,
    systemNavigationBarColor: Color(0xFFFFF6EE),
    systemNavigationBarIconBrightness: Brightness.dark,
  ));
  SystemChrome.setPreferredOrientations([DeviceOrientation.portraitUp]);
  runApp(const FluffPlushApp());
}

class FluffPlushApp extends StatelessWidget {
  const FluffPlushApp({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
        title: 'Fluff Plush',
        debugShowCheckedModeBanner: false,
        theme: ThemeData(fontFamily: 'Fredoka', scaffoldBackgroundColor: const Color(0xFFFFF6EE), useMaterial3: true),
        home: const GameScreen(),
      );
}

class GameScreen extends StatefulWidget {
  const GameScreen({super.key});
  @override
  State<GameScreen> createState() => _GameScreenState();
}

class _GameScreenState extends State<GameScreen> with TickerProviderStateMixin, WidgetsBindingObserver {
  late Engine engine;
  late Ticker ticker;
  Duration last = Duration.zero;
  String phase = 'menu';
  int score = 0, best = 0, level = 1, combo = 0, nextLevel = 0;
  double meter = 0;
  bool fever = false;
  Map<String, int> boosters = {};
  bool popArmed = false;
  String modal = '';
  String collection = 'plushies';
  int seen = 0;
  bool music = true, sound = true, haptics = true, dark = false, reduceMotion = false, reminder = false;
  String reminderTime = '17:00';
  bool dailyReady = false;
  List<Map<String, dynamic>> gifts = [];
  Map<String, dynamic>? currentGift;
  List<Map<String, dynamic>> board = [];
  Map<String, dynamic>? lastResult;
  final toasts = <Map<String, dynamic>>[];
  int toastId = 0;
  bool adOpen = false;
  int adN = 5;
  Timer? adTimer;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addObserver(this);
    final s = Store.settings();
    dark = s['dark'] == true;
    reduceMotion = s['reduceMotion'] == true;
    haptics = s['haptics'] != false;
    reminder = s['reminder'] == true;
    reminderTime = s['reminderTime'] as String? ?? '17:00';
    sound = Store.sound;
    music = Store.music;
    sfx.enabled = sound;
    sfx.musicEnabled = music;
    best = Store.best;
    seen = Store.seen;
    boosters = Store.boosters;
    gifts = Store.gifts;
    dailyReady = Store.dailyAvailable();
    collection = Store.collection;
    board = Store.board;
    engine = Engine(onPhase: (p) => setState(() => phase = p), onGameOver: () {}, onEvent: onEvent);
    engine.xpBase = Store.xp;
    ticker = createTicker((elapsed) {
      final dt = (elapsed - last).inMicroseconds / 1e6;
      last = elapsed;
      if (dt > 0) engine.tick(dt.clamp(0.0, 0.05));
      if (mounted) setState(() {});
    });
    ticker.start();
    engine.start();
  }

  @override
  void dispose() {
    WidgetsBinding.instance.removeObserver(this);
    ticker.dispose();
    adTimer?.cancel();
    super.dispose();
  }

  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused || state == AppLifecycleState.inactive) {
      sfx.setBackground(true);
      if (engine.phase == 'playing') engine.pause();
    } else if (state == AppLifecycleState.resumed) {
      sfx.setBackground(false);
    }
  }

  void toast(String emoji, String title, String text) {
    final id = ++toastId;
    setState(() => toasts.add({'id': id, 'emoji': emoji, 'title': title, 'text': text}));
    Timer(const Duration(milliseconds: 2800), () {
      if (mounted) setState(() => toasts.removeWhere((t) => t['id'] == id));
    });
  }

  void unlock(String id, String emoji, String name) {
    if (Store.stickers.contains(id)) return;
    final s = {...Store.stickers, id};
    Store.stickers = s;
    setState(() {});
    toast(emoji, t('unlocked'), name);
    sfx.sticker();
  }

  void reward(String why) {
    const kinds = ['pop', 'rainbow', 'shake'];
    final k = kinds[math.Random().nextInt(3)];
    boosters[k] = (boosters[k] ?? 0) + 1;
    Store.boosters = boosters;
    toast({'pop': '💥', 'rainbow': '🌈', 'shake': '🌀'}[k]!, why, '+1 ${t(k)}');
  }

  void addGift(int tier, String why, [int? n, String? fam]) {
    const kinds = ['pop', 'rainbow', 'shake'];
    final items = <String, int>{};
    final rnd = math.Random();
    if (tier == 0) {
      items[kinds[rnd.nextInt(3)]] = 2;
    } else if (tier == 1) {
      items[kinds[rnd.nextInt(3)]] = 2;
      items[kinds[rnd.nextInt(3)]] = (items[kinds[rnd.nextInt(3)]] ?? 0) + 1;
    } else {
      for (final k in kinds) {
        items[k] = tier == 2 ? 2 : 4;
      }
    }
    final g = {'id': DateTime.now().millisecondsSinceEpoch, 'tier': tier, 'why': why, if (n != null) 'n': n, if (fam != null) 'fam': fam, 'items': items};
    gifts = [g, ...gifts];
    Store.gifts = gifts;
    setState(() {});
  }

  void onEvent(String type, {int? n, String? fam}) {
    switch (type) {
      case 'merge':
        final m = Store.merges + 1;
        Store.merges = m;
        unlock('first', '🐣', 'First Fluff');
        if (m >= 500) unlock('merges500', '💗', 'Floof Collector');
        if (n != null && n >= 4) unlock('make16', '💙', 'Sweet Sixteen');
        if (n != null && n >= 8) unlock('make256', '🧸', 'Bear Hug');
        if (n != null && n >= 11) unlock('make2048', '👑', 'Royal Fluff');
        if (engine.combo >= 3) unlock('combo3', '💞', 'Combo Cutie');
        if (engine.combo >= 6) unlock('combo6', '🔥', 'Chain Champ');
        if (engine.combo == 8) reward(t('comboN', {'n': 8}));
        break;
      case 'levelup':
        if (n == null) break;
        if (n >= 5) unlock('level5', '⭐', 'Rising Star');
        if (n >= 10) unlock('level10', '🌟', 'Superstar');
        if (n >= 25) unlock('level25', '🎖️', 'Fluff Legend');
        if (n >= 50) unlock('level50', '💎', 'Plush Master');
        if (n >= 100) unlock('level100', '🏅', 'Centurion');
        if (n >= 250) unlock('level250', '🌠', 'Shooting Star');
        if (n >= 500) unlock('level500', '👑', 'Fluff Royalty');
        if (n >= 1000) unlock('level1000', '🌈', 'Millennium Master');
        if (n >= 2500) unlock('level2500', '💫', 'Galaxy Guardian');
        if (n >= 5000) unlock('level5000', '🌟', 'Fluff God');
        for (final c in cfg.collections) {
          if (c.unlock == n) {
            toast(c.emoji, t('familyNew'), c.family);
            addGift(3, 'family', n, c.id);
          }
        }
        if (cfg.collections.every((c) => Store.stickers.contains('fam-${c.id}') || level >= c.unlock)) unlock('families', '🏡', 'Big Family');
        final tier = n % 200 == 0 ? 3 : n % 50 == 0 ? 2 : n % 10 == 0 ? 1 : -1;
        if (tier >= 0) {
          addGift(tier, 'level', n);
          toast('🎁', t('giftEarned'), t('levelN', {'n': n}));
        }
        break;
      case 'fever':
        unlock('fever', '🌈', 'Fever Dream');
        break;
      case 'popped':
        boosters['pop'] = (boosters['pop'] ?? 1) - 1;
        Store.boosters = boosters;
        popArmed = false;
        unlock('pop', '💥', 'Pop Star');
        break;
      case 'gameover':
        if (score >= 10000) unlock('score10k', '🏆', 'High Scorer');
        Store.addToBoard(score, engine.maxLevel, engine.bestCombo);
        board = Store.board;
        break;
    }
  }

  void play() {
    sfx.unlock();
    sfx.click();
    setState(() {
      lastResult = null;
      engine.setXpBase(Store.xp);
      engine.newGame();
    });
  }

  void continueGame() {
    sfx.unlock();
    sfx.click();
    final save = Store.saveGame;
    setState(() {
      lastResult = null;
      engine.setXpBase(Store.xp);
      if (save != null) engine.restore(save);
      else engine.newGame();
    });
  }

  void changeCollection(String c) {
    sfx.unlock();
    sfx.click();
    cfg.applyCollection(c);
    Store.collection = c;
    resetSprites();
    setState(() => collection = c);
    sfx.eee(1, 0, 0.05);
  }

  void useBooster(String kind) {
    if (phase != 'playing') return;
    sfx.unlock();
    if (kind == 'pop' && popArmed) {
      engine.armPop(false);
      setState(() => popArmed = false);
      return;
    }
    if ((boosters[kind] ?? 0) <= 0) {
      toast('🙈', t('noneLeft', {'name': t(kind)}), t('getMore'));
      return;
    }
    if (kind == 'pop') {
      if (engine.armPop(true)) setState(() => popArmed = true);
      return;
    }
    final ok = kind == 'rainbow' ? engine.useRainbow() : engine.useShake();
    if (ok) {
      boosters[kind] = boosters[kind]! - 1;
      Store.boosters = boosters;
      setState(() {});
      if (kind == 'shake') unlock('shake', '🌀', 'Shake It Up');
    }
  }

  void claimDaily() {
    final day = Store.streakDay();
    if (day < 0) return;
    final tier = day >= 7 ? 3 : day >= 4 ? 1 : 0;
    addGift(tier, 'streak', day);
    Store.claimStreak(day);
    Store.claimDaily();
    setState(() {
      dailyReady = false;
      modal = 'gift';
      currentGift = gifts.first;
    });
    unlock('daily', '🎁', 'Gift Getter');
  }

  void watchAd() {
    sfx.click();
    if (phase == 'revive') {
      setState(() {
        modal = 'gate';
      });
    }
  }

  void passGate() {
    setState(() {
      modal = '';
      adOpen = true;
      adN = 5;
    });
    adTimer = Timer.periodic(const Duration(seconds: 1), (t) {
      setState(() => adN--);
      if (adN <= 0) {
        t.cancel();
        adTimer = null;
        setState(() => adOpen = false);
        engine.revive();
      }
    });
  }

  void doDelete() {
    // Wipe everything
    Store.clearSave();
    Store.best = 0;
    Store.seen = 0;
    Store.xp = 0;
    Store.merges = 0;
    Store.stickers = {};
    Store.boosters = {'pop': 1, 'rainbow': 1, 'shake': 1};
    Store.gifts = [];
    Store.board = [];
    Store.saveSettings({});
    setState(() {
      best = 0;
      seen = 0;
      boosters = {'pop': 1, 'rainbow': 1, 'shake': 1};
      gifts = [];
      modal = '';
    });
    toast('🗑️', t('deleteData'), t('fbThanks'));
  }

  @override
  Widget build(BuildContext context) {
    return PopScope(
      canPop: false,
      onPopInvokedWithResult: (didPop, _) {
        if (didPop) return;
        if (adOpen) return;
        if (modal.isNotEmpty && modal != 'gift') {
          setState(() => modal = '');
          return;
        }
        if (phase == 'playing') {
          engine.pause();
          return;
        }
        if (phase == 'paused') {
          engine.resume();
          return;
        }
        if (phase == 'revive') {
          engine.declineRevive();
          return;
        }
        if (phase == 'over') {
          engine.toMenu();
          return;
        }
        SystemNavigator.pop();
      },
      child: Scaffold(
        body: LayoutBuilder(
          builder: (context, constraints) {
            final w = constraints.maxWidth;
            final h = constraints.maxHeight;
            final pad = 10.0;
            final hudH = 56.0;
            final meterH = 20.0;
            final boostH = 74.0;
            final stripH = 34.0;
            final jarH = h - hudH - meterH - boostH - stripH - pad * 4 - MediaQuery.of(context).padding.top - MediaQuery.of(context).padding.bottom;
            final jarW = jarH * (cfg.worldW / cfg.worldH);
            final s = math.min(jarW / cfg.worldW, jarH / cfg.worldH);
            engine.resize(cfg.worldW * s, cfg.worldH * s);
            const columnWidth = 300.0;
            return Stack(
              children: [
                // background
                Container(
                  decoration: BoxDecoration(
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: dark
                          ? const [Color(0xFF1c1530), Color(0xFF2a1f4a), Color(0xFF1c1530)]
                          : const [Color(0xFFffe0ec), Color(0xFFfff1c9), Color(0xFFdff3ff)],
                    ),
                  ),
                ),
                Column(
                  children: [
                    SizedBox(height: MediaQuery.of(context).padding.top + pad),
                    if (phase == 'menu' || phase == 'over')
                      Center(
                        child: SizedBox(
                          width: columnWidth,
                          child: Padding(
                            padding: const EdgeInsets.only(bottom: 8),
                            child: _header(),
                          ),
                        ),
                      ),
                    // HUD
                    Center(
                      child: SizedBox(
                        width: columnWidth,
                        child: Row(
                          children: [
                            _stat(t('score'), cfg.formatScore(score), true),
                            const SizedBox(width: 6),
                            _stat(t('best'), cfg.formatScore(math.max(best, score)), false),
                            const SizedBox(width: 6),
                            _stat(t('lv'), '$level', false, progress: cfg.stageProgress(Store.xp)),
                            const SizedBox(width: 6),
                            _nextStat(),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    // meter
                    Center(
                      child: SizedBox(
                        width: columnWidth,
                        child: Row(
                          children: [
                            Text(fever ? t('feverBar') : t('meter'), style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: fever ? const Color(0xFFFF3D7F) : const Color(0xFF8A6277), letterSpacing: 1.2)),
                            const SizedBox(width: 8),
                            Expanded(
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(99),
                                child: Container(
                                  height: 12,
                                  color: dark ? const Color(0xFF2A2140) : Colors.white,
                                  child: FractionallySizedBox(
                                    alignment: Alignment.centerLeft,
                                    widthFactor: meter.clamp(0.0, 1.0),
                                    child: Container(
                                      decoration: BoxDecoration(
                                        gradient: LinearGradient(colors: fever ? const [Color(0xFFFF5C7A), Color(0xFFFFD84A), Color(0xFF7ED957), Color(0xFF5BC0FF)] : const [Color(0xFFFF9EC4), Color(0xFFFF5C9D)]),
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                    const SizedBox(height: 6),
                    // boosters
                    Row(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        _boosterWithLabel('pop', '💥', boosters['pop'] ?? 0),
                        const SizedBox(width: 18),
                        _boosterWithLabel('rainbow', '🌈', boosters['rainbow'] ?? 0),
                        const SizedBox(width: 18),
                        _boosterWithLabel('shake', '🌀', boosters['shake'] ?? 0),
                      ],
                    ),
                    const SizedBox(height: 6),
                    // jar
                    Expanded(
                      child: Center(
                        child: Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(begin: Alignment.topCenter, end: Alignment.bottomCenter, colors: [Color(0xFFE9FBFF), Color(0xFF45CBE2), Color(0xFF22AECB)]),
                            borderRadius: BorderRadius.circular(36),
                            border: Border.all(color: const Color(0xFFB9F0F8), width: 3),
                            boxShadow: const [BoxShadow(color: Color(0xFF1795B0), offset: Offset(0, 5))],
                          ),
                          child: SizedBox(
                            width: cfg.worldW * s,
                            height: cfg.worldH * s,
                            child: ClipRRect(
                              borderRadius: BorderRadius.circular(28),
                              child: Listener(
                                onPointerDown: (e) {
                                  if (phase == 'playing') {
                                    engine.onDown(engine.toWorldX(e.localPosition.dx / s), engine.toWorldX(e.localPosition.dy / s), e.pointer);
                                  }
                                },
                                onPointerMove: (e) {
                                  if (phase == 'playing') engine.onMove(engine.toWorldX(e.localPosition.dx / s), e.pointer);
                                },
                                onPointerUp: (e) {
                                  if (phase == 'playing') engine.onUp(e.pointer);
                                },
                                onPointerCancel: (e) => engine.onCancel(),
                                child: CustomPaint(painter: GamePainter(engine, reduceMotion)),
                              ),
                            ),
                          ),
                        ),
                      ),
                    ),
                    // evolution strip
                    Padding(
                      padding: const EdgeInsets.only(top: 6, bottom: 8),
                      child: SizedBox(
                        width: columnWidth,
                        height: 38,
                        child: _evolutionStrip(),
                      ),
                    ),
                  ],
                ),
                // gift fab
                if (gifts.isNotEmpty && phase != 'revive')
                  Positioned(
                    top: hudH + meterH + 20,
                    right: 10,
                    child: GestureDetector(
                      onTap: () {
                        setState(() {
                          modal = 'gift';
                          currentGift = gifts.first;
                        });
                      },
                      child: Container(
                        width: 56,
                        height: 56,
                        decoration: const BoxDecoration(shape: BoxShape.circle),
                        child: Stack(
                          children: [
                            const Center(child: Text('🎁', style: TextStyle(fontSize: 40))),
                            Positioned(
                              right: 0,
                              top: 0,
                              child: Container(
                                padding: const EdgeInsets.all(4),
                                decoration: const BoxDecoration(color: Color(0xFFFF3D6E), shape: BoxShape.circle),
                                child: Text('${gifts.length}', style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.bold)),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                if (phase == 'playing')
                  Positioned(
                    top: MediaQuery.of(context).padding.top + 8,
                    right: 8,
                    child: _iconButton('⏸', () => engine.pause()),
                  ),
                // toasts
                ...toasts.map((t) => Positioned(
                      top: 80,
                      left: 0,
                      right: 0,
                      child: Center(
                        child: Container(
                          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
                          decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(99), boxShadow: [BoxShadow(color: Colors.black.withOpacity(0.2), blurRadius: 12)]),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text(t['emoji'] as String, style: const TextStyle(fontSize: 20)),
                              const SizedBox(width: 8),
                              Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(t['title'] as String, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600, color: Color(0xFFD63F74), letterSpacing: 0.5)),
                                  Text(t['text'] as String, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold)),
                                ],
                              ),
                            ],
                          ),
                        ),
                      ),
                    )),
                // modals
                if (modal == 'gift' && currentGift != null) _giftModal(),
                if (modal == 'settings') _settingsModal(),
                if (modal == 'help') _helpModal(),
                if (modal == 'board') _boardModal(),
                if (modal == 'stickers') _stickersModal(),
                if (modal == 'privacy') _privacyModal(),
                if (modal == 'feedback') _feedbackModal(),
                if (modal == 'gate') _gateModal(),
                if (modal == 'delete') _deleteModal(),
                if (modal == 'streak') _streakModal(),
                // overlays by phase
                if (phase == 'menu')
                  Positioned(bottom: 46, left: 0, right: 0, child: _menuOverlay()),
                if (phase == 'paused' && modal.isEmpty)
                  Positioned(bottom: 46, left: 0, right: 0, child: _pauseOverlay()),
                if (phase == 'revive' && !adOpen)
                  Positioned(bottom: 46, left: 0, right: 0, child: _reviveOverlay()),
                if (phase == 'over' && lastResult != null)
                  Positioned(bottom: 46, left: 0, right: 0, child: _overOverlay()),
                // ad
                if (adOpen) _adScreen(),
              ],
            );
          },
        ),
      ),
    );
  }

  /* ------------------------------------------------ HUD widgets */

  Widget _header() {
    return Row(
      children: [
        Expanded(child: Align(alignment: Alignment.centerLeft, child: _logo(fontSize: 22))),
        _iconButton('⚙️', () => setState(() => modal = 'settings')),
        const SizedBox(width: 6),
        _iconButton('🏆', () => setState(() => modal = 'board')),
        const SizedBox(width: 6),
        _iconButton(sound ? '🔊' : '🔇', () {
          setState(() {
            sound = !sound;
            Store.sound = sound;
            sfx.setEnabled(sound);
          });
        }),
        const SizedBox(width: 6),
        _iconButton('⏸', () => engine.pause()),
      ],
    );
  }

  Widget _iconButton(String icon, VoidCallback onTap) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          color: dark ? const Color(0xFF382C55) : Colors.white,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: const Color(0xFFFFBCCD), width: 2),
          boxShadow: const [BoxShadow(color: Color(0xFFFFBCCD), offset: Offset(0, 3))],
        ),
        child: Center(child: Text(icon, style: const TextStyle(fontSize: 17))),
      ),
    );
  }

  Widget _stat(String label, String value, bool pink, {double? progress}) {
    return Expanded(
      child: Container(
        height: 52,
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: dark ? const Color(0xFF382C55) : Colors.white.withOpacity(0.88),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: const Color(0xFFFFBCCD), width: 2),
          boxShadow: const [BoxShadow(color: Color(0xFFFFBCCD), offset: Offset(0, 3))],
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label.toUpperCase(), style: const TextStyle(fontSize: 9, height: 1, fontWeight: FontWeight.w600, letterSpacing: 1.2, color: Color(0xFF8A6277))),
            Text(value, style: TextStyle(fontSize: 18, height: 1, fontWeight: FontWeight.w800, color: pink ? const Color(0xFFD63F74) : (dark ? Colors.white : const Color(0xFF5B3448)))),
            if (progress != null)
              ClipRRect(
                borderRadius: BorderRadius.circular(99),
                child: Container(height: 3, color: const Color(0xFFFFDBE5), child: FractionallySizedBox(widthFactor: progress, alignment: Alignment.centerLeft, child: Container(color: const Color(0xFFFF5C9D)))),
              ),
          ],
        ),
      ),
    );
  }

  Widget _nextStat() {
    return Container(
      height: 52,
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
      decoration: BoxDecoration(
        color: dark ? const Color(0xFF382C55) : Colors.white.withOpacity(0.88),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFFFBCCD), width: 2),
        boxShadow: const [BoxShadow(color: Color(0xFFFFBCCD), offset: Offset(0, 3))],
      ),
      child: Row(
        children: [
          Text(t('next').toUpperCase(), style: const TextStyle(fontSize: 10, fontWeight: FontWeight.w600, letterSpacing: 1.2, color: Color(0xFF8A6277))),
          const SizedBox(width: 6),
          Text('${cfg.values[nextLevel].toInt()}', style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800, color: dark ? Colors.white : const Color(0xFF5B3448))),
        ],
      ),
    );
  }

  Widget _booster(String kind, String emoji, int count) {
    final armed = kind == 'pop' && popArmed;
    return GestureDetector(
      onTap: () => useBooster(kind),
      child: Container(
        width: 54,
        height: 54,
        decoration: BoxDecoration(
          gradient: LinearGradient(colors: kind == 'pop' ? const [Color(0xFFFF7AB0), Color(0xFFEC3F79)] : kind == 'rainbow' ? const [Color(0xFFB98BFF), Color(0xFF7D55E8)] : const [Color(0xFF5CD2FF), Color(0xFF2F9BE8)], begin: Alignment.topCenter, end: Alignment.bottomCenter),
          borderRadius: BorderRadius.circular(20),
          boxShadow: const [BoxShadow(color: Color(0x4078325A), offset: Offset(0, 4))],
          border: armed ? Border.all(color: Colors.white, width: 4) : null,
        ),
        child: Stack(
          children: [
            Center(child: Text(emoji, style: const TextStyle(fontSize: 26))),
            Positioned(
              right: -4,
              top: -4,
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                decoration: BoxDecoration(color: dark ? const Color(0xFF2A2140) : Colors.white, shape: BoxShape.circle, border: Border.all(color: const Color(0xFFFFBCCD), width: 2)),
                child: Text('$count', style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: count <= 0 ? Colors.grey : (dark ? Colors.white : const Color(0xFF5B3448)))),
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _boosterWithLabel(String kind, String emoji, int count) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        _booster(kind, emoji, count),
        const SizedBox(height: 3),
        Text(t(kind), style: const TextStyle(fontSize: 11, height: 1, fontWeight: FontWeight.w600, color: Color(0xFF8A6277))),
      ],
    );
  }

  Widget _evolutionStrip() {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 3),
      decoration: BoxDecoration(
        color: dark ? const Color(0xD9382C55) : Colors.white.withOpacity(0.8),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0xFFFFBCCD), width: 2),
      ),
      child: Row(
        children: [
          for (var i = 0; i < 12; i++)
            Expanded(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Expanded(
                    child: Opacity(
                      opacity: i <= engine.maxLevel ? 1 : 0.4,
                      child: CustomPaint(painter: PlushThumbnailPainter(i)),
                    ),
                  ),
                  Text('${cfg.values[i].toInt()}', style: const TextStyle(fontSize: 8, height: 1, fontWeight: FontWeight.w600)),
                ],
              ),
            ),
        ],
      ),
    );
  }

  /* ------------------------------------------------ overlays */

  Widget _jarPanel(Widget child) => Container(
        constraints: const BoxConstraints(maxWidth: 300),
        margin: const EdgeInsets.symmetric(horizontal: 18),
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: dark ? const Color(0xCC2A2140) : Colors.white.withOpacity(0.92),
          borderRadius: BorderRadius.circular(30),
          border: Border.all(color: const Color(0xFFFFBCCD), width: 2),
          boxShadow: const [BoxShadow(color: Color(0x40D63F74), blurRadius: 30, offset: Offset(0, 10))],
        ),
        child: child,
      );

  Widget _menuOverlay() => Center(
        child: _jarPanel(
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              _logo(fontSize: 34),
              const SizedBox(height: 6),
              Text(t('tagline'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 13, height: 1.2, fontWeight: FontWeight.w500, color: Color(0xFF5B3448))),
              const SizedBox(height: 8),
              if (Store.saveGame != null) _btn(t('cont'), () => continueGame(), primary: true),
              _btn(Store.saveGame != null ? t('newGame') : t('play'), () => play(), primary: Store.saveGame == null),
              if (best > 0) Text('${t('best')} ${cfg.formatScore(best)} · ${t('levelN', {'n': level})}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFF8A6277))),
              if (dailyReady) _btn('🎁 ${t('giftBtn')}', claimDaily, gift: true),
              Wrap(
                spacing: 4,
                runSpacing: 4,
                children: cfg.collections.map((c) {
                  final locked = level < c.unlock;
                  final on = collection == c.id;
                  return GestureDetector(
                    onTap: locked ? null : () => changeCollection(c.id),
                    child: Container(
                      width: 82,
                      height: 27,
                      padding: const EdgeInsets.symmetric(horizontal: 4),
                      decoration: BoxDecoration(
                        color: on ? const Color(0xFFFF6F9F) : (dark ? const Color(0xFF382C55) : Colors.white),
                        borderRadius: BorderRadius.circular(99),
                        border: Border.all(color: on ? const Color(0xFFFF6F9F) : const Color(0xFFFFBCCD), width: 1.5),
                      ),
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Text(locked ? '🔒' : c.emoji, style: const TextStyle(fontSize: 10)),
                          const SizedBox(width: 3),
                          Flexible(
                            child: Text(c.name, maxLines: 1, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: on ? Colors.white : (dark ? Colors.white : const Color(0xFF5B3448)))),
                          ),
                        ],
                      ),
                    ),
                  );
                }).toList(),
              ),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  _smallBtn('🎵 ${t('music')}', () {
                    setState(() {
                      music = !music;
                      Store.music = music;
                      sfx.setMusic(music);
                    });
                  }),
                  const SizedBox(width: 8),
                  _smallBtn('⭐ ${t('stickers')} ${Store.stickers.length}/22', () => setState(() => modal = 'stickers')),
                ],
              ),
            ],
          ),
        ),
      );

  Widget _logo({double fontSize = 42}) {
    const letters = 'FluffPlush';
    const cols = [
      [Color(0xFFFFC2DA), Color(0xFFFF7FB2), Color(0xFFD9578D)],
      [Color(0xFFFFE2A6), Color(0xFFFFB347), Color(0xFFD98A1F)],
      [Color(0xFFC9F2B8), Color(0xFF6FD15A), Color(0xFF48A838)],
      [Color(0xFFBFE6FF), Color(0xFF4FB0FF), Color(0xFF2F88D6)],
      [Color(0xFFDCCBFF), Color(0xFF9C74FF), Color(0xFF7650DC)],
      [Color(0xFFFFCBBF), Color(0xFFFF806B), Color(0xFFD65A45)],
      [Color(0xFFFFEEA0), Color(0xFFFFC928), Color(0xFFD6A00A)],
      [Color(0xFFBDF3E5), Color(0xFF38C9A8), Color(0xFF1FA184)],
      [Color(0xFFFFC8EE), Color(0xFFEE6BCF), Color(0xFFC444A6)],
      [Color(0xFFCAD8FF), Color(0xFF6D8CFF), Color(0xFF4A68DC)],
    ];
    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        for (var i = 0; i < letters.length; i++)
          Transform.rotate(
            angle: [-5, 3, 0, 4, -3, 4, -4, 2, -3, 5][i] * math.pi / 180,
            child: ShaderMask(
              shaderCallback: (r) => LinearGradient(colors: cols[i], begin: Alignment.topCenter, end: Alignment.bottomCenter).createShader(r),
              child: Text(letters[i], style: TextStyle(fontSize: fontSize, fontWeight: FontWeight.w800, color: Colors.white, shadows: [Shadow(color: cols[i][2], offset: const Offset(0, 3))])),
            ),
          ),
      ],
    );
  }

  Widget _btn(String label, VoidCallback onTap, {bool primary = false, bool gift = false}) => GestureDetector(
        onTap: onTap,
        child: Container(
          width: double.infinity,
          height: 52,
          margin: const EdgeInsets.symmetric(vertical: 5),
          decoration: BoxDecoration(
            gradient: LinearGradient(colors: gift ? const [Color(0xFFFFE680), Color(0xFFFFC22E)] : primary ? const [Color(0xFFFF6F9F), Color(0xFFEC3F79)] : [dark ? const Color(0xFF382C55) : Colors.white, dark ? const Color(0xFF382C55) : Colors.white], begin: Alignment.topCenter, end: Alignment.bottomCenter),
            borderRadius: BorderRadius.circular(99),
            border: Border.all(color: gift ? const Color(0xFFE09A10) : primary ? const Color(0xFFBF2F65) : const Color(0xFFFFBCCD), width: 2),
            boxShadow: [BoxShadow(color: gift ? const Color(0xFFE09A10) : primary ? const Color(0xFFBF2F65) : const Color(0xFFFFBCCD), offset: const Offset(0, 4))],
          ),
          child: Center(child: Text(label, style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold, color: gift ? const Color(0xFF7A4100) : primary ? Colors.white : (dark ? Colors.white : const Color(0xFF5B3448))))),
        ),
      );

  Widget _smallBtn(String label, VoidCallback onTap) => GestureDetector(
        onTap: onTap,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
          decoration: BoxDecoration(color: dark ? const Color(0xFF382C55) : Colors.white, borderRadius: BorderRadius.circular(99), border: Border.all(color: const Color(0xFFFFBCCD), width: 2)),
          child: Text(label, style: TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: dark ? Colors.white : const Color(0xFF5B3448))),
        ),
      );

  Widget _pauseOverlay() => Center(
        child: _jarPanel(
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(t('paused'), style: const TextStyle(fontSize: 30, fontWeight: FontWeight.bold)),
              Text(t('nap'), style: const TextStyle(fontSize: 14, color: Color(0xFF8A6277))),
              const SizedBox(height: 10),
              _btn(t('resume'), () => engine.resume(), primary: true),
              _btn(t('restart'), () => play()),
              _btn(t('saveQuit'), () => engine.toMenu()),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  _smallBtn('🎵 ${t('music')}', () {
                    setState(() {
                      music = !music;
                      Store.music = music;
                      sfx.setMusic(music);
                    });
                  }),
                  const SizedBox(width: 8),
                  _smallBtn('⭐ ${t('stickers')} ${Store.stickers.length}/22', () => setState(() => modal = 'stickers')),
                ],
              ),
              TextButton(onPressed: () => setState(() => modal = 'feedback'), child: Text('🚩 ${t('report')}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.w600, color: Color(0xFF8A6277), decoration: TextDecoration.underline))),
            ],
          ),
        ),
      );

  Widget _reviveOverlay() => Center(
        child: _jarPanel(
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(t('jarFull'), style: const TextStyle(fontSize: 26, fontWeight: FontWeight.bold)),
              Text(t('reviveText'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 14, color: Color(0xFF8A6277))),
              const SizedBox(height: 10),
              _btn('▶ ${t('watchAd')}', watchAd, primary: true),
              _btn(t('noThanks'), () => engine.declineRevive()),
            ],
          ),
        ),
      );

  Widget _overOverlay() => Center(
        child: _jarPanel(
          Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(t('over'), style: const TextStyle(fontSize: 30, fontWeight: FontWeight.bold)),
              Text(t('overflowed'), style: const TextStyle(fontSize: 14, color: Color(0xFF8A6277))),
              const SizedBox(height: 8),
              if (lastResult?['isBest'] == true) Text(t('newBest'), style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold, color: Color(0xFF7A4A00))),
              Text(cfg.formatScore(lastResult?['score'] as int? ?? score), style: const TextStyle(fontSize: 46, fontWeight: FontWeight.w800, color: Color(0xFFD63F74))),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                children: [
                  _stat(t('biggest'), '${cfg.values[(lastResult?['maxLevel'] as int? ?? 0).clamp(0, 17)].toInt()}', false),
                  _stat(t('bestCombo'), '×${lastResult?['bestCombo'] ?? 1}', false),
                  _stat(t('level'), '$level', false),
                ],
              ),
              const SizedBox(height: 8),
              _btn(t('again'), play, primary: true),
              _btn(t('menu'), () => engine.toMenu()),
            ],
          ),
        ),
      );

  /* ------------------------------------------------ modals */

  Widget _modal(String title, Widget child) => Center(
        child: Container(
          constraints: const BoxConstraints(maxWidth: 440),
          margin: const EdgeInsets.all(20),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(color: dark ? const Color(0xFF2A2140) : const Color(0xFFFFF8F1), borderRadius: BorderRadius.circular(30), border: Border.all(color: const Color(0xFFFFBCCD), width: 2)),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(title, style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: dark ? Colors.white : const Color(0xFF5B3448))),
                  IconButton(icon: const Icon(Icons.close), onPressed: () => setState(() => modal = '')),
                ],
              ),
              Flexible(child: SingleChildScrollView(child: child)),
            ],
          ),
        ),
      );

  Widget _settingsModal() => _modal(t('settings'), Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          _langRow(),
          _toggle(t('sound'), sound, (v) => setState(() { sound = v; Store.sound = v; sfx.setEnabled(v); })),
          _toggle(t('music'), music, (v) => setState(() { music = v; Store.music = v; sfx.setMusic(v); })),
          _toggle(t('haptics'), haptics, (v) => setState(() { haptics = v; })),
          _toggle(t('dark'), dark, (v) => setState(() { dark = v; })),
          _toggle(t('motion'), reduceMotion, (v) => setState(() { reduceMotion = v; })),
          _toggle(t('reminder'), reminder, (v) => setState(() { reminder = v; })),
          if (reminder) _timeRow(),
          const SizedBox(height: 8),
          Row(children: [Expanded(child: _smallBtn('❓ ${t('help')}', () => setState(() => modal = 'help'))), const SizedBox(width: 8), Expanded(child: _smallBtn('🔒 ${t('privacy')}', () => setState(() => modal = 'privacy')))]),
          const SizedBox(height: 8),
          Row(children: [Expanded(child: _smallBtn('🚩 ${t('feedback')}', () => setState(() => modal = 'gate'))), const SizedBox(width: 8), Expanded(child: _smallBtn('🗑️ ${t('deleteData')}', () => setState(() => modal = 'delete')))]),
        ],
      ));

  Widget _langRow() => Padding(
        padding: const EdgeInsets.only(bottom: 8),
        child: Row(
          children: [
            const Text('🌐', style: TextStyle(fontSize: 20)),
            const SizedBox(width: 10),
            Text(t('language'), style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
            const Spacer(),
            DropdownButton<String>(
              value: lang,
              items: langList.map((l) => DropdownMenuItem(value: l[0], child: Text(l[1]))).toList(),
              onChanged: (v) {
                if (v != null) {
                  setLang(v);
                  setState(() {});
                }
              },
            ),
          ],
        ),
      );

  Widget _toggle(String label, bool on, void Function(bool) fn) => Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: GestureDetector(
          onTap: () => fn(!on),
          child: Container(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
            decoration: BoxDecoration(color: dark ? const Color(0xFF382C55) : Colors.white.withOpacity(0.8), borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFFFBCCD), width: 2)),
            child: Row(
              children: [
                Expanded(child: Text(label, style: TextStyle(fontSize: 15, fontWeight: FontWeight.w600, color: dark ? Colors.white : const Color(0xFF5B3448)))),
                Switch(value: on, onChanged: fn, activeColor: const Color(0xFFFF5C9D)),
              ],
            ),
          ),
        ),
      );

  Widget _timeRow() => Padding(
        padding: const EdgeInsets.only(bottom: 6),
        child: Row(
          children: [
            Expanded(child: Text(t('time'), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600))),
            GestureDetector(
              onTap: () async {
                final picked = await showTimePicker(context: context, initialTime: TimeOfDay(hour: int.parse(reminderTime.split(':')[0]), minute: int.parse(reminderTime.split(':')[1])));
                if (picked != null) setState(() => reminderTime = '${picked.hour.toString().padLeft(2, '0')}:${picked.minute.toString().padLeft(2, '0')}');
              },
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                decoration: BoxDecoration(color: dark ? const Color(0xFF382C55) : Colors.white, borderRadius: BorderRadius.circular(12), border: Border.all(color: const Color(0xFFFFBCCD), width: 2)),
                child: Text(reminderTime, style: const TextStyle(fontSize: 15, fontWeight: FontWeight.w600)),
              ),
            ),
          ],
        ),
      );

  Widget _helpModal() => _modal(t('help'), Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          for (final (i, s) in [
            ('s1t', 's1'),
            ('s2t', 's2'),
            ('s3t', 's3'),
            ('s4t', 's4'),
            ('s5t', 's5b'),
          ].indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('${i + 1}.', style: const TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: Color(0xFFD63F74))),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(t(s.$1), style: TextStyle(fontSize: 15, fontWeight: FontWeight.bold, color: dark ? Colors.white : const Color(0xFF5B3448))),
                        Text(t(s.$2), style: TextStyle(fontSize: 13, color: dark ? Colors.white70 : const Color(0xFF8A6277))),
                      ],
                    ),
                  ),
                ],
              ),
            ),
        ],
      ));

  Widget _boardModal() => _modal(t('leaderboard'), board.isEmpty
      ? Text(t('noRuns'), style: const TextStyle(fontSize: 14, color: Color(0xFF8A6277)))
      : Column(
          children: [
            for (var i = 0; i < board.length; i++)
              Container(
                margin: const EdgeInsets.only(bottom: 6),
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
                decoration: BoxDecoration(color: dark ? const Color(0xFF382C55) : Colors.white.withOpacity(0.7), borderRadius: BorderRadius.circular(16)),
                child: Row(
                  children: [
                    Container(
                      width: 28,
                      height: 28,
                      decoration: BoxDecoration(color: i == 0 ? const Color(0xFFFFD65C) : i == 1 ? const Color(0xFFDFE6EE) : i == 2 ? const Color(0xFFF4C19A) : const Color(0xFFFFDBE5), shape: BoxShape.circle),
                      child: Center(child: Text('${i + 1}', style: const TextStyle(fontSize: 13, fontWeight: FontWeight.bold))),
                    ),
                    const SizedBox(width: 10),
                    Expanded(child: Text(cfg.formatScore(board[i]['score'] as int), style: TextStyle(fontSize: 17, fontWeight: FontWeight.bold, color: dark ? Colors.white : const Color(0xFF5B3448)))),
                    Text('${cfg.values[(board[i]['maxLevel'] as int).clamp(0, 17)].toInt()}', style: const TextStyle(fontSize: 12, color: Color(0xFF8A6277))),
                  ],
                ),
              ),
          ],
        ));

  Widget _stickersModal() => _modal(t('book'), GridView.count(
        crossAxisCount: 4,
        shrinkWrap: true,
        physics: const NeverScrollableScrollPhysics(),
        children: [
          for (final s in _stickers)
            Container(
              margin: const EdgeInsets.all(3),
              decoration: BoxDecoration(color: Store.stickers.contains(s.$1) ? const Color(0xFFFFF6D6) : (dark ? const Color(0xFF382C55) : Colors.white.withOpacity(0.7)), borderRadius: BorderRadius.circular(16), border: Border.all(color: Store.stickers.contains(s.$1) ? const Color(0xFFFFD65C) : const Color(0xFFFFDBE5), width: 2)),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text(Store.stickers.contains(s.$1) ? s.$2 : '🔒', style: const TextStyle(fontSize: 26)),
                  const SizedBox(height: 4),
                  Text(s.$3, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11, fontWeight: FontWeight.bold)),
                ],
              ),
            ),
        ],
      ));

  Widget _privacyModal() => _modal(t('privacy'), Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Container(
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(color: const Color(0xFFE9F9EF), borderRadius: BorderRadius.circular(14)),
            child: Text('🧸 ${t('p0')}', style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFF1F6B3D))),
          ),
          const SizedBox(height: 10),
          for (final (i, k) in ['p1', 'p2', 'p3', 'p4', 'p5'].indexed)
            Padding(
              padding: const EdgeInsets.only(bottom: 6),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(['🙈', '📱', '💬', '📺', '🗑️'][i], style: const TextStyle(fontSize: 18)),
                  const SizedBox(width: 8),
                  Expanded(child: Text(t(k), style: TextStyle(fontSize: 14, color: dark ? Colors.white70 : const Color(0xFF5B3448)))),
                ],
              ),
            ),
          const SizedBox(height: 8),
          _btn('🗑️ ${t('deleteData')}', () => setState(() => modal = 'delete')),
        ],
      ));

  String _fbCat = 'bug';
  String _fbMsg = '';
  bool _fbSent = false;
  Widget _feedbackModal() => _modal(t('feedback'), _fbSent
      ? Column(children: [Text(t('fbThanks'), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)), _btn(t('close'), () => setState(() => modal = ''), primary: true)])
      : Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(t('fbWhat'), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
            const SizedBox(height: 8),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final c in [('bug', '🐞'), ('level', '🚩'), ('idea', '💡'), ('other', '💬')])
                  GestureDetector(
                    onTap: () => setState(() => _fbCat = c.$1),
                    child: Chip(
                      avatar: Text(c.$2),
                      label: Text(t('fb${c.$1[0].toUpperCase()}${c.$1.substring(1)}')),
                      backgroundColor: _fbCat == c.$1 ? const Color(0xFFFF6F9F) : (dark ? const Color(0xFF382C55) : Colors.white),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 8),
            TextField(
              maxLength: 1000,
              maxLines: 3,
              onChanged: (v) => _fbMsg = v,
              decoration: InputDecoration(hintText: t('fbMsg'), border: OutlineInputBorder(borderRadius: BorderRadius.circular(16))),
            ),
            const SizedBox(height: 8),
            _btn(t('fbSend'), () {
              setState(() => _fbSent = true);
            }, primary: true),
          ],
        ));

  int _gateA = 3, _gateB = 3;
  List<int> _gateOpts = [];
  bool _gateWrong = false;
  Widget _gateModal() {
    if (_gateOpts.isEmpty) {
      _gateA = 3 + math.Random().nextInt(7);
      _gateB = 3 + math.Random().nextInt(7);
      final right = _gateA * _gateB;
      final set = <int>{right};
      while (set.length < 4) {
        final d = right + (math.Random().nextInt(9) - 4) * (1 + math.Random().nextInt(3));
        if (d > 0 && d != right) set.add(d);
      }
      _gateOpts = set.toList()..shuffle();
    }
    return _modal(t('grownUps'), Column(
      children: [
        const Text('👨‍👩‍👧', style: TextStyle(fontSize: 34)),
        Text(t('gateQ', {'a': _gateA, 'b': _gateB}), textAlign: TextAlign.center, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600)),
        const SizedBox(height: 12),
        Wrap(
          spacing: 10,
          runSpacing: 10,
          children: _gateOpts.map((o) => GestureDetector(
            onTap: () {
              if (o == _gateA * _gateB) {
                setState(() {
                  _gateOpts = [];
                  _gateWrong = false;
                });
                passGate();
              } else {
                setState(() {
                  _gateWrong = true;
                  _gateOpts = [];
                });
              }
            },
            child: Container(
              width: 120,
              height: 56,
              decoration: BoxDecoration(color: dark ? const Color(0xFF382C55) : Colors.white, borderRadius: BorderRadius.circular(16), border: Border.all(color: const Color(0xFFFFBCCD), width: 2)),
              child: Center(child: Text('$o', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: dark ? Colors.white : const Color(0xFF5B3448)))),
            ),
          )).toList(),
        ),
        if (_gateWrong) Text(t('gateWrong'), style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600, color: Color(0xFFD0315F))),
      ],
    ));
  }

  Widget _deleteModal() => _modal(t('deleteData'), Column(
        children: [
          Text(t('deleteConfirm'), textAlign: TextAlign.center, style: const TextStyle(fontSize: 15)),
          const SizedBox(height: 12),
          _btn(t('deleteYes'), doDelete),
          _btn(t('cancel'), () => setState(() => modal = '')),
        ],
      ));

  Widget _streakModal() => _modal('🎁 ${t('streak')}', Column(
        children: [
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (var d = 1; d <= 7; d++)
                Container(
                  width: 70,
                  padding: const EdgeInsets.all(8),
                  decoration: BoxDecoration(
                    color: d < Store.streakDay() ? (dark ? const Color(0xFF382C55) : Colors.white.withOpacity(0.6)) : d == Store.streakDay() ? const Color(0xFFFFF1B8) : (dark ? const Color(0xFF382C55) : Colors.white.withOpacity(0.85)),
                    borderRadius: BorderRadius.circular(16),
                    border: Border.all(color: d == Store.streakDay() ? const Color(0xFFFFC22E) : const Color(0xFFFFBCCD), width: 2),
                  ),
                  child: Column(
                    children: [
                      Text(t('day', {'n': d}), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
                      Text(d < Store.streakDay() ? '✅' : ['💥', '🌈', '🌀'][d % 3], style: const TextStyle(fontSize: 18)),
                      Text('+${d >= 7 ? 4 : d >= 4 ? 2 : 1}', style: const TextStyle(fontSize: 11, fontWeight: FontWeight.w600)),
                    ],
                  ),
                ),
            ],
          ),
          const SizedBox(height: 12),
          _btn('🎁 ${t('claim')}', claimDaily, gift: true),
        ],
      ));

  Widget _giftModal() {
    final g = currentGift!;
    final tier = g['tier'] as int;
    final items = (g['items'] as Map).cast<String, int>();
    return Container(
      color: Colors.black.withOpacity(0.85),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text('★' * (tier + 1), style: const TextStyle(fontSize: 28, color: Color(0xFFFFD84A), letterSpacing: 5)),
            const SizedBox(height: 8),
            Text(g['why'] == 'level' ? t('levelN', {'n': g['n']}) : g['why'] == 'streak' ? '${t('streak')} · ${t('day', {'n': g['n']})}' : '${t('familyNew')} ${g['fam'] ?? ''}', style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold, color: Colors.white)),
            const SizedBox(height: 20),
            const Text('🎁', style: TextStyle(fontSize: 120)),
            const SizedBox(height: 20),
            Wrap(
              spacing: 10,
              children: items.entries.map((e) => Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(gradient: LinearGradient(colors: e.key == 'pop' ? const [Color(0xFFFF8DBC), Color(0xFFEC3F79)] : e.key == 'rainbow' ? const [Color(0xFFC3A2FF), Color(0xFF7D55E8)] : const [Color(0xFF7FDCFF), Color(0xFF2F9BE8)]), borderRadius: BorderRadius.circular(22)),
                child: Column(
                  children: [
                    Text(e.key == 'pop' ? '💥' : e.key == 'rainbow' ? '🌈' : '🌀', style: const TextStyle(fontSize: 34)),
                    Text('+${e.value}', style: const TextStyle(fontSize: 22, fontWeight: FontWeight.bold, color: Colors.white)),
                    Text(t(e.key), style: const TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: Colors.white)),
                  ],
                ),
              )).toList(),
            ),
            const SizedBox(height: 20),
            ElevatedButton(
              onPressed: () {
                for (final e in items.entries) {
                  boosters[e.key] = (boosters[e.key] ?? 0) + e.value;
                }
                Store.boosters = boosters;
                gifts.removeAt(0);
                Store.gifts = gifts;
                sfx.gift();
                setState(() {
                  currentGift = gifts.isNotEmpty ? gifts.first : null;
                  if (gifts.isEmpty) modal = '';
                });
              },
              style: ElevatedButton.styleFrom(backgroundColor: const Color(0xFFFFC22E), padding: const EdgeInsets.symmetric(horizontal: 40, vertical: 14), shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(99))),
              child: Text(t('claim'), style: const TextStyle(fontSize: 21, fontWeight: FontWeight.bold, color: Color(0xFF7A4100))),
            ),
          ],
        ),
      ),
    );
  }

  Widget _adScreen() => Container(
        decoration: const BoxDecoration(gradient: LinearGradient(colors: [Color(0xFFFFE9A8), Color(0xFFFFB3CF)], begin: Alignment.topCenter, end: Alignment.bottomCenter)),
        child: Center(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Text('🧸', style: TextStyle(fontSize: 120)),
              Text(t('adCount', {'n': adN}), style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w600, color: Color(0xFF5B3448))),
              const SizedBox(height: 10),
              SizedBox(
                width: 200,
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(99),
                  child: LinearProgressIndicator(value: (5 - adN) / 5, backgroundColor: Colors.white.withOpacity(0.7), valueColor: const AlwaysStoppedAnimation(Color(0xFFFF5C9D))),
                ),
              ),
            ],
          ),
        ),
      );
}

const _stickers = [
  ('first', '🐣', 'First Fluff'),
  ('combo3', '💞', 'Combo Cutie'),
  ('combo6', '🔥', 'Chain Champ'),
  ('make16', '💙', 'Sweet Sixteen'),
  ('make256', '🧸', 'Bear Hug'),
  ('make2048', '👑', 'Royal Fluff'),
  ('level5', '⭐', 'Rising Star'),
  ('level10', '🌟', 'Superstar'),
  ('level25', '🎖️', 'Fluff Legend'),
  ('level50', '💎', 'Plush Master'),
  ('level100', '🏅', 'Centurion'),
  ('level250', '🌠', 'Shooting Star'),
  ('level500', '👑', 'Fluff Royalty'),
  ('level1000', '🌈', 'Millennium Master'),
  ('level2500', '💫', 'Galaxy Guardian'),
  ('level5000', '🌟', 'Fluff God'),
  ('families', '🏡', 'Big Family'),
  ('fever', '🌈', 'Fever Dream'),
  ('golden', '✨', 'Golden Touch'),
  ('pop', '💥', 'Pop Star'),
  ('rainbow', '🦄', 'Rainbow Magic'),
  ('shake', '🌀', 'Shake It Up'),
  ('score10k', '🏆', 'High Scorer'),
  ('merges500', '💗', 'Floof Collector'),
  ('daily', '🎁', 'Gift Getter'),
];

class PlushThumbnailPainter extends CustomPainter {
  final int level;
  const PlushThumbnailPainter(this.level);

  @override
  void paint(Canvas canvas, Size size) {
    final radius = math.min(size.width, size.height) * 0.43;
    drawFloofy(canvas, level, size.width / 2, size.height / 2, radius, plain: true, number: false);
  }

  @override
  bool shouldRepaint(PlushThumbnailPainter oldDelegate) => oldDelegate.level != level;
}

class GamePainter extends CustomPainter {
  final Engine engine;
  final bool reduceMotion;
  GamePainter(this.engine, this.reduceMotion);
  @override
  void paint(Canvas canvas, Size size) {
    engine.render(canvas, size.width / cfg.worldW);
  }

  @override
  bool shouldRepaint(GamePainter old) => true;
}
