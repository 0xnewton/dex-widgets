import { cn } from "@lib/utils";
import { Input, type InputSize } from "./Input";
import React, { forwardRef, useEffect, useState } from "react";
import { formatWithCommas } from "@lib/utils/numbers";

type NumberFieldProps = Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "value" | "type" | "onChange"
> & {
  customSize?: InputSize;
  /** You can pass a number or a string; we preserve strings while editing. */
  value?: number | string;
  /** Preferred callback: parsed number (or null) + raw string. */
  onValueChange?: (n: number | null, raw: string) => void;
  /** Back-compat: if you must, we’ll still call onChange with normalized value. */
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
};

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(
  (
    {
      value,
      className,
      customSize = "md",
      inputMode = "decimal",
      onValueChange,
      onChange,
      onFocus,
      onBlur,
      ...props
    },
    ref
  ) => {
    const [editing, setEditing] = useState(false);
    const [raw, setRaw] = useState<string>(() =>
      value == null ? "" : String(value)
    );

    // Normalize user input: keep digits + single dot, "." -> "0."
    const normalize = (s: string) => {
      let x = s.replace(/[^0-9.]/g, "");
      const i = x.indexOf(".");
      if (i !== -1) x = x.slice(0, i + 1) + x.slice(i + 1).replace(/\./g, "");
      if (x === ".") x = "0.";
      return x;
    };

    // parse number (but allow unfinished like "0.")
    const toNumber = (s: string): number | null => {
      if (s === "" || s === "." || s === "0.") return null;
      const n = Number(s);
      return Number.isFinite(n) ? n : null;
    };

    // Keep local `raw` in sync with prop when not editing
    useEffect(() => {
      if (editing) return;
      const next = value == null ? "" : String(value);
      setRaw(next);
    }, [value, editing]);

    const emit = (
      nextRaw: string,
      originalEvent?: React.ChangeEvent<HTMLInputElement>
    ) => {
      const parsed = toNumber(nextRaw);
      onValueChange?.(parsed, nextRaw);

      if (onChange) {
        // Create a synthetic event with corrected target.value
        const e = {
          ...(originalEvent ?? ({} as any)),
          target: { ...(originalEvent?.target ?? ({} as any)), value: nextRaw },
          currentTarget: {
            ...(originalEvent?.currentTarget ?? ({} as any)),
            value: nextRaw,
          },
        } as React.ChangeEvent<HTMLInputElement>;
        onChange(e);
      }
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const nextRaw = normalize(e.target.value);
      setRaw(nextRaw);
      emit(nextRaw, e);
    };

    const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
      setEditing(true);
      onFocus?.(e);
    };

    const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      // If user leaves a trailing ".", commit it to "0" (e.g., "12." -> "12.0")
      let nextRaw = raw;
      if (nextRaw.endsWith(".")) nextRaw = nextRaw + "0";
      setRaw(nextRaw);
      emit(nextRaw);
      setEditing(false);
      onBlur?.(e);
    };

    return (
      <Input
        ref={ref}
        type="text" // critical: allow leading "."
        inputMode={inputMode} // numeric keyboard with dot on mobile
        value={formatWithCommas(raw)} // render the local string, not the numeric prop
        onChange={handleChange}
        onFocus={handleFocus}
        onBlur={handleBlur}
        className={cn(
          "bg-transparent text-right font-bold tracking-tight text-white outline-none border-none placeholder:text-zinc-500",
          className
        )}
        customSize={customSize}
        {...props}
      />
    );
  }
);
NumberField.displayName = "NumberField";
