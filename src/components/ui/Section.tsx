export function Section({
  title,
  children,
}: React.PropsWithChildren<{ title: string }>) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <div className="mb-3 text-sm text-zinc-400">{title}</div>
      {children}
    </div>
  );
}
