import { cn } from "@lib/utils";

export function Row({
  children,
  className,
}: React.PropsWithChildren<{ className?: string }>) {
  return (
    <div className={cn("flex items-center justify-between", className)}>
      {children}
    </div>
  );
}
