import { useId } from "react";
import { cn } from "../../lib/utils.ts";

const HEART_PATH =
  "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z";

/**
 * Liquid heart: the fill rises inside the heart silhouette with a moving
 * surface. When `interactive` is set it is a button that toggles `filled`.
 */
export function LiquidHeart({
  filled = false,
  interactive = false,
  onClick,
  label,
  className,
  ...props
}: {
  filled?: boolean;
  interactive?: boolean;
  onClick?: () => void;
  /** Accessible name; required when interactive. */
  label?: string;
  className?: string;
} & Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick">) {
  const clipId = useId();
  const art = (
    <svg viewBox="0 0 24 24" className="size-full" aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <path d={HEART_PATH} />
        </clipPath>
      </defs>
      <path
        d={HEART_PATH}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-muted-foreground/60"
      />
      <g clipPath={`url(#${clipId})`}>
        <g
          className={cn("text-rose-500", filled && "liquid-heart-fill")}
          style={{ transform: filled ? "translateY(0)" : "translateY(26px)" }}
        >
          <rect x="-24" y="7" width="72" height="28" fill="currentColor" opacity="0.9" />
          <path
            className={cn("liquid-heart-wave", filled && "liquid-heart-wave-on")}
            d="M-24 7 Q-18 4 -12 7 T0 7 T12 7 T24 7 T36 7 T48 7 V1 H-24 Z"
            fill="currentColor"
            opacity="0.9"
          />
        </g>
      </g>
    </svg>
  );
  if (interactive) {
    return (
      <button
        type="button"
        aria-pressed={filled}
        aria-label={label}
        onClick={onClick}
        className={cn(
          "relative inline-grid size-10 shrink-0 place-items-center rounded-full p-2 transition-transform duration-150 ease-[var(--ease-out-expo)] active:scale-90",
          className
        )}
        {...props}
      >
        {art}
      </button>
    );
  }
  return (
    <span
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn("inline-block shrink-0", className)}
    >
      {art}
    </span>
  );
}
