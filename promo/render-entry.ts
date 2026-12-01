// Stand-alone renderer used only for marketing art. Bundles the real game painter.
import { COLLECTIONS, LEVELS, applyCollection } from "../src/game/config";
import { drawFloofy, resetSprites, setPosterQuality } from "../src/game/sprites";

declare global {
  interface Window {
    FP: unknown;
  }
}

window.FP = { COLLECTIONS, LEVELS, applyCollection, drawFloofy, resetSprites, setPosterQuality };
