import { cn } from "@lib/utils";
import { Input, type InputSize } from "./Input";
import { forwardRef } from "react";

export const NumberField = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { customSize?: InputSize }
>(({ value, className, customSize = "md", ...props }, ref) => {
  return (
    <Input
      ref={ref}
      customSize={customSize}
      inputMode="decimal"
      value={value}
      onChange={(e) => {
        const v = e.target.value.replace(/[^0-9.]/g, "");
        props.onChange?.({
          ...e,
          target: { ...e.target, value: v },
        });
      }}
      className={cn(
        "bg-transparent text-right font-bold tracking-tight text-white outline-none border-none placeholder:text-zinc-500",
        className
      )}
      {...props}
    />
  );
});
