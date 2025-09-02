import { Row } from "./Row";

export function Section({
  title,
  children,
  actions,
}: React.PropsWithChildren<{ title: string; actions?: React.ReactNode }>) {
  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-4">
      <Row>
        <div className="mb-3 text-sm text-zinc-400">{title}</div>
        <div className="ml-auto flex items-center gap-2">{actions}</div>
      </Row>
      {children}
    </div>
  );
}
