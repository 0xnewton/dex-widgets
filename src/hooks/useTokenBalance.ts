import { PublicKey } from "@solana/web3.js";
import { useSolanaConnection } from "@/context/SolanaConnectionProvider";
import {
  getNativeSolBalance,
  getTokenBalance,
  type TokenBalance,
} from "@/lib/web3/solana/balances";
import { useCallback, useEffect, useRef, useState } from "react";

export const useTokenBalance = (
  ownerBase58?: string,
  mintBase58?: string,
  {
    commitment = "confirmed",
    refreshMs,
  }: {
    commitment?: "confirmed" | "finalized" | "processed";
    refreshMs?: number;
  } = {}
) => {
  const connection = useSolanaConnection();
  const [state, setState] = useState<{
    data: TokenBalance | null;
    loading: boolean;
    error: unknown | null;
  }>({ data: null, loading: false, error: null });

  // Use strings as the deps key (avoids PublicKey object identity weirdness)
  const key = `${ownerBase58 ?? ""}|${mintBase58 ?? ""}|${commitment}`;
  const bumpRef = useRef(0);

  const run = useCallback(async () => {
    if (!ownerBase58 || !mintBase58) {
      setState({ data: null, loading: false, error: null });
      return;
    }
    const owner = new PublicKey(ownerBase58);
    const mint = new PublicKey(mintBase58);
    const myBump = ++bumpRef.current;

    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data =
        mintBase58 === "So11111111111111111111111111111111111111112"
          ? await getNativeSolBalance(connection, owner, { commitment })
          : await getTokenBalance(connection, owner, mint, {
              commitment,
            });
      if (bumpRef.current === myBump)
        setState({ data, loading: false, error: null });
    } catch (err) {
      if (bumpRef.current === myBump)
        setState((s) => ({ ...s, loading: false, error: err }));
    }
  }, [connection, ownerBase58, mintBase58, commitment]);

  // Refetch whenever key changes
  useEffect(() => {
    // reset immediately so skeletons show while fetching the new one
    setState({ data: null, loading: true, error: null });
    run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // Optional polling
  useEffect(() => {
    if (!refreshMs) return;
    const id = setInterval(run, refreshMs);
    return () => clearInterval(id);
  }, [run, refreshMs]);

  return { ...state, refetch: run };
};
