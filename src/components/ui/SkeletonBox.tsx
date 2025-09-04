import { cn } from "@/lib/utils";

export const SkeletonBox = ({ className }: { className?: string }) => {
  return (
    <div
      className={cn(
        "animate-pulse rounded-md bg-zinc-700/70",
        "h-6 w-20",
        className
      )}
    />
  );
};
