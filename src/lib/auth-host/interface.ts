import type { BridgeAuthState } from "@lib/types/auth";

export interface AuthHost {
  destroy(): void;
  getState(): BridgeAuthState;
  signInWithTwitter(): Promise<void>;
  signOut(): Promise<void>;
  getFreshIdToken(): Promise<string | null>;
}
