import * as React from "react";
import { cn } from "@lib/utils";

export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl" | number;

export interface SpinnerProps extends React.SVGAttributes<SVGSVGElement> {
  /** Tailwind size token or pixel number */
  size?: SpinnerSize;
  /** Stroke width of the spinner arc */
  thickness?: number;
  /** If true, hides from screen readers */
  decorative?: boolean;
  /** SR label (ignored if decorative) */
  label?: string;
  /** Track color (defaults to currentColor with low opacity) */
  trackClassName?: string;
}

const sizePx = (s: SpinnerSize | undefined) => {
  if (typeof s === "number") return s;
  switch (s) {
    case "xs":
      return 14;
    case "sm":
      return 16;
    case "md":
      return 20;
    case "lg":
      return 24;
    case "xl":
      return 32;
    default:
      return 20; // default md
  }
};

export const Spinner = React.forwardRef<SVGSVGElement, SpinnerProps>(
  (
    {
      className,
      size = "md",
      thickness,
      decorative = false,
      label = "Loading…",
      trackClassName,
      ...rest
    },
    ref
  ) => {
    const px = sizePx(size);
    const stroke = thickness ?? (px >= 28 ? 3 : 2);

    return (
      <svg
        ref={ref}
        width={px}
        height={px}
        viewBox="0 0 24 24"
        className={cn("animate-spin", className)}
        role={decorative ? undefined : "status"}
        aria-label={decorative ? undefined : label}
        aria-hidden={decorative ? true : undefined}
        {...rest}
      >
        {/* Track */}
        <circle
          cx="12"
          cy="12"
          r="10"
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className={cn("opacity-20", trackClassName)}
        />
        {/* Arc */}
        <path
          d="M22 12a10 10 0 0 0-10-10"
          fill="none"
          stroke="currentColor"
          strokeWidth={stroke}
          className="opacity-90"
          strokeLinecap="round"
        />
      </svg>
    );
  }
);
Spinner.displayName = "Spinner";

/** Full-bleed overlay with spinner + label */
export function SpinnerOverlay({
  label = "Loading…",
  className,
  spinnerClassName,
}: {
  label?: string;
  className?: string;
  spinnerClassName?: string;
}) {
  return (
    <div
      className={cn(
        "absolute inset-0 z-50 grid place-items-center bg-black/40 backdrop-blur-sm",
        className
      )}
    >
      <div className="flex items-center gap-3 rounded-xl border border-zinc-800 bg-zinc-900/70 px-4 py-3">
        <Spinner
          className={cn("text-white", spinnerClassName)}
          size="md"
          decorative
        />
        <span className="text-sm text-zinc-200">{label}</span>
      </div>
    </div>
  );
}
