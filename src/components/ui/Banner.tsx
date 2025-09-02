import { cn } from "@lib/utils";

export function Banner({
  children,
  variant = "warning" as const,
}: React.PropsWithChildren<{ variant?: "warning" | "success" | "error" }>) {
  const map = {
    warning: "bg-yellow-500/15 text-yellow-200 border-yellow-500/30",
    success: "bg-emerald-500/15 text-emerald-200 border-emerald-500/30",
    error: "bg-red-500/15 text-red-200 border-red-500/30",
  } as const;
  return (
    <div
      className={cn(
        "mt-4 w-full rounded-2xl border px-4 py-3 text-sm",
        map[variant]
      )}
    >
      {children}
    </div>
  );
}
