import { useTokens } from "@/hooks/useTokens";
import type { SolanaToken } from "@lib/types";
import { cn } from "@lib/utils";
import { Input, Spinner } from "@ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

type Props = {
  onSelect: (token: SolanaToken) => void;
  /** Mint addresses to exclude */
  exclude?: string[];
  /** Minimum chars before hitting remote search; set 0 to always search */
  minSearchChars?: number;
  /** Optional: supply a custom empty message */
  emptyText?: string;
};

const TokenPicker = ({
  onSelect,
  exclude,
  minSearchChars = 2,
  emptyText = "No tokens found",
}: Props) => {
  const { tokens, search, isLoading } = useTokens();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SolanaToken[]>([]);
  const [active, setActive] = useState(0);

  const inputRef = useRef<HTMLInputElement>(null);
  const itemRefs = useRef<Array<HTMLLIElement | null>>([]);

  const excludeSet = useMemo(() => new Set(exclude ?? []), [exclude]);

  // Basic filter for the local list (fallback & initial)
  const filterLocal = useCallback(
    (q: string) => {
      const needle = q.trim().toLowerCase();
      const base = tokens.filter((t) => !excludeSet.has(t.id));
      if (!needle) return base;
      return base.filter(
        (t) =>
          t.symbol.toLowerCase().includes(needle) ||
          t.name.toLowerCase().includes(needle) ||
          t.id.toLowerCase().includes(needle)
      );
    },
    [tokens, excludeSet]
  );

  // Debounced search (remote via Jupiter when query long enough), otherwise local
  useEffect(() => {
    let cancelled = false;
    const doWork = async () => {
      if (query.trim().length >= minSearchChars) {
        try {
          const remote = await search(query);
          if (!cancelled) {
            const filtered = remote.filter((t) => !excludeSet.has(t.id));
            setResults(filtered);
            setActive(0);
            return;
          }
        } catch {
          // fall back to local on failure
        }
      }
      if (!cancelled) {
        setResults(filterLocal(query));
        setActive(0);
      }
    };
    const id = setTimeout(doWork, 180); // small debounce
    return () => {
      cancelled = true;
      clearTimeout(id);
    };
  }, [query, search, filterLocal, excludeSet, minSearchChars]);

  useEffect(() => {
    setResults(filterLocal(""));
    setActive(0);
    setQuery("");
    const id = setTimeout(() => inputRef.current?.focus(), 0);
    return () => clearTimeout(id);
  }, [filterLocal]);

  useEffect(() => {
    const el = itemRefs.current[active];
    el?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!results.length) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => Math.min(i + 1, results.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const t = results[active];
      if (t) {
        onSelect(t);
      }
    }
  };

  return (
    <div className="relative z-10 w-full max-w-sm rounded-2xl bg-slate-900 border border-white/10 p-5 shadow-2xl">
      <div className="px-4 pt-4">
        <div className="relative">
          <Input
            ref={inputRef}
            value={query}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
              setQuery(e.target.value)
            }
            onKeyDown={onKeyDown}
            placeholder="Search by symbol, name, or mint…"
            className="pl-9"
            autoComplete="off"
          />
          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 opacity-60">
            <svg viewBox="0 0 24 24" className="h-4 w-4 text-zinc-400">
              <circle
                cx="11"
                cy="11"
                r="7"
                stroke="currentColor"
                strokeWidth="2"
                fill="none"
              />
              <path d="m21 21-4.2-4.2" stroke="currentColor" strokeWidth="2" />
            </svg>
          </span>
        </div>
      </div>

      <div className="px-1 pb-4">
        <ul
          role="listbox"
          aria-label="Token results"
          className="mt-3 max-h-96 overflow-y-auto rounded-xl border border-zinc-800 bg-zinc-900/40"
        >
          {isLoading && !results.length ? (
            <div className="flex flex-col items-center gap-3 px-4 py-6">
              <Spinner className="text-white" />
              <div className="text-sm text-zinc-400">Loading tokens...</div>
            </div>
          ) : results.length ? (
            results.map((t, i) => (
              <li
                key={t.id}
                ref={(el) => {
                  itemRefs.current[i] = el;
                }}
                role="option"
                aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  onSelect(t);
                }}
                className={cn(
                  "flex cursor-pointer items-center gap-3 px-3 py-2",
                  i === active ? "bg-zinc-800/70" : "hover:bg-zinc-800/40"
                )}
              >
                <span className="inline-flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-zinc-700">
                  {t.icon ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={t.icon} alt="" className="h-7 w-7" />
                  ) : (
                    <span className="h-3 w-3 rounded-full bg-zinc-400" />
                  )}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-medium text-zinc-100">
                    {t.symbol}
                  </div>
                  <div className="truncate text-xs text-zinc-400">{t.name}</div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  {t.tags?.includes("verified") && (
                    <span className="rounded-full border border-emerald-600/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] text-emerald-300">
                      verified
                    </span>
                  )}
                </div>
              </li>
            ))
          ) : (
            <li className="px-4 py-6 text-center text-sm text-zinc-400">
              {emptyText}
            </li>
          )}
        </ul>
      </div>
    </div>
  );
};

export default TokenPicker;
