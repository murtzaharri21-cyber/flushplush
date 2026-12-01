// Port of src/game/config.ts – every level, family, colour and fur pattern.
import 'dart:math' as math;
import 'dart:ui';

const double worldW = 400;
const double worldH = 610;
const double wall = 10;
const double jarCornerR = 42;
const double dangerY = 114;
const double holdY = 54;

const List<double> values = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072];
const List<double> radii = [20, 26, 32, 38, 45, 52, 59, 66, 74, 82, 90, 98, 106, 114, 122, 130, 140, 150];

enum Pattern { tips, patch, half, swirl, rainbow, stripes, bands }
enum Acc { none, sprout, bow, flower, catEars, star, glasses, bunnyEars, heart, bearEars, cherry, partyHat, crown, wizard, antenna, tiara, halo, unicorn, bigCrown }
enum Ear { round, cat, fox, bunny, floppy, pig, koala, owl, frog, sheep, mouse, small, lynx }
enum Mask { panda, penguin, owl, fox, face, raccoon, stripe, redpanda }
enum Nose { pink, black, pig, koala, beak, dots }
enum Extra { chickTuft, unicornMane, dragon, gills, spikes, puffer, antlers, moose, fins, tentacles, claws, spout, leafTop, straw, cone, jelly, glow, trunk, bugWings, horns, snailShell }
enum Critter { eee, peep, squeak, mew, yip, ribbit, oink, hum, grr, honk, hoo, rawr, neigh, blub, baa, chime, chirp, sniff, seal, whale, yum, nom, fizz }

class PlushFeat {
  Ear? ears;
  List<double>? earColor, earInner, belly, muzzle, maskColor, arms, feet, spots, topColor, band;
  Mask? mask;
  bool pads, whiskers, eyeRing, wideMouth, sprinkles, seeds, chips;
  Nose? nose;
  Extra? extra;
  String? teeth;
  double eyeX, eyeY, eyeK, mouthY;
  PlushFeat({
    this.ears, this.earColor, this.earInner, this.belly, this.muzzle, this.mask, this.maskColor,
    this.arms, this.feet, this.nose, this.whiskers = false, this.eyeRing = false, this.wideMouth = false,
    this.extra, this.teeth, this.topColor, this.sprinkles = false, this.seeds = false, this.chips = false,
    this.band, this.spots, this.eyeX = 0.3, this.eyeY = -0.2, this.eyeK = 1, this.mouthY = -1, this.pads = false,
  });
}

class Look {
  String name;
  double h, s, l, h2, s2, l2;
  Pattern pattern;
  Acc acc;
  PlushFeat? plush;
  Critter? voice;
  Look(this.name, this.h, this.s, this.l, this.h2, this.s2, this.l2, this.pattern, this.acc, {this.plush, this.voice});
}

class LevelDef extends Look {
  double value, radius;
  LevelDef(this.value, this.radius, Look o) : super(o.name, o.h, o.s, o.l, o.h2, o.s2, o.l2, o.pattern, o.acc, plush: o.plush, voice: o.voice);
}

Look L(String n, List<double> a, List<double> b, Pattern p, Acc acc, {PlushFeat? f, Critter? v}) =>
    Look(n, a[0], a[1], a[2], b[0], b[1], b[2], p, acc, plush: f, voice: v);

const pink = [345.0, 85.0, 82.0];
const cream = [38.0, 70.0, 92.0];
const white = [0.0, 0.0, 97.0];
const dark = [250.0, 12.0, 18.0];

/// Original pom-pom floofies.
final floofies = <Look>[
  L("Bitsy", [32, 58, 75], [42, 72, 88], Pattern.tips, Acc.sprout, v: Critter.eee),
  L("Peach", [20, 96, 69], [40, 100, 80], Pattern.tips, Acc.bow, v: Critter.eee),
  L("Rosie", [338, 92, 70], [352, 100, 86], Pattern.tips, Acc.flower, v: Critter.eee),
  L("Sunny", [46, 98, 62], [28, 100, 62], Pattern.patch, Acc.catEars, v: Critter.eee),
  L("Skye", [206, 94, 60], [186, 92, 74], Pattern.tips, Acc.star, v: Critter.eee),
  L("Minty", [150, 62, 54], [92, 70, 66], Pattern.patch, Acc.glasses, v: Critter.eee),
  L("Lulu", [268, 80, 70], [318, 85, 80], Pattern.half, Acc.bunnyEars, v: Critter.eee),
  L("Coral", [4, 88, 64], [26, 96, 72], Pattern.tips, Acc.heart, v: Critter.eee),
  L("Tealy", [182, 72, 47], [160, 70, 64], Pattern.patch, Acc.bearEars, v: Critter.eee),
  L("Berry", [314, 74, 62], [280, 72, 72], Pattern.half, Acc.cherry, v: Critter.eee),
  L("Tango", [28, 96, 56], [6, 90, 62], Pattern.swirl, Acc.partyHat, v: Critter.eee),
  L("Goldie", [44, 100, 54], [54, 100, 74], Pattern.tips, Acc.crown, v: Critter.eee),
  L("Royal", [228, 82, 60], [264, 80, 70], Pattern.half, Acc.wizard, v: Critter.eee),
  L("Cosmo", [282, 62, 50], [190, 84, 62], Pattern.swirl, Acc.antenna, v: Critter.eee),
  L("Candy", [330, 92, 80], [200, 92, 78], Pattern.half, Acc.tiara, v: Critter.eee),
  L("Aurora", [160, 80, 58], [286, 80, 72], Pattern.swirl, Acc.halo, v: Critter.eee),
  L("Prism", [0, 85, 70], [0, 85, 70], Pattern.rainbow, Acc.unicorn, v: Critter.eee),
  L("Majesty", [48, 100, 64], [0, 90, 75], Pattern.rainbow, Acc.bigCrown, v: Critter.eee),
];

/// Plush animals.
final plushies = <Look>[
  L("Peep", [50, 100, 66], [44, 100, 80], Pattern.tips, Acc.none, v: Critter.peep, f: PlushFeat(nose: Nose.beak, arms: [48, 100, 62], feet: [30, 100, 60], extra: Extra.chickTuft)),
  L("Mochi", [340, 40, 93], [330, 70, 96], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(ears: Ear.bunny, earInner: pink, belly: cream, nose: Nose.pink, feet: [340, 40, 90], pads: true)),
  L("Mimi", [268, 26, 78], [270, 34, 88], Pattern.tips, Acc.none, v: Critter.mew, f: PlushFeat(ears: Ear.cat, earInner: pink, muzzle: white, nose: Nose.pink, whiskers: true, feet: white, pads: true)),
  L("Biscuit", [32, 58, 66], [36, 64, 78], Pattern.tips, Acc.none, v: Critter.yip, f: PlushFeat(ears: Ear.floppy, earColor: [24, 48, 42], muzzle: [38, 70, 90], nose: Nose.black, feet: [38, 70, 88], pads: true)),
  L("Ribbit", [108, 55, 56], [92, 62, 66], Pattern.tips, Acc.none, v: Critter.ribbit, f: PlushFeat(ears: Ear.frog, belly: [78, 62, 84], feet: [110, 50, 46], eyeY: -0.8, eyeX: 0.36, wideMouth: true, mouthY: -0.08)),
  L("Truffle", [345, 82, 84], [350, 90, 90], Pattern.tips, Acc.none, v: Critter.oink, f: PlushFeat(ears: Ear.pig, earInner: [345, 80, 74], nose: Nose.pig, feet: [345, 70, 76], mouthY: 0.16)),
  L("Bamboo", [0, 0, 96], [0, 0, 99], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(ears: Ear.round, earColor: dark, mask: Mask.panda, maskColor: dark, arms: dark, feet: dark, nose: Nose.black, eyeRing: true)),
  L("Maple", [22, 96, 58], [28, 100, 64], Pattern.tips, Acc.none, v: Critter.yip, f: PlushFeat(ears: Ear.fox, earInner: cream, mask: Mask.fox, maskColor: white, nose: Nose.black, feet: [20, 30, 28], whiskers: true)),
  L("Bruno", [26, 46, 46], [30, 50, 56], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(ears: Ear.round, earInner: [34, 55, 74], muzzle: [34, 58, 78], belly: [34, 55, 72], nose: Nose.black, feet: [34, 55, 74], pads: true)),
  L("Waddle", [225, 38, 30], [225, 32, 38], Pattern.tips, Acc.none, v: Critter.honk, f: PlushFeat(mask: Mask.penguin, maskColor: white, nose: Nose.beak, arms: [225, 38, 26], feet: [30, 100, 58])),
  L("Eucy", [220, 10, 68], [220, 12, 80], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(ears: Ear.koala, earInner: white, belly: [0, 0, 92], nose: Nose.koala, feet: [220, 10, 82])),
  L("Leo", [40, 96, 62], [22, 85, 44], Pattern.tips, Acc.crown, v: Critter.rawr, f: PlushFeat(ears: Ear.round, earInner: [36, 80, 80], muzzle: [42, 76, 88], nose: Nose.black, whiskers: true, feet: [42, 76, 86], pads: true)),
  L("Hoot", [265, 40, 58], [282, 46, 70], Pattern.tips, Acc.none, v: Critter.hoo, f: PlushFeat(ears: Ear.owl, mask: Mask.owl, maskColor: [45, 75, 90], nose: Nose.beak, belly: [265, 36, 80], feet: [30, 100, 60], eyeK: 1.15)),
  L("Sparkle", [300, 30, 95], [200, 70, 90], Pattern.tips, Acc.unicorn, v: Critter.neigh, f: PlushFeat(ears: Ear.cat, earInner: [320, 90, 86], feet: [280, 60, 86], extra: Extra.unicornMane)),
  L("Drako", [160, 56, 54], [172, 62, 64], Pattern.tips, Acc.none, v: Critter.rawr, f: PlushFeat(belly: [50, 85, 84], nose: Nose.dots, feet: [160, 50, 42], extra: Extra.dragon)),
  L("Axie", [340, 86, 80], [328, 92, 86], Pattern.tips, Acc.none, v: Critter.blub, f: PlushFeat(belly: [345, 90, 90], extra: Extra.gills, wideMouth: true, eyeK: 0.8, mouthY: -0.02)),
  L("Woolly", [40, 38, 94], [44, 50, 98], Pattern.patch, Acc.none, v: Critter.baa, f: PlushFeat(ears: Ear.sheep, earColor: [30, 40, 78], mask: Mask.face, maskColor: [30, 42, 80], feet: [25, 25, 32])),
  L("Starbear", [0, 85, 72], [0, 85, 72], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(ears: Ear.round, earInner: [50, 100, 86], muzzle: white, nose: Nose.pink, feet: white, pads: true)),
];

/// Forest friends.
final forest = <Look>[
  L("Pipsqueak", [220, 8, 74], [220, 10, 84], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(ears: Ear.mouse, earInner: pink, nose: Nose.pink, whiskers: true, feet: pink, pads: true)),
  L("Nibbles", [30, 82, 70], [40, 60, 93], Pattern.half, Acc.none, v: Critter.chirp, f: PlushFeat(ears: Ear.small, earInner: pink, belly: cream, nose: Nose.pink, whiskers: true, feet: pink)),
  L("Hazel", [22, 62, 52], [30, 70, 62], Pattern.tips, Acc.none, v: Critter.chirp, f: PlushFeat(ears: Ear.cat, earColor: [22, 62, 46], earInner: cream, belly: cream, nose: Nose.black, feet: [22, 50, 40])),
  L("Prickles", [32, 30, 60], [26, 36, 34], Pattern.tips, Acc.none, v: Critter.sniff, f: PlushFeat(mask: Mask.face, maskColor: [36, 50, 85], extra: Extra.spikes, nose: Nose.black, feet: [30, 30, 50])),
  L("Bandit", [220, 8, 60], [220, 10, 72], Pattern.tips, Acc.none, v: Critter.chirp, f: PlushFeat(ears: Ear.round, earColor: [220, 8, 40], earInner: [220, 8, 82], mask: Mask.raccoon, maskColor: dark, muzzle: white, nose: Nose.black, eyeRing: true, feet: dark)),
  L("Dotty", [28, 62, 58], [36, 60, 92], Pattern.patch, Acc.none, v: Critter.mew, f: PlushFeat(ears: Ear.sheep, earColor: [28, 55, 50], extra: Extra.antlers, belly: cream, nose: Nose.black, feet: [28, 40, 40])),
  L("Stripes", [270, 15, 24], [270, 10, 32], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(ears: Ear.round, earColor: [270, 15, 20], earInner: pink, mask: Mask.stripe, maskColor: white, nose: Nose.pink, eyeRing: true, feet: [270, 15, 18])),
  L("Rusty", [14, 85, 48], [18, 90, 56], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(ears: Ear.cat, earColor: [14, 80, 44], earInner: white, mask: Mask.redpanda, maskColor: white, nose: Nose.black, feet: [10, 40, 22])),
  L("Bramble", [220, 6, 54], [220, 6, 66], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(ears: Ear.small, earColor: dark, mask: Mask.stripe, maskColor: white, nose: Nose.black, feet: dark)),
  L("Chompy", [22, 50, 40], [26, 55, 50], Pattern.tips, Acc.none, v: Critter.chirp, f: PlushFeat(ears: Ear.small, earColor: [22, 50, 30], muzzle: [30, 45, 72], nose: Nose.black, teeth: 'buck', feet: [22, 40, 30])),
  L("Howl", [220, 10, 62], [220, 12, 76], Pattern.tips, Acc.none, v: Critter.yip, f: PlushFeat(ears: Ear.fox, earColor: [220, 10, 55], earInner: cream, mask: Mask.fox, maskColor: white, nose: Nose.black, feet: [220, 10, 74])),
  L("Grizzly", [24, 46, 38], [28, 50, 48], Pattern.tips, Acc.crown, v: Critter.grr, f: PlushFeat(ears: Ear.round, earInner: [30, 45, 66], muzzle: [32, 50, 72], nose: Nose.black, feet: [32, 50, 68], pads: true)),
  L("Mossy", [26, 45, 36], [28, 40, 46], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(ears: Ear.sheep, earColor: [26, 45, 30], extra: Extra.moose, muzzle: [26, 30, 58], nose: Nose.black, feet: dark)),
  L("Snowy", [0, 0, 96], [40, 30, 82], Pattern.patch, Acc.none, v: Critter.hoo, f: PlushFeat(ears: Ear.owl, earColor: [0, 0, 92], mask: Mask.owl, maskColor: [50, 40, 99], nose: Nose.beak, feet: [40, 60, 72], eyeK: 1.1)),
  L("Luna", [36, 40, 74], [30, 45, 60], Pattern.patch, Acc.none, v: Critter.mew, f: PlushFeat(ears: Ear.lynx, earInner: pink, muzzle: white, nose: Nose.pink, whiskers: true, feet: white, pads: true)),
  L("Glimmer", [72, 80, 62], [52, 100, 70], Pattern.tips, Acc.none, v: Critter.chime, f: PlushFeat(ears: Ear.round, earInner: [60, 100, 86], extra: Extra.glow, muzzle: [60, 90, 90], nose: Nose.pink)),
  L("Silverhorn", [0, 0, 94], [45, 80, 82], Pattern.tips, Acc.halo, v: Critter.neigh, f: PlushFeat(ears: Ear.sheep, earColor: [0, 0, 88], extra: Extra.antlers, nose: Nose.black, feet: [45, 60, 80])),
  L("Spirit", [0, 80, 74], [0, 80, 74], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(ears: Ear.cat, earInner: [140, 70, 86], muzzle: white, nose: Nose.pink, feet: white)),
];

/// Ocean pals.
final ocean = <Look>[
  L("Bubbles", [50, 100, 64], [44, 100, 78], Pattern.tips, Acc.none, v: Critter.blub, f: PlushFeat(extra: Extra.puffer)),
  L("Pinchy", [6, 90, 60], [16, 95, 68], Pattern.tips, Acc.none, v: Critter.chirp, f: PlushFeat(extra: Extra.claws)),
  L("Clowny", [24, 100, 58], [0, 0, 98], Pattern.stripes, Acc.none, v: Critter.blub, f: PlushFeat(extra: Extra.fins)),
  L("Pip", [210, 10, 80], [210, 12, 90], Pattern.tips, Acc.none, v: Critter.seal, f: PlushFeat(arms: [210, 10, 72], muzzle: white, nose: Nose.black, whiskers: true)),
  L("Shelly", [100, 50, 50], [80, 55, 36], Pattern.patch, Acc.none, v: Critter.blub, f: PlushFeat(arms: [100, 45, 58], feet: [100, 45, 58], belly: [60, 60, 82])),
  L("Inky", [285, 60, 66], [300, 70, 76], Pattern.tips, Acc.none, v: Critter.blub, f: PlushFeat(extra: Extra.tentacles)),
  L("Otto", [26, 45, 42], [30, 50, 54], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(ears: Ear.small, earColor: [26, 45, 36], mask: Mask.face, maskColor: [36, 45, 82], nose: Nose.black, whiskers: true, arms: [26, 45, 38])),
  L("Jelly", [320, 80, 84], [280, 80, 88], Pattern.half, Acc.none, v: Critter.fizz, f: PlushFeat(extra: Extra.jelly)),
  L("Finn", [210, 30, 58], [210, 30, 66], Pattern.tips, Acc.none, v: Critter.nom, f: PlushFeat(belly: white, extra: Extra.fins, teeth: 'shark')),
  L("Dolly", [200, 62, 62], [195, 65, 72], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(belly: [200, 40, 92], extra: Extra.fins)),
  L("Wally", [24, 40, 52], [26, 40, 62], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(muzzle: [30, 40, 74], teeth: 'tusks', whiskers: true, nose: Nose.black, arms: [24, 40, 46])),
  L("Captain", [215, 70, 52], [205, 60, 64], Pattern.tips, Acc.crown, v: Critter.whale, f: PlushFeat(belly: [210, 40, 90], extra: Extra.spout)),
  L("Manta", [230, 45, 34], [230, 40, 42], Pattern.tips, Acc.none, v: Critter.whale, f: PlushFeat(belly: white, extra: Extra.fins)),
  L("Narly", [240, 40, 72], [200, 50, 82], Pattern.tips, Acc.unicorn, v: Critter.whale, f: PlushFeat(belly: [240, 30, 92], extra: Extra.fins)),
  L("Sandy", [40, 95, 64], [30, 95, 56], Pattern.patch, Acc.star, v: Critter.blub, f: PlushFeat(extra: Extra.fins)),
  L("Pearl", [330, 60, 84], [300, 50, 90], Pattern.half, Acc.halo, v: Critter.chime, f: PlushFeat(belly: [0, 0, 98])),
  L("Aqua", [190, 70, 56], [160, 70, 62], Pattern.swirl, Acc.none, v: Critter.rawr, f: PlushFeat(extra: Extra.dragon, belly: [60, 80, 86], nose: Nose.dots)),
  L("Neptuna", [200, 85, 72], [200, 85, 72], Pattern.rainbow, Acc.bigCrown, v: Critter.whale, f: PlushFeat(extra: Extra.fins)),
];

/// Sweet treats.
final sweets = <Look>[
  L("Gummy", [350, 85, 72], [350, 90, 82], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(ears: Ear.small, earInner: [350, 85, 64])),
  L("Marshie", [0, 0, 98], [330, 40, 96], Pattern.tips, Acc.none, v: Critter.fizz),
  L("Berry", [356, 85, 58], [350, 90, 66], Pattern.tips, Acc.none, v: Critter.yum, f: PlushFeat(extra: Extra.leafTop, seeds: true)),
  L("Lemi", [52, 100, 62], [60, 100, 74], Pattern.tips, Acc.none, v: Critter.fizz, f: PlushFeat(extra: Extra.leafTop)),
  L("Cuppy", [40, 60, 78], [38, 55, 70], Pattern.tips, Acc.cherry, v: Critter.yum, f: PlushFeat(topColor: [335, 90, 82], sprinkles: true)),
  L("Donnie", [32, 70, 62], [30, 70, 56], Pattern.tips, Acc.none, v: Critter.nom, f: PlushFeat(topColor: [20, 55, 30], sprinkles: true)),
  L("Macy", [150, 55, 76], [150, 60, 84], Pattern.tips, Acc.none, v: Critter.yum, f: PlushFeat(band: [40, 80, 95])),
  L("Chip", [34, 60, 62], [30, 65, 52], Pattern.tips, Acc.none, v: Critter.nom, f: PlushFeat(chips: true)),
  L("Peachy", [20, 95, 74], [350, 85, 78], Pattern.half, Acc.none, v: Critter.yum, f: PlushFeat(extra: Extra.leafTop)),
  L("Boba", [30, 35, 72], [30, 40, 62], Pattern.tips, Acc.none, v: Critter.fizz, f: PlushFeat(extra: Extra.straw)),
  L("Floss", [330, 90, 82], [200, 90, 80], Pattern.swirl, Acc.none, v: Critter.fizz),
  L("Royal Cake", [40, 60, 94], [40, 50, 90], Pattern.tips, Acc.crown, v: Critter.yum, f: PlushFeat(topColor: [345, 90, 76], sprinkles: true)),
  L("Truffle", [20, 45, 30], [22, 50, 38], Pattern.tips, Acc.none, v: Critter.nom, f: PlushFeat(topColor: [34, 60, 86], sprinkles: true)),
  L("Scoop", [160, 60, 78], [150, 70, 86], Pattern.tips, Acc.none, v: Critter.yum, f: PlushFeat(extra: Extra.cone, sprinkles: true)),
  L("Puddy", [46, 95, 70], [44, 90, 64], Pattern.tips, Acc.cherry, v: Critter.yum, f: PlushFeat(topColor: [26, 70, 38])),
  L("Dango", [330, 70, 86], [100, 50, 80], Pattern.half, Acc.none, v: Critter.chime),
  L("Sherbet", [20, 90, 76], [20, 90, 76], Pattern.rainbow, Acc.none, v: Critter.chime, f: PlushFeat(extra: Extra.cone)),
  L("Candy Queen", [320, 90, 76], [320, 90, 76], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(topColor: white, sprinkles: true)),
];

/// Safari friends.
final safari = <Look>[
  L("Kiki", [34, 45, 66], [38, 45, 80], Pattern.tips, Acc.none, v: Critter.chirp, f: PlushFeat(ears: Ear.small, earColor: [30, 40, 50], mask: Mask.face, maskColor: cream, nose: Nose.black, arms: [34, 45, 60], eyeRing: true)),
  L("Ziggy", [0, 0, 97], [250, 12, 16], Pattern.stripes, Acc.none, v: Critter.neigh, f: PlushFeat(ears: Ear.cat, earColor: [0, 0, 95], earInner: [0, 0, 30], muzzle: [250, 10, 26], nose: Nose.dots)),
  L("Hopsy", [26, 55, 60], [30, 50, 70], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(ears: Ear.bunny, earInner: pink, belly: cream, nose: Nose.black, feet: [26, 50, 50])),
  L("Coco", [24, 45, 38], [26, 45, 46], Pattern.tips, Acc.none, v: Critter.chirp, f: PlushFeat(ears: Ear.round, earInner: [30, 50, 76], mask: Mask.face, maskColor: [30, 50, 78], nose: Nose.dots, arms: [24, 45, 34])),
  L("Spotty", [42, 92, 66], [40, 90, 72], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(spots: [24, 70, 40], extra: Extra.horns, ears: Ear.small, muzzle: cream, nose: Nose.dots)),
  L("Hippy", [275, 20, 66], [280, 25, 74], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(ears: Ear.small, earInner: pink, muzzle: [280, 25, 76], nose: Nose.dots, feet: [275, 20, 58])),
  L("Rhino", [220, 8, 64], [220, 8, 72], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(ears: Ear.cat, earColor: [220, 8, 58], extra: Extra.horns, muzzle: [220, 8, 72], nose: Nose.dots, feet: [220, 8, 55])),
  L("Tigo", [28, 96, 56], [20, 40, 16], Pattern.stripes, Acc.none, v: Critter.rawr, f: PlushFeat(ears: Ear.round, earInner: cream, mask: Mask.fox, maskColor: white, nose: Nose.pink, whiskers: true)),
  L("Ellie", [215, 12, 68], [215, 14, 76], Pattern.tips, Acc.none, v: Critter.honk, f: PlushFeat(ears: Ear.koala, earInner: pink, extra: Extra.trunk, feet: [215, 12, 60])),
  L("Speckles", [44, 82, 64], [40, 85, 70], Pattern.tips, Acc.none, v: Critter.mew, f: PlushFeat(spots: [28, 50, 26], ears: Ear.round, earInner: cream, muzzle: cream, nose: Nose.pink, whiskers: true)),
  L("Bongo", [240, 8, 26], [240, 8, 34], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(ears: Ear.small, mask: Mask.face, maskColor: [240, 8, 52], nose: Nose.dots, eyeRing: true, arms: [240, 8, 22])),
  L("Rory", [38, 92, 60], [22, 80, 42], Pattern.tips, Acc.crown, v: Critter.rawr, f: PlushFeat(ears: Ear.round, earInner: cream, muzzle: cream, nose: Nose.black, whiskers: true, feet: cream, pads: true)),
  L("Ozzy", [0, 0, 24], [0, 0, 96], Pattern.patch, Acc.none, v: Critter.honk, f: PlushFeat(nose: Nose.beak, extra: Extra.chickTuft, feet: [24, 90, 64])),
  L("Flora", [345, 85, 76], [350, 90, 84], Pattern.tips, Acc.flower, v: Critter.honk, f: PlushFeat(nose: Nose.beak, extra: Extra.chickTuft, feet: [345, 80, 64])),
  L("Dash", [40, 85, 62], [40, 90, 70], Pattern.tips, Acc.none, v: Critter.yip, f: PlushFeat(spots: [30, 40, 18], ears: Ear.small, earInner: cream, mask: Mask.fox, maskColor: white, nose: Nose.black)),
  L("Ringo", [220, 6, 62], [0, 0, 96], Pattern.half, Acc.none, v: Critter.chirp, f: PlushFeat(ears: Ear.cat, earInner: pink, mask: Mask.raccoon, maskColor: dark, eyeRing: true, nose: Nose.black)),
  L("Goldmane", [44, 100, 60], [32, 95, 52], Pattern.tips, Acc.halo, v: Critter.rawr, f: PlushFeat(ears: Ear.round, earInner: [50, 100, 86], extra: Extra.glow, muzzle: [48, 90, 88], nose: Nose.black)),
  L("Safari Star", [0, 85, 72], [0, 85, 72], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(ears: Ear.round, earInner: [50, 100, 86], muzzle: white, nose: Nose.pink, feet: white, pads: true)),
];

/// Garden bugs.
final bugs = <Look>[
  L("Buzzy", [48, 100, 58], [30, 25, 18], Pattern.bands, Acc.antenna, v: Critter.fizz, f: PlushFeat(extra: Extra.bugWings)),
  L("Dotty", [2, 88, 52], [2, 90, 58], Pattern.tips, Acc.antenna, v: Critter.chirp, f: PlushFeat(spots: [0, 0, 12], extra: Extra.bugWings)),
  L("Flutter", [290, 70, 74], [190, 80, 72], Pattern.swirl, Acc.antenna, v: Critter.chime, f: PlushFeat(extra: Extra.bugWings)),
  L("Slowpoke", [80, 45, 72], [26, 62, 56], Pattern.tips, Acc.antenna, v: Critter.blub, f: PlushFeat(extra: Extra.snailShell, belly: [80, 50, 84])),
  L("Wiggles", [100, 62, 52], [70, 85, 62], Pattern.bands, Acc.antenna, v: Critter.squeak, f: PlushFeat(feet: [100, 55, 42])),
  L("Glowy", [60, 70, 60], [50, 100, 70], Pattern.tips, Acc.antenna, v: Critter.chime, f: PlushFeat(extra: Extra.glow)),
  L("Hoppy", [96, 66, 48], [80, 70, 60], Pattern.tips, Acc.antenna, v: Critter.chirp, f: PlushFeat(feet: [96, 55, 40], belly: [70, 60, 72])),
  L("Webby", [270, 22, 30], [280, 30, 40], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(extra: Extra.tentacles, eyeK: 1.1)),
  L("Zippy", [180, 70, 52], [200, 70, 70], Pattern.tips, Acc.antenna, v: Critter.fizz, f: PlushFeat(extra: Extra.bugWings)),
  L("Tiny", [10, 62, 40], [14, 65, 48], Pattern.tips, Acc.antenna, v: Critter.squeak, f: PlushFeat(arms: [10, 60, 34], feet: [10, 60, 34])),
  L("Shiny", [160, 62, 36], [280, 60, 52], Pattern.half, Acc.antenna, v: Critter.fizz, f: PlushFeat(extra: Extra.bugWings)),
  L("Queenie", [46, 100, 56], [30, 25, 18], Pattern.bands, Acc.crown, v: Critter.chime, f: PlushFeat(extra: Extra.bugWings)),
  L("Dusty", [36, 30, 84], [30, 25, 72], Pattern.tips, Acc.antenna, v: Critter.fizz, f: PlushFeat(extra: Extra.bugWings)),
  L("Manny", [110, 55, 58], [100, 55, 66], Pattern.tips, Acc.antenna, v: Critter.chirp, f: PlushFeat(extra: Extra.claws)),
  L("Pearly", [330, 40, 86], [40, 60, 70], Pattern.tips, Acc.halo, v: Critter.blub, f: PlushFeat(extra: Extra.snailShell)),
  L("Iris", [200, 80, 70], [300, 75, 76], Pattern.half, Acc.antenna, v: Critter.chime, f: PlushFeat(extra: Extra.bugWings)),
  L("Twinkle", [320, 70, 86], [280, 70, 80], Pattern.tips, Acc.tiara, v: Critter.chime, f: PlushFeat(extra: Extra.bugWings)),
  L("Garden Queen", [120, 80, 70], [120, 80, 70], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(extra: Extra.bugWings)),
];

/// Arctic pals.
final arctic = <Look>[
  L("Snowball", [0, 0, 97], [210, 20, 92], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(ears: Ear.bunny, earInner: pink, nose: Nose.pink, feet: [0, 0, 95], pads: true)),
  L("Pengy", [220, 10, 64], [220, 10, 72], Pattern.tips, Acc.none, v: Critter.honk, f: PlushFeat(mask: Mask.penguin, maskColor: [0, 0, 98], nose: Nose.beak, arms: [220, 10, 56], feet: [30, 100, 60])),
  L("Puff", [210, 20, 95], [200, 30, 88], Pattern.tips, Acc.none, v: Critter.yip, f: PlushFeat(ears: Ear.fox, earInner: pink, nose: Nose.black, whiskers: true, feet: white)),
  L("Sealy", [200, 15, 94], [200, 20, 86], Pattern.tips, Acc.none, v: Critter.seal, f: PlushFeat(nose: Nose.black, whiskers: true, arms: [200, 15, 88], eyeK: 1.15)),
  L("Polo", [40, 30, 95], [40, 30, 88], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(ears: Ear.round, earInner: pink, muzzle: [40, 30, 90], nose: Nose.black, feet: [40, 30, 90], pads: true)),
  L("Tusky", [24, 40, 52], [26, 40, 62], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(muzzle: [30, 40, 72], teeth: 'tusks', whiskers: true, nose: Nose.black, arms: [24, 40, 46])),
  L("Puffy", [240, 15, 20], [240, 12, 28], Pattern.tips, Acc.none, v: Critter.honk, f: PlushFeat(mask: Mask.face, maskColor: white, nose: Nose.beak, feet: [24, 95, 60], eyeRing: true)),
  L("Blizzard", [215, 12, 52], [0, 0, 96], Pattern.half, Acc.none, v: Critter.yip, f: PlushFeat(ears: Ear.fox, earColor: [215, 12, 48], earInner: white, mask: Mask.fox, maskColor: white, nose: Nose.black)),
  L("Rudy", [26, 46, 44], [30, 45, 56], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(ears: Ear.sheep, earColor: [26, 46, 40], extra: Extra.antlers, muzzle: [30, 45, 70], nose: Nose.pink)),
  L("Frost", [0, 0, 96], [220, 10, 60], Pattern.patch, Acc.none, v: Critter.hoo, f: PlushFeat(ears: Ear.owl, earColor: [0, 0, 92], mask: Mask.owl, maskColor: [210, 30, 98], nose: Nose.beak, eyeK: 1.1)),
  L("Yeti", [200, 30, 94], [200, 40, 84], Pattern.tips, Acc.none, v: Critter.rawr, f: PlushFeat(ears: Ear.small, mask: Mask.face, maskColor: [200, 40, 72], extra: Extra.horns, arms: [200, 30, 88])),
  L("Orky", [230, 15, 16], [230, 12, 24], Pattern.tips, Acc.none, v: Critter.whale, f: PlushFeat(belly: white, extra: Extra.fins, eyeRing: true)),
  L("Bella", [190, 25, 93], [195, 30, 86], Pattern.tips, Acc.none, v: Critter.whale, f: PlushFeat(extra: Extra.spout)),
  L("Misty", [210, 10, 86], [210, 10, 92], Pattern.tips, Acc.none, v: Critter.mew, f: PlushFeat(spots: [210, 10, 40], ears: Ear.round, earInner: pink, nose: Nose.pink, whiskers: true)),
  L("Ermy", [0, 0, 97], [40, 20, 90], Pattern.tips, Acc.none, v: Critter.squeak, f: PlushFeat(ears: Ear.small, earInner: pink, nose: Nose.pink, whiskers: true, feet: white)),
  L("Icicle", [190, 70, 80], [200, 80, 88], Pattern.tips, Acc.none, v: Critter.rawr, f: PlushFeat(extra: Extra.dragon, belly: [190, 60, 92], nose: Nose.dots)),
  L("Borealis", [160, 70, 70], [280, 70, 75], Pattern.swirl, Acc.halo, v: Critter.chime, f: PlushFeat(ears: Ear.fox, earInner: white, extra: Extra.glow)),
  L("Snow King", [200, 80, 80], [200, 80, 80], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(ears: Ear.round, earInner: white, muzzle: white, nose: Nose.black)),
];

/// Dino land.
final dino = <Look>[
  L("Rexy", [100, 55, 52], [96, 50, 60], Pattern.tips, Acc.none, v: Critter.rawr, f: PlushFeat(belly: [60, 70, 82], extra: Extra.spikes, arms: [100, 50, 46], teeth: 'shark')),
  L("Trixie", [200, 50, 62], [210, 50, 70], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(extra: Extra.horns, belly: [200, 40, 84], nose: Nose.dots)),
  L("Steggy", [140, 45, 50], [20, 85, 62], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(extra: Extra.spikes, belly: [100, 40, 76])),
  L("Bronty", [200, 30, 62], [200, 30, 70], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(belly: [200, 30, 82], feet: [200, 30, 52], nose: Nose.dots)),
  L("Ptera", [26, 70, 62], [30, 75, 70], Pattern.tips, Acc.none, v: Critter.honk, f: PlushFeat(extra: Extra.dragon, nose: Nose.beak)),
  L("Speedy", [36, 62, 52], [26, 50, 34], Pattern.stripes, Acc.none, v: Critter.yip, f: PlushFeat(teeth: 'shark', arms: [36, 60, 46])),
  L("Anky", [30, 40, 52], [30, 45, 40], Pattern.patch, Acc.none, v: Critter.grr, f: PlushFeat(extra: Extra.puffer, nose: Nose.dots)),
  L("Eggy", [45, 40, 92], [45, 40, 96], Pattern.tips, Acc.none, v: Critter.peep, f: PlushFeat(spots: [110, 50, 60], extra: Extra.chickTuft)),
  L("Sail", [15, 70, 58], [40, 90, 64], Pattern.tips, Acc.none, v: Critter.rawr, f: PlushFeat(extra: Extra.spikes, belly: [40, 70, 80])),
  L("Mammy", [24, 50, 40], [26, 50, 48], Pattern.tips, Acc.none, v: Critter.honk, f: PlushFeat(ears: Ear.koala, earInner: [24, 40, 56], extra: Extra.trunk, teeth: 'tusks')),
  L("Saber", [36, 72, 60], [36, 70, 70], Pattern.tips, Acc.none, v: Critter.rawr, f: PlushFeat(ears: Ear.round, earInner: cream, muzzle: cream, teeth: 'tusks', whiskers: true, nose: Nose.pink)),
  L("Rex Royale", [100, 62, 50], [50, 90, 60], Pattern.tips, Acc.crown, v: Critter.rawr, f: PlushFeat(extra: Extra.spikes, belly: [55, 80, 80], arms: [100, 55, 44])),
  L("Bonk", [30, 55, 64], [30, 50, 72], Pattern.tips, Acc.none, v: Critter.grr, f: PlushFeat(extra: Extra.horns, belly: cream, nose: Nose.dots)),
  L("Nessie", [180, 50, 50], [175, 50, 60], Pattern.tips, Acc.none, v: Critter.whale, f: PlushFeat(extra: Extra.fins, belly: [170, 40, 80])),
  L("Iggy", [80, 50, 55], [70, 55, 64], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(extra: Extra.spikes, belly: [70, 50, 80])),
  L("Magma", [10, 92, 52], [44, 100, 60], Pattern.swirl, Acc.none, v: Critter.rawr, f: PlushFeat(extra: Extra.glow, belly: [40, 100, 72])),
  L("Gem", [270, 70, 72], [200, 80, 80], Pattern.swirl, Acc.none, v: Critter.chime, f: PlushFeat(extra: Extra.spikes, nose: Nose.dots)),
  L("Dino Legend", [100, 85, 70], [100, 85, 70], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(extra: Extra.spikes, belly: white)),
];

/// Magic realm.
final magic = <Look>[
  L("Wisp", [250, 30, 96], [230, 40, 92], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(extra: Extra.glow)),
  L("Sprite", [320, 70, 84], [300, 70, 80], Pattern.tips, Acc.tiara, v: Critter.chime, f: PlushFeat(extra: Extra.bugWings)),
  L("Pumpky", [26, 96, 56], [20, 90, 46], Pattern.stripes, Acc.none, v: Critter.nom, f: PlushFeat(extra: Extra.leafTop)),
  L("Midnight", [270, 22, 22], [270, 20, 30], Pattern.tips, Acc.wizard, v: Critter.mew, f: PlushFeat(ears: Ear.cat, earInner: [300, 60, 70], whiskers: true, nose: Nose.pink, eyeRing: true)),
  L("Starry", [50, 100, 66], [44, 100, 72], Pattern.tips, Acc.star, v: Critter.chime, f: PlushFeat(extra: Extra.glow)),
  L("Luna", [230, 40, 82], [240, 50, 88], Pattern.tips, Acc.halo, v: Critter.hum, f: PlushFeat(extra: Extra.glow)),
  L("Fluffo", [210, 30, 97], [210, 40, 92], Pattern.tips, Acc.none, v: Critter.fizz),
  L("Gnomie", [0, 0, 96], [0, 0, 98], Pattern.tips, Acc.wizard, v: Critter.hum, f: PlushFeat(muzzle: [0, 0, 99], nose: Nose.pink)),
  L("Griffy", [40, 70, 62], [36, 60, 72], Pattern.half, Acc.none, v: Critter.honk, f: PlushFeat(extra: Extra.dragon, nose: Nose.beak, ears: Ear.owl, earColor: [40, 60, 52])),
  L("Blaze", [12, 96, 56], [45, 100, 60], Pattern.swirl, Acc.none, v: Critter.rawr, f: PlushFeat(extra: Extra.dragon, nose: Nose.beak)),
  L("Kitsune", [24, 92, 62], [0, 0, 97], Pattern.tips, Acc.halo, v: Critter.yip, f: PlushFeat(ears: Ear.fox, earInner: white, mask: Mask.fox, maskColor: white, nose: Nose.black)),
  L("Pegi", [270, 30, 96], [300, 40, 92], Pattern.tips, Acc.none, v: Critter.neigh, f: PlushFeat(ears: Ear.cat, earInner: [320, 80, 86], extra: Extra.dragon)),
  L("Mermy", [180, 62, 60], [300, 60, 72], Pattern.half, Acc.tiara, v: Critter.blub, f: PlushFeat(extra: Extra.fins)),
  L("Rocky", [260, 30, 58], [200, 60, 72], Pattern.patch, Acc.none, v: Critter.grr, f: PlushFeat(extra: Extra.spikes, nose: Nose.dots)),
  L("Merlin", [265, 42, 58], [282, 46, 70], Pattern.tips, Acc.wizard, v: Critter.hoo, f: PlushFeat(ears: Ear.owl, mask: Mask.owl, maskColor: [45, 75, 90], nose: Nose.beak, eyeK: 1.1)),
  L("Drago", [140, 62, 48], [50, 90, 62], Pattern.tips, Acc.crown, v: Critter.rawr, f: PlushFeat(extra: Extra.dragon, belly: [50, 85, 82], nose: Nose.dots)),
  L("Genie", [220, 82, 62], [280, 70, 70], Pattern.swirl, Acc.halo, v: Critter.chime, f: PlushFeat(extra: Extra.glow, muzzle: [220, 60, 80])),
  L("Archmage", [280, 85, 72], [280, 85, 72], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(extra: Extra.glow)),
];

/// Space buddies.
final space = <Look>[
  L("Moony", [230, 25, 88], [230, 25, 94], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(mask: Mask.face, maskColor: [220, 30, 96], nose: Nose.black)),
  L("Starlet", [45, 100, 62], [50, 100, 76], Pattern.tips, Acc.star, v: Critter.chime, f: PlushFeat(extra: Extra.glow)),
  L("Robby", [200, 20, 70], [210, 25, 80], Pattern.tips, Acc.antenna, v: Critter.hum, f: PlushFeat(eyeK: 1.1)),
  L("Polly", [150, 80, 58], [40, 100, 70], Pattern.tips, Acc.none, v: Critter.chirp, f: PlushFeat(ears: Ear.small, extra: Extra.horns)),
  L("Sunny", [35, 100, 58], [20, 100, 66], Pattern.tips, Acc.none, v: Critter.chime, f: PlushFeat(extra: Extra.glow)),
  L("Comet", [20, 90, 62], [40, 95, 70], Pattern.swirl, Acc.none, v: Critter.fizz, f: PlushFeat(extra: Extra.fins)),
  L("Vega", [265, 75, 68], [230, 70, 80], Pattern.half, Acc.none, v: Critter.mew, f: PlushFeat(ears: Ear.cat, earInner: pink)),
  L("Nebby", [285, 55, 72], [320, 60, 82], Pattern.swirl, Acc.tiara, v: Critter.chime, f: PlushFeat(extra: Extra.glow)),
  L("Captain Nova", [210, 30, 24], [210, 30, 34], Pattern.tips, Acc.crown, v: Critter.neigh, f: PlushFeat(mask: Mask.face, maskColor: [0, 0, 96], nose: Nose.black, eyeRing: true)),
  L("Zorp", [120, 85, 56], [90, 90, 64], Pattern.tips, Acc.antenna, v: Critter.blub, f: PlushFeat(eyeK: 1.3)),
  L("Nova", [330, 80, 70], [300, 85, 78], Pattern.tips, Acc.none, v: Critter.fizz, f: PlushFeat(extra: Extra.glow)),
  L("Meteor", [15, 85, 50], [30, 95, 66], Pattern.patch, Acc.none, v: Critter.hum, f: PlushFeat(extra: Extra.spikes)),
  L("Cosmo", [240, 60, 50], [280, 60, 62], Pattern.swirl, Acc.wizard, v: Critter.chime, f: PlushFeat(ears: Ear.small, extra: Extra.glow)),
  L("Ringo", [40, 85, 72], [330, 75, 78], Pattern.half, Acc.none, v: Critter.hum),
  L("Galaxia", [265, 85, 68], [300, 80, 76], Pattern.swirl, Acc.crown, v: Critter.chime, f: PlushFeat(extra: Extra.glow)),
  L("Astro", [0, 0, 95], [210, 30, 72], Pattern.patch, Acc.antenna, v: Critter.hum, f: PlushFeat(mask: Mask.face, maskColor: [220, 40, 70], nose: Nose.black)),
  L("Hypernova", [50, 100, 55], [330, 90, 70], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(extra: Extra.glow)),
  L("Star Emperor", [280, 90, 74], [280, 90, 74], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(extra: Extra.glow, ears: Ear.round, earInner: white)),
];

/// Tropical paradise.
final tropical = <Look>[
  L("Parry", [160, 80, 62], [200, 85, 60], Pattern.half, Acc.none, v: Critter.honk, f: PlushFeat(nose: Nose.beak, arms: [160, 75, 50])),
  L("Coco", [30, 50, 70], [30, 60, 78], Pattern.tips, Acc.none, v: Critter.mew, f: PlushFeat(extra: Extra.leafTop, nose: Nose.dots)),
  L("Toucy", [240, 30, 26], [45, 95, 70], Pattern.half, Acc.none, v: Critter.chirp, f: PlushFeat(nose: Nose.beak, extra: Extra.bugWings)),
  L("Waddles", [190, 50, 64], [200, 55, 72], Pattern.tips, Acc.none, v: Critter.blub, f: PlushFeat(extra: Extra.fins, nose: Nose.beak)),
  L("Pinny", [36, 95, 60], [44, 100, 66], Pattern.tips, Acc.none, v: Critter.yum, f: PlushFeat(extra: Extra.leafTop, arms: [36, 90, 52])),
  L("Sandy", [46, 40, 82], [50, 50, 88], Pattern.tips, Acc.none, v: Critter.yip, f: PlushFeat(extra: Extra.gills, arms: [46, 40, 74])),
  L("Palm", [104, 58, 44], [90, 60, 56], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(extra: Extra.leafTop, nose: Nose.dots)),
  L("Turtle", [130, 45, 46], [100, 50, 58], Pattern.patch, Acc.none, v: Critter.blub, f: PlushFeat(extra: Extra.snailShell, arms: [130, 45, 40])),
  L("Fiesta", [340, 85, 64], [10, 90, 74], Pattern.half, Acc.none, v: Critter.mew, f: PlushFeat(ears: Ear.round, earColor: [340, 80, 56], earInner: [40, 90, 82])),
  L("Hibis", [330, 90, 74], [310, 85, 84], Pattern.tips, Acc.flower, v: Critter.mew, f: PlushFeat(extra: Extra.leafTop)),
  L("Mango", [24, 100, 60], [10, 95, 55], Pattern.tips, Acc.none, v: Critter.yip, f: PlushFeat(belly: [40, 95, 82])),
  L("Chilly", [200, 70, 80], [210, 75, 86], Pattern.tips, Acc.none, v: Critter.hum, f: PlushFeat(ears: Ear.koala, earColor: [200, 65, 70], earInner: [30, 90, 90], mask: Mask.face, maskColor: white, nose: Nose.black)),
  L("Banana", [50, 100, 62], [45, 100, 72], Pattern.tips, Acc.none, v: Critter.chirp, f: PlushFeat(extra: Extra.leafTop, arms: [50, 95, 54])),
  L("Oceanicorn", [196, 85, 62], [330, 80, 84], Pattern.swirl, Acc.unicorn, v: Critter.neigh, f: PlushFeat(ears: Ear.cat, earInner: white)),
  L("Tiki", [32, 45, 40], [38, 50, 50], Pattern.patch, Acc.none, v: Critter.grr, f: PlushFeat(mask: Mask.face, maskColor: [36, 55, 62], nose: Nose.dots, extra: Extra.leafTop)),
  L("Doshi", [180, 60, 62], [160, 65, 70], Pattern.tips, Acc.none, v: Critter.blub, f: PlushFeat(extra: Extra.fins, nose: Nose.dots)),
  L("Aloha", [200, 85, 72], [200, 85, 72], Pattern.rainbow, Acc.halo, v: Critter.chime, f: PlushFeat(ears: Ear.round, earInner: white, muzzle: white, nose: Nose.black)),
  L("Island King", [50, 95, 68], [50, 95, 68], Pattern.rainbow, Acc.bigCrown, v: Critter.chime, f: PlushFeat(extra: Extra.leafTop, ears: Ear.small)),
];

class CollectionInfo {
  final String id, name, family, emoji;
  final int unlock;
  final List<Look> looks;
  const CollectionInfo(this.id, this.name, this.family, this.emoji, this.unlock, this.looks);
}

const collections = <CollectionInfo>[
  CollectionInfo("plushies", "Plushies", "Plush family", "🧸", 1, []),
  CollectionInfo("floofies", "Floofies", "Floofy family", "🧶", 1, []),
  CollectionInfo("forest", "Forest", "Forest friends", "🦔", 8, []),
  CollectionInfo("ocean", "Ocean", "Ocean pals", "🐳", 40, []),
  CollectionInfo("sweets", "Sweets", "Sweet treats", "🧁", 90, []),
  CollectionInfo("safari", "Safari", "Safari friends", "🦁", 160, []),
  CollectionInfo("bugs", "Garden", "Garden bugs", "🐝", 280, []),
  CollectionInfo("arctic", "Arctic", "Arctic pals", "❄️", 420, []),
  CollectionInfo("dino", "Dino", "Dino land", "🦖", 650, []),
  CollectionInfo("magic", "Magic", "Magic realm", "🔮", 950, []),
  CollectionInfo("space", "Space", "Space buddies", "🧑‍🚀", 1500, []),
  CollectionInfo("tropical", "Tropical", "Tropical paradise", "🏝️", 2500, []),
];

List<Look> familyLooks(String id) {
  switch (id) {
    case 'floofies': return floofies;
    case 'forest': return forest;
    case 'ocean': return ocean;
    case 'sweets': return sweets;
    case 'safari': return safari;
    case 'bugs': return bugs;
    case 'arctic': return arctic;
    case 'dino': return dino;
    case 'magic': return magic;
    case 'space': return space;
    case 'tropical': return tropical;
    default: return plushies;
  }
}

String activeCollection = "plushies";
List<Look> activeLooks = plushies;
final List<LevelDef> levels = [for (var i = 0; i < 18; i++) LevelDef(values[i], radii[i], plushies[i])];

void applyCollection(String id) {
  activeCollection = id;
  activeLooks = familyLooks(id);
  for (var i = 0; i < 18; i++) {
    final o = activeLooks[i];
    levels[i]
      ..name = o.name
      ..h = o.h
      ..s = o.s
      ..l = o.l
      ..h2 = o.h2
      ..s2 = o.s2
      ..l2 = o.l2
      ..pattern = o.pattern
      ..acc = o.acc
      ..plush = o.plush
      ..voice = o.voice;
  }
}

CollectionInfo collectionInfo(String id) => collections.firstWhere((c) => c.id == id, orElse: () => collections[0]);

// ---------------------------------------------------------------------------
// Level curve (lifetime XP up to level 5000)
// ---------------------------------------------------------------------------

const int maxStage = 5000;

int levelTarget(int n) {
  if (n <= 1) return 0;
  final m = math.min(n, maxStage);
  return ((150 * (m - 1) + 3 * math.pow((m - 1).toDouble(), 2.3)) / 10).round() * 10;
}

int stageForScore(int score) {
  var n = 1;
  while (n < maxStage && score >= levelTarget(n + 1)) {
    n++;
  }
  return n;
}

double stageProgress(int score) {
  final n = stageForScore(score);
  if (n >= maxStage) return 1;
  final a = levelTarget(n).toDouble();
  final b = levelTarget(n + 1).toDouble();
  return ((score - a) / (b - a)).clamp(0.0, 1.0);
}

const spawnWeights = [30, 28, 22, 13, 7];

int pickSpawnLevel(int maxReached, [int cap = 99]) {
  final weights = [...spawnWeights];
  if (maxReached >= 8) weights.add(4);
  final n = weights.length < cap + 1 ? weights.length : cap + 1;
  var total = 0;
  for (var i = 0; i < n; i++) {
    total += weights[i];
  }
  var roll = math.Random().nextDouble() * total;
  for (var i = 0; i < n; i++) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return 0;
}

String formatScore(int n) {
  final s = n.toString();
  final out = StringBuffer();
  for (var i = 0; i < s.length; i++) {
    out.write(s[i]);
    if ((s.length - i - 1) % 3 == 0 && i < s.length - 1) out.write(',');
  }
  return out.toString();
}

/// HSL -> ARGB Color used by painters.
Color hsla(double h, double s, double l, [double a = 1]) {
  h = ((h % 360) + 360) % 360;
  s = s / 100;
  l = l / 100;
  final c = (1 - (2 * l - 1).abs()) * s;
  final x = c * (1 - ((h / 60) % 2 - 1).abs());
  final m = l - c / 2;
  double r = 0, g = 0, b = 0;
  if (h < 60) {
    r = c; g = x;
  } else if (h < 120) {
    r = x; g = c;
  } else if (h < 180) {
    g = c; b = x;
  } else if (h < 240) {
    g = x; b = c;
  } else if (h < 300) {
    r = x; b = c;
  } else {
    r = c; b = x;
  }
  return Color.fromARGB((a * 255).round(), ((r + m) * 255).round(), ((g + m) * 255).round(), ((b + m) * 255).round());
}
