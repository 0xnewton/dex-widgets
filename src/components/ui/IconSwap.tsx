import { cn } from "@lib/utils";

export function IconSwap({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("h-5 w-5", className)}>
      <path
        d="M7 7h11M13 7l3-3m-3 3 3 3M17 17H6m4-3-3 3m3 3-3-3"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
