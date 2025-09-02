import { Button } from "@ui";
import { useEffect, type PropsWithChildren } from "react";

type ModalVariant = "default" | "inner";

export const Modal = ({
  open,
  onClose,
  title,
  children,
  variant = "default",
}: PropsWithChildren<{
  open: boolean;
  onClose: () => void;
  title?: string;
  variant?: ModalVariant;
}>) => {
  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div
        className={`relative z-10 w-full max-w-sm rounded-2xl bg-slate-900 border border-white/10 shadow-2xl ${
          variant === "inner" ? "p-0" : "p-5"
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">{title ?? ""}</h2>
          <Button
            variant="ghost"
            onClick={onClose}
            className="text-slate-400 hover:text-white"
          >
            ✕
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
};
