import { cn } from "@lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...props}
      className={cn(
        "rounded-2xl bg-card border border-border shadow-soft",
        className
      )}
    />
  );
}
