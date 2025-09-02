import type { SolanaToken } from "@lib/types";

export const getUSDValue = (amount: number, tokens: SolanaToken): number => {
  return Number((amount * (tokens?.usdPrice || 0)).toFixed(2));
};
