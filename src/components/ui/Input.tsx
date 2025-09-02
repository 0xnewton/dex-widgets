import * as React from "react";
import { cn } from "@lib/utils";

export type InputSize = "sm" | "md" | "lg" | "xl";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { customSize?: InputSize }
>(({ className, customSize = "md", ...props }, ref) => {
  const inputSizes: Record<InputSize, string> = {
    sm: "h-9 text-sm px-2",
    md: "h-11 text-base px-3",
    lg: "h-12 text-2xl px-4",
    xl: "h-13 text-3xl px-5",
  };

  return (
    <input
      ref={ref}
      {...props}
      className={cn(
        "w-full rounded-xl bg-card text-fg placeholder:text-mutedFg/70",
        "border border-input outline-none focus:ring-2 focus:ring-ring",
        "disabled:cursor-not-allowed",
        inputSizes[customSize as InputSize],
        className
      )}
    />
  );
});
Input.displayName = "Input";
