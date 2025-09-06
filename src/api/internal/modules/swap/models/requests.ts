export interface QuoteRequest {
  referralSlug?: string;
  userPublicKey?: string;
  inputMint: string;
  outputMint: string;
  amount: number;
  slippageBps: number;
  dynamicSlippage: boolean;
}

export interface SwapInstructionsRequest {
  userPublicKey: string;
  inputMint: string;
  outputMint: string;
  amount: number;
  slippageBps: number;
  dynamicSlippage: boolean;
  referralSlug?: string;
}
