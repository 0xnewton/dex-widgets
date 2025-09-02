import { cn } from "@lib/utils";

export function NumberField({
  value,
  onChange,
  placeholder,
  className,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <input
      inputMode="decimal"
      placeholder={placeholder}
      value={value}
      onChange={(e) => {
        const v = e.target.value.replace(/[^0-9.]/g, "");
        onChange(v);
      }}
      className={cn(
        "w-full bg-transparent text-right text-4xl font-bold tracking-tight text-white outline-none placeholder:text-zinc-500",
        className
      )}
    />
  );
}
