import type { Quote } from "./types";
import type { SwapInstructionsResponse as SwapInstructionsResponseJup } from "@jup-ag/api";
import type { ReferralDB } from "./types/referrals";
import type { UserDB } from "./types/users";

export interface QuoteResponse {
  quote: Quote;
}

export interface SwapInstructionsResponse {
  instructions: {
    txBase64: string;
    lastValidBlockHeight: number;
    swapIns: SwapInstructionsResponseJup;
  };
  referral: ReferralDB | null;
  referrerUser: UserDB | null;
  quote: Quote;
  serializedInstructions: string;
}
