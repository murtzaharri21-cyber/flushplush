import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { cn } from "../utils/cn";
import { t } from "../i18n";

/* ---------- icons ---------- */

const svg = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2.4,
  strokeLinecap: "round",
  strokeLinejoin: "round",
  "aria-hidden": true,
} as const;

export const IconPause = () => (
  <svg {...svg}>
    <rect x="6" y="5" width="4.2" height="14" rx="1.6" fill="currentColor" stroke="none" />
    <rect x="13.8" y="5" width="4.2" height="14" rx="1.6" fill="currentColor" stroke="none" />
  </svg>
);

export const IconPlay = () => (
  <svg {...svg}>
    <path
      d="M8 5.6v12.8a1 1 0 0 0 1.52.85l10.4-6.4a1 1 0 0 0 0-1.7L9.52 4.75A1 1 0 0 0 8 5.6z"
      fill="currentColor"
      stroke="none"
    />
  </svg>
);

export const IconSoundOn = () => (
  <svg {...svg}>
    <path d="M4 9.5v5h3.4l4.6 4v-13l-4.6 4H4z" fill="currentColor" />
    <path d="M15.6 9.2a4 4 0 0 1 0 5.6" />
    <path d="M18.2 6.6a7.6 7.6 0 0 1 0 10.8" />
  </svg>
);

export const IconSoundOff = () => (
  <svg {...svg}>
    <path d="M4 9.5v5h3.4l4.6 4v-13l-4.6 4H4z" fill="currentColor" />
    <path d="M16 9.5l5 5M21 9.5l-5 5" />
  </svg>
);

export const IconMusic = ({ off = false }: { off?: boolean }) => (
  <svg {...svg}>
    <path d="M9 17.5V6.2l10-2.2v11.3" />
    <circle cx="6.8" cy="17.6" r="2.4" fill="currentColor" />
    <circle cx="16.8" cy="15.4" r="2.4" fill="currentColor" />
    {off && <path d="M4 4l16 16" />}
  </svg>
);

export const IconTrophy = () => (
  <svg {...svg}>
    <path d="M7.5 4h9v5.2a4.5 4.5 0 0 1-9 0V4z" />
    <path d="M7.5 6H4.8a2.6 2.6 0 0 0 2.9 3.9M16.5 6h2.7a2.6 2.6 0 0 1-2.9 3.9" />
    <path d="M12 13.8V18M8.5 20h7" />
  </svg>
);

export const IconHelp = () => (
  <svg {...svg}>
    <path d="M9 9.2a3 3 0 1 1 4.7 2.5c-1 .7-1.7 1.3-1.7 2.5" />
    <circle cx="12" cy="18.2" r="0.7" fill="currentColor" />
  </svg>
);

export const IconRestart = () => (
  <svg {...svg}>
    <path d="M4.6 12a7.4 7.4 0 1 0 2.5-5.5" />
    <path d="M4.6 4.4v4.2h4.2" />
  </svg>
);

export const IconHome = () => (
  <svg {...svg}>
    <path d="M4 11.4l8-7 8 7" />
    <path d="M6.4 10v9.4h11.2V10" />
  </svg>
);

export const IconClose = () => (
  <svg {...svg}>
    <path d="M6 6l12 12M18 6L6 18" />
  </svg>
);

/* ---------- wordmark ---------- */

const WORDS = ["Fluff", "Plush"];
/** Puffy pastel letters: [top, bottom, shadow]. */
const PUFF: [string, string, string][] = [
  ["#ffc2da", "#ff7fb2", "#d9578d"],
  ["#ffe2a6", "#ffb347", "#d98a1f"],
  ["#c9f2b8", "#6fd15a", "#48a838"],
  ["#bfe6ff", "#4fb0ff", "#2f88d6"],
  ["#dccbff", "#9c74ff", "#7650dc"],
  ["#ffcbbf", "#ff806b", "#d65a45"],
  ["#ffeea0", "#ffc928", "#d6a00a"],
  ["#bdf3e5", "#38c9a8", "#1fa184"],
  ["#ffc8ee", "#ee6bcf", "#c444a6"],
  ["#cad8ff", "#6d8cff", "#4a68dc"],
];
const TILT = [-5, 3, 0, 4, -3, 4, -4, 2, -3, 5];

/** Tiny plush face sitting on a letter, like the app logo. */
const WmFace = () => (
  <svg className="wm-face" viewBox="0 0 40 26" aria-hidden="true">
    <ellipse cx="11" cy="9" rx="4.2" ry="5.4" fill="#2a1420" />
    <ellipse cx="29" cy="9" rx="4.2" ry="5.4" fill="#2a1420" />
    <circle cx="9.6" cy="7" r="1.7" fill="#fff" />
    <circle cx="27.6" cy="7" r="1.7" fill="#fff" />
    <ellipse cx="5" cy="17" rx="4" ry="2.4" fill="#ff7aa8" opacity=".6" />
    <ellipse cx="35" cy="17" rx="4" ry="2.4" fill="#ff7aa8" opacity=".6" />
    <path d="M16 15.5q4 5 8 0q-4 2-8 0z" fill="#2a1420" />
  </svg>
);

export function Wordmark({
  className,
  bounce = false,
  stack = false,
}: {
  className?: string;
  bounce?: boolean;
  stack?: boolean;
}) {
  let idx = 0;
  return (
    <span
      className={cn("wordmark", stack && "wordmark-stack", bounce && "wordmark-bounce", className)}
      role="img"
      dir="ltr"
      aria-label="Fluff Plush"
    >
      {WORDS.map((word, wi) => (
        <span key={word} className="wm-word" aria-hidden="true">
          {word.split("").map((ch, i) => {
            const k = idx++;
            const [a, b, c] = PUFF[k % PUFF.length];
            return (
              <span
                key={i}
                className="wm-ch"
                data-ch={ch}
                style={{ "--a": a, "--b": b, "--c": c, "--i": k, "--tilt": `${TILT[k % TILT.length]}deg` } as CSSProperties}
              >
                {ch}
                {wi === 0 && i === 2 && <WmFace />}
              </span>
            );
          })}
        </span>
      ))}
    </span>
  );
}

/* ---------- modal ---------- */

interface ModalProps {
  title: string;
  /** Must be referentially stable. */
  onClose: () => void;
  children: ReactNode;
}

export function Modal({ title, onClose, children }: ModalProps) {
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => {
      window.removeEventListener("keydown", onKey, true);
      if (previous && document.contains(previous)) previous.focus();
    };
  }, [onClose]);

  return (
    <div
      className="anim-fade fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-[3px] sm:items-center sm:p-6"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="anim-sheet flex max-h-[88dvh] w-full max-w-[440px] flex-col rounded-t-[30px] border-2 border-blush bg-cream shadow-[0_-10px_40px_-10px_rgba(91,52,72,0.35)] sm:rounded-[30px]"
      >
        <div className="flex items-center justify-between gap-3 px-5 pb-2 pt-4">
          <h2 className="text-[22px] font-bold leading-none">{title}</h2>
          <button ref={closeRef} type="button" className="btn-icon" aria-label={t("close")} onClick={onClose}>
            <IconClose />
          </button>
        </div>
        <div className="thin-scroll min-h-0 flex-1 overflow-y-auto px-5 pb-6 pt-2">{children}</div>
      </div>
    </div>
  );
}
