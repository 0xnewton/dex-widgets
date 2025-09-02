import type { PropsWithChildren } from "react";
import { cn } from "@lib/utils";

interface TooltipProps extends PropsWithChildren {
  message: string;
  className?: string;
  position?: "top" | "bottom" | "left" | "right";
}

export function Tooltip({
  children,
  message,
  className,
  position = "top",
}: TooltipProps) {
  const base =
    "pointer-events-none absolute whitespace-nowrap rounded bg-black px-2 py-1 text-xs text-white opacity-0 transition-opacity group-hover:opacity-100 z-50";

  const positionClasses = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-1",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-1",
    left: "right-full top-1/2 -translate-y-1/2 mr-1",
    right: "left-full top-1/2 -translate-y-1/2 ml-1",
  };

  return (
    <div className="relative inline-block group">
      {children}
      <span className={cn(base, positionClasses[position], className)}>
        {message}
      </span>
    </div>
  );
}
