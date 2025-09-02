import { cn } from "@lib/utils";
import { Tooltip } from "./ToolTip";

export interface BadgeProps {
  className?: string;
  tooltip?: string;
  children: React.ReactNode;
}

export function Badge({ children, className, tooltip }: BadgeProps) {
  const content = (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-zinc-700 px-2 py-1 text-[11px] text-zinc-300",
        className
      )}
    >
      {children}
    </span>
  );

  return tooltip ? <Tooltip message={tooltip}>{content}</Tooltip> : content;
}
