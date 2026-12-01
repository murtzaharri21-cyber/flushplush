import { useEffect, useRef, useSyncExternalStore } from "react";
import { FONT, drawFloofy, spriteVersion, subscribeSprites, type Mood } from "../game/sprites";

interface Props {
  level: number;
  /** CSS pixels. */
  size: number;
  mood?: Mood;
  /** Not discovered yet – shows a faded silhouette with a question mark. */
  locked?: boolean;
  /** Draw the number on the belly (default true). */
  number?: boolean;
  className?: string;
}

/** A single floofy rendered with the exact same painter the game uses. */
export function FloofyIcon({ level, size, mood = "happy", locked = false, number = true, className }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const version = useSyncExternalStore(subscribeSprites, spriteVersion);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    ctx.imageSmoothingQuality = "high";
    drawFloofy(ctx, level, size / 2, size / 2, (size / 2) * 0.7, {
      mood,
      number,
      icon: true,
      plain: locked,
      alpha: locked ? 0.3 : 1,
    });
    if (locked) {
      ctx.fillStyle = "rgba(91, 52, 72, 0.5)";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = `700 ${Math.round(size * 0.42)}px ${FONT}`;
      ctx.fillText("?", size / 2, size / 2 + size * 0.03);
    }
  }, [level, size, mood, locked, number, version]);

  return (
    <canvas ref={ref} className={className} style={{ width: size, height: size, flex: "none" }} aria-hidden="true" />
  );
}
