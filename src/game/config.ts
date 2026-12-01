/** World units. The canvas is scaled to fit, the simulation never changes. */
export const WORLD_W = 400;
export const WORLD_H = 610;
/** Inset of the physical glass jar walls. */
export const WALL = 10;
/** Radius of the rounded bottom-left and bottom-right glass jar corners. */
export const JAR_CORNER_R = 42;
/** Floofies resting above the jar neck line for too long overflow the jar. */
export const DANGER_Y = 114;
/** Height at which the next floofy is held above the jar mouth before dropping. */
export const HOLD_Y = 54;

export type FurPattern = "tips" | "patch" | "half" | "swirl" | "rainbow" | "stripes" | "bands";

export type Accessory =
  | "none"
  | "sprout"
  | "bow"
  | "flower"
  | "catEars"
  | "star"
  | "glasses"
  | "bunnyEars"
  | "heart"
  | "bearEars"
  | "cherry"
  | "partyHat"
  | "crown"
  | "wizard"
  | "antenna"
  | "tiara"
  | "halo"
  | "unicorn"
  | "bigCrown";

export type HSL = [number, number, number];

/** Extra body parts that turn a pom-pom into a plush animal. */
/** Each plush says something different. */
export type Critter =
  | "eee"
  | "peep"
  | "squeak"
  | "mew"
  | "yip"
  | "ribbit"
  | "oink"
  | "hum"
  | "grr"
  | "honk"
  | "hoo"
  | "rawr"
  | "neigh"
  | "blub"
  | "baa"
  | "chime"
  | "chirp"
  | "sniff"
  | "seal"
  | "whale"
  | "yum"
  | "nom"
  | "fizz";

export interface PlushFeat {
  ears?: "round" | "cat" | "fox" | "bunny" | "floppy" | "pig" | "koala" | "owl" | "frog" | "sheep" | "mouse" | "small" | "lynx";
  earColor?: HSL;
  earInner?: HSL;
  belly?: HSL;
  muzzle?: HSL;
  mask?: "panda" | "penguin" | "owl" | "fox" | "face" | "raccoon" | "stripe" | "redpanda";
  maskColor?: HSL;
  arms?: HSL;
  feet?: HSL;
  /** Little toe beans on the feet. */
  pads?: boolean;
  nose?: "pink" | "black" | "pig" | "koala" | "beak" | "dots";
  whiskers?: boolean;
  extra?:
    | "chickTuft"
    | "unicornMane"
    | "dragon"
    | "gills"
    | "spikes"
    | "puffer"
    | "antlers"
    | "moose"
    | "fins"
    | "tentacles"
    | "claws"
    | "spout"
    | "leafTop"
    | "straw"
    | "cone"
    | "jelly"
    | "glow"
    | "trunk"
    | "bugWings"
    | "horns"
    | "snailShell";
  /** Round markings painted on the fur (giraffe, ladybug, leopard…). */
  spots?: HSL;
  teeth?: "buck" | "tusks" | "shark";
  /** Frosting / icing cap colour (sweets). */
  topColor?: HSL;
  sprinkles?: boolean;
  seeds?: boolean;
  chips?: boolean;
  /** Macaron filling band. */
  band?: HSL;
  eyeX?: number;
  eyeY?: number;
  eyeK?: number;
  /** White ring behind the eyes (for eyes on dark fur). */
  eyeRing?: boolean;
  mouthY?: number;
  wideMouth?: boolean;
}

export interface Look {
  name: string;
  /** Main fur colour. */
  h: number;
  s: number;
  l: number;
  /** Second fur colour (tips / patches / other half). */
  h2: number;
  s2: number;
  l2: number;
  pattern: FurPattern;
  acc: Accessory;
  plush?: PlushFeat;
  voice?: Critter;
  base: string;
  light: string;
  dark: string;
  deep: string;
}

export interface LevelDef extends Look {
  value: number;
  radius: number;
}

export const hsla = (h: number, s: number, l: number, a = 1) => `hsla(${h}, ${s}%, ${l}%, ${a})`;

function look(
  name: string,
  [h, s, l]: HSL,
  [h2, s2, l2]: HSL,
  pattern: FurPattern,
  acc: Accessory,
  plush?: PlushFeat,
  voice?: Critter,
): Look {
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
    deep: hsla(h, Math.round(s * 0.55), Math.max(20, l - 44)),
  };
}

const VALUES = [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536, 131072];
const RADII = [20, 26, 32, 38, 45, 52, 59, 66, 74, 82, 90, 98, 106, 114, 122, 130, 140, 150];

/** The original pom-pom floofies. */
const FLOOFIES: Look[] = [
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
  look("Majesty", [48, 100, 64], [0, 90, 75], "rainbow", "bigCrown"),
];

const PINK: HSL = [345, 90, 84];
const CREAM: HSL = [40, 70, 94];
const WHITE: HSL = [0, 0, 97];
const DARK: HSL = [250, 12, 18];

/** Plush animal friends – same fluffy fur, plus ears, bellies, muzzles and feet. */
const PLUSHIES: Look[] = [
  look("Peep", [50, 100, 66], [44, 100, 80], "tips", "none", {
    nose: "beak", arms: [48, 100, 62], feet: [30, 100, 60], extra: "chickTuft",
  }, "peep"),
  look("Mochi", [340, 40, 93], [330, 70, 96], "tips", "none", {
    ears: "bunny", earInner: PINK, belly: CREAM, nose: "pink", feet: [340, 40, 90], pads: true,
  }, "squeak"),
  look("Mimi", [268, 26, 78], [270, 34, 88], "tips", "none", {
    ears: "cat", earInner: PINK, muzzle: WHITE, nose: "pink", whiskers: true, feet: WHITE, pads: true,
  }, "mew"),
  look("Biscuit", [32, 58, 66], [36, 64, 78], "tips", "none", {
    ears: "floppy", earColor: [24, 48, 42], muzzle: [38, 70, 90], nose: "black", feet: [38, 70, 88], pads: true,
  }, "yip"),
  look("Ribbit", [108, 55, 56], [92, 62, 66], "tips", "none", {
    ears: "frog", belly: [78, 62, 84], feet: [110, 50, 46], eyeY: -0.8, eyeX: 0.36, wideMouth: true, mouthY: -0.08,
  }, "ribbit"),
  look("Truffle", [345, 82, 84], [350, 90, 90], "tips", "none", {
    ears: "pig", earInner: [345, 80, 74], nose: "pig", feet: [345, 70, 76], mouthY: 0.16,
  }, "oink"),
  look("Bamboo", [0, 0, 96], [0, 0, 99], "tips", "none", {
    ears: "round", earColor: DARK, mask: "panda", maskColor: DARK, arms: DARK, feet: DARK, nose: "black", eyeRing: true,
  }, "hum"),
  look("Maple", [22, 96, 58], [28, 100, 64], "tips", "none", {
    ears: "fox", earInner: CREAM, mask: "fox", maskColor: WHITE, nose: "black", feet: [20, 30, 28], whiskers: true,
  }, "yip"),
  look("Bruno", [26, 46, 46], [30, 50, 56], "tips", "none", {
    ears: "round", earInner: [34, 55, 74], muzzle: [34, 58, 78], belly: [34, 55, 72], nose: "black", feet: [34, 55, 74], pads: true,
  }, "grr"),
  look("Waddle", [225, 38, 30], [225, 32, 38], "tips", "none", {
    mask: "penguin", maskColor: WHITE, nose: "beak", arms: [225, 38, 26], feet: [30, 100, 58],
  }, "honk"),
  look("Eucy", [220, 10, 68], [220, 12, 80], "tips", "none", {
    ears: "koala", earInner: WHITE, belly: [0, 0, 92], nose: "koala", feet: [220, 10, 82],
  }, "hum"),
  look("Leo", [40, 96, 62], [22, 85, 44], "tips", "crown", {
    ears: "round", earInner: [36, 80, 80], muzzle: [42, 76, 88], nose: "black", whiskers: true, feet: [42, 76, 86], pads: true,
  }, "rawr"),
  look("Hoot", [265, 40, 58], [282, 46, 70], "tips", "none", {
    ears: "owl", mask: "owl", maskColor: [45, 75, 90], nose: "beak", belly: [265, 36, 80], feet: [30, 100, 60], eyeK: 1.15,
  }, "hoo"),
  look("Sparkle", [300, 30, 95], [200, 70, 90], "tips", "unicorn", {
    ears: "cat", earInner: [320, 90, 86], feet: [280, 60, 86], extra: "unicornMane",
  }, "neigh"),
  look("Drako", [160, 56, 54], [172, 62, 64], "tips", "none", {
    belly: [50, 85, 84], nose: "dots", feet: [160, 50, 42], extra: "dragon",
  }, "rawr"),
  look("Axie", [340, 86, 80], [328, 92, 86], "tips", "none", {
    belly: [345, 90, 90], extra: "gills", wideMouth: true, eyeK: 0.8, mouthY: -0.02,
  }, "blub"),
  look("Woolly", [40, 38, 94], [44, 50, 98], "patch", "none", {
    ears: "sheep", earColor: [30, 40, 78], mask: "face", maskColor: [30, 42, 80], feet: [25, 25, 32],
  }, "baa"),
  look("Starbear", [0, 85, 72], [0, 85, 72], "rainbow", "bigCrown", {
    ears: "round", earInner: [50, 100, 86], muzzle: WHITE, nose: "pink", feet: WHITE, pads: true,
  }, "chime"),
];


const PINK2: HSL = [345, 85, 82];
const CREAM2: HSL = [38, 70, 92];

/** Forest Friends – unlocked at level 3. */
const FOREST: Look[] = [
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
  look("Spirit", [0, 80, 74], [0, 80, 74], "rainbow", "bigCrown", { ears: "cat", earInner: [140, 70, 86], muzzle: [0, 0, 97], nose: "pink", feet: [0, 0, 97] }, "chime"),
];

/** Ocean Pals – unlocked at level 6. */
const OCEAN: Look[] = [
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
  look("Neptuna", [200, 85, 72], [200, 85, 72], "rainbow", "bigCrown", { extra: "fins" }, "whale"),
];

/** Sweet Treats – unlocked at level 9. */
const SWEETS: Look[] = [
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
  look("Candy Queen", [320, 90, 76], [320, 90, 76], "rainbow", "bigCrown", { topColor: [0, 0, 98], sprinkles: true }, "chime"),
];

const CREAM3: HSL = [38, 60, 90];
const W97: HSL = [0, 0, 97];

/** Safari Friends – unlocked at level 50. */
const SAFARI: Look[] = [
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
  look("Safari Star", [0, 85, 72], [0, 85, 72], "rainbow", "bigCrown", { ears: "round", earInner: [50, 100, 86], muzzle: W97, nose: "pink", feet: W97 }, "chime"),
];

/** Garden Bugs – unlocked at level 80. */
const BUGS: Look[] = [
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
  look("Garden Queen", [120, 80, 70], [120, 80, 70], "rainbow", "bigCrown", { extra: "bugWings" }, "chime"),
];

/** Arctic Pals – unlocked at level 120. */
const ARCTIC: Look[] = [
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
  look("Snow King", [200, 80, 80], [200, 80, 80], "rainbow", "bigCrown", { ears: "round", earInner: [0, 0, 98], muzzle: [0, 0, 98], nose: "black" }, "chime"),
];

/** Dino Land – unlocked at level 180. */
const DINO: Look[] = [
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
  look("Dino Legend", [100, 85, 70], [100, 85, 70], "rainbow", "bigCrown", { extra: "spikes", belly: W97 }, "chime"),
];

/** Magic Realm – unlocked at level 250. */
const MAGIC: Look[] = [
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
  look("Archmage", [280, 85, 72], [280, 85, 72], "rainbow", "bigCrown", { extra: "glow" }, "chime"),
];


/** Space Buddies – unlocked at level 1,000. */
const SPACE: Look[] = [
  look("Moony", [230, 25, 88], [230, 25, 94], "tips", "none", { mask: "face", maskColor: [220, 30, 96], nose: "black" }, "hum"),
  look("Starlet", [45, 100, 62], [50, 100, 76], "tips", "star", { extra: "glow" }, "chime"),
  look("Robby", [200, 20, 70], [210, 25, 80], "tips", "antenna", { eyeK: 1.1 }, "hum"),
  look("Polly", [150, 80, 58], [40, 100, 70], "tips", "none", { ears: "small", extra: "horns" }, "chirp"),
  look("Sunny", [35, 100, 58], [20, 100, 66], "tips", "none", { extra: "glow" }, "chime"),
  look("Comet", [20, 90, 62], [40, 95, 70], "swirl", "none", { extra: "fins" }, "fizz"),
  look("Vega", [265, 75, 68], [230, 70, 80], "half", "none", { ears: "cat", earInner: PINK2 }, "mew"),
  look("Nebby", [285, 55, 72], [320, 60, 82], "swirl", "tiara", { extra: "glow" }, "chime"),
  look("Captain Nova", [210, 30, 24], [210, 30, 34], "tips", "crown", { mask: "face", maskColor: [0, 0, 96], nose: "black", eyeRing: true }, "neigh"),
  look("Zorp", [120, 85, 56], [90, 90, 64], "tips", "antenna", { eyeK: 1.3 }, "blub"),
  look("Nova", [330, 80, 70], [300, 85, 78], "tips", "none", { extra: "glow" }, "fizz"),
  look("Meteor", [15, 85, 50], [30, 95, 66], "patch", "none", { extra: "spikes" }, "hum"),
  look("Cosmo", [240, 60, 50], [280, 60, 62], "swirl", "wizard", { ears: "small", extra: "glow" }, "chime"),
  look("Ringo", [40, 85, 72], [330, 75, 78], "half", "none", {}, "hum"),
  look("Galaxia", [265, 85, 68], [300, 80, 76], "swirl", "crown", { extra: "glow" }, "chime"),
  look("Astro", [0, 0, 95], [210, 30, 72], "patch", "antenna", { mask: "face", maskColor: [220, 40, 70], nose: "black" }, "hum"),
  look("Hypernova", [50, 100, 55], [330, 90, 70], "rainbow", "bigCrown", { extra: "glow" }, "chime"),
  look("Star Emperor", [280, 90, 74], [280, 90, 74], "rainbow", "bigCrown", { extra: "glow", ears: "round", earInner: W97 }, "chime"),
];

/** Tropical Paradise – unlocked at level 1,500. */
const TROPICAL: Look[] = [
  look("Parry", [160, 80, 62], [200, 85, 60], "half", "none", { nose: "beak", arms: [160, 75, 50] }, "honk"),
  look("Coco", [30, 50, 70], [30, 60, 78], "tips", "none", { extra: "leafTop", nose: "dots" }, "mew"),
  look("Toucy", [240, 30, 26], [45, 95, 70], "half", "none", { nose: "beak", extra: "bugWings" }, "chirp"),
  look("Waddles", [190, 50, 64], [200, 55, 72], "tips", "none", { extra: "fins", nose: "beak" }, "blub"),
  look("Pinny", [36, 95, 60], [44, 100, 66], "tips", "none", { extra: "leafTop", arms: [36, 90, 52] }, "yum"),
  look("Sandy", [46, 40, 82], [50, 50, 88], "tips", "none", { extra: "gills", arms: [46, 40, 74] }, "yip"),
  look("Palm", [104, 58, 44], [90, 60, 56], "tips", "none", { extra: "leafTop", nose: "dots" }, "hum"),
  look("Turtle", [130, 45, 46], [100, 50, 58], "patch", "none", { extra: "snailShell", arms: [130, 45, 40] }, "blub"),
  look("Fiesta", [340, 85, 64], [10, 90, 74], "half", "none", { ears: "round", earColor: [340, 80, 56], earInner: [40, 90, 82] }, "mew"),
  look("Hibis", [330, 90, 74], [310, 85, 84], "tips", "flower", { extra: "leafTop" }, "mew"),
  look("Mango", [24, 100, 60], [10, 95, 55], "tips", "none", { belly: [40, 95, 82] }, "yip"),
  look("Chilly", [200, 70, 80], [210, 75, 86], "tips", "none", { ears: "koala", earColor: [200, 65, 70], earInner: [30, 90, 90], mask: "face", maskColor: [0, 0, 98], nose: "black" }, "hum"),
  look("Banana", [50, 100, 62], [45, 100, 72], "tips", "none", { extra: "leafTop", arms: [50, 95, 54] }, "chirp"),
  look("Oceanicorn", [196, 85, 62], [330, 80, 84], "swirl", "unicorn", { ears: "cat", earInner: [0, 0, 96] }, "neigh"),
  look("Tiki", [32, 45, 40], [38, 50, 50], "patch", "none", { mask: "face", maskColor: [36, 55, 62], nose: "dots", extra: "leafTop" }, "grr"),
  look("Doshi", [180, 60, 62], [160, 65, 70], "tips", "none", { extra: "fins", nose: "dots" }, "blub"),
  look("Aloha", [200, 85, 72], [200, 85, 72], "rainbow", "halo", { ears: "round", earInner: W97, muzzle: W97, nose: "black" }, "chime"),
  look("Island King", [50, 95, 68], [50, 95, 68], "rainbow", "bigCrown", { extra: "leafTop", ears: "small" }, "chime"),
];

export type Collection =
  | "plushies"
  | "floofies"
  | "forest"
  | "ocean"
  | "sweets"
  | "safari"
  | "bugs"
  | "arctic"
  | "dino"
  | "magic"
  | "space"
  | "tropical";

export interface CollectionInfo {
  id: Collection;
  name: string;
  family: string;
  emoji: string;
  /** Best level needed to unlock it. */
  unlock: number;
  looks: Look[];
}

export const COLLECTIONS: CollectionInfo[] = [
  { id: "plushies", name: "Plushies", family: "Plush family", emoji: "🧸", unlock: 1, looks: PLUSHIES },
  { id: "floofies", name: "Floofies", family: "Floofy family", emoji: "🧶", unlock: 1, looks: FLOOFIES },
  { id: "forest", name: "Forest", family: "Forest friends", emoji: "🦔", unlock: 8, looks: FOREST },
  { id: "ocean", name: "Ocean", family: "Ocean pals", emoji: "🐳", unlock: 40, looks: OCEAN },
  { id: "sweets", name: "Sweets", family: "Sweet treats", emoji: "🧁", unlock: 90, looks: SWEETS },
  { id: "safari", name: "Safari", family: "Safari friends", emoji: "🦁", unlock: 160, looks: SAFARI },
  { id: "bugs", name: "Garden", family: "Garden bugs", emoji: "🐝", unlock: 280, looks: BUGS },
  { id: "arctic", name: "Arctic", family: "Arctic pals", emoji: "❄️", unlock: 420, looks: ARCTIC },
  { id: "dino", name: "Dino", family: "Dino land", emoji: "🦖", unlock: 650, looks: DINO },
  { id: "magic", name: "Magic", family: "Magic realm", emoji: "🔮", unlock: 950, looks: MAGIC },
  { id: "space", name: "Space", family: "Space buddies", emoji: "🧑‍🚀", unlock: 1500, looks: SPACE },
  { id: "tropical", name: "Tropical", family: "Tropical paradise", emoji: "🏝️", unlock: 2500, looks: TROPICAL },
];

export const collectionInfo = (c: Collection) => COLLECTIONS.find((x) => x.id === c) ?? COLLECTIONS[0];

export const LEVELS: LevelDef[] = VALUES.map((value, i) => ({ value, radius: RADII[i], ...PLUSHIES[i] }));

let activeCollection: Collection = "plushies";
export const getCollection = () => activeCollection;

/** Swaps every level's look in place (sprites must be rebuilt afterwards). */
export function applyCollection(c: Collection) {
  activeCollection = c;
  const src = collectionInfo(c).looks;
  LEVELS.forEach((d, i) => Object.assign(d, { plush: undefined, voice: undefined }, src[i]));
}

export const MAX_LEVEL = LEVELS.length - 1;
/** Index of the 2048 floofy – the big goal. */
export const GOAL_LEVEL = 11;

/** Your Fluff Level grows with every point you ever score – up to level 1,000. */
export const MAX_STAGE = 5000;

/** Lifetime points (XP) needed to reach level n – slow, steady climb to level 1,000. */
export const levelTarget = (n: number) =>
  (n <= 1 ? 0 : Math.round((150 * Math.min(n, MAX_STAGE - 1) + 3 * Math.pow(Math.min(n, MAX_STAGE) - 1, 2.3)) / 10) * 10);

export function stageForScore(score: number) {
  let n = 1;
  while (n < MAX_STAGE && score >= levelTarget(n + 1)) n++;
  return n;
}

/** 0..1 progress towards the next level. */
export function stageProgress(score: number) {
  const n = stageForScore(score);
  if (n >= MAX_STAGE) return 1;
  const a = levelTarget(n);
  const b = levelTarget(n + 1);
  return Math.max(0, Math.min(1, (score - a) / (b - a)));
}

const SPAWN_WEIGHTS = [30, 28, 22, 13, 7];

/** Picks the level of the next plushie to hand to the player. */
export function pickSpawnLevel(maxReached: number, cap = 99): number {
  const weights = SPAWN_WEIGHTS.slice();
  // Once the jar holds real giants, hand out the occasional 32 to keep pace.
  if (maxReached >= 8) weights.push(4);
  const n = Math.min(weights.length, cap + 1);
  let total = 0;
  for (let i = 0; i < n; i++) total += weights[i];
  let roll = Math.random() * total;
  for (let i = 0; i < n; i++) {
    roll -= weights[i];
    if (roll <= 0) return i;
  }
  return 0;
}

export const formatScore = (n: number) => Math.round(n).toLocaleString("en-US");
