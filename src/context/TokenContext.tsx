import {
  createContext,
  type PropsWithChildren,
  useCallback,
  useEffect,
  useState,
} from "react";
import type { SolanaToken } from "@/lib/types";
import { jup } from "@/api/jup";

type State = {
  tokens: SolanaToken[];
  byMint: Map<string, SolanaToken>;
  lastUpdated?: number;
  isLoading: boolean;
  error?: string;
};
type Ctx = State & {
  refresh: (tag?: string) => Promise<void>;
  search: (q: string) => Promise<SolanaToken[]>;
  getByMint: (mint: string) => SolanaToken | undefined;
};

export type TokensCtx = Ctx; // re-exported for hook typing
export const TokensContext = createContext<TokensCtx | null>(null);

export function TokensProvider({
  children,
  defaultTag = "verified",
}: PropsWithChildren<{ defaultTag?: string }>) {
  const [state, setState] = useState<State>({
    tokens: [],
    byMint: new Map(),
    isLoading: false,
  });

  const index = (list: SolanaToken[]) => {
    const m = new Map<string, SolanaToken>();
    for (const t of list) m.set(t.id, t);
    return m;
  };

  const refresh = useCallback(
    async (tag: string = defaultTag) => {
      console.log("Refreshing tokens with tag", tag);
      setState((s) => ({ ...s, isLoading: true, error: undefined }));
      try {
        const tokens = await jup.getTokens({ tag, limit: 100 });
        console.log(`Fetched ${tokens.length} tokens`);
        setState({
          tokens,
          byMint: index(tokens),
          isLoading: false,
          lastUpdated: Date.now(),
        });
      } catch (e) {
        setState((s) => ({
          ...s,
          isLoading: false,
          error: e?.message ?? "fetch_failed",
        }));
      }
    },
    [defaultTag]
  );

  const search = useCallback(
    async (q: string) => {
      if (!q.trim()) return state.tokens;
      const tokens = await jup.searchTokens(q);
      return tokens;
    },
    [state.tokens]
  );

  const getByMint = useCallback(
    (m: string) => state.byMint.get(m),
    [state.byMint]
  );

  useEffect(() => {
    refresh().catch(() => {});
  }, [refresh]);

  const value: TokensCtx = { ...state, refresh, search, getByMint };
  return (
    <TokensContext.Provider value={value}>{children}</TokensContext.Provider>
  );
}
