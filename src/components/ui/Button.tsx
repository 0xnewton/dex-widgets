import React from "react";
import type { JSX } from "react";
import { cn } from "@lib/utils";

type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "destructive"
  | "unstyled";
type ButtonSize = "xs" | "sm" | "md" | "lg" | "icon";

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  as?: keyof JSX.IntrinsicElements;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
};

const base = cn(
  "inline-flex items-center justify-center gap-2 font-medium transition",
  "focus-visible:ring-2 focus-visible:ring-offset-0",
  "disabled:opacity-60 disabled:pointer-events-none",
  "select-none cursor-pointer", // always show pointer
  "hover:brightness-105 shadow-soft" // subtle feedback
);

const variants: Record<ButtonVariant, string> = {
  primary:
    "bg-primary text-primary-fg hover:opacity-95 active:opacity-90 shadow-soft ",
  secondary:
    "bg-secondary text-secondary-fg hover:opacity-95 active:opacity-90 shadow-soft ",
  outline:
    "bg-transparent text-fg border border-border hover:bg-card shadow-soft ",
  ghost: "bg-transparent text-fg hover:opacity-95",
  destructive:
    "bg-destructive text-destructive-fg hover:opacity-95 active:opacity-90 shadow-soft ",
  unstyled: "",
};

const sizes: Record<ButtonSize, string> = {
  xs: "h-8 px-2 text-sm rounded-lg",
  sm: "h-9 px-3 text-sm rounded-xl",
  md: "h-11 px-4 text-sm rounded-xl",
  lg: "h-12 px-5 text-base rounded-2xl",
  icon: "h-10 w-10 rounded-xl",
};

function Spinner() {
  return (
    <svg
      className="h-4 w-4 animate-spin"
      viewBox="0 0 24 24"
      fill="none"
      role="img"
      aria-label="loading"
    >
      <circle
        className="opacity-25"
        cx="12"
        cy="12"
        r="10"
        stroke="currentColor"
        strokeWidth="4"
      />
      <path
        className="opacity-75"
        fill="currentColor"
        d="M4 12a8 8 0 018-8v4A4 4 0 008 12H4z"
      />
    </svg>
  );
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "primary",
      size = "md",
      loading = false,
      disabled,
      children,
      as,
      leftIcon,
      rightIcon,
      ...props
    },
    ref
  ) => {
    const Comp: any = as ?? "button";
    const isDisabled = disabled || loading;
    const style =
      variant === "unstyled"
        ? undefined
        : cn(base, variants[variant], sizes[size], className);
    return (
      <Comp ref={ref} className={style} disabled={isDisabled} {...props}>
        {loading ? <Spinner /> : leftIcon}
        {size !== "icon" && <span>{children}</span>}
        {!loading && rightIcon}
      </Comp>
    );
  }
);
Button.displayName = "Button";
