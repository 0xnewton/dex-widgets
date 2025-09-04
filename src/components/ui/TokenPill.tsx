import { cn } from "@lib/utils";
import { IconChevronDown } from "./IconChevronDown";

type TokenPillVariant = "default" | "button";

export function TokenPill({
  ticker,
  iconUrl,
  variant = "default",
  className,
}: {
  ticker: string;
  iconUrl?: string;
  variant?: TokenPillVariant;
  className?: string;
}) {
  const style =
    variant === "button"
      ? "cursor-pointer hover:brightness-105 shadow-soft"
      : "";
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-sm font-semibold text-white",
        style,
        className
      )}
    >
      <span className="inline-flex h-5 w-5 items-center justify-center rounded-full overflow-hidden">
        {iconUrl ? (
          <img src={iconUrl} alt="" className="h-5 w-5" />
        ) : (
          <span className="h-3 w-3 rounded-full" />
        )}
      </span>
      {ticker}
      <IconChevronDown />
    </div>
  );
}
