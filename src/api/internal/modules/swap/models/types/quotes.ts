// import { QuoteResponse } from "@jup-ag/api";
// import { Timestamp } from "firebase-admin/firestore";
// import { ReferralID } from "../referrals";
// import { UserID } from "../users";

export type QuoteID = string;

export interface QuoteWithoutReferral {
  id: QuoteID;
  timestamp: any; // issuedAt
  expiresAt: any; // TTL
  userPublicKey: string | null;
  platformFeeBps: number;
  referralId: string | null;
  referralSlug: string | null;
  referralUserId: string | null;
  swapMode: "ExactIn";
  dynamicSlippage: boolean;
  inputMint: string;
  outputMint: string;
  amount: string;
  slippageBps: number;

  quote: any;
}

export interface QuoteWithReferralDB
  extends Omit<
    QuoteWithoutReferral,
    "referralId" | "referralSlug" | "referralUserId"
  > {
  referralId: string;
  referralSlug: string;
  referralUserId: string;
}

export type Quote = QuoteWithoutReferral | QuoteWithReferralDB;
