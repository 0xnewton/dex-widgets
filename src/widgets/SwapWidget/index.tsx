import { use, useMemo, useState } from "react";
import {
  Row,
  Badge,
  Button,
  Card,
  Section,
  IconSwap,
  TokenPill,
  NumberField,
  Divider,
  Modal,
  SkeletonBox,
} from "@ui";
import type { SolanaToken } from "@lib/types";
import TokenPicker from "../TokenPicker";
import { useSwap } from "@/hooks/useSwap";
import { formatWithCommas } from "@lib/utils/numbers";
import { cn } from "@lib/utils";

const SwapWidget = () => {
  const {
    inputMint,
    outputMint,
    sellAmt,
    setSellAmt,
    setInputMint,
    setOutputMint,
    inputTokenBalance,
    outputTokenBalance,
    loadingQuote,
    buyAmt,
    inputMintUsdValue,
    outputMintUsdValue,
    percentChange,
    costOfInputMintInOutputMint,
    refetch,
    onSwap,
    pubkey,
    connected,
    quote,
    refetching,
  } = useSwap({ debounceMs: 250 });
  const [rotatedSwapButton, setRotatedSwapButton] = useState(false);
  const [inputMintPickerOpen, setInputMintPickerOpen] = useState(false);
  const [outputMintPickerOpen, setOutputMintPickerOpen] = useState(false);
  const handleInputPreset = (type: "half" | "max") => () => {
    if (!inputTokenBalance?.uiAmount) {
      return;
    }
    setSellAmt(
      type === "half"
        ? inputTokenBalance.uiAmount / 2
        : inputTokenBalance.uiAmount
    );
  };
  const handleInputChange = (value: number | null) => {
    setSellAmt(value ?? 0);
  };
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
  const switchTokens = () => {
    const prev = inputMint;
    setInputMint(outputMint);
    setOutputMint(prev);
    setSellAmt(buyAmt || 0);
    setRotatedSwapButton((v) => !v);
  };

  const { isSwapButtonClickable, swapMessage } = useMemo(() => {
    const availableUi = inputTokenBalance?.uiAmount ?? 0;
    const hasWallet = !!pubkey && connected;
    const hasBalance = sellAmt <= availableUi;
    const validQuote =
      !!quote && Number(quote.inAmount) > 0 && Number(quote.outAmount) > 0;

    let swapMessage: string;
    if (!hasWallet) {
      swapMessage = "Connect wallet";
    } else if (sellAmt <= 0) {
      swapMessage = "Enter an amount";
    } else if (loadingQuote && !quote) {
      swapMessage = "Loading";
    } else if (!hasBalance) {
      swapMessage = "Insufficient balance";
    } else {
      swapMessage = "Swap";
    }

    const canSwap =
      !!inputMint &&
      !!outputMint &&
      sellAmt > 0 &&
      !loadingQuote &&
      validQuote &&
      hasWallet &&
      hasBalance &&
      buyAmt > 0;

    const isSwapButtonClickable = canSwap || !hasWallet;

    return {
      isSwapButtonClickable,
      canSwap,
      swapMessage,
      availableUi,
      hasWallet,
      hasBalance,
      validQuote,
    };
  }, [
    inputMint,
    outputMint,
    sellAmt,
    loadingQuote,
    quote,
    buyAmt,
    pubkey,
    connected,
    inputTokenBalance,
  ]);

  return (
    <div className="min-h-screen w-full bg-bg text-zinc-100 p-6">
      <div className="mx-auto max-w-xl">
        <Row className="mb-3">
          <Badge tooltip="Automatically adjusts slippage to maximize trade success and minimize cost.">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />{" "}
            Ultra V2
          </Badge>
          <Button
            size="icon"
            variant="ghost"
            aria-label="Refresh"
            onClick={refetch}
            className="hover:bg-zinc-900"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              stroke-width="1.5"
              stroke="currentColor"
              className={cn(
                "size-6 text-white hover:opacity-95",
                refetching && "animate-spin"
              )}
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
            className="focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/40 focus-within:shadow-[0_0_20px_4px_hsl(var(--primary))]"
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
                  {formatWithCommas(inputTokenBalance?.uiAmount || 0)}{" "}
                  {inputMint?.symbol || "TOKENS"}
                </span>
                <Button
                  size="xs"
                  variant="outline"
                  className="text-zinc-400 hover:ring-primary hover:ring-2 hover:border-primary"
                  onClick={handleInputPreset("half")}
                >
                  HALF
                </Button>
                <Button
                  size="xs"
                  variant="outline"
                  className="text-zinc-400 hover:ring-primary hover:ring-2 hover:border-primary"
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
                      className="hover:ring-primary hover:ring-2 hover:border-primary hover:shadow-[0_0_20px_4px_hsl(var(--primary))]"
                    />
                  ) : (
                    "Select Token"
                  )}
                </Button>
              </div>
              <div className="text-right">
                <NumberField
                  value={sellAmt === 0 ? "" : String(sellAmt)}
                  onValueChange={handleInputChange}
                  customSize="xl"
                  className="pr-0"
                  placeholder="0.00"
                />
                <div className="text-sm text-zinc-500">
                  {inputMint ? `$${formatWithCommas(inputMintUsdValue)}` : null}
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
              onClick={switchTokens}
            >
              <div className="rounded-full bg-bg p-2 ring-1 ring-zinc-700 hover:ring-primary hover:ring-4 hover:border-primary">
                <IconSwap
                  className={`transition-transform duration-300 ${
                    rotatedSwapButton ? "rotate-180" : "rotate-0"
                  }`}
                />
              </div>
            </Button>
          </div>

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
                  {formatWithCommas(outputTokenBalance?.uiAmount || 0)}{" "}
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
                      className="hover:ring-primary hover:ring-2 hover:border-primary hover:shadow-[0_0_20px_4px_hsl(var(--primary))]"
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
                    <div className="text-sm text-zinc-500">{`$${formatWithCommas(
                      outputMintUsdValue
                    )}${
                      isNaN(percentChange)
                        ? ""
                        : " (" +
                          formatWithCommas(percentChange.toFixed(2)) +
                          "%)"
                    }`}</div>
                  </>
                )}
              </div>
            </Row>
          </Section>

          <Divider />

          {/* Footer rate row */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-zinc-400">
            <div>
              <span className="text-zinc-300">Rate</span>{" "}
              <span className="text-white">
                1 {inputMint?.symbol || "Token"}
              </span>{" "}
              ≈ {formatWithCommas(costOfInputMintInOutputMint)}{" "}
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

        <Button
          className="mt-4 w-full"
          variant="primary"
          size="xl"
          disabled={!isSwapButtonClickable}
          onClick={onSwap}
        >
          {swapMessage}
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
};

export default SwapWidget;
