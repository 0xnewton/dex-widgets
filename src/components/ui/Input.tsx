import * as React from "react";
import { cn } from "@lib/utils";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, ...props }, ref) => {
  return (
    <input
      ref={ref}
      {...props}
      className={cn(
        "h-11 w-full rounded-xl bg-card text-fg placeholder:text-mutedFg/70",
        "border border-input px-3 outline-none focus:ring-2 focus:ring-ring",
        className
      )}
    />
  );
});
Input.displayName = "Input";
