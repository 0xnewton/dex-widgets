import { useEffect, useMemo, useState, useCallback } from "react";
import type { SolanaToken } from "@lib/types";
import type { QuoteResponse } from "@jup-ag/api";
import { useTokens } from "@/hooks/useTokens";
import { useTokenBalance } from "@/hooks/useTokenBalance";
import { getUSDValue } from "@lib/utils/tokens";
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect";
import { jup } from "@/api/jup";
import { useBridgedWallet } from "./useBridgedWallet";

export type UseSwapOptions = {
  debounceMs?: number;
  initialInputMintId?: string;
  initialOutputMintId?: string;
};

export const useSwap = (opts: UseSwapOptions = {}) => {
  const { debounceMs = 250, initialInputMintId, initialOutputMintId } = opts;

  const { tokens } = useTokens();
  const { connected, pubkey, connect } = useBridgedWallet();

  // core state
  const [inputMint, setInputMint] = useState<SolanaToken | null>(null);
  const [outputMint, setOutputMint] = useState<SolanaToken | null>(null);
  const [sellAmt, setSellAmt] = useState(0);
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [refetching, setRefetching] = useState(false);

  // balances (assumes hook may return a `refetch` method)
  const {
    data: inputTokenBalance,
    loading: inputBalanceLoading,
    refetch: refetchInputBalance,
  } = useTokenBalance(pubkey ?? undefined, inputMint?.id);

  const {
    data: outputTokenBalance,
    loading: outputBalanceLoading,
    refetch: refetchOutputBalance,
  } = useTokenBalance(pubkey ?? undefined, outputMint?.id);

  // initialize defaults or specific mints
  useEffect(() => {
    if (!tokens.length) return;
    const byId = new Map(tokens.map((t) => [t.id, t]));

    if (!inputMint) {
      const chosen =
        (initialInputMintId && byId.get(initialInputMintId)) || tokens[0];
      setInputMint(chosen ?? null);
    }
    if (!outputMint) {
      const chosen =
        (initialOutputMintId && byId.get(initialOutputMintId)) ||
        tokens[1] ||
        tokens[0];
      setOutputMint(chosen ?? null);
    }
  }, [tokens, inputMint, outputMint, initialInputMintId, initialOutputMintId]);

  // derived
  const inputMintUsdValue = inputMint
    ? getUSDValue(Number(sellAmt), inputMint)
    : 0;

  const { outputMintUsdValue, buyAmt } = useMemo((): {
    outputMintUsdValue: number;
    buyAmt: number;
  } => {
    if (sellAmt === 0 || !quote) return { outputMintUsdValue: 0, buyAmt: 0 };
    const out =
      quote.outAmount && outputMint?.decimals
        ? Number(quote.outAmount) / 10 ** outputMint.decimals
        : 0;
    return {
      outputMintUsdValue: outputMint ? getUSDValue(out, outputMint) : 0,
      buyAmt: out,
    };
  }, [quote, outputMint, sellAmt]);

  const percentChange =
    sellAmt > 0 && inputMintUsdValue > 0
      ? ((outputMintUsdValue - inputMintUsdValue) / inputMintUsdValue) * 100
      : NaN;

  const costOfInputMintInOutputMint = useMemo(() => {
    const inUsd = inputMint?.usdPrice || 0;
    const outUsd = outputMint?.usdPrice || 0;
    if (!inUsd || !outUsd) return "0";
    return (inUsd / outUsd).toFixed(7);
  }, [inputMint?.usdPrice, outputMint?.usdPrice]);

  // debounced quote fetch (background auto-update)
  useDebouncedEffect(
    async (signal) => {
      if (
        !inputMint ||
        !outputMint ||
        !inputMint.decimals ||
        !outputMint.decimals ||
        sellAmt <= 0
      ) {
        setLoadingQuote(false);
        setQuote(null);
        return;
      }
      try {
        const q = await jup.getQuote({
          inputMint: inputMint.id,
          outputMint: outputMint.id,
          amount: Math.round(Number(sellAmt) * 10 ** inputMint.decimals),
          dynamicSlippage: true,
          slippageBps: 50,
        });
        if (signal.aborted) return;
        setQuote(q);
      } catch {
        if (signal.aborted) return;
        setQuote(null);
      } finally {
        if (!signal.aborted) setLoadingQuote(false);
      }
    },
    [inputMint, outputMint, sellAmt],
    debounceMs,
    { leading: () => setLoadingQuote(true) }
  );

  // manual refetchers
  const refetchQuote = useCallback(async () => {
    if (
      !inputMint ||
      !outputMint ||
      !inputMint.decimals ||
      !outputMint.decimals ||
      sellAmt <= 0
    ) {
      setQuote(null);
      return null;
    }
    setLoadingQuote(true);
    try {
      const q = await jup.getQuote({
        inputMint: inputMint.id,
        outputMint: outputMint.id,
        amount: Math.round(Number(sellAmt) * 10 ** inputMint.decimals),
        dynamicSlippage: true,
        slippageBps: 50,
      });
      setQuote(q);
      return q;
    } catch (e) {
      setQuote(null);
      return null;
    } finally {
      setLoadingQuote(false);
    }
  }, [inputMint, outputMint, sellAmt]);

  const refetchBalances = useCallback(async () => {
    await Promise.allSettled([refetchInputBalance(), refetchOutputBalance()]);
  }, [refetchInputBalance, refetchOutputBalance]);

  const refetch = useCallback(async () => {
    setRefetching(true);
    await Promise.allSettled([refetchQuote(), refetchBalances()]);
    setRefetching(false);
  }, [refetchQuote, refetchBalances]);

  const onSwap = useCallback(() => {
    if (!pubkey || !connected) {
      return connect();
    }
    if (!quote) return;
    console.log("TODO: perform swap with quote", quote);
  }, [pubkey, connected, quote, connect]);

  return {
    // state
    inputMint,
    outputMint,
    sellAmt,
    setSellAmt,
    setInputMint,
    setOutputMint,

    // balances
    inputTokenBalance,
    outputTokenBalance,
    inputBalanceLoading,
    outputBalanceLoading,

    // quote & derived
    quote,
    loadingQuote,
    buyAmt,
    inputMintUsdValue,
    outputMintUsdValue,
    percentChange,
    costOfInputMintInOutputMint,

    // refetchers
    refetchQuote,
    refetchBalances,
    refetch,
    refetching,

    // swap
    onSwap,

    pubkey,
    connected,
  };
};
