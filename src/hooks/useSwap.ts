import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import type { SolanaToken } from "@lib/types";
import type { QuoteResponse } from "@jup-ag/api";
import { useTokens } from "@/hooks/useTokens";
import { useTokenBalance } from "@/hooks/useTokenBalance";
import { getUSDValue } from "@lib/utils/tokens";
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect";
import { jup } from "@/api/jup";
import { useBridgedWallet } from "./useBridgedWallet";
import { apiClient } from "@/api/internal";
import type { SwapInstructionsRequest } from "@/api/internal/modules/swap/models";
import { WALLET_HOST_ORIGIN, WIDGET_SOURCE } from "@lib/config";

export type UseSwapOptions = {
  debounceMs?: number;
  initialInputMintId?: string;
  initialOutputMintId?: string;
};

type SignTxResult = {
  // base64-encoded *signed* tx (with signatures attached)
  signedTxBase64: string;
  // top-level signature (for UX / explorers)
  signatureBase58?: string;
};

export const useSwap = (opts: UseSwapOptions = {}) => {
  const callCounter = useRef(0);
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

  const getUnsignedTx = useCallback(
    async (payload: SwapInstructionsRequest) => {
      const res = await apiClient.swap.getSwapInstructions(payload);
      return res;
    },
    []
  );

  const signWithWalletHost = useCallback(
    (txBase64: string): Promise<SignTxResult> =>
      new Promise((resolve, reject) => {
        const id = crypto.randomUUID();

        const onMessage = (ev: MessageEvent) => {
          if (ev.origin !== WALLET_HOST_ORIGIN) return;
          const msg = ev.data;
          if (!msg || msg.source !== "HOST") return;
          if (msg.type !== "WALLET/SIGN_TX_RESULT") return;
          if (msg.id !== id) return;

          window.removeEventListener("message", onMessage);
          if (msg.ok) {
            resolve({
              signedTxBase64: msg.signedTxBase64,
              signatureBase58: msg.signatureBase58,
            });
          } else {
            reject(new Error(msg.error || "Sign failed"));
          }
        };

        window.addEventListener("message", onMessage);

        window.parent.postMessage(
          {
            id,
            source: WIDGET_SOURCE,
            type: "WALLET/SIGN_TX",
            payload: { serializedTxBase64: txBase64 },
          },
          WALLET_HOST_ORIGIN
        );
      }),
    [window.parent, WALLET_HOST_ORIGIN]
  );

  const executeOnServer = useCallback(
    async (params: { signedTxBase64: string }) => {
      console.log("executeOnServer", params);
      return { signature: "yo" };
    },
    []
  );

  const onSwap = useCallback(async () => {
    console.log("onSwap", {
      pubkey,
      connected,
      inputMint,
      outputMint,
      sellAmt,
    });
    if (!pubkey || !connected) {
      return connect();
    }

    if (
      !inputMint ||
      !outputMint ||
      !inputMint.decimals ||
      !outputMint.decimals ||
      sellAmt <= 0
    ) {
      return;
    }

    const myTurn = ++callCounter.current;
    const { instructions, quote: finalQuote } = await getUnsignedTx({
      userPublicKey: pubkey,
      inputMint: inputMint.id,
      outputMint: outputMint.id,
      amount: Math.round(Number(sellAmt) * 10 ** inputMint.decimals),
      dynamicSlippage: true,
      slippageBps: 50,
    });
    console.log("got unsigned tx", {
      instructions,
      finalQuote,
    });
    if (myTurn !== callCounter.current) throw new Error("Superseded");
    console.log("signing with wallet host");
    const { signedTxBase64 } = await signWithWalletHost(instructions.txBase64);
    console.log("got signed tx", { signedTxBase64 });
    if (myTurn !== callCounter.current) throw new Error("Superseded");

    await executeOnServer({ signedTxBase64 });
    if (myTurn !== callCounter.current) throw new Error("Superseded");

    return "foobar";
  }, [
    pubkey,
    connected,
    inputMint,
    outputMint,
    sellAmt,
    connect,
    getUnsignedTx,
    signWithWalletHost,
    executeOnServer,
  ]);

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
