"use strict";
(() => {
  // src/game/config.ts
  var hsla = (h, s, l, a = 1) => `hsla(${h}, ${s}%, ${l}%, ${a})`;
  function look(name, [h, s, l], [h2, s2, l2], pattern, acc, plush, voice) {
    return {
      voice,
      name,
      h,
      s,
      l,
      h2,
      s2,
      l2,
      pattern,
      acc,
      plush,
      base: hsla(h, s, l),
      light: hsla(h, s, Math.min(96, l + 10)),
      dark: hsla(h, Math.round(s * 0.65), Math.max(28, l - 24)),
      deep: hsla(h, Math.round(s * 0.55), Math.max(20, l - 44))
    };
  }
  var VALUES = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072];
  var RADII = [20, 26, 32, 38, 45, 52, 59, 66, 74, 82, 90, 98, 106, 114, 122, 130, 140, 150];
  var FLOOFIES = [
    look("Bitsy", [32, 58, 75], [42, 72, 88], "tips", "sprout"),
    look("Peach", [20, 96, 69], [40, 100, 80], "tips", "bow"),
    look("Rosie", [338, 92, 70], [352, 100, 86], "tips", "flower"),
    look("Sunny", [46, 98, 62], [28, 100, 62], "patch", "catEars"),
    look("Skye", [206, 94, 60], [186, 92, 74], "tips", "star"),
    look("Minty", [150, 62, 54], [92, 70, 66], "patch", "glasses"),
    look("Lulu", [268, 80, 70], [318, 85, 80], "half", "bunnyEars"),
    look("Coral", [4, 88, 64], [26, 96, 72], "tips", "heart"),
    look("Tealy", [182, 72, 47], [160, 70, 64], "patch", "bearEars"),
    look("Berry", [314, 74, 62], [280, 72, 72], "half", "cherry"),
    look("Tango", [28, 96, 56], [6, 90, 62], "swirl", "partyHat"),
    look("Goldie", [44, 100, 54], [54, 100, 74], "tips", "crown"),
    look("Royal", [228, 82, 60], [264, 80, 70], "half", "wizard"),
    look("Cosmo", [282, 62, 50], [190, 84, 62], "swirl", "antenna"),
    look("Candy", [330, 92, 80], [200, 92, 78], "half", "tiara"),
    look("Aurora", [160, 80, 58], [286, 80, 72], "swirl", "halo"),
    look("Prism", [0, 85, 70], [0, 85, 70], "rainbow", "unicorn"),
    look("Majesty", [48, 100, 64], [0, 90, 75], "rainbow", "bigCrown")
  ];
  var PINK = [345, 90, 84];
  var CREAM = [40, 70, 94];
  var WHITE = [0, 0, 97];
  var DARK = [250, 12, 18];
  var PLUSHIES = [
    look("Peep", [50, 100, 66], [44, 100, 80], "tips", "none", {
      nose: "beak",
      arms: [48, 100, 62],
      feet: [30, 100, 60],
      extra: "chickTuft"
    }, "peep"),
    look("Mochi", [340, 40, 93], [330, 70, 96], "tips", "none", {
      ears: "bunny",
      earInner: PINK,
      belly: CREAM,
      nose: "pink",
      feet: [340, 40, 90],
      pads: true
    }, "squeak"),
    look("Mimi", [268, 26, 78], [270, 34, 88], "tips", "none", {
      ears: "cat",
      earInner: PINK,
      muzzle: WHITE,
      nose: "pink",
      whiskers: true,
      feet: WHITE,
      pads: true
    }, "mew"),
    look("Biscuit", [32, 58, 66], [36, 64, 78], "tips", "none", {
      ears: "floppy",
      earColor: [24, 48, 42],
      muzzle: [38, 70, 90],
      nose: "black",
      feet: [38, 70, 88],
      pads: true
    }, "yip"),
    look("Ribbit", [108, 55, 56], [92, 62, 66], "tips", "none", {
      ears: "frog",
      belly: [78, 62, 84],
      feet: [110, 50, 46],
      eyeY: -0.8,
      eyeX: 0.36,
      wideMouth: true,
      mouthY: -0.08
    }, "ribbit"),
    look("Truffle", [345, 82, 84], [350, 90, 90], "tips", "none", {
      ears: "pig",
      earInner: [345, 80, 74],
      nose: "pig",
      feet: [345, 70, 76],
      mouthY: 0.16
    }, "oink"),
    look("Bamboo", [0, 0, 96], [0, 0, 99], "tips", "none", {
      ears: "round",
      earColor: DARK,
      mask: "panda",
      maskColor: DARK,
      arms: DARK,
      feet: DARK,
      nose: "black",
      eyeRing: true
    }, "hum"),
    look("Maple", [22, 96, 58], [28, 100, 64], "tips", "none", {
      ears: "fox",
      earInner: CREAM,
      mask: "fox",
      maskColor: WHITE,
      nose: "black",
      feet: [20, 30, 28],
      whiskers: true
    }, "yip"),
    look("Bruno", [26, 46, 46], [30, 50, 56], "tips", "none", {
      ears: "round",
      earInner: [34, 55, 74],
      muzzle: [34, 58, 78],
      belly: [34, 55, 72],
      nose: "black",
      feet: [34, 55, 74],
      pads: true
    }, "grr"),
    look("Waddle", [225, 38, 30], [225, 32, 38], "tips", "none", {
      mask: "penguin",
      maskColor: WHITE,
      nose: "beak",
      arms: [225, 38, 26],
      feet: [30, 100, 58]
    }, "honk"),
    look("Eucy", [220, 10, 68], [220, 12, 80], "tips", "none", {
      ears: "koala",
      earInner: WHITE,
      belly: [0, 0, 92],
      nose: "koala",
      feet: [220, 10, 82]
    }, "hum"),
    look("Leo", [40, 96, 62], [22, 85, 44], "tips", "crown", {
      ears: "round",
      earInner: [36, 80, 80],
      muzzle: [42, 76, 88],
      nose: "black",
      whiskers: true,
      feet: [42, 76, 86],
      pads: true
    }, "rawr"),
    look("Hoot", [265, 40, 58], [282, 46, 70], "tips", "none", {
      ears: "owl",
      mask: "owl",
      maskColor: [45, 75, 90],
      nose: "beak",
      belly: [265, 36, 80],
      feet: [30, 100, 60],
      eyeK: 1.15
    }, "hoo"),
    look("Sparkle", [300, 30, 95], [200, 70, 90], "tips", "unicorn", {
      ears: "cat",
      earInner: [320, 90, 86],
      feet: [280, 60, 86],
      extra: "unicornMane"
    }, "neigh"),
    look("Drako", [160, 56, 54], [172, 62, 64], "tips", "none", {
      belly: [50, 85, 84],
      nose: "dots",
      feet: [160, 50, 42],
      extra: "dragon"
    }, "rawr"),
    look("Axie", [340, 86, 80], [328, 92, 86], "tips", "none", {
      belly: [345, 90, 90],
      extra: "gills",
      wideMouth: true,
      eyeK: 0.8,
      mouthY: -0.02
    }, "blub"),
    look("Woolly", [40, 38, 94], [44, 50, 98], "patch", "none", {
      ears: "sheep",
      earColor: [30, 40, 78],
      mask: "face",
      maskColor: [30, 42, 80],
      feet: [25, 25, 32]
    }, "baa"),
    look("Starbear", [0, 85, 72], [0, 85, 72], "rainbow", "bigCrown", {
      ears: "round",
      earInner: [50, 100, 86],
      muzzle: WHITE,
      nose: "pink",
      feet: WHITE,
      pads: true
    }, "chime")
  ];
  var PINK2 = [345, 85, 82];
  var CREAM2 = [38, 70, 92];
  var FOREST = [
    look("Pipsqueak", [220, 8, 74], [220, 10, 84], "tips", "none", { ears: "mouse", earInner: PINK2, nose: "pink", whiskers: true, feet: PINK2, pads: true }, "squeak"),
    look("Nibbles", [30, 82, 70], [40, 60, 93], "half", "none", { ears: "small", earInner: PINK2, belly: CREAM2, nose: "pink", whiskers: true, feet: PINK2 }, "chirp"),
    look("Hazel", [22, 62, 52], [30, 70, 62], "tips", "none", { ears: "cat", earColor: [22, 62, 46], earInner: CREAM2, belly: CREAM2, nose: "black", feet: [22, 50, 40] }, "chirp"),
    look("Prickles", [32, 30, 60], [26, 36, 34], "tips", "none", { mask: "face", maskColor: [36, 50, 85], extra: "spikes", nose: "black", feet: [30, 30, 50] }, "sniff"),
    look("Bandit", [220, 8, 60], [220, 10, 72], "tips", "none", { ears: "round", earColor: [220, 8, 40], earInner: [220, 8, 82], mask: "raccoon", maskColor: [250, 12, 20], muzzle: [0, 0, 97], nose: "black", eyeRing: true, feet: [250, 12, 22] }, "chirp"),
    look("Dotty", [28, 62, 58], [36, 60, 92], "patch", "none", { ears: "sheep", earColor: [28, 55, 50], extra: "antlers", belly: CREAM2, nose: "black", feet: [28, 40, 40] }, "mew"),
    look("Stripes", [270, 15, 24], [270, 10, 32], "tips", "none", { ears: "round", earColor: [270, 15, 20], earInner: PINK2, mask: "stripe", maskColor: [0, 0, 97], nose: "pink", eyeRing: true, feet: [270, 15, 18] }, "hum"),
    look("Rusty", [14, 85, 48], [18, 90, 56], "tips", "none", { ears: "cat", earColor: [14, 80, 44], earInner: [0, 0, 97], mask: "redpanda", maskColor: [0, 0, 97], nose: "black", feet: [10, 40, 22] }, "squeak"),
    look("Bramble", [220, 6, 54], [220, 6, 66], "tips", "none", { ears: "small", earColor: [250, 12, 20], mask: "stripe", maskColor: [0, 0, 97], nose: "black", feet: [250, 12, 22] }, "grr"),
    look("Chompy", [22, 50, 40], [26, 55, 50], "tips", "none", { ears: "small", earColor: [22, 50, 30], muzzle: [30, 45, 72], nose: "black", teeth: "buck", feet: [22, 40, 30] }, "chirp"),
    look("Howl", [220, 10, 62], [220, 12, 76], "tips", "none", { ears: "fox", earColor: [220, 10, 55], earInner: CREAM2, mask: "fox", maskColor: [0, 0, 97], nose: "black", feet: [220, 10, 74] }, "yip"),
    look("Grizzly", [24, 46, 38], [28, 50, 48], "tips", "crown", { ears: "round", earInner: [30, 45, 66], muzzle: [32, 50, 72], nose: "black", feet: [32, 50, 68], pads: true }, "grr"),
    look("Mossy", [26, 45, 36], [28, 40, 46], "tips", "none", { ears: "sheep", earColor: [26, 45, 30], extra: "moose", muzzle: [26, 30, 58], nose: "black", feet: [250, 12, 22] }, "hum"),
    look("Snowy", [0, 0, 96], [40, 30, 82], "patch", "none", { ears: "owl", earColor: [0, 0, 92], mask: "owl", maskColor: [50, 40, 99], nose: "beak", feet: [40, 60, 72], eyeK: 1.1 }, "hoo"),
    look("Luna", [36, 40, 74], [30, 45, 60], "patch", "none", { ears: "lynx", earInner: PINK2, muzzle: [0, 0, 97], nose: "pink", whiskers: true, feet: [0, 0, 97], pads: true }, "mew"),
    look("Glimmer", [72, 80, 62], [52, 100, 70], "tips", "none", { ears: "round", earInner: [60, 100, 86], extra: "glow", muzzle: [60, 90, 90], nose: "pink" }, "chime"),
    look("Silverhorn", [0, 0, 94], [45, 80, 82], "tips", "halo", { ears: "sheep", earColor: [0, 0, 88], extra: "antlers", nose: "black", feet: [45, 60, 80] }, "neigh"),
    look("Spirit", [0, 80, 74], [0, 80, 74], "rainbow", "bigCrown", { ears: "cat", earInner: [140, 70, 86], muzzle: [0, 0, 97], nose: "pink", feet: [0, 0, 97] }, "chime")
  ];
  var OCEAN = [
    look("Bubbles", [50, 100, 64], [44, 100, 78], "tips", "none", { extra: "puffer" }, "blub"),
    look("Pinchy", [6, 90, 60], [16, 95, 68], "tips", "none", { extra: "claws" }, "chirp"),
    look("Clowny", [24, 100, 58], [0, 0, 98], "stripes", "none", { extra: "fins" }, "blub"),
    look("Pip", [210, 10, 80], [210, 12, 90], "tips", "none", { arms: [210, 10, 72], muzzle: [0, 0, 97], nose: "black", whiskers: true }, "seal"),
    look("Shelly", [100, 50, 50], [80, 55, 36], "patch", "none", { arms: [100, 45, 58], feet: [100, 45, 58], belly: [60, 60, 82] }, "blub"),
    look("Inky", [285, 60, 66], [300, 70, 76], "tips", "none", { extra: "tentacles" }, "blub"),
    look("Otto", [26, 45, 42], [30, 50, 54], "tips", "none", { ears: "small", earColor: [26, 45, 36], mask: "face", maskColor: [36, 45, 82], nose: "black", whiskers: true, arms: [26, 45, 38] }, "squeak"),
    look("Jelly", [320, 80, 84], [280, 80, 88], "half", "none", { extra: "jelly" }, "fizz"),
    look("Finn", [210, 30, 58], [210, 30, 66], "tips", "none", { belly: [0, 0, 97], extra: "fins", teeth: "shark" }, "nom"),
    look("Dolly", [200, 62, 62], [195, 65, 72], "tips", "none", { belly: [200, 40, 92], extra: "fins" }, "squeak"),
    look("Wally", [24, 40, 52], [26, 40, 62], "tips", "none", { muzzle: [30, 40, 74], teeth: "tusks", whiskers: true, nose: "black", arms: [24, 40, 46] }, "grr"),
    look("Captain", [215, 70, 52], [205, 60, 64], "tips", "crown", { belly: [210, 40, 90], extra: "spout" }, "whale"),
    look("Manta", [230, 45, 34], [230, 40, 42], "tips", "none", { belly: [0, 0, 97], extra: "fins" }, "whale"),
    look("Narly", [240, 40, 72], [200, 50, 82], "tips", "unicorn", { belly: [240, 30, 92], extra: "fins" }, "whale"),
    look("Sandy", [40, 95, 64], [30, 95, 56], "patch", "star", { extra: "fins" }, "blub"),
    look("Pearl", [330, 60, 84], [300, 50, 90], "half", "halo", { belly: [0, 0, 98] }, "chime"),
    look("Aqua", [190, 70, 56], [160, 70, 62], "swirl", "none", { extra: "dragon", belly: [60, 80, 86], nose: "dots" }, "rawr"),
    look("Neptuna", [200, 85, 72], [200, 85, 72], "rainbow", "bigCrown", { extra: "fins" }, "whale")
  ];
  var SWEETS = [
    look("Gummy", [350, 85, 72], [350, 90, 82], "tips", "none", { ears: "small", earInner: [350, 85, 64] }, "squeak"),
    look("Marshie", [0, 0, 98], [330, 40, 96], "tips", "none", {}, "fizz"),
    look("Berry", [356, 85, 58], [350, 90, 66], "tips", "none", { extra: "leafTop", seeds: true }, "yum"),
    look("Lemi", [52, 100, 62], [60, 100, 74], "tips", "none", { extra: "leafTop" }, "fizz"),
    look("Cuppy", [40, 60, 78], [38, 55, 70], "tips", "cherry", { topColor: [335, 90, 82], sprinkles: true }, "yum"),
    look("Donnie", [32, 70, 62], [30, 70, 56], "tips", "none", { topColor: [20, 55, 30], sprinkles: true }, "nom"),
    look("Macy", [150, 55, 76], [150, 60, 84], "tips", "none", { band: [40, 80, 95] }, "yum"),
    look("Chip", [34, 60, 62], [30, 65, 52], "tips", "none", { chips: true }, "nom"),
    look("Peachy", [20, 95, 74], [350, 85, 78], "half", "none", { extra: "leafTop" }, "yum"),
    look("Boba", [30, 35, 72], [30, 40, 62], "tips", "none", { extra: "straw" }, "fizz"),
    look("Floss", [330, 90, 82], [200, 90, 80], "swirl", "none", {}, "fizz"),
    look("Royal Cake", [40, 60, 94], [40, 50, 90], "tips", "crown", { topColor: [345, 90, 76], sprinkles: true }, "yum"),
    look("Truffle", [20, 45, 30], [22, 50, 38], "tips", "none", { topColor: [34, 60, 86], sprinkles: true }, "nom"),
    look("Scoop", [160, 60, 78], [150, 70, 86], "tips", "none", { extra: "cone", sprinkles: true }, "yum"),
    look("Puddy", [46, 95, 70], [44, 90, 64], "tips", "cherry", { topColor: [26, 70, 38] }, "yum"),
    look("Dango", [330, 70, 86], [100, 50, 80], "half", "none", {}, "chime"),
    look("Sherbet", [20, 90, 76], [20, 90, 76], "rainbow", "none", { extra: "cone" }, "chime"),
    look("Candy Queen", [320, 90, 76], [320, 90, 76], "rainbow", "bigCrown", { topColor: [0, 0, 98], sprinkles: true }, "chime")
  ];
  var CREAM3 = [38, 60, 90];
  var W97 = [0, 0, 97];
  var SAFARI = [
    look("Kiki", [34, 45, 66], [38, 45, 80], "tips", "none", { ears: "small", earColor: [30, 40, 50], mask: "face", maskColor: CREAM3, nose: "black", arms: [34, 45, 60], eyeRing: true }, "chirp"),
    look("Ziggy", [0, 0, 97], [250, 12, 16], "stripes", "none", { ears: "cat", earColor: [0, 0, 95], earInner: [0, 0, 30], muzzle: [250, 10, 26], nose: "dots" }, "neigh"),
    look("Hopsy", [26, 55, 60], [30, 50, 70], "tips", "none", { ears: "bunny", earInner: PINK2, belly: CREAM3, nose: "black", feet: [26, 50, 50] }, "squeak"),
    look("Coco", [24, 45, 38], [26, 45, 46], "tips", "none", { ears: "round", earInner: [30, 50, 76], mask: "face", maskColor: [30, 50, 78], nose: "dots", arms: [24, 45, 34] }, "chirp"),
    look("Spotty", [42, 92, 66], [40, 90, 72], "tips", "none", { spots: [24, 70, 40], extra: "horns", ears: "small", muzzle: CREAM3, nose: "dots" }, "hum"),
    look("Hippy", [275, 20, 66], [280, 25, 74], "tips", "none", { ears: "small", earInner: PINK2, muzzle: [280, 25, 76], nose: "dots", feet: [275, 20, 58] }, "grr"),
    look("Rhino", [220, 8, 64], [220, 8, 72], "tips", "none", { ears: "cat", earColor: [220, 8, 58], extra: "horns", muzzle: [220, 8, 72], nose: "dots", feet: [220, 8, 55] }, "grr"),
    look("Tigo", [28, 96, 56], [20, 40, 16], "stripes", "none", { ears: "round", earInner: CREAM3, mask: "fox", maskColor: W97, nose: "pink", whiskers: true }, "rawr"),
    look("Ellie", [215, 12, 68], [215, 14, 76], "tips", "none", { ears: "koala", earInner: PINK2, extra: "trunk", feet: [215, 12, 60] }, "honk"),
    look("Speckles", [44, 82, 64], [40, 85, 70], "tips", "none", { spots: [28, 50, 26], ears: "round", earInner: CREAM3, muzzle: CREAM3, nose: "pink", whiskers: true }, "mew"),
    look("Bongo", [240, 8, 26], [240, 8, 34], "tips", "none", { ears: "small", mask: "face", maskColor: [240, 8, 52], nose: "dots", eyeRing: true, arms: [240, 8, 22] }, "grr"),
    look("Rory", [38, 92, 60], [22, 80, 42], "tips", "crown", { ears: "round", earInner: CREAM3, muzzle: CREAM3, nose: "black", whiskers: true, feet: CREAM3, pads: true }, "rawr"),
    look("Ozzy", [0, 0, 24], [0, 0, 96], "patch", "none", { nose: "beak", extra: "chickTuft", feet: [24, 90, 64] }, "honk"),
    look("Flora", [345, 85, 76], [350, 90, 84], "tips", "flower", { nose: "beak", extra: "chickTuft", feet: [345, 80, 64] }, "honk"),
    look("Dash", [40, 85, 62], [40, 90, 70], "tips", "none", { spots: [30, 40, 18], ears: "small", earInner: CREAM3, mask: "fox", maskColor: W97, nose: "black" }, "yip"),
    look("Ringo", [220, 6, 62], [0, 0, 96], "half", "none", { ears: "cat", earInner: PINK2, mask: "raccoon", maskColor: [250, 12, 20], eyeRing: true, nose: "black" }, "chirp"),
    look("Goldmane", [44, 100, 60], [32, 95, 52], "tips", "halo", { ears: "round", earInner: [50, 100, 86], extra: "glow", muzzle: [48, 90, 88], nose: "black" }, "rawr"),
    look("Safari Star", [0, 85, 72], [0, 85, 72], "rainbow", "bigCrown", { ears: "round", earInner: [50, 100, 86], muzzle: W97, nose: "pink", feet: W97 }, "chime")
  ];
  var BUGS = [
    look("Buzzy", [48, 100, 58], [30, 25, 18], "bands", "antenna", { extra: "bugWings" }, "fizz"),
    look("Dotty", [2, 88, 52], [2, 90, 58], "tips", "antenna", { spots: [0, 0, 12], extra: "bugWings" }, "chirp"),
    look("Flutter", [290, 70, 74], [190, 80, 72], "swirl", "antenna", { extra: "bugWings" }, "chime"),
    look("Slowpoke", [80, 45, 72], [26, 62, 56], "tips", "antenna", { extra: "snailShell", belly: [80, 50, 84] }, "blub"),
    look("Wiggles", [100, 62, 52], [70, 85, 62], "bands", "antenna", { feet: [100, 55, 42] }, "squeak"),
    look("Glowy", [60, 70, 60], [50, 100, 70], "tips", "antenna", { extra: "glow" }, "chime"),
    look("Hoppy", [96, 66, 48], [80, 70, 60], "tips", "antenna", { feet: [96, 55, 40], belly: [70, 60, 72] }, "chirp"),
    look("Webby", [270, 22, 30], [280, 30, 40], "tips", "none", { extra: "tentacles", eyeK: 1.1 }, "squeak"),
    look("Zippy", [180, 70, 52], [200, 70, 70], "tips", "antenna", { extra: "bugWings" }, "fizz"),
    look("Tiny", [10, 62, 40], [14, 65, 48], "tips", "antenna", { arms: [10, 60, 34], feet: [10, 60, 34] }, "squeak"),
    look("Shiny", [160, 62, 36], [280, 60, 52], "half", "antenna", { extra: "bugWings" }, "fizz"),
    look("Queenie", [46, 100, 56], [30, 25, 18], "bands", "crown", { extra: "bugWings" }, "chime"),
    look("Dusty", [36, 30, 84], [30, 25, 72], "tips", "antenna", { extra: "bugWings" }, "fizz"),
    look("Manny", [110, 55, 58], [100, 55, 66], "tips", "antenna", { extra: "claws" }, "chirp"),
    look("Pearly", [330, 40, 86], [40, 60, 70], "tips", "halo", { extra: "snailShell" }, "blub"),
    look("Iris", [200, 80, 70], [300, 75, 76], "half", "antenna", { extra: "bugWings" }, "chime"),
    look("Twinkle", [320, 70, 86], [280, 70, 80], "tips", "tiara", { extra: "bugWings" }, "chime"),
    look("Garden Queen", [120, 80, 70], [120, 80, 70], "rainbow", "bigCrown", { extra: "bugWings" }, "chime")
  ];
  var ARCTIC = [
    look("Snowball", [0, 0, 97], [210, 20, 92], "tips", "none", { ears: "bunny", earInner: PINK2, nose: "pink", feet: [0, 0, 95], pads: true }, "squeak"),
    look("Pengy", [220, 10, 64], [220, 10, 72], "tips", "none", { mask: "penguin", maskColor: [0, 0, 98], nose: "beak", arms: [220, 10, 56], feet: [30, 100, 60] }, "honk"),
    look("Puff", [210, 20, 95], [200, 30, 88], "tips", "none", { ears: "fox", earInner: PINK2, nose: "black", whiskers: true, feet: [0, 0, 96] }, "yip"),
    look("Sealy", [200, 15, 94], [200, 20, 86], "tips", "none", { nose: "black", whiskers: true, arms: [200, 15, 88], eyeK: 1.15 }, "seal"),
    look("Polo", [40, 30, 95], [40, 30, 88], "tips", "none", { ears: "round", earInner: PINK2, muzzle: [40, 30, 90], nose: "black", feet: [40, 30, 90], pads: true }, "grr"),
    look("Tusky", [24, 40, 52], [26, 40, 62], "tips", "none", { muzzle: [30, 40, 72], teeth: "tusks", whiskers: true, nose: "black", arms: [24, 40, 46] }, "grr"),
    look("Puffy", [240, 15, 20], [240, 12, 28], "tips", "none", { mask: "face", maskColor: W97, nose: "beak", feet: [24, 95, 60], eyeRing: true }, "honk"),
    look("Blizzard", [215, 12, 52], [0, 0, 96], "half", "none", { ears: "fox", earColor: [215, 12, 48], earInner: W97, mask: "fox", maskColor: W97, nose: "black" }, "yip"),
    look("Rudy", [26, 46, 44], [30, 45, 56], "tips", "none", { ears: "sheep", earColor: [26, 46, 40], extra: "antlers", muzzle: [30, 45, 70], nose: "pink" }, "hum"),
    look("Frost", [0, 0, 96], [220, 10, 60], "patch", "none", { ears: "owl", earColor: [0, 0, 92], mask: "owl", maskColor: [210, 30, 98], nose: "beak", eyeK: 1.1 }, "hoo"),
    look("Yeti", [200, 30, 94], [200, 40, 84], "tips", "none", { ears: "small", mask: "face", maskColor: [200, 40, 72], extra: "horns", arms: [200, 30, 88] }, "rawr"),
    look("Orky", [230, 15, 16], [230, 12, 24], "tips", "none", { belly: W97, extra: "fins", eyeRing: true }, "whale"),
    look("Bella", [190, 25, 93], [195, 30, 86], "tips", "none", { extra: "spout" }, "whale"),
    look("Misty", [210, 10, 86], [210, 10, 92], "tips", "none", { spots: [210, 10, 40], ears: "round", earInner: PINK2, nose: "pink", whiskers: true }, "mew"),
    look("Ermy", [0, 0, 97], [40, 20, 90], "tips", "none", { ears: "small", earInner: PINK2, nose: "pink", whiskers: true, feet: [0, 0, 95] }, "squeak"),
    look("Icicle", [190, 70, 80], [200, 80, 88], "tips", "none", { extra: "dragon", belly: [190, 60, 92], nose: "dots" }, "rawr"),
    look("Borealis", [160, 70, 70], [280, 70, 75], "swirl", "halo", { ears: "fox", earInner: W97, extra: "glow" }, "chime"),
    look("Snow King", [200, 80, 80], [200, 80, 80], "rainbow", "bigCrown", { ears: "round", earInner: [0, 0, 98], muzzle: [0, 0, 98], nose: "black" }, "chime")
  ];
  var DINO = [
    look("Rexy", [100, 55, 52], [96, 50, 60], "tips", "none", { belly: [60, 70, 82], extra: "spikes", arms: [100, 50, 46], teeth: "shark" }, "rawr"),
    look("Trixie", [200, 50, 62], [210, 50, 70], "tips", "none", { extra: "horns", belly: [200, 40, 84], nose: "dots" }, "grr"),
    look("Steggy", [140, 45, 50], [20, 85, 62], "tips", "none", { extra: "spikes", belly: [100, 40, 76] }, "hum"),
    look("Bronty", [200, 30, 62], [200, 30, 70], "tips", "none", { belly: [200, 30, 82], feet: [200, 30, 52], nose: "dots" }, "hum"),
    look("Ptera", [26, 70, 62], [30, 75, 70], "tips", "none", { extra: "dragon", nose: "beak" }, "honk"),
    look("Speedy", [36, 62, 52], [26, 50, 34], "stripes", "none", { teeth: "shark", arms: [36, 60, 46] }, "yip"),
    look("Anky", [30, 40, 52], [30, 45, 40], "patch", "none", { extra: "puffer", nose: "dots" }, "grr"),
    look("Eggy", [45, 40, 92], [45, 40, 96], "tips", "none", { spots: [110, 50, 60], extra: "chickTuft" }, "peep"),
    look("Sail", [15, 70, 58], [40, 90, 64], "tips", "none", { extra: "spikes", belly: [40, 70, 80] }, "rawr"),
    look("Mammy", [24, 50, 40], [26, 50, 48], "tips", "none", { ears: "koala", earInner: [24, 40, 56], extra: "trunk", teeth: "tusks" }, "honk"),
    look("Saber", [36, 72, 60], [36, 70, 70], "tips", "none", { ears: "round", earInner: CREAM3, muzzle: CREAM3, teeth: "tusks", whiskers: true, nose: "pink" }, "rawr"),
    look("Rex Royale", [100, 62, 50], [50, 90, 60], "tips", "crown", { extra: "spikes", belly: [55, 80, 80], arms: [100, 55, 44] }, "rawr"),
    look("Bonk", [30, 55, 64], [30, 50, 72], "tips", "none", { extra: "horns", belly: CREAM3, nose: "dots" }, "grr"),
    look("Nessie", [180, 50, 50], [175, 50, 60], "tips", "none", { extra: "fins", belly: [170, 40, 80] }, "whale"),
    look("Iggy", [80, 50, 55], [70, 55, 64], "tips", "none", { extra: "spikes", belly: [70, 50, 80] }, "hum"),
    look("Magma", [10, 92, 52], [44, 100, 60], "swirl", "none", { extra: "glow", belly: [40, 100, 72] }, "rawr"),
    look("Gem", [270, 70, 72], [200, 80, 80], "swirl", "none", { extra: "spikes", nose: "dots" }, "chime"),
    look("Dino Legend", [100, 85, 70], [100, 85, 70], "rainbow", "bigCrown", { extra: "spikes", belly: W97 }, "chime")
  ];
  var MAGIC = [
    look("Wisp", [250, 30, 96], [230, 40, 92], "tips", "none", { extra: "glow" }, "hum"),
    look("Sprite", [320, 70, 84], [300, 70, 80], "tips", "tiara", { extra: "bugWings" }, "chime"),
    look("Pumpky", [26, 96, 56], [20, 90, 46], "stripes", "none", { extra: "leafTop" }, "nom"),
    look("Midnight", [270, 22, 22], [270, 20, 30], "tips", "wizard", { ears: "cat", earInner: [300, 60, 70], whiskers: true, nose: "pink", eyeRing: true }, "mew"),
    look("Starry", [50, 100, 66], [44, 100, 72], "tips", "star", { extra: "glow" }, "chime"),
    look("Luna", [230, 40, 82], [240, 50, 88], "tips", "halo", { extra: "glow" }, "hum"),
    look("Fluffo", [210, 30, 97], [210, 40, 92], "tips", "none", {}, "fizz"),
    look("Gnomie", [0, 0, 96], [0, 0, 98], "tips", "wizard", { muzzle: [0, 0, 99], nose: "pink" }, "hum"),
    look("Griffy", [40, 70, 62], [36, 60, 72], "half", "none", { extra: "dragon", nose: "beak", ears: "owl", earColor: [40, 60, 52] }, "honk"),
    look("Blaze", [12, 96, 56], [45, 100, 60], "swirl", "none", { extra: "dragon", nose: "beak" }, "rawr"),
    look("Kitsune", [24, 92, 62], [0, 0, 97], "tips", "halo", { ears: "fox", earInner: W97, mask: "fox", maskColor: W97, nose: "black" }, "yip"),
    look("Pegi", [270, 30, 96], [300, 40, 92], "tips", "none", { ears: "cat", earInner: [320, 80, 86], extra: "dragon" }, "neigh"),
    look("Mermy", [180, 62, 60], [300, 60, 72], "half", "tiara", { extra: "fins" }, "blub"),
    look("Rocky", [260, 30, 58], [200, 60, 72], "patch", "none", { extra: "spikes", nose: "dots" }, "grr"),
    look("Merlin", [265, 42, 58], [282, 46, 70], "tips", "wizard", { ears: "owl", mask: "owl", maskColor: [45, 75, 90], nose: "beak", eyeK: 1.1 }, "hoo"),
    look("Drago", [140, 62, 48], [50, 90, 62], "tips", "crown", { extra: "dragon", belly: [50, 85, 82], nose: "dots" }, "rawr"),
    look("Genie", [220, 82, 62], [280, 70, 70], "swirl", "halo", { extra: "glow", muzzle: [220, 60, 80] }, "chime"),
    look("Archmage", [280, 85, 72], [280, 85, 72], "rainbow", "bigCrown", { extra: "glow" }, "chime")
  ];
  var COLLECTIONS = [
    { id: "plushies", name: "Plushies", family: "Plush family", emoji: "\u{1F9F8}", unlock: 1, looks: PLUSHIES },
    { id: "floofies", name: "Floofies", family: "Floofy family", emoji: "\u{1F9F6}", unlock: 1, looks: FLOOFIES },
    { id: "forest", name: "Forest", family: "Forest friends", emoji: "\u{1F994}", unlock: 5, looks: FOREST },
    { id: "ocean", name: "Ocean", family: "Ocean pals", emoji: "\u{1F433}", unlock: 20, looks: OCEAN },
    { id: "sweets", name: "Sweets", family: "Sweet treats", emoji: "\u{1F9C1}", unlock: 40, looks: SWEETS },
    { id: "safari", name: "Safari", family: "Safari friends", emoji: "\u{1F981}", unlock: 50, looks: SAFARI },
    { id: "bugs", name: "Garden", family: "Garden bugs", emoji: "\u{1F41D}", unlock: 80, looks: BUGS },
    { id: "arctic", name: "Arctic", family: "Arctic pals", emoji: "\u2744\uFE0F", unlock: 120, looks: ARCTIC },
    { id: "dino", name: "Dino", family: "Dino land", emoji: "\u{1F996}", unlock: 180, looks: DINO },
    { id: "magic", name: "Magic", family: "Magic realm", emoji: "\u{1F52E}", unlock: 250, looks: MAGIC }
  ];
  var collectionInfo = (c) => COLLECTIONS.find((x) => x.id === c) ?? COLLECTIONS[0];
  var LEVELS = VALUES.map((value, i) => ({ value, radius: RADII[i], ...PLUSHIES[i] }));
  var activeCollection = "plushies";
  function applyCollection(c) {
    activeCollection = c;
    const src = collectionInfo(c).looks;
    LEVELS.forEach((d, i) => Object.assign(d, { plush: void 0, voice: void 0 }, src[i]));
  }
  var MAX_LEVEL = LEVELS.length - 1;

  // src/game/plush.ts
  var TAU = Math.PI * 2;
  var parts = /* @__PURE__ */ new Map();
  function clearPlushParts() {
    parts.clear();
  }
  var partBoost = 1;
  function setPlushPartBoost(b) {
    if (b === partBoost) return;
    partBoost = b;
    parts.clear();
  }
  var iconMode = false;
  function setPlushIconMode(on) {
    iconMode = on;
  }
  function rng(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  }
  var clamp = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  function ell(p, m, U, x, y, rx, ry, rot = 0) {
    const [px, py] = m(x, y);
    p.moveTo(px + Math.cos(rot) * rx * U, py + Math.sin(rot) * rx * U);
    p.ellipse(px, py, rx * U, ry * U, rot, 0, TAU);
    p.closePath();
  }
  function tri(p, m, U, pts, round = 0.07) {
    const P = pts.map(([x, y]) => m(x, y));
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const start = mid(P[2], P[0]);
    p.moveTo(start[0], start[1]);
    for (let i = 0; i < 3; i++) {
      const v = P[i];
      const n = P[(i + 1) % 3];
      p.arcTo(v[0], v[1], n[0], n[1], round * U);
    }
    p.closePath();
  }
  function furPart(level, key, color, bounds, centers, shape, hairU = 0.07) {
    const id = `${level}:${key}:${iconMode ? "i" : "f"}`;
    const cached = parts.get(id);
    if (cached) return cached;
    const def = LEVELS[level];
    const U = iconMode ? 40 : clamp(def.radius * 2.2 * partBoost, 44, 200 * partBoost);
    const pad = hairU * 1.4;
    const [bx0, by0, bx1, by1] = bounds;
    const x0 = bx0 - pad;
    const y0 = by0 - pad;
    const W = Math.max(2, Math.ceil((bx1 - bx0 + 2 * pad) * U));
    const H = Math.max(2, Math.ceil((by1 - by0 + 2 * pad) * U));
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d");
    const m = (x, y) => [(x - x0) * U, (y - y0) * U];
    const path = new Path2D();
    shape(path, m, U);
    const [h, s, l] = color;
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, hsla(h, s, Math.min(98, l + 4)));
    gr.addColorStop(1, hsla(h, s, Math.max(6, l - 8)));
    g.fillStyle = gr;
    g.fill(path);
    const alpha = g.getImageData(0, 0, W, H).data;
    const inside = (x, y) => alpha[((y | 0) * W + (x | 0)) * 4 + 3] > 128;
    const rnd = rng(hash(id));
    const hair = hairU * U;
    const NB = 6;
    const P = [];
    for (let i = 0; i < NB; i++) P.push(new Path2D());
    const C = centers.map(([x, y]) => m(x, y));
    const n = Math.min(28e3, Math.round(W * H * 0.75));
    for (let i = 0; i < n; i++) {
      const x = rnd() * W;
      const y = rnd() * H;
      if (!inside(x, y)) continue;
      let cx = C[0][0];
      let cy = C[0][1];
      let best = Infinity;
      for (const [qx, qy] of C) {
        const d = (qx - x) ** 2 + (qy - y) ** 2;
        if (d < best) {
          best = d;
          cx = qx;
          cy = qy;
        }
      }
      const a = Math.atan2(y - cy, x - cx) + (rnd() - 0.5) * 1.3;
      const len = hair * (0.4 + rnd() * 1);
      const bend = (rnd() - 0.5) * len * 0.6;
      const ex = x + Math.cos(a) * len;
      const ey = y + Math.sin(a) * len;
      const pp = P[Math.floor(rnd() * NB)];
      pp.moveTo(x, y);
      pp.quadraticCurveTo((x + ex) / 2 - Math.sin(a) * bend, (y + ey) / 2 + Math.cos(a) * bend, ex, ey);
    }
    g.lineCap = "round";
    g.lineWidth = Math.max(0.75, U * 0.0105);
    for (let i = 0; i < NB; i++) {
      g.strokeStyle = hsla(h, s, clamp(l - 14 + i * 5.6, 5, 98), 0.9);
      g.stroke(P[i]);
    }
    g.globalCompositeOperation = "source-atop";
    const sh = g.createLinearGradient(0, 0, 0, H);
    sh.addColorStop(0, "rgba(255,255,255,0.22)");
    sh.addColorStop(0.55, "rgba(255,255,255,0)");
    sh.addColorStop(1, "rgba(40,20,40,0.14)");
    g.fillStyle = sh;
    g.fillRect(0, 0, W, H);
    const part = { c, x0, y0, U };
    parts.set(id, part);
    return part;
  }
  function drawPart(ctx, p, u) {
    ctx.drawImage(p.c, p.x0 * u, p.y0 * u, p.c.width / p.U * u, p.c.height / p.U * u);
  }
  var furOf = (def) => [def.h, def.s, def.l];
  var css = ([h, s, l], a = 1) => hsla(h, s, l, a);
  function fillEll(ctx, x, y, rx, ry, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.2, rx), Math.max(0.2, ry), rot, 0, TAU);
    ctx.fill();
  }
  var EAR_TRI = {
    cat: [
      [-0.78, -0.42],
      [-0.56, -1.12],
      [-0.2, -0.8]
    ],
    fox: [
      [-0.82, -0.36],
      [-0.62, -1.24],
      [-0.17, -0.78]
    ],
    owl: [
      [-0.64, -0.6],
      [-0.8, -1.14],
      [-0.28, -0.86]
    ],
    pig: [
      [-0.7, -0.58],
      [-0.66, -1],
      [-0.3, -0.8]
    ]
  };
  var mirror = (pts) => pts.map(([x, y]) => [-x, y]);
  var shrink = (pts, k, dy = 0.04) => {
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3;
    const cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    return pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k + dy]);
  };
  var centroid = (pts) => [
    (pts[0][0] + pts[1][0] + pts[2][0]) / 3,
    (pts[0][1] + pts[1][1] + pts[2][1]) / 3
  ];
  function triPath(ctx, pts, u) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0] * u, pts[0][1] * u);
    ctx.lineTo(pts[1][0] * u, pts[1][1] * u);
    ctx.lineTo(pts[2][0] * u, pts[2][1] * u);
    ctx.closePath();
  }
  function drawEars(ctx, level, def, u, time, front) {
    const f = def.plush;
    const kind = f.ears;
    if (!kind) return;
    const isFront = kind === "floppy" || kind === "pig";
    if (isFront !== front) return;
    const col = f.earColor ?? furOf(def);
    const inner = f.earInner;
    if (kind === "round" || kind === "koala" || kind === "frog" || kind === "mouse" || kind === "small") {
      const [x, y, r] = kind === "koala" ? [0.74, -0.58, 0.34] : kind === "frog" ? [0.36, -0.8, 0.27] : kind === "mouse" ? [0.62, -0.74, 0.34] : kind === "small" ? [0.56, -0.8, 0.16] : [0.62, -0.72, 0.26];
      const p2 = furPart(level, `ear-${kind}`, col, [-x - r, y - r, x + r, y + r], [[-x, y], [x, y]], (path, m, U) => {
        ell(path, m, U, -x, y, r, r);
        ell(path, m, U, x, y, r, r);
      });
      drawPart(ctx, p2, u);
      if (kind === "koala" && inner) {
        const q = furPart(level, "ear-koala-in", inner, [-x - 0.2, y - 0.2, x + 0.2, y + 0.2], [[-x, y], [x, y]], (path, m, U) => {
          ell(path, m, U, -x - 0.04, y, 0.19, 0.2);
          ell(path, m, U, x + 0.04, y, 0.19, 0.2);
        }, 0.09);
        drawPart(ctx, q, u);
      } else if ((kind === "round" || kind === "mouse" || kind === "small") && inner) {
        ctx.fillStyle = css(inner);
        fillEll(ctx, -x * u, y * u, r * 0.55 * u, r * 0.55 * u);
        fillEll(ctx, x * u, y * u, r * 0.55 * u, r * 0.55 * u);
      }
      return;
    }
    if (kind === "bunny" || kind === "floppy" || kind === "sheep") {
      const spec = kind === "bunny" ? { x: 0.3, y: -1.08, rx: 0.17, ry: 0.48, rot: -0.12 } : kind === "floppy" ? { x: 0.76, y: -0.28, rx: 0.19, ry: 0.44, rot: -0.32 } : { x: 0.84, y: -0.32, rx: 0.26, ry: 0.12, rot: -0.35 };
      const { x, y, rx, ry, rot } = spec;
      const ext = Math.max(rx, ry);
      const p2 = furPart(level, `ear-${kind}`, col, [-x - ext, y - ext, x + ext, y + ext], [[-x, y], [x, y]], (path, m, U) => {
        ell(path, m, U, -x, y, rx, ry, -rot);
        ell(path, m, U, x, y, rx, ry, rot);
      });
      ctx.save();
      if (kind === "bunny") {
        ctx.translate(0, -0.7 * u);
        ctx.rotate(Math.sin(time * 2.1) * 0.035);
        ctx.translate(0, 0.7 * u);
      }
      drawPart(ctx, p2, u);
      if (inner && kind === "bunny") {
        ctx.fillStyle = css(inner);
        fillEll(ctx, -x * u, (y + 0.03) * u, rx * 0.48 * u, ry * 0.7 * u, -rot);
        fillEll(ctx, x * u, (y + 0.03) * u, rx * 0.48 * u, ry * 0.7 * u, rot);
      }
      ctx.restore();
      return;
    }
    const L = EAR_TRI[kind === "lynx" ? "cat" : kind];
    const R = mirror(L);
    const xs = [...L, ...R].map((q) => q[0]);
    const ys = [...L, ...R].map((q) => q[1]);
    const p = furPart(
      level,
      `ear-${kind}`,
      col,
      [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)],
      [centroid(L), centroid(R)],
      (path, m, U) => {
        tri(path, m, U, L);
        tri(path, m, U, R);
      },
      0.06
    );
    drawPart(ctx, p, u);
    if (inner) {
      ctx.fillStyle = css(inner);
      for (const side of [L, R]) {
        triPath(ctx, shrink(side, 0.55), u);
        ctx.fill();
      }
    }
    if (kind === "lynx") {
      ctx.strokeStyle = "rgba(40,25,25,0.9)";
      ctx.lineWidth = Math.max(1, 0.035 * u);
      ctx.lineCap = "round";
      for (const side of [L, R]) {
        const [tx, ty] = side[1];
        ctx.beginPath();
        ctx.moveTo(tx * u, ty * u);
        ctx.lineTo((tx + Math.sign(tx) * 0.03) * u, (ty - 0.2) * u);
        ctx.stroke();
      }
    }
    if (kind === "fox") {
      ctx.fillStyle = "rgba(60,30,25,0.85)";
      for (const side of [L, R]) {
        const tip = side[1];
        const a = side[0];
        const b = side[2];
        const k = 0.34;
        triPath(
          ctx,
          [
            [tip[0] + (a[0] - tip[0]) * k, tip[1] + (a[1] - tip[1]) * k],
            tip,
            [tip[0] + (b[0] - tip[0]) * k, tip[1] + (b[1] - tip[1]) * k]
          ],
          u
        );
        ctx.fill();
      }
    }
  }
  function drawPlushBack(ctx, level, def, u, time) {
    const f = def.plush;
    if (!f) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (f.extra === "dragon") {
      for (const s of [-1, 1]) {
        const flap = Math.sin(time * 4 + s) * 0.06;
        ctx.save();
        ctx.translate(s * 0.55 * u, -0.1 * u);
        ctx.rotate(s * flap);
        ctx.fillStyle = "hsla(280, 62%, 74%, 1)";
        ctx.strokeStyle = "hsla(280, 45%, 52%, 1)";
        ctx.lineWidth = Math.max(1, 0.035 * u);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(s * 0.72 * u, -0.66 * u);
        ctx.quadraticCurveTo(s * 0.62 * u, -0.38 * u, s * 0.74 * u, -0.22 * u);
        ctx.quadraticCurveTo(s * 0.52 * u, -0.12 * u, s * 0.58 * u, 0.06 * u);
        ctx.quadraticCurveTo(s * 0.32 * u, 0.02 * u, s * 0.2 * u, 0.24 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = "#fff1c9";
      ctx.strokeStyle = "#d9b77a";
      ctx.lineWidth = Math.max(0.8, 0.025 * u);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo((s * 0.3 - 0.09) * u, -0.84 * u);
        ctx.quadraticCurveTo(s * 0.36 * u, -1.02 * u, s * 0.42 * u, -1.16 * u);
        ctx.lineTo((s * 0.3 + 0.1) * u, -0.84 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }
    if (f.extra === "gills") {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const a = -0.55 + i * 0.5 + Math.sin(time * 3 + i + s) * 0.08;
          const bx = s * 0.62 * u;
          const by = (-0.42 + i * 0.12) * u;
          const ex = bx + s * Math.cos(a) * 0.44 * u;
          const ey = by + Math.sin(a) * 0.44 * u;
          ctx.strokeStyle = "hsla(332, 82%, 66%, 1)";
          ctx.lineWidth = 0.1 * u;
          ctx.beginPath();
          ctx.moveTo(bx, by);
          ctx.lineTo(ex, ey);
          ctx.stroke();
          ctx.fillStyle = "hsla(332, 90%, 78%, 1)";
          for (let k = 1; k <= 3; k++) {
            const t = k / 3.4;
            fillEll(ctx, bx + (ex - bx) * t, by + (ey - by) * t - 0.05 * u, 0.05 * u, 0.05 * u);
          }
        }
      }
    }
    if (f.extra === "chickTuft") {
      ctx.strokeStyle = css([def.h, def.s, Math.max(30, def.l - 10)]);
      ctx.lineWidth = Math.max(1, 0.07 * u);
      const sway = Math.sin(time * 3) * 0.06 * u;
      for (const [dx, h] of [
        [-0.1, 0.3],
        [0, 0.38],
        [0.1, 0.28]
      ]) {
        ctx.beginPath();
        ctx.moveTo(dx * u, -0.86 * u);
        ctx.quadraticCurveTo(dx * 2.2 * u + sway, (-0.9 - h * 0.6) * u, (dx * 1.6 + 0.12) * u + sway, (-0.86 - h) * u);
        ctx.stroke();
      }
    }
    if (f.extra === "unicornMane") {
      const cols = ["#ff9ec7", "#ffcf8a", "#fff08a", "#9ef0c4", "#9fd4ff", "#c9a6ff"];
      ctx.lineWidth = 0.15 * u;
      cols.forEach((c, i) => {
        const wav = Math.sin(time * 2 + i) * 0.04 * u;
        ctx.strokeStyle = c;
        ctx.beginPath();
        ctx.moveTo((0.12 - i * 0.08) * u, (-0.96 + i * 0.03) * u);
        ctx.quadraticCurveTo((-0.6 - i * 0.04) * u + wav, (-0.8 + i * 0.06) * u, (-0.9 - i * 0.02) * u + wav, (-0.1 + i * 0.12) * u);
        ctx.stroke();
      });
    }
    drawBackExtras(ctx, def, u, time);
    drawEars(ctx, level, def, u, time, false);
    ctx.restore();
  }
  function spikeRing(ctx, u, from, to, n, r0, r1, col, edge) {
    ctx.fillStyle = col;
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(0.6, 0.02 * u);
    for (let i = 0; i < n; i++) {
      const a = from + (to - from) * (i + 0.5) / n;
      const w = (to - from) / n * 0.55;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a - w) * r0 * u, Math.sin(a - w) * r0 * u);
      ctx.lineTo(Math.cos(a) * r1 * u, Math.sin(a) * r1 * u);
      ctx.lineTo(Math.cos(a + w) * r0 * u, Math.sin(a + w) * r0 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  function drawBackExtras(ctx, def, u, time, front = false) {
    const f = def.plush;
    const isFront = f.extra === "leafTop" || f.extra === "straw";
    if (isFront !== front) return;
    const dark = hsla(def.h2, def.s2, Math.max(14, def.l2 - 4));
    const edge = hsla(def.h2, def.s2, Math.max(8, def.l2 - 18));
    switch (f.extra) {
      case "spikes":
        spikeRing(ctx, u, Math.PI * 0.95, Math.PI * 2.05, 14, 0.74, 1.46, dark, edge);
        spikeRing(ctx, u, Math.PI * 1, Math.PI * 2, 12, 0.7, 1.3, hsla(def.h2, def.s2, def.l2 + 12), edge);
        break;
      case "puffer":
        spikeRing(ctx, u, 0, TAU, 18, 0.86, 1.4, hsla(def.h, def.s, Math.max(30, def.l - 22)), edge);
        drawFins(ctx, def, u, time, false);
        break;
      case "fins":
        drawFins(ctx, def, u, time, true);
        break;
      case "antlers":
      case "moose": {
        const gold = def.acc === "halo";
        ctx.strokeStyle = gold ? "#e9b949" : "hsla(28, 40%, 38%, 1)";
        ctx.fillStyle = gold ? "#ffd86b" : "hsla(30, 38%, 62%, 1)";
        ctx.lineCap = "round";
        ctx.lineWidth = 0.075 * u;
        for (const s of [-1, 1]) {
          if (f.extra === "moose") {
            ctx.beginPath();
            ctx.moveTo(s * 0.3 * u, -0.8 * u);
            ctx.quadraticCurveTo(s * 0.55 * u, -0.95 * u, s * 0.62 * u, -1.05 * u);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(s * 0.82 * u, -1.08 * u, 0.3 * u, 0.17 * u, s * -0.35, 0, TAU);
            ctx.fill();
            ctx.lineWidth = 0.035 * u;
            ctx.stroke();
            for (let k = 0; k < 4; k++) {
              const a = -Math.PI / 2 + s * (0.2 + k * 0.3);
              ctx.beginPath();
              ctx.arc(s * 0.82 * u + Math.cos(a) * 0.3 * u, -1.08 * u + Math.sin(a) * 0.17 * u, 0.06 * u, 0, TAU);
              ctx.fill();
            }
            ctx.lineWidth = 0.075 * u;
          } else {
            ctx.beginPath();
            ctx.moveTo(s * 0.28 * u, -0.8 * u);
            ctx.quadraticCurveTo(s * 0.36 * u, -1.1 * u, s * 0.5 * u, -1.32 * u);
            ctx.moveTo(s * 0.34 * u, -1.02 * u);
            ctx.lineTo(s * 0.56 * u, -1.08 * u);
            ctx.moveTo(s * 0.42 * u, -1.2 * u);
            ctx.lineTo(s * 0.3 * u, -1.36 * u);
            ctx.stroke();
          }
        }
        break;
      }
      case "tentacles":
      case "jelly": {
        const jelly = f.extra === "jelly";
        const n = jelly ? 7 : 6;
        ctx.lineCap = "round";
        for (let i = 0; i < n; i++) {
          const x0 = (-0.6 + 1.2 * i / (n - 1)) * u;
          const ph = time * (jelly ? 2.4 : 3) + i * 1.3;
          const len = (jelly ? 0.75 : 0.55) * u;
          ctx.strokeStyle = jelly ? hsla(def.h2, 80, 76, 0.75) : hsla(def.h, def.s, def.l - 4);
          ctx.lineWidth = (jelly ? 0.05 : 0.17) * u;
          ctx.beginPath();
          ctx.moveTo(x0, 0.55 * u);
          ctx.bezierCurveTo(
            x0 + Math.sin(ph) * 0.15 * u,
            0.55 * u + len * 0.4,
            x0 - Math.sin(ph + 1) * 0.15 * u,
            0.55 * u + len * 0.7,
            x0 + Math.sin(ph + 2) * 0.18 * u,
            0.55 * u + len
          );
          ctx.stroke();
          if (!jelly) {
            ctx.fillStyle = hsla(def.h2, def.s2, Math.min(95, def.l2 + 8));
            for (let k = 1; k <= 3; k++) fillEll(ctx, x0 + Math.sin(ph + k * 0.6) * 0.06 * u, 0.55 * u + len * (k / 3.6), 0.035 * u, 0.035 * u);
          }
        }
        if (jelly) {
          const g = ctx.createRadialGradient(0, 0, 0.6 * u, 0, 0, 1.3 * u);
          g.addColorStop(0, hsla(def.h2, 90, 85, 0.35));
          g.addColorStop(1, hsla(def.h2, 90, 85, 0));
          ctx.fillStyle = g;
          fillEll(ctx, 0, 0, 1.3 * u, 1.3 * u);
        }
        break;
      }
      case "claws": {
        const snap = Math.abs(Math.sin(time * 3)) * 0.35;
        ctx.fillStyle = hsla(def.h, def.s, def.l - 6);
        ctx.strokeStyle = hsla(def.h, def.s, Math.max(20, def.l - 26));
        ctx.lineWidth = Math.max(0.8, 0.03 * u);
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(s * 1.16 * u, -0.1 * u);
          ctx.beginPath();
          ctx.arc(0, 0, 0.3 * u, s > 0 ? -Math.PI * 0.75 - snap : -Math.PI * 0.25 + snap, s > 0 ? Math.PI * 0.25 : Math.PI * 1.25, s < 0);
          ctx.lineTo(0, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        break;
      }
      case "spout": {
        ctx.fillStyle = "rgba(140,210,255,0.85)";
        for (let i = 0; i < 7; i++) {
          const k = (time * 1.2 + i / 7) % 1;
          const a = -Math.PI / 2 + (i - 3) * 0.28;
          fillEll(ctx, Math.cos(a) * k * 0.5 * u, -0.95 * u + Math.sin(a) * k * 0.55 * u + k * k * 0.3 * u, 0.06 * u * (1 - k * 0.5), 0.08 * u * (1 - k * 0.5));
        }
        break;
      }
      case "leafTop": {
        ctx.fillStyle = "#5fc24a";
        ctx.strokeStyle = "#3d9a32";
        ctx.lineWidth = Math.max(0.6, 0.02 * u);
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.55;
          ctx.save();
          ctx.translate(0, -0.9 * u);
          ctx.rotate(a + Math.PI / 2);
          ctx.beginPath();
          ctx.ellipse(0, -0.2 * u, 0.11 * u, 0.26 * u, 0, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.strokeStyle = "#4a8f2e";
        ctx.lineWidth = 0.05 * u;
        ctx.beginPath();
        ctx.moveTo(0, -0.94 * u);
        ctx.quadraticCurveTo(0.06 * u, -1.18 * u, 0.15 * u, -1.28 * u);
        ctx.stroke();
        break;
      }
      case "straw": {
        ctx.save();
        ctx.translate(0.2 * u, -0.7 * u);
        ctx.rotate(0.35);
        ctx.fillStyle = "#ff7fb0";
        ctx.fillRect(-0.06 * u, -0.75 * u, 0.12 * u, 0.8 * u);
        ctx.fillStyle = "#ffffff";
        for (let k = 0; k < 5; k++) ctx.fillRect(-0.06 * u, (-0.7 + k * 0.16) * u, 0.12 * u, 0.05 * u);
        ctx.restore();
        break;
      }
      case "cone": {
        ctx.fillStyle = "hsla(34, 72%, 62%, 1)";
        ctx.strokeStyle = "hsla(28, 60%, 42%, 1)";
        ctx.lineWidth = Math.max(0.8, 0.025 * u);
        ctx.beginPath();
        ctx.moveTo(-0.66 * u, 0.4 * u);
        ctx.lineTo(0.66 * u, 0.4 * u);
        ctx.lineTo(0, 1.5 * u);
        ctx.closePath();
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = "hsla(28, 60%, 46%, 0.7)";
        for (let k = -6; k <= 6; k++) {
          ctx.beginPath();
          ctx.moveTo(k * 0.16 * u, 0.4 * u);
          ctx.lineTo(k * 0.16 * u + 0.9 * u, 1.5 * u);
          ctx.moveTo(k * 0.16 * u, 0.4 * u);
          ctx.lineTo(k * 0.16 * u - 0.9 * u, 1.5 * u);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      case "bugWings": {
        const flap = 1 - Math.abs(Math.sin(time * 13)) * 0.22;
        const light = def.l2 >= 55;
        const fill = light ? hsla(def.h2, Math.min(100, def.s2), Math.min(90, def.l2 + 14), 0.55) : "hsla(195, 85%, 92%, 0.62)";
        const line = light ? hsla(def.h2, def.s2, Math.max(28, def.l2 - 22), 0.85) : "hsla(205, 45%, 62%, 0.85)";
        for (const s of [-1, 1]) {
          ctx.save();
          ctx.translate(s * 0.4 * u, -0.3 * u);
          ctx.scale(flap, 1);
          ctx.fillStyle = fill;
          ctx.strokeStyle = line;
          ctx.lineWidth = Math.max(0.8, 0.025 * u);
          ctx.beginPath();
          ctx.ellipse(s * 0.5 * u, -0.34 * u, 0.52 * u, 0.32 * u, s * -0.5, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(s * 0.44 * u, 0.14 * u, 0.38 * u, 0.24 * u, s * 0.35, 0, TAU);
          ctx.fill();
          ctx.stroke();
          ctx.strokeStyle = "rgba(255,255,255,0.6)";
          ctx.lineWidth = Math.max(0.6, 0.015 * u);
          ctx.beginPath();
          ctx.moveTo(0, -0.05 * u);
          ctx.quadraticCurveTo(s * 0.4 * u, -0.3 * u, s * 0.85 * u, -0.48 * u);
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(s * 0.35 * u, 0.1 * u, s * 0.72 * u, 0.2 * u);
          ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,0.5)";
          fillEll(ctx, s * 0.44 * u, -0.46 * u, 0.15 * u, 0.06 * u, s * -0.5);
          ctx.restore();
        }
        break;
      }
      case "horns": {
        ctx.fillStyle = "#fff1c9";
        ctx.strokeStyle = "#c9a66b";
        ctx.lineWidth = Math.max(0.8, 0.025 * u);
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.moveTo((s * 0.32 - 0.1) * u, -0.8 * u);
          ctx.quadraticCurveTo(s * 0.4 * u, -1.04 * u, s * 0.48 * u, -1.2 * u);
          ctx.lineTo((s * 0.32 + 0.1) * u, -0.8 * u);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = "#e9c98a";
          fillEll(ctx, s * 0.48 * u, -1.19 * u, 0.045 * u, 0.045 * u);
          ctx.fillStyle = "#fff1c9";
        }
        break;
      }
      case "snailShell": {
        const cx = 0.66 * u;
        const cy = -0.08 * u;
        const r = 0.68 * u;
        const g = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
        g.addColorStop(0, hsla(def.h2, def.s2, Math.min(92, def.l2 + 18)));
        g.addColorStop(1, hsla(def.h2, def.s2, Math.max(20, def.l2 - 12)));
        ctx.fillStyle = g;
        ctx.strokeStyle = hsla(def.h2, def.s2, Math.max(15, def.l2 - 28));
        ctx.lineWidth = Math.max(1, 0.04 * u);
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.lineWidth = Math.max(1, 0.05 * u);
        ctx.beginPath();
        const turns = 3.1;
        for (let i = 0; i <= 80; i++) {
          const a = i / 80 * turns * TAU;
          const rr = r * 0.92 * (1 - i / 80);
          const x = cx + Math.cos(a) * rr;
          const y = cy + Math.sin(a) * rr;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        fillEll(ctx, cx - r * 0.38, cy - r * 0.42, r * 0.2, r * 0.1, -0.6);
        break;
      }
      case "glow": {
        const pulse = 0.75 + 0.25 * Math.sin(time * 3);
        const g = ctx.createRadialGradient(0, 0, 0.7 * u, 0, 0, 1.45 * u);
        g.addColorStop(0, `rgba(255,250,150,${(0.45 * pulse).toFixed(2)})`);
        g.addColorStop(1, "rgba(255,250,150,0)");
        ctx.fillStyle = g;
        fillEll(ctx, 0, 0, 1.45 * u, 1.45 * u);
        for (const s of [-1, 1]) {
          ctx.strokeStyle = "hsla(80, 40%, 30%, 1)";
          ctx.lineWidth = Math.max(1, 0.035 * u);
          ctx.beginPath();
          ctx.moveTo(s * 0.2 * u, -0.78 * u);
          ctx.quadraticCurveTo(s * 0.3 * u, -1.05 * u, s * 0.42 * u, -1.15 * u);
          ctx.stroke();
          const b = ctx.createRadialGradient(s * 0.42 * u, -1.15 * u, 0, s * 0.42 * u, -1.15 * u, 0.13 * u);
          b.addColorStop(0, "#ffffff");
          b.addColorStop(0.4, `rgba(255,240,90,${pulse.toFixed(2)})`);
          b.addColorStop(1, "rgba(255,240,90,0)");
          ctx.fillStyle = b;
          fillEll(ctx, s * 0.42 * u, -1.15 * u, 0.13 * u, 0.13 * u);
        }
        break;
      }
    }
  }
  function drawFins(ctx, def, u, time, dorsal) {
    const col = hsla(def.h, def.s, Math.max(25, def.l - 12), 0.95);
    const edge = hsla(def.h, def.s, Math.max(12, def.l - 30), 0.9);
    ctx.fillStyle = col;
    ctx.strokeStyle = edge;
    ctx.lineWidth = Math.max(0.8, 0.025 * u);
    const flap = Math.sin(time * 4) * 0.12;
    for (const s of [-1, 1]) {
      ctx.save();
      ctx.translate(s * 0.82 * u, 0.12 * u);
      ctx.rotate(s * flap);
      ctx.beginPath();
      ctx.moveTo(0, -0.12 * u);
      ctx.quadraticCurveTo(s * 0.42 * u, -0.22 * u, s * 0.4 * u, 0.12 * u);
      ctx.quadraticCurveTo(s * 0.25 * u, 0.08 * u, 0, 0.16 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    if (dorsal) {
      ctx.beginPath();
      ctx.moveTo(-0.2 * u, -0.8 * u);
      ctx.quadraticCurveTo(0.05 * u, -1.32 * u, 0.3 * u, -1.28 * u);
      ctx.quadraticCurveTo(0.14 * u, -1 * u, 0.24 * u, -0.78 * u);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }
  function drawPlushBody(ctx, level, def, u, time) {
    const f = def.plush;
    if (!f) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    drawBackExtras(ctx, def, u, time, true);
    ctx.restore();
    if (f.belly) {
      const p = furPart(level, "belly", f.belly, [-0.52, -0.08, 0.52, 0.8], [[0, 0.36]], (path, m, U) => {
        ell(path, m, U, 0, 0.36, 0.52, 0.44);
      });
      drawPart(ctx, p, u);
      if (f.extra === "dragon") {
        ctx.strokeStyle = "rgba(180,140,60,0.4)";
        ctx.lineWidth = Math.max(0.8, 0.025 * u);
        for (const y of [0.18, 0.34, 0.5, 0.66]) {
          const w = Math.sqrt(Math.max(0, 1 - ((y - 0.36) / 0.44) ** 2)) * 0.46;
          ctx.beginPath();
          ctx.moveTo(-w * u, y * u);
          ctx.quadraticCurveTo(0, (y + 0.05) * u, w * u, y * u);
          ctx.stroke();
        }
      }
    }
    if (f.band) {
      const p = furPart(level, "band", f.band, [-0.88, -0.04, 0.88, 0.2], [[0, 0.08]], (path, m, U) => {
        ell(path, m, U, 0, 0.08, 0.86, 0.11);
      }, 0.04);
      drawPart(ctx, p, u);
    }
    if (f.topColor) {
      const p = furPart(level, "frosting", f.topColor, [-0.9, -1, 0.9, 0.04], [[0, -0.5]], (path, m, U) => {
        ell(path, m, U, 0, -0.52, 0.86, 0.48);
        ell(path, m, U, -0.62, -0.16, 0.15, 0.15);
        ell(path, m, U, -0.26, -0.08, 0.13, 0.13);
        ell(path, m, U, 0.16, -0.12, 0.15, 0.15);
        ell(path, m, U, 0.56, -0.12, 0.13, 0.13);
      }, 0.05);
      drawPart(ctx, p, u);
    }
    if (f.spots) {
      const rnd = rng(level * 331 + 7);
      const [sh, ss, sl] = f.spots;
      ctx.save();
      for (let i = 0; i < 13; i++) {
        const a = rnd() * TAU;
        const d = 0.3 + Math.sqrt(rnd()) * 0.58;
        let x = Math.cos(a) * d;
        const y = Math.sin(a) * d;
        if (Math.abs(x) < 0.55 && y > -0.48 && y < 0.62) x += x < 0 ? -0.42 : 0.42;
        if (x * x + y * y > 0.86) continue;
        const rx = 0.06 + rnd() * 0.07;
        ctx.fillStyle = hsla(sh, ss, sl, 0.88);
        fillEll(ctx, x * u, y * u, rx * u, rx * (0.75 + rnd() * 0.4) * u, rnd() * TAU);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        fillEll(ctx, (x - rx * 0.3) * u, (y - rx * 0.3) * u, rx * 0.35 * u, rx * 0.22 * u, -0.6);
      }
      ctx.restore();
    }
    if (f.sprinkles || f.seeds || f.chips) {
      const rnd = rng(level * 977 + 13);
      const COLS = ["#ff5c9d", "#ffd84a", "#5bc0ff", "#7ed957", "#b47bff", "#ffffff"];
      const n = f.chips ? 9 : f.seeds ? 18 : 16;
      for (let i = 0; i < n; i++) {
        const a = rnd() * TAU;
        const d = Math.sqrt(rnd()) * 0.82;
        let x = Math.cos(a) * d;
        let y = Math.sin(a) * d;
        if (f.sprinkles && f.topColor) y = -0.55 + Math.sin(a) * d * 0.45;
        if (Math.abs(x) < 0.5 && y > -0.38 && y < 0.05) x += x < 0 ? -0.35 : 0.35;
        ctx.save();
        ctx.translate(x * u, y * u);
        ctx.rotate(rnd() * TAU);
        if (f.chips) {
          ctx.fillStyle = "#5a3520";
          fillEll(ctx, 0, 0, 0.06 * u, 0.05 * u);
        } else if (f.seeds) {
          ctx.fillStyle = "#ffe27a";
          fillEll(ctx, 0, 0, 0.022 * u, 0.035 * u);
        } else {
          ctx.fillStyle = COLS[i % COLS.length];
          ctx.beginPath();
          ctx.roundRect(-0.05 * u, -0.014 * u, 0.1 * u, 0.028 * u, 0.014 * u);
          ctx.fill();
        }
        ctx.restore();
      }
    }
    if (f.mask === "penguin" && f.maskColor) {
      const p = furPart(level, "mask-penguin", f.maskColor, [-0.58, -0.5, 0.58, 0.92], [[0, 0.2]], (path, m, U) => {
        ell(path, m, U, 0, 0.32, 0.56, 0.6);
        ell(path, m, U, -0.26, -0.18, 0.3, 0.3);
        ell(path, m, U, 0.26, -0.18, 0.3, 0.3);
      });
      drawPart(ctx, p, u);
    }
    drawEars(ctx, level, def, u, time, true);
    if (f.arms) {
      const wave = Math.sin(time * 2.5) * 0.05;
      const p = furPart(level, "arms", f.arms, [-0.98, -0.12, 0.98, 0.56], [[-0.8, 0.22], [0.8, 0.22]], (path, m, U) => {
        ell(path, m, U, -0.8, 0.22, 0.17, 0.3, 0.4);
        ell(path, m, U, 0.8, 0.22, 0.17, 0.3, -0.4);
      });
      ctx.save();
      ctx.rotate(wave);
      drawPart(ctx, p, u);
      ctx.restore();
    }
    if (f.feet) {
      const p = furPart(level, "feet", f.feet, [-0.58, 0.7, 0.58, 1.02], [[-0.34, 0.86], [0.34, 0.86]], (path, m, U) => {
        ell(path, m, U, -0.34, 0.86, 0.22, 0.14);
        ell(path, m, U, 0.34, 0.86, 0.22, 0.14);
      });
      drawPart(ctx, p, u);
      if (f.pads && u > 14) {
        ctx.fillStyle = "hsla(345, 75%, 78%, 0.95)";
        for (const s of [-1, 1]) {
          fillEll(ctx, s * 0.34 * u, 0.9 * u, 0.08 * u, 0.05 * u);
          for (const dx of [-0.08, 0, 0.08]) fillEll(ctx, (s * 0.34 + dx) * u, (0.81 + Math.abs(dx) * 0.3) * u, 0.03 * u, 0.03 * u);
        }
      }
    }
  }
  function drawPlushFaceUnder(ctx, level, def, u) {
    const f = def.plush;
    if (!f) return;
    if (f.mask && f.maskColor && f.mask !== "penguin") {
      const mc = f.maskColor;
      let p;
      if (f.mask === "panda") {
        p = furPart(level, "mask-panda", mc, [-0.54, -0.42, 0.54, 0.12], [[-0.3, -0.14], [0.3, -0.14]], (path, m, U) => {
          ell(path, m, U, -0.3, -0.14, 0.17, 0.24, 0.5);
          ell(path, m, U, 0.3, -0.14, 0.17, 0.24, -0.5);
        }, 0.05);
      } else if (f.mask === "owl") {
        p = furPart(level, "mask-owl", mc, [-0.6, -0.48, 0.6, 0.08], [[-0.31, -0.2], [0.31, -0.2]], (path, m, U) => {
          ell(path, m, U, -0.31, -0.2, 0.28, 0.27);
          ell(path, m, U, 0.31, -0.2, 0.28, 0.27);
        }, 0.05);
      } else if (f.mask === "raccoon") {
        p = furPart(level, "mask-raccoon", mc, [-0.64, -0.4, 0.64, -0.02], [[-0.3, -0.2], [0.3, -0.2]], (path, m, U) => {
          ell(path, m, U, -0.3, -0.2, 0.3, 0.16, 0.18);
          ell(path, m, U, 0.3, -0.2, 0.3, 0.16, -0.18);
          ell(path, m, U, 0, -0.25, 0.18, 0.09);
        }, 0.05);
      } else if (f.mask === "stripe") {
        p = furPart(level, "mask-stripe", mc, [-0.16, -1, 0.16, -0.26], [[0, -0.62]], (path, m, U) => {
          ell(path, m, U, 0, -0.62, 0.13, 0.36);
        }, 0.05);
      } else if (f.mask === "redpanda") {
        p = furPart(level, "mask-redpanda", mc, [-0.54, -0.5, 0.54, 0.22], [[-0.3, 0.02], [0.3, 0.02], [0, 0.06]], (path, m, U) => {
          ell(path, m, U, -0.3, 0.02, 0.22, 0.18);
          ell(path, m, U, 0.3, 0.02, 0.22, 0.18);
          ell(path, m, U, 0, 0.06, 0.18, 0.14);
          ell(path, m, U, -0.28, -0.44, 0.09, 0.06);
          ell(path, m, U, 0.28, -0.44, 0.09, 0.06);
        }, 0.05);
      } else if (f.mask === "fox") {
        p = furPart(level, "mask-fox", mc, [-0.62, -0.22, 0.62, 0.4], [[-0.3, 0.05], [0.3, 0.05], [0, 0.18]], (path, m, U) => {
          ell(path, m, U, -0.3, 0.05, 0.32, 0.25);
          ell(path, m, U, 0.3, 0.05, 0.32, 0.25);
          ell(path, m, U, 0, 0.18, 0.25, 0.2);
        });
      } else {
        p = furPart(level, "mask-face", mc, [-0.5, -0.56, 0.5, 0.38], [[0, -0.08]], (path, m, U) => {
          ell(path, m, U, 0, -0.08, 0.5, 0.46);
        }, 0.05);
      }
      drawPart(ctx, p, u);
    }
    if (f.muzzle) {
      const p = furPart(level, "muzzle", f.muzzle, [-0.3, -0.22, 0.3, 0.18], [[0, -0.02]], (path, m, U) => {
        ell(path, m, U, 0, -0.02, 0.29, 0.19);
      }, 0.05);
      drawPart(ctx, p, u);
    }
  }
  function drawPlushFaceOver(ctx, def, u) {
    const f = def.plush;
    if (!f) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    if (f.whiskers && u > 12) {
      ctx.strokeStyle = "rgba(70,40,50,0.4)";
      ctx.lineWidth = Math.max(0.6, 0.016 * u);
      for (const s of [-1, 1]) {
        for (const dy of [-0.06, 0, 0.06]) {
          ctx.beginPath();
          ctx.moveTo(s * 0.22 * u, (-0.03 + dy * 0.4) * u);
          ctx.lineTo(s * 0.58 * u, (-0.05 + dy * 1.4) * u);
          ctx.stroke();
        }
      }
    }
    if (f.extra === "trunk") {
      const col = hsla(def.h, def.s, Math.max(20, def.l - 2));
      const dark = hsla(def.h, def.s, Math.max(12, def.l - 20));
      const trunk = () => {
        ctx.beginPath();
        ctx.moveTo(0, -0.05 * u);
        ctx.bezierCurveTo(0, 0.1 * u, 0.12 * u, 0.18 * u, 0.25 * u, 0.12 * u);
        ctx.quadraticCurveTo(0.33 * u, 0.08 * u, 0.32 * u, 0.01 * u);
        ctx.stroke();
      };
      ctx.strokeStyle = dark;
      ctx.lineWidth = 0.17 * u;
      trunk();
      ctx.strokeStyle = col;
      ctx.lineWidth = 0.13 * u;
      trunk();
      ctx.strokeStyle = dark;
      ctx.lineWidth = Math.max(0.6, 0.014 * u);
      for (const [x, y] of [
        [0, 0.04],
        [0.05, 0.12],
        [0.14, 0.15]
      ]) {
        ctx.beginPath();
        ctx.moveTo((x - 0.05) * u, (y - 0.02) * u);
        ctx.lineTo((x + 0.05) * u, (y + 0.02) * u);
        ctx.stroke();
      }
      ctx.fillStyle = dark;
      fillEll(ctx, 0.32 * u, 0, 0.035 * u, 0.025 * u);
    }
    if (f.teeth === "buck") {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(120,90,80,0.6)";
      ctx.lineWidth = Math.max(0.6, 0.012 * u);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.roundRect(s > 0 ? 4e-3 * u : -0.064 * u, 0 * u, 0.06 * u, 0.09 * u, 0.015 * u);
        ctx.fill();
        ctx.stroke();
      }
    } else if (f.teeth === "tusks") {
      ctx.fillStyle = "#fffaf0";
      ctx.strokeStyle = "rgba(140,120,90,0.6)";
      ctx.lineWidth = Math.max(0.6, 0.014 * u);
      for (const s of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(s * 0.07 * u, 0.06 * u);
        ctx.quadraticCurveTo(s * 0.16 * u, 0.26 * u, s * 0.12 * u, 0.46 * u);
        ctx.quadraticCurveTo(s * 0.08 * u, 0.26 * u, s * 0.14 * u, 0.08 * u);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else if (f.teeth === "shark") {
      ctx.fillStyle = "#ffffff";
      for (let i = -2; i <= 1; i++) {
        const x = i * 0.04 * u;
        ctx.beginPath();
        ctx.moveTo(x, -0.035 * u);
        ctx.lineTo(x + 0.04 * u, -0.035 * u);
        ctx.lineTo(x + 0.02 * u, 0.01 * u);
        ctx.closePath();
        ctx.fill();
      }
    }
    switch (f.nose) {
      case "pink":
        ctx.fillStyle = "#ff8fb0";
        ctx.beginPath();
        ctx.moveTo(-0.06 * u, -0.1 * u);
        ctx.quadraticCurveTo(0, -0.13 * u, 0.06 * u, -0.1 * u);
        ctx.quadraticCurveTo(0.03 * u, -0.04 * u, 0, -0.035 * u);
        ctx.quadraticCurveTo(-0.03 * u, -0.04 * u, -0.06 * u, -0.1 * u);
        ctx.fill();
        break;
      case "black":
        ctx.fillStyle = "#2a1a22";
        fillEll(ctx, 0, -0.075 * u, 0.075 * u, 0.055 * u);
        ctx.fillStyle = "rgba(255,255,255,0.7)";
        fillEll(ctx, -0.025 * u, -0.095 * u, 0.025 * u, 0.014 * u);
        break;
      case "koala":
        ctx.fillStyle = "#3a2f38";
        fillEll(ctx, 0, -0.03 * u, 0.11 * u, 0.15 * u);
        ctx.fillStyle = "rgba(255,255,255,0.55)";
        fillEll(ctx, -0.035 * u, -0.1 * u, 0.03 * u, 0.04 * u);
        break;
      case "pig":
        ctx.fillStyle = "hsla(345, 75%, 74%, 1)";
        ctx.strokeStyle = "hsla(345, 60%, 62%, 1)";
        ctx.lineWidth = Math.max(0.8, 0.02 * u);
        ctx.beginPath();
        ctx.ellipse(0, 0.02 * u, 0.19 * u, 0.13 * u, 0, 0, TAU);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "hsla(345, 55%, 45%, 1)";
        fillEll(ctx, -0.06 * u, 0.02 * u, 0.028 * u, 0.045 * u);
        fillEll(ctx, 0.06 * u, 0.02 * u, 0.028 * u, 0.045 * u);
        break;
      case "beak":
        ctx.fillStyle = "#ffa12e";
        ctx.strokeStyle = "#e07a10";
        ctx.lineWidth = Math.max(0.8, 0.02 * u);
        ctx.beginPath();
        ctx.moveTo(-0.09 * u, -0.09 * u);
        ctx.quadraticCurveTo(0, -0.14 * u, 0.09 * u, -0.09 * u);
        ctx.quadraticCurveTo(0.03 * u, 0.02 * u, 0, 0.05 * u);
        ctx.quadraticCurveTo(-0.03 * u, 0.02 * u, -0.09 * u, -0.09 * u);
        ctx.fill();
        ctx.stroke();
        break;
      case "dots":
        ctx.fillStyle = "rgba(40,30,40,0.6)";
        fillEll(ctx, -0.05 * u, -0.07 * u, 0.022 * u, 0.018 * u);
        fillEll(ctx, 0.05 * u, -0.07 * u, 0.022 * u, 0.018 * u);
        break;
    }
    ctx.restore();
  }

  // src/game/sprites.ts
  var FONT = '"Fredoka", "Baloo 2", ui-rounded, "Arial Rounded MT Bold", "Trebuchet MS", system-ui, sans-serif';
  var TAU2 = Math.PI * 2;
  var S = 2.2;
  var INK = "#24121c";
  var sprites = [];
  var labels = [];
  var version = 0;
  var listeners = /* @__PURE__ */ new Set();
  function rng2(seed) {
    let a = seed >>> 0;
    return () => {
      a = a + 1831565813 >>> 0;
      let t = a;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  var clamp2 = (v, lo, hi) => v < lo ? lo : v > hi ? hi : v;
  function canvasOf(size) {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    return c;
  }
  var lerpHue = (a, b, k) => {
    const d = (b - a + 540) % 360 - 180;
    return (a + d * k + 360) % 360;
  };
  function paletteOf(def) {
    if (def.pattern === "rainbow") {
      const out2 = [];
      for (let i = 0; i < 8; i++) out2.push([(def.h + i * 45) % 360, def.s, def.l]);
      return out2;
    }
    const out = [];
    for (let i = 0; i < 4; i++) {
      const k = i / 3;
      out.push([lerpHue(def.h, def.h2, k), def.s + (def.s2 - def.s) * k, def.l + (def.l2 - def.l) * k]);
    }
    return out;
  }
  var hq = 1;
  function buildPosterSprite(level, px) {
    const def = LEVELS[level];
    const scale = px / (def.radius * 2);
    hq = Math.max(1, scale / 2.2);
    try {
      return runSync(buildSprite(level, scale));
    } finally {
      hq = 1;
    }
  }
  function* buildSprite(level, S2) {
    const def = LEVELS[level];
    const R = def.radius * S2;
    const hairLen = clamp2(R * 0.21, 5, 36 * hq);
    const size = Math.ceil((R + hairLen * 1.75) * 2 + 6);
    const half = size / 2;
    const rnd = rng2(9001 + level * 7919);
    const width = clamp2(R * 88e-4, 0.8, 1.6 * Math.sqrt(hq));
    const pal = paletteOf(def);
    const HS = pal.length;
    const fur = canvasOf(size);
    const g = fur.getContext("2d");
    g.translate(half, half);
    g.lineCap = "round";
    const [ch, cs, cl] = pal[def.pattern === "tips" ? 0 : Math.floor(HS / 2)];
    const core = g.createRadialGradient(0, 0, 0, 0, 0, R);
    core.addColorStop(0, hsla(ch, cs, Math.min(94, cl + 4)));
    core.addColorStop(0.7, hsla(ch, cs, cl));
    core.addColorStop(1, hsla(ch, Math.round(cs * 0.92), Math.max(16, cl - 16)));
    g.fillStyle = core;
    g.beginPath();
    g.arc(0, 0, R * 0.96, 0, TAU2);
    g.fill();
    const patches = [];
    for (let i = 0; i < 6; i++) {
      const a = rnd() * TAU2;
      const d = Math.sqrt(rnd()) * R * 0.8;
      patches.push([Math.cos(a) * d, Math.sin(a) * d, R * (0.2 + rnd() * 0.2)]);
    }
    const colourOf = (x, y, rr) => {
      const a = Math.atan2(y, x);
      let m;
      switch (def.pattern) {
        case "tips":
          m = (rr - 0.4) / 0.5 + (rnd() - 0.5) * 0.4;
          break;
        case "patch": {
          m = (rnd() - 0.5) * 0.4;
          for (const [px, py, pr] of patches) {
            const dx = x - px;
            const dy = y - py;
            if (dx * dx + dy * dy < pr * pr * (0.75 + rnd() * 0.5)) {
              m += 1;
              break;
            }
          }
          break;
        }
        case "half":
          m = 0.5 + (x * 0.55 + y * 0.83) / R * 1.4 + (rnd() - 0.5) * 0.3;
          break;
        case "bands":
          m = (Math.sin(y / R * Math.PI * 2.3 + 0.6) > 0.3 ? 1 : 0) + (rnd() - 0.5) * 0.3;
          break;
        case "stripes":
          m = (Math.sin(x / R * Math.PI * 2.4) > 0.45 ? 1 : 0) + (rnd() - 0.5) * 0.3;
          break;
        case "swirl":
          m = 0.5 + 0.5 * Math.sin(a * 3 + rr * 6) + (rnd() - 0.5) * 0.25;
          break;
        default: {
          const k = ((a / TAU2 + rr * 0.35 + (rnd() - 0.5) * 0.05) % 1 + 1) % 1;
          return Math.min(HS - 1, Math.floor(k * HS));
        }
      }
      return clamp2(Math.round(m * (HS - 1)), 0, HS - 1);
    };
    const NB = 8;
    const OFF_MIN = -28;
    const OFF_MAX = 16;
    const offOf = (i) => OFF_MIN + (OFF_MAX - OFF_MIN) * i / (NB - 1);
    const bucketOf = (o) => clamp2(Math.round((o - OFF_MIN) / (OFF_MAX - OFF_MIN) * (NB - 1)), 0, NB - 1);
    const colour = (c, b, a) => {
      const [hh, ss, ll] = pal[c];
      return hsla(Math.round(hh), Math.round(ss), clamp2(Math.round(ll + offOf(b)), 8, 97), a);
    };
    const grid = () => {
      const out = [];
      for (let c = 0; c < HS; c++) {
        const row = [];
        for (let b = 0; b < NB; b++) row.push(new Path2D());
        out.push(row);
      }
      return out;
    };
    const aura = grid();
    const auraCount = Math.round(TAU2 * R / width * 0.9);
    for (let i = 0; i < auraCount; i++) {
      if ((i & 2047) === 2047) yield;
      const a = rnd() * TAU2;
      const rho = R * (0.86 + rnd() * 0.12);
      const x = Math.cos(a) * rho;
      const y = Math.sin(a) * rho;
      const dir = a + (rnd() - 0.5) * 0.9;
      const len = hairLen * (1.05 + rnd() * 0.65);
      const bend = (rnd() - 0.5) * len * 0.7;
      const ex = x + Math.cos(dir) * len;
      const ey = y + Math.sin(dir) * len;
      const pth = aura[colourOf(x, y, rho / R)][bucketOf(-4 + (rnd() - 0.5) * 20)];
      pth.moveTo(x, y);
      pth.quadraticCurveTo((x + ex) / 2 - Math.sin(dir) * bend, (y + ey) / 2 + Math.cos(dir) * bend, ex, ey);
    }
    g.lineWidth = width * 0.75;
    for (let c = 0; c < HS; c++)
      for (let b = 0; b < NB; b++) {
        g.strokeStyle = colour(c, b, 0.2);
        g.stroke(aura[c][b]);
      }
    const haloOuter = grid();
    const haloInner = grid();
    const haloCount = Math.round(TAU2 * R / width * 3.4);
    for (let i = 0; i < haloCount; i++) {
      if ((i & 2047) === 2047) yield;
      const a = rnd() * TAU2;
      const rho = R * (0.82 + rnd() * 0.17);
      const x = Math.cos(a) * rho;
      const y = Math.sin(a) * rho;
      const dir = a + (rnd() - 0.5) * 0.75;
      const len = hairLen * (0.6 + rnd() * 0.95);
      const bend = (rnd() - 0.5) * len * 0.6;
      const ex = x + Math.cos(dir) * len;
      const ey = y + Math.sin(dir) * len;
      const cx = (x + ex) / 2 - Math.sin(dir) * bend;
      const cy = (y + ey) / 2 + Math.cos(dir) * bend;
      const c = colourOf(x, y, rho / R);
      const b = bucketOf(-8 + (rnd() - 0.5) * 24);
      haloOuter[c][b].moveTo(x, y);
      haloOuter[c][b].quadraticCurveTo(cx, cy, ex, ey);
      const k = 0.58;
      haloInner[c][b].moveTo(x, y);
      haloInner[c][b].quadraticCurveTo(x + (cx - x) * k, y + (cy - y) * k, x + (ex - x) * k, y + (ey - y) * k);
    }
    g.lineWidth = width * 0.85;
    for (let c = 0; c < HS; c++)
      for (let b = 0; b < NB; b++) {
        g.strokeStyle = colour(c, b, 0.4);
        g.stroke(haloOuter[c][b]);
      }
    g.lineWidth = width;
    for (let c = 0; c < HS; c++)
      for (let b = 0; b < NB; b++) {
        g.strokeStyle = colour(c, b, 0.95);
        g.stroke(haloInner[c][b]);
      }
    const BANDS = 5;
    const body = [];
    for (let i = 0; i < BANDS; i++) body.push(grid());
    const bodyCount = Math.round(clamp2(R * R * 0.7, 2200, 9e4 * Math.min(hq, 3)));
    for (let i = 0; i < bodyCount; i++) {
      if ((i & 2047) === 2047) yield;
      const rr = Math.sqrt(rnd()) * 0.995;
      const rho = rr * R;
      const z = Math.sqrt(1 - rr * rr);
      const a = rnd() * TAU2;
      const x = Math.cos(a) * rho;
      const y = Math.sin(a) * rho;
      const dir = a + (rnd() - 0.5) * (0.55 + 2.4 * z);
      const len = hairLen * (0.2 + 0.8 * rr) * (0.6 + rnd() * 0.8);
      const bend = (rnd() - 0.5) * len * 0.6;
      const ex = x + Math.cos(dir) * len;
      const ey = y + Math.sin(dir) * len;
      const cx = (x + ex) / 2 - Math.sin(dir) * bend;
      const cy = (y + ey) / 2 + Math.cos(dir) * bend;
      let o = 9 * (z - 0.55) + (rnd() - 0.5) * 24;
      if (rnd() < 0.12) o += 12;
      const band = Math.min(BANDS - 1, Math.floor((1 - rr) * BANDS * 1.25));
      const pth = body[band][colourOf(x, y, rr)][bucketOf(o)];
      pth.moveTo(x, y);
      pth.quadraticCurveTo(cx, cy, ex, ey);
    }
    const tuftCount = Math.round(clamp2(R * R * 0.035, 60, 4600 * Math.min(hq, 3)));
    for (let i = 0; i < tuftCount; i++) {
      if ((i & 255) === 255) yield;
      const rr = Math.sqrt(rnd()) * 0.97;
      const z = Math.sqrt(1 - rr * rr);
      const a = rnd() * TAU2;
      const tx = Math.cos(a) * rr * R;
      const ty = Math.sin(a) * rr * R;
      const dir = a + (rnd() - 0.5) * (0.5 + 2 * z);
      const curl = (rnd() - 0.5) * 0.9;
      const base = hairLen * (0.3 + 0.7 * rr) * (0.7 + rnd() * 0.5);
      const c = colourOf(tx, ty, rr);
      const band = Math.min(BANDS - 1, Math.floor((1 - rr) * BANDS * 1.25));
      const strands = 6 + Math.floor(rnd() * 5);
      for (let k = 0; k < strands; k++) {
        const x = tx + (rnd() - 0.5) * width * 7;
        const y = ty + (rnd() - 0.5) * width * 7;
        const len = base * (0.6 + rnd() * 0.5);
        const d = dir + (rnd() - 0.5) * 0.25;
        const ex = x + Math.cos(d) * len;
        const ey = y + Math.sin(d) * len;
        const bend = curl * len * 0.5;
        const pth = body[band][c][bucketOf(9 * (z - 0.55) + 4 + (rnd() - 0.5) * 16)];
        pth.moveTo(x, y);
        pth.quadraticCurveTo((x + ex) / 2 - Math.sin(d) * bend, (y + ey) / 2 + Math.cos(d) * bend, ex, ey);
      }
    }
    g.lineWidth = width;
    for (let band = 0; band < BANDS; band++)
      for (let c = 0; c < HS; c++) {
        for (let b = 0; b < NB; b++) {
          g.strokeStyle = colour(c, b, 0.92);
          g.stroke(body[band][c][b]);
        }
        yield;
      }
    const glossy = new Path2D();
    const glossCount = Math.round(bodyCount * 0.06);
    for (let i = 0; i < glossCount; i++) {
      const rr = Math.sqrt(rnd()) * 0.97;
      const a = rnd() * TAU2;
      const x = Math.cos(a) * rr * R;
      const y = Math.sin(a) * rr * R;
      const dir = a + (rnd() - 0.5) * 1.6;
      const len = hairLen * (0.3 + 0.7 * rr) * (0.5 + rnd() * 0.7);
      glossy.moveTo(x, y);
      glossy.lineTo(x + Math.cos(dir) * len, y + Math.sin(dir) * len);
    }
    g.strokeStyle = "rgba(255,255,255,0.34)";
    g.lineWidth = width * 0.7;
    g.stroke(glossy);
    const { h, s, l } = def;
    const shade = canvasOf(size);
    const sg = shade.getContext("2d");
    sg.translate(half, half);
    let gr = sg.createRadialGradient(-R * 0.3, -R * 0.36, 0, -R * 0.3, -R * 0.36, R * 1.42);
    gr.addColorStop(0, "#ffffff");
    gr.addColorStop(0.48, "#ffffff");
    gr.addColorStop(0.8, hsla(h, Math.round(s * 0.5), Math.max(40, l - 10)));
    gr.addColorStop(1, hsla(h, Math.round(s * 0.55), Math.max(24, l - 30)));
    sg.fillStyle = gr;
    sg.beginPath();
    sg.arc(0, 0, R * 1.08, 0, TAU2);
    sg.fill();
    sg.globalCompositeOperation = "destination-in";
    gr = sg.createRadialGradient(0, 0, R * 0.9, 0, 0, R * 1.06);
    gr.addColorStop(0, "rgba(0,0,0,1)");
    gr.addColorStop(1, "rgba(0,0,0,0)");
    sg.fillStyle = gr;
    sg.fillRect(-half, -half, size, size);
    const sheen = canvasOf(size);
    const hg = sheen.getContext("2d");
    hg.translate(half, half);
    gr = hg.createRadialGradient(-R * 0.34, -R * 0.42, 0, -R * 0.34, -R * 0.42, R * 0.82);
    gr.addColorStop(0, "rgba(255,255,255,0.55)");
    gr.addColorStop(0.5, "rgba(255,255,255,0.18)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    hg.fillStyle = gr;
    hg.fillRect(-half, -half, size, size);
    gr = hg.createRadialGradient(R * 0.55, R * 0.62, R * 0.1, R * 0.5, R * 0.55, R * 0.62);
    gr.addColorStop(0, "rgba(255,236,190,0.16)");
    gr.addColorStop(1, "rgba(255,236,190,0)");
    hg.fillStyle = gr;
    hg.fillRect(-half, -half, size, size);
    return { fur, shade, sheen, size: size / S2 };
  }
  var iconSprites = [];
  var ICON_R = 64;
  function runSync(gen) {
    let r = gen.next();
    while (!r.done) r = gen.next();
    return r.value;
  }
  var posterPx = 0;
  function setPosterQuality(px) {
    posterPx = px;
    sprites.length = 0;
    setPlushPartBoost(px ? Math.max(1, px / 220) : 1);
  }
  function getSprite(level, icon = false) {
    const cache = icon ? iconSprites : sprites;
    let sp = cache[level];
    if (!sp && !icon && posterPx) {
      sp = buildPosterSprite(level, posterPx);
      cache[level] = sp;
    }
    if (!sp) {
      sp = runSync(buildSprite(level, icon ? ICON_R / LEVELS[level].radius : S));
      cache[level] = sp;
    }
    return sp;
  }
  var epoch = 0;
  function resetSprites() {
    epoch++;
    sprites.length = 0;
    iconSprites.length = 0;
    labels.length = 0;
    clearPlushParts();
    version++;
    listeners.forEach((l) => l());
  }
  var LABEL_SIZE = [0, 0.66, 0.6, 0.5, 0.41, 0.34];
  function makeLabel(level) {
    const def = LEVELS[level];
    const text = String(def.value);
    const fs = def.radius * (LABEL_SIZE[text.length] ?? 0.32) * S;
    const font = `700 ${fs}px ${FONT}`;
    const c = document.createElement("canvas");
    const g = c.getContext("2d");
    g.font = font;
    const tw = g.measureText(text).width;
    const pad = fs * 0.32;
    c.width = Math.ceil(tw + pad * 2);
    c.height = Math.ceil(fs * 1.3 + pad * 1.4);
    g.font = font;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.lineJoin = "round";
    const cx = c.width / 2;
    const cy = c.height / 2;
    const dark = hsla(def.h, Math.round(def.s * 0.6), Math.min(40, Math.max(12, def.l - 48)), 0.72);
    g.shadowColor = dark;
    g.shadowBlur = fs * 0.12;
    g.shadowOffsetY = fs * 0.06;
    g.lineWidth = fs * 0.1;
    g.strokeStyle = dark;
    g.strokeText(text, cx, cy);
    g.shadowColor = "transparent";
    g.fillStyle = "#ffffff";
    g.fillText(text, cx, cy);
    return { c, w: c.width / S, h: c.height / S };
  }
  function getLabel(level) {
    let lb = labels[level];
    if (!lb) {
      lb = makeLabel(level);
      labels[level] = lb;
    }
    return lb;
  }
  function dot(ctx, x, y, rx, ry, rot = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.2, rx), Math.max(0.2, ry), rot, 0, TAU2);
    ctx.fill();
  }
  function drawFace(ctx, u, mood, eyeOpen, time, f) {
    ctx.save();
    const ek = f?.eyeK ?? 1;
    const ex = (f?.eyeX ?? 0.3) * u;
    const ey = (f?.eyeY ?? -0.2) * u;
    const erx = Math.max(1.4, 0.118 * u * ek);
    const ery = Math.max(1.8, 0.152 * u * ek);
    const my = f?.mouthY !== void 0 ? f.mouthY * u : ey + 0.17 * u;
    const by = ey > -0.5 * u ? ey + 0.16 * u : -0.12 * u;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = Math.max(1, 0.05 * u);
    ctx.strokeStyle = INK;
    const blush = mood === "joy" || mood === "squeeze" || mood === "love" ? 0.66 : 0.45;
    for (let side = -1; side <= 1; side += 2) {
      ctx.fillStyle = `rgba(255, 110, 150, ${(blush * 0.45).toFixed(2)})`;
      dot(ctx, side * 0.5 * u, by, 0.15 * u, 0.095 * u);
      ctx.fillStyle = `rgba(255, 96, 140, ${blush.toFixed(2)})`;
      dot(ctx, side * 0.5 * u, by, 0.1 * u, 0.06 * u);
    }
    for (let side = -1; side <= 1; side += 2) {
      const cx = side * ex;
      let style = "open";
      if (mood === "love") {
        ctx.fillStyle = "#ff3d7f";
        drawHeart(ctx, cx, ey + ery * 0.15, erx * 1.25);
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        dot(ctx, cx - erx * 0.42, ey - ery * 0.2, erx * 0.24, erx * 0.2);
        continue;
      }
      if (mood === "joy") style = "happy";
      else if (mood === "sleepy") style = "sleep";
      else if (mood === "squeeze") style = "squeeze";
      else if (mood === "surprised") style = "big";
      else if (mood === "wink" && side === 1) style = "happy";
      if (style === "open" || style === "big") {
        const k = style === "big" ? 1.2 : 1;
        const open = style === "big" ? 1 : Math.max(0.1, eyeOpen);
        const rx = erx * k;
        const ry = ery * k * open;
        if (f?.eyeRing) {
          ctx.fillStyle = "#ffffff";
          dot(ctx, cx, ey, erx * k * 1.32, ery * k * 1.22);
        }
        ctx.fillStyle = INK;
        dot(ctx, cx, ey, rx, ry);
        if (open > 0.5 && u > 7) {
          ctx.fillStyle = "#ffffff";
          dot(ctx, cx - rx * 0.24, ey - ry * 0.34, rx * 0.44, ry * 0.4);
          dot(ctx, cx + rx * 0.34, ey + ry * 0.38, rx * 0.18, ry * 0.16);
        }
      } else if (style === "happy") {
        ctx.beginPath();
        ctx.arc(cx, ey + ery * 0.5, erx * 1.2, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
      } else if (style === "sleep") {
        ctx.beginPath();
        ctx.arc(cx, ey - ery * 0.3, erx * 1.15, Math.PI * 0.18, Math.PI * 0.82);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(cx + side * erx * 1.1, ey - ery * 0.75);
        ctx.lineTo(cx - side * erx * 0.8, ey);
        ctx.lineTo(cx + side * erx * 1.1, ey + ery * 0.75);
        ctx.stroke();
      }
    }
    if (mood === "worried") {
      for (let side = -1; side <= 1; side += 2) {
        ctx.beginPath();
        ctx.moveTo(side * (ex + erx * 1.3), ey - ery * 1.5);
        ctx.lineTo(side * (ex - erx * 0.9), ey - ery * 2.2);
        ctx.stroke();
      }
      const sx = 0.64 * u;
      const sy = -0.46 * u;
      ctx.fillStyle = "#86d6ff";
      ctx.beginPath();
      ctx.moveTo(sx, sy - 0.13 * u);
      ctx.bezierCurveTo(sx + 0.11 * u, sy, sx + 0.08 * u, sy + 0.1 * u, sx, sy + 0.1 * u);
      ctx.bezierCurveTo(sx - 0.08 * u, sy + 0.1 * u, sx - 0.11 * u, sy, sx, sy - 0.13 * u);
      ctx.fill();
    }
    const mw = 0.085 * u;
    if (mood === "surprised") {
      ctx.fillStyle = INK;
      dot(ctx, 0, my + 0.02 * u, 0.055 * u, 0.072 * u);
    } else if (mood === "sleepy") {
      ctx.beginPath();
      ctx.arc(0, my - 0.02 * u, 0.05 * u, Math.PI * 0.2, Math.PI * 0.8);
      ctx.stroke();
    } else if (mood === "worried" || mood === "squeeze") {
      const w = mw * (mood === "squeeze" ? 0.8 : 1);
      ctx.beginPath();
      ctx.moveTo(-w, my);
      ctx.quadraticCurveTo(-w / 2, my - 0.05 * u, 0, my);
      ctx.quadraticCurveTo(w / 2, my + 0.05 * u, w, my);
      ctx.stroke();
    } else {
      const big = mood === "joy" || mood === "wink" || mood === "love" ? 1.3 : 1;
      const w = mw * big * (f?.wideMouth ? 1.9 : 1);
      const d = 0.1 * u * big;
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.moveTo(-w, my);
      ctx.quadraticCurveTo(0, my + d * 1.6, w, my);
      ctx.quadraticCurveTo(0, my + d * 0.25, -w, my);
      ctx.fill();
      if (u > 10) {
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "#ff7d9c";
        dot(ctx, 0, my + d * 0.95, w * 0.62, d * 0.42);
        ctx.restore();
      }
    }
    if (mood === "sleepy" && u > 11) {
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let i = 0; i < 2; i++) {
        const p = (time * 0.42 + i * 0.5) % 1;
        const fs = Math.max(7, (0.2 + p * 0.16) * u);
        ctx.font = `700 ${fs.toFixed(1)}px ${FONT}`;
        ctx.fillStyle = `rgba(36,18,28,${(0.65 * (1 - p)).toFixed(2)})`;
        ctx.fillText("z", (0.56 + p * 0.3) * u, (-0.62 - p * 0.5) * u);
      }
    }
    ctx.restore();
  }
  function drawHeart(ctx, x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.62);
    ctx.bezierCurveTo(x - s * 1.15, y - s * 0.1, x - s * 0.55, y - s * 0.95, x, y - s * 0.32);
    ctx.bezierCurveTo(x + s * 0.55, y - s * 0.95, x + s * 1.15, y - s * 0.1, x, y + s * 0.62);
    ctx.fill();
  }
  function star5(ctx, x, y, r, rot = 0) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rr = i % 2 ? r * 0.45 : r;
      const a = rot - Math.PI / 2 + i * Math.PI / 5;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  function onHead(ctx, u, ang, dist = 0.86) {
    ctx.translate(Math.sin(ang) * u * dist, -Math.cos(ang) * u * dist);
    ctx.rotate(ang);
  }
  function crown(ctx, u, w, hgt, gems) {
    const y0 = -0.74 * u;
    ctx.fillStyle = "#ffd23f";
    ctx.strokeStyle = "#d18a00";
    ctx.lineWidth = Math.max(0.8, 0.03 * u);
    ctx.beginPath();
    ctx.moveTo(-w, y0);
    ctx.lineTo(-w, y0 - hgt * 0.55);
    ctx.lineTo(-w * 0.5, y0 - hgt * 0.25);
    ctx.lineTo(0, y0 - hgt);
    ctx.lineTo(w * 0.5, y0 - hgt * 0.25);
    ctx.lineTo(w, y0 - hgt * 0.55);
    ctx.lineTo(w, y0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#fff2a6";
    for (const [px, py] of [
      [-w, y0 - hgt * 0.55],
      [0, y0 - hgt],
      [w, y0 - hgt * 0.55]
    ]) {
      ctx.beginPath();
      ctx.arc(px, py, 0.05 * u, 0, TAU2);
      ctx.fill();
    }
    gems.forEach((c, i) => {
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.arc(-w * 0.55 + i * w * 1.1 / Math.max(1, gems.length - 1), y0 - hgt * 0.16, 0.055 * u, 0, TAU2);
      ctx.fill();
    });
  }
  function drawAccessory(ctx, def, u, layer, time) {
    const a = def.acc;
    const back = a === "catEars" || a === "bunnyEars" || a === "bearEars" || a === "antenna";
    if (back !== (layer === "back")) return;
    const furCol = hsla(def.h, def.s, def.l);
    const furDark = hsla(def.h, Math.round(def.s * 0.8), Math.max(20, def.l - 16));
    const pink = "#ff9fbd";
    const lw = Math.max(0.8, 0.035 * u);
    ctx.save();
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    switch (a) {
      case "sprout": {
        const sway = Math.sin(time * 2.4) * 0.12;
        ctx.translate(0, -0.84 * u);
        ctx.rotate(sway);
        ctx.strokeStyle = "#4caf50";
        ctx.lineWidth = Math.max(1, 0.05 * u);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(0.04 * u, -0.16 * u, 0, -0.3 * u);
        ctx.stroke();
        ctx.fillStyle = "#7ed957";
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.ellipse(s * 0.13 * u, -0.32 * u, 0.15 * u, 0.075 * u, s * -0.5, 0, TAU2);
          ctx.fill();
        }
        break;
      }
      case "bow":
      case "heart":
      case "star":
      case "cherry":
      case "flower": {
        onHead(ctx, u, a === "flower" ? -0.6 : 0.6, 0.8);
        if (a === "bow") {
          ctx.fillStyle = "#ff5c9d";
          ctx.strokeStyle = "#d63a7a";
          ctx.lineWidth = lw;
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.ellipse(s * 0.16 * u, 0, 0.17 * u, 0.11 * u, s * 0.35, 0, TAU2);
            ctx.fill();
            ctx.stroke();
          }
          ctx.fillStyle = "#ff8cbc";
          ctx.beginPath();
          ctx.arc(0, 0, 0.065 * u, 0, TAU2);
          ctx.fill();
          ctx.stroke();
        } else if (a === "heart") {
          ctx.fillStyle = "#ff3d6e";
          drawHeart(ctx, 0, 0, 0.17 * u);
          ctx.fillStyle = "rgba(255,255,255,0.7)";
          dot(ctx, -0.06 * u, -0.05 * u, 0.035 * u, 0.025 * u);
        } else if (a === "star") {
          ctx.fillStyle = "#ffd84a";
          ctx.strokeStyle = "#f29a00";
          ctx.lineWidth = lw;
          star5(ctx, 0, 0, 0.17 * u, Math.sin(time * 2) * 0.15);
          ctx.fill();
          ctx.stroke();
        } else if (a === "cherry") {
          ctx.strokeStyle = "#3f8f3a";
          ctx.lineWidth = Math.max(0.8, 0.03 * u);
          ctx.beginPath();
          ctx.moveTo(-0.1 * u, 0.05 * u);
          ctx.quadraticCurveTo(0, -0.18 * u, 0.04 * u, -0.22 * u);
          ctx.moveTo(0.1 * u, 0.06 * u);
          ctx.quadraticCurveTo(0.06 * u, -0.12 * u, 0.04 * u, -0.22 * u);
          ctx.stroke();
          ctx.fillStyle = "#6fcf4e";
          ctx.beginPath();
          ctx.ellipse(0.12 * u, -0.22 * u, 0.09 * u, 0.04 * u, -0.4, 0, TAU2);
          ctx.fill();
          ctx.fillStyle = "#e8193c";
          for (const s of [-1, 1]) {
            ctx.beginPath();
            ctx.arc(s * 0.1 * u, 0.08 * u, 0.085 * u, 0, TAU2);
            ctx.fill();
          }
          ctx.fillStyle = "rgba(255,255,255,0.7)";
          dot(ctx, -0.13 * u, 0.05 * u, 0.025 * u, 0.02 * u);
        } else {
          ctx.fillStyle = "#ffffff";
          for (let i = 0; i < 6; i++) {
            const pa = i * TAU2 / 6;
            dot(ctx, Math.cos(pa) * 0.1 * u, Math.sin(pa) * 0.1 * u, 0.08 * u, 0.05 * u, pa);
          }
          ctx.fillStyle = "#ffcf33";
          ctx.beginPath();
          ctx.arc(0, 0, 0.065 * u, 0, TAU2);
          ctx.fill();
        }
        break;
      }
      case "catEars":
      case "bearEars":
      case "bunnyEars": {
        for (const s of [-1, 1]) {
          ctx.save();
          if (a === "catEars") {
            onHead(ctx, u, s * 0.62, 0.78);
            ctx.fillStyle = furCol;
            ctx.strokeStyle = furDark;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.moveTo(-0.22 * u, 0.08 * u);
            ctx.quadraticCurveTo(-0.05 * u, -0.38 * u, 0.02 * u * s, -0.4 * u);
            ctx.quadraticCurveTo(0.1 * u, -0.3 * u, 0.22 * u, 0.08 * u);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = pink;
            ctx.beginPath();
            ctx.moveTo(-0.11 * u, 0.02 * u);
            ctx.quadraticCurveTo(-0.02 * u, -0.24 * u, 0.01 * u * s, -0.26 * u);
            ctx.quadraticCurveTo(0.06 * u, -0.18 * u, 0.11 * u, 0.02 * u);
            ctx.closePath();
            ctx.fill();
          } else if (a === "bearEars") {
            onHead(ctx, u, s * 0.72, 0.8);
            ctx.fillStyle = furCol;
            ctx.strokeStyle = furDark;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.arc(0, -0.04 * u, 0.24 * u, 0, TAU2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = pink;
            ctx.beginPath();
            ctx.arc(0, -0.04 * u, 0.13 * u, 0, TAU2);
            ctx.fill();
          } else {
            const flop = Math.sin(time * 2.2 + s) * 0.06;
            onHead(ctx, u, s * 0.32 + flop, 0.72);
            ctx.fillStyle = furCol;
            ctx.strokeStyle = furDark;
            ctx.lineWidth = lw;
            ctx.beginPath();
            ctx.ellipse(0, -0.36 * u, 0.15 * u, 0.42 * u, 0, 0, TAU2);
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = pink;
            ctx.beginPath();
            ctx.ellipse(0, -0.36 * u, 0.075 * u, 0.3 * u, 0, 0, TAU2);
            ctx.fill();
          }
          ctx.restore();
        }
        break;
      }
      case "antenna": {
        for (const s of [-1, 1]) {
          const wob = Math.sin(time * 3 + s) * 0.08 * u;
          ctx.strokeStyle = furDark;
          ctx.lineWidth = Math.max(1, 0.04 * u);
          ctx.beginPath();
          ctx.moveTo(s * 0.22 * u, -0.7 * u);
          ctx.quadraticCurveTo(s * 0.36 * u, -1 * u, s * 0.42 * u + wob, -1.18 * u);
          ctx.stroke();
          const gl = ctx.createRadialGradient(s * 0.42 * u + wob, -1.18 * u, 0, s * 0.42 * u + wob, -1.18 * u, 0.12 * u);
          gl.addColorStop(0, "#ffffff");
          gl.addColorStop(0.4, hsla(def.h2, 95, 70));
          gl.addColorStop(1, hsla(def.h2, 95, 60, 0));
          ctx.fillStyle = gl;
          ctx.beginPath();
          ctx.arc(s * 0.42 * u + wob, -1.18 * u, 0.12 * u, 0, TAU2);
          ctx.fill();
        }
        break;
      }
      case "glasses": {
        ctx.strokeStyle = "#3a2030";
        ctx.lineWidth = Math.max(1, 0.04 * u);
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(s * 0.3 * u, -0.2 * u, 0.19 * u, 0, TAU2);
          ctx.fill();
          ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(-0.11 * u, -0.22 * u);
        ctx.quadraticCurveTo(0, -0.28 * u, 0.11 * u, -0.22 * u);
        ctx.stroke();
        break;
      }
      case "partyHat": {
        ctx.translate(0, -0.72 * u);
        ctx.rotate(0.22);
        const hw = 0.26 * u;
        const ht = 0.6 * u;
        ctx.beginPath();
        ctx.moveTo(-hw, 0);
        ctx.lineTo(0, -ht);
        ctx.lineTo(hw, 0);
        ctx.closePath();
        ctx.fillStyle = "#5bc0ff";
        ctx.fill();
        ctx.save();
        ctx.clip();
        ctx.strokeStyle = "#ff6fa8";
        ctx.lineWidth = 0.09 * u;
        for (let i = -3; i < 4; i++) {
          ctx.beginPath();
          ctx.moveTo(-hw, -i * 0.18 * u);
          ctx.lineTo(hw, -i * 0.18 * u - 0.3 * u);
          ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = "#fff36b";
        ctx.beginPath();
        ctx.arc(0, -ht, 0.08 * u, 0, TAU2);
        ctx.fill();
        break;
      }
      case "wizard": {
        ctx.translate(0, -0.7 * u);
        ctx.rotate(-0.15);
        ctx.fillStyle = "#5b3cc4";
        ctx.beginPath();
        ctx.ellipse(0, 0, 0.42 * u, 0.09 * u, 0, 0, TAU2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-0.26 * u, 0);
        ctx.quadraticCurveTo(-0.05 * u, -0.45 * u, 0.22 * u, -0.72 * u);
        ctx.quadraticCurveTo(0.08 * u, -0.38 * u, 0.26 * u, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = "#ffe066";
        star5(ctx, -0.04 * u, -0.22 * u, 0.07 * u);
        ctx.fill();
        star5(ctx, 0.1 * u, -0.42 * u, 0.045 * u);
        ctx.fill();
        break;
      }
      case "crown":
        crown(ctx, u, 0.3 * u, 0.32 * u, ["#ff3d6e", "#3dbbff", "#ff3d6e"]);
        break;
      case "bigCrown":
        crown(ctx, u, 0.36 * u, 0.42 * u, ["#ff3d6e", "#3dbbff", "#5ee08a", "#b26bff"]);
        ctx.fillStyle = "#fffbe0";
        for (let i = 0; i < 3; i++) {
          const ph = time * 2 + i * 2.1;
          drawStar(ctx, Math.cos(ph) * 0.55 * u, -1.05 * u + Math.sin(ph * 1.3) * 0.08 * u, (0.05 + 0.03 * Math.sin(ph * 3)) * u, ph);
        }
        break;
      case "tiara": {
        ctx.strokeStyle = "#e9e3ff";
        ctx.lineWidth = Math.max(1, 0.05 * u);
        ctx.beginPath();
        ctx.arc(0, -0.2 * u, 0.6 * u, Math.PI * 1.3, Math.PI * 1.7);
        ctx.stroke();
        ctx.fillStyle = "#ff7ac3";
        star5(ctx, 0, -0.86 * u, 0.12 * u);
        ctx.fill();
        ctx.fillStyle = "#8fe3ff";
        for (const s of [-1, 1]) {
          ctx.beginPath();
          ctx.arc(s * 0.3 * u, -0.72 * u, 0.055 * u, 0, TAU2);
          ctx.fill();
        }
        break;
      }
      case "halo": {
        const bob = Math.sin(time * 2.2) * 0.04 * u;
        ctx.strokeStyle = "rgba(255,230,120,0.45)";
        ctx.lineWidth = 0.14 * u;
        ctx.beginPath();
        ctx.ellipse(0, -1.08 * u + bob, 0.38 * u, 0.1 * u, 0, 0, TAU2);
        ctx.stroke();
        ctx.strokeStyle = "#ffd84a";
        ctx.lineWidth = 0.06 * u;
        ctx.stroke();
        break;
      }
      case "unicorn": {
        ctx.translate(0, -0.78 * u);
        ctx.fillStyle = "#ffe08a";
        ctx.strokeStyle = "#e0a800";
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.moveTo(-0.11 * u, 0);
        ctx.lineTo(0, -0.58 * u);
        ctx.lineTo(0.11 * u, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        for (let i = 1; i < 4; i++) {
          const y = -i * 0.14 * u;
          const w = 0.11 * u * (1 - i * 0.14 * u / (0.58 * u));
          ctx.moveTo(-w, y + 0.03 * u);
          ctx.lineTo(w, y - 0.03 * u);
        }
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }
  function drawFloofy(ctx, level, x, y, r, o = {}) {
    if (r <= 0.5) return;
    const skin = o.skin ?? level;
    const def = LEVELS[skin];
    setPlushIconMode(!!o.icon);
    const sp = getSprite(skin, o.icon);
    const k = r / def.radius;
    const size = sp.size * k;
    const hs = size / 2;
    ctx.save();
    ctx.translate(x, y);
    if (o.alpha !== void 0) ctx.globalAlpha *= o.alpha;
    const sq = o.squish ?? 0;
    if (sq > 4e-3 || sq < -4e-3) {
      const sa = o.squishAngle ?? Math.PI / 2;
      ctx.rotate(sa);
      ctx.scale(1 - sq, 1 + sq);
      ctx.rotate(-sa);
    }
    const sx = o.scaleX ?? 1;
    const sy = o.scaleY ?? 1;
    if (sx !== 1 || sy !== 1) ctx.scale(sx, sy);
    if (!o.plain && def.acc) {
      ctx.save();
      if (o.tilt) ctx.rotate(o.tilt);
      drawAccessory(ctx, def, r, "back", o.time ?? 0);
      if (def.plush) drawPlushBack(ctx, skin, def, r, o.time ?? 0);
      ctx.restore();
    }
    if (o.rotation) {
      ctx.save();
      ctx.rotate(o.rotation);
      ctx.drawImage(sp.fur, -hs, -hs, size, size);
      ctx.restore();
    } else {
      ctx.drawImage(sp.fur, -hs, -hs, size, size);
    }
    const op = ctx.globalCompositeOperation;
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(sp.shade, -hs, -hs, size, size);
    ctx.globalCompositeOperation = "screen";
    ctx.drawImage(sp.sheen, -hs, -hs, size, size);
    ctx.globalCompositeOperation = op;
    if (!o.plain) {
      const showNumber = o.number !== false;
      if (o.tilt) ctx.rotate(o.tilt);
      if (def.plush) drawPlushBody(ctx, skin, def, r, o.time ?? 0);
      ctx.save();
      ctx.translate((o.lookX ?? 0) * 0.07 * r, (showNumber ? 0 : 0.12 * r) + (o.lookY ?? 0) * 0.05 * r);
      if (def.plush) drawPlushFaceUnder(ctx, skin, def, r);
      drawFace(ctx, r, o.mood ?? "happy", o.eyeOpen ?? 1, o.time ?? 0, def.plush);
      if (def.plush) drawPlushFaceOver(ctx, def, r);
      ctx.restore();
      if (showNumber && o.wild) {
        const fs = r * 0.62;
        ctx.font = `700 ${fs.toFixed(1)}px ${FONT}`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineJoin = "round";
        ctx.lineWidth = fs * 0.16;
        ctx.strokeStyle = "rgba(120,40,140,0.7)";
        ctx.strokeText("?", 0, r * 0.38);
        ctx.fillStyle = "#ffffff";
        ctx.fillText("?", 0, r * 0.38);
      } else if (showNumber) {
        const lb = getLabel(level);
        const kl = r / LEVELS[level].radius;
        const lw = lb.w * kl;
        const lh = lb.h * kl;
        ctx.drawImage(lb.c, -lw / 2, r * 0.36 - lh / 2, lw, lh);
      }
      drawAccessory(ctx, def, r, "front", o.time ?? 0);
    }
    ctx.restore();
  }
  function drawStar(ctx, x, y, size, rot) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const rr = i % 2 ? size * 0.36 : size;
      const a = rot + i * Math.PI / 4;
      const px = x + Math.cos(a) * rr;
      const py = y + Math.sin(a) * rr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }

  // promo/render-entry.ts
  window.FP = { COLLECTIONS, LEVELS, applyCollection, drawFloofy, resetSprites, setPosterQuality };
})();
