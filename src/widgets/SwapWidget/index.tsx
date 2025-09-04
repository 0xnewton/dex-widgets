import { useEffect, useMemo, useState } from "react";
import {
  Row,
  Badge,
  Button,
  Card,
  Section,
  IconSwap,
  TokenPill,
  NumberField,
  Banner,
  Divider,
  Modal,
  SkeletonBox,
} from "@ui";
import type { SolanaToken } from "@lib/types";
import TokenPicker from "../TokenPicker";
import { useTokens } from "@/hooks/useTokens";
import { getUSDValue } from "@lib/utils/tokens";
import { useDebouncedEffect } from "@/hooks/useDebouncedEffect";
import { jup } from "@/api/jup";
import type { QuoteResponse } from "@jup-ag/api";
import { useTokenBalance } from "@/hooks/useTokenBalance";
import { useBridgedWallet } from "@/hooks/useBridgedWallet";

export default function SwapWidget() {
  const {
    connected,
    pubkey,
    connecting,
    error,
    connect,
    disconnect,
    copyAddress,
  } = useBridgedWallet();
  const [quote, setQuote] = useState<QuoteResponse | null>(null);
  const [loadingQuote, setLoadingQuote] = useState(false);
  const [sellAmt, setSellAmt] = useState(0);
  const [inputMint, setInputMint] = useState<SolanaToken | null>(null);
  const [outputMint, setOutputMint] = useState<SolanaToken | null>(null);
  const [inputMintPickerOpen, setInputMintPickerOpen] = useState(false);
  const [outputMintPickerOpen, setOutputMintPickerOpen] = useState(false);
  const { tokens } = useTokens();
  const [rotatedSwapButton, setRotatedSwapButton] = useState(false);
  const { data: inputTokenBalance, loading: inputBalanceLoading } =
    useTokenBalance(pubkey ?? undefined, inputMint?.id);
  const { data: outputTokenBalance, loading: outputBalanceLoading } =
    useTokenBalance(pubkey ?? undefined, outputMint?.id);
  const inputMintUsdValue = inputMint
    ? getUSDValue(Number(sellAmt), inputMint)
    : 0;

  const { outputMintUsdValue, buyAmt } = useMemo((): {
    outputMintUsdValue: number;
    buyAmt: number;
  } => {
    if (sellAmt === 0 || !quote) return { outputMintUsdValue: 0, buyAmt: 0 };
    const outputMintUsdValue =
      outputMint?.decimals && quote.outAmount
        ? getUSDValue(
            Number(quote.outAmount) / 10 ** outputMint.decimals,
            outputMint
          )
        : 0;
    const buyAmt =
      quote.outAmount && outputMint?.decimals
        ? Number(quote.outAmount) / 10 ** outputMint.decimals
        : 0;
    return { outputMintUsdValue, buyAmt };
  }, [quote, outputMint, sellAmt]);

  const costOfInputMintInOutputMint = (
    (inputMint?.usdPrice || 0) / (outputMint?.usdPrice || 0)
  ).toFixed(7);
  const percentChange =
    ((outputMintUsdValue - inputMintUsdValue) / inputMintUsdValue) * 100;
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setSellAmt(Number(value));
  };

  useDebouncedEffect(
    async (signal) => {
      if (
        !inputMint ||
        !outputMint ||
        !inputMint.decimals ||
        !outputMint?.decimals ||
        sellAmt <= 0
      ) {
        setLoadingQuote(false);
        return;
      }
      try {
        const quote = await jup.getQuote({
          inputMint: inputMint.id,
          outputMint: outputMint.id,
          amount: Math.round(Number(sellAmt) * 10 ** inputMint.decimals),
          dynamicSlippage: true,
          slippageBps: 50,
        });
        setQuote(quote);
        if (signal.aborted) return;
      } catch (err) {
        if (signal.aborted) return;
        setQuote(null);
      } finally {
        if (!signal.aborted) setLoadingQuote(false);
      }
    },
    [inputMint, outputMint, sellAmt],
    250,
    {
      leading: () => setLoadingQuote(true),
    }
  );

  useEffect(() => {
    if (tokens.length && !inputMint) {
      setInputMint(tokens[0]);
    }
    if (tokens.length && !outputMint) {
      setOutputMint(tokens[1]);
    }
  }, [tokens, inputMint, outputMint]);

  const openTokenPicker = (isInput: boolean) => {
    if (isInput) setInputMintPickerOpen(true);
    else setOutputMintPickerOpen(true);
  };

  const onInputTokenSelect = (token: SolanaToken) => {
    setInputMint(token);
    setInputMintPickerOpen(false);
  };

  const onOutputTokenSelect = (token: SolanaToken) => {
    setOutputMint(token);
    setOutputMintPickerOpen(false);
  };

  const switchInputAndOutputTokens = () => {
    const prevInput = inputMint;
    setInputMint(outputMint);
    setOutputMint(prevInput);
    setSellAmt(buyAmt || 0);
    setRotatedSwapButton(!rotatedSwapButton);
  };

  const handleInputPreset = (type: "half" | "max") => () => {
    if (!inputTokenBalance?.uiAmount) return;
    setSellAmt(
      type === "half"
        ? inputTokenBalance.uiAmount / 2
        : inputTokenBalance.uiAmount
    );
  };

  return (
    <div className="min-h-screen w-full bg-bg text-zinc-100 p-6">
      <div className="mx-auto max-w-xl">
        <Row className="mb-3">
          <Badge tooltip="Automatically adjusts slippage to maximize trade success and minimize cost.">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />{" "}
            Ultra V2
          </Badge>
          <Button size="icon" variant="ghost" aria-label="Refresh">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke-width="1.5"
              stroke="currentColor"
              className="size-6 text-white hover:opacity-95"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0 3.181 3.183a8.25 8.25 0 0 0 13.803-3.7M4.031 9.865a8.25 8.25 0 0 1 13.803-3.7l3.181 3.182m0-4.991v4.99"
              />
            </svg>
          </Button>
        </Row>

        <Card className="p-4 md:p-6">
          <Section
            title="Selling"
            actions={
              <div className="flex items-center gap-2 justify-end text-[11px] text-zinc-400 mb-1">
                <span className="inline-flex items-center gap-1">
                  <svg className="h-3 w-3" viewBox="0 0 24 24">
                    <rect
                      x="3"
                      y="6"
                      width="18"
                      height="12"
                      rx="2"
                      stroke="currentColor"
                      fill="none"
                    />
                  </svg>{" "}
                  {inputTokenBalance?.uiAmount || 0}{" "}
                  {inputMint?.symbol || "TOKENS"}
                </span>
                <Button
                  size="xs"
                  variant="outline"
                  className="text-zinc-400"
                  onClick={handleInputPreset("half")}
                >
                  HALF
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  className="text-zinc-400"
                  onClick={handleInputPreset("max")}
                >
                  MAX
                </Button>
              </div>
            }
          >
            <Row>
              <div className="flex items-center gap-3">
                <Button
                  variant="unstyled"
                  aria-label="Select token"
                  onClick={() => openTokenPicker(true)}
                >
                  {inputMint ? (
                    <TokenPill
                      variant="button"
                      ticker={inputMint.symbol}
                      iconUrl={inputMint.icon}
                    />
                  ) : (
                    "Select Token"
                  )}
                </Button>
              </div>
              <div className="text-right">
                <NumberField
                  value={sellAmt}
                  onChange={handleInputChange}
                  customSize="xl"
                  className="pr-0"
                />
                <div className="text-sm text-zinc-500">
                  {inputMint ? `$${inputMintUsdValue}` : null}
                </div>
              </div>
            </Row>
          </Section>

          {/* Swap icon */}
          <div className="flex justify-center -translate-y-3 mb-[-24px]">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Swap"
              onClick={switchInputAndOutputTokens}
            >
              <div className="rounded-full bg-bg p-2 ring-1 ring-zinc-700">
                <IconSwap
                  className={`transition-transform duration-300 ${
                    rotatedSwapButton ? "rotate-180" : "rotate-0"
                  }`}
                />
              </div>
            </Button>
          </div>

          {/* Buying */}
          <Section
            title="Buying"
            actions={
              <div className="flex items-center gap-2 justify-end text-[11px] text-zinc-400 mb-1">
                <span className="inline-flex items-center gap-1">
                  <svg className="h-3 w-3" viewBox="0 0 24 24">
                    <rect
                      x="3"
                      y="6"
                      width="18"
                      height="12"
                      rx="2"
                      stroke="currentColor"
                      fill="none"
                    />
                  </svg>{" "}
                  {outputTokenBalance?.uiAmount || 0}{" "}
                  {outputMint?.symbol || "TOKENS"}
                </span>
              </div>
            }
          >
            <Row>
              <div className="flex items-center gap-3">
                <Button
                  variant="unstyled"
                  aria-label="Select token"
                  onClick={() => openTokenPicker(false)}
                >
                  {outputMint ? (
                    <TokenPill
                      variant="button"
                      ticker={outputMint.symbol}
                      iconUrl={outputMint.icon}
                    />
                  ) : (
                    "Select Token"
                  )}
                </Button>
              </div>
              <div className="text-right">
                {loadingQuote ? (
                  <>
                    <SkeletonBox className="h-10 w-32 mb-2" />
                    <SkeletonBox className="h-4 w-20 ml-auto" />
                  </>
                ) : (
                  <>
                    <NumberField
                      value={buyAmt}
                      disabled={true}
                      customSize="xl"
                      className="pr-0"
                    />
                    <div className="text-sm text-zinc-500">{`$${outputMintUsdValue}${
                      isNaN(percentChange)
                        ? ""
                        : " (" + percentChange.toFixed(2) + "%)"
                    }`}</div>
                  </>
                )}
              </div>
            </Row>
          </Section>

          <Banner>Insufficient USDC</Banner>

          <Divider />

          {/* Footer rate row */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-400">
            <div>
              <span className="text-zinc-300">Rate</span>{" "}
              <span className="text-white">
                1 {inputMint?.symbol || "Token"}
              </span>{" "}
              ≈ {costOfInputMintInOutputMint}{" "}
              <span className="text-white">
                {outputMint?.symbol || "Token"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Badge>
                <span className="inline-flex h-3 w-3 items-center justify-center rounded-full bg-emerald-400" />{" "}
                Metis v1.6
              </Badge>
              <Badge>0.1% FEE</Badge>
            </div>
          </div>
        </Card>

        {/* Action */}
        <Button className="mt-4 w-full" variant="primary" size="lg">
          Swap
        </Button>
      </div>

      <Modal
        open={inputMintPickerOpen}
        onClose={() => setInputMintPickerOpen(false)}
        variant="inner"
      >
        <TokenPicker
          onSelect={onInputTokenSelect}
          exclude={[outputMint?.id || ""]}
        />
      </Modal>
      <Modal
        open={outputMintPickerOpen}
        onClose={() => setOutputMintPickerOpen(false)}
        variant="inner"
      >
        <TokenPicker
          onSelect={onOutputTokenSelect}
          exclude={[inputMint?.id || ""]}
        />
      </Modal>
    </div>
  );
}
