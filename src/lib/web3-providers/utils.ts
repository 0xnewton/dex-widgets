import type { Wallet } from "@wallet-standard/base";

/** Feature keys (string literals help TS inference) */
export const F_CONNECT = "standard:connect" as const;
export const F_DISCONNECT = "standard:disconnect" as const;
export const F_EVENTS = "standard:events" as const;

export const F_SOL_SIGN_MSG = "solana:signMessage" as const;
export const F_SOL_SIGN_TX = "solana:signTransaction" as const;
export const F_SOL_SIGN_SEND = "solana:signAndSendTransaction" as const;

/** Minimal feature shapes we actually use */
type ConnectFeature = { connect: (...args: any[]) => Promise<any> };
type DisconnectFeature = { disconnect: () => Promise<void> };
type EventsFeature = {
  on: (event: string, listener: (...args: any[]) => void) => () => void;
};

type SolSignMessageFeature = {
  signMessage: (input: { account: any; message: Uint8Array }) => Promise<any>;
};
type SolSignTxFeature = {
  signTransaction: (input: {
    account: any;
    transaction: Uint8Array;
  }) => Promise<any>;
};
type SolSignAndSendTxFeature = {
  signAndSendTransaction: (input: {
    account: any;
    transaction: Uint8Array;
  }) => Promise<any>;
};

/** Type guards (runtime check + TS narrowing) */
export const isStandardConnectWallet = (
  w: Wallet | null | undefined
): w is Wallet & { features: { [F_CONNECT]: ConnectFeature } } => {
  // @ts-expect-error index access
  return !!w?.features?.[F_CONNECT]?.connect;
};
export const isStandardDisconnectWallet = (
  w: Wallet | null | undefined
): w is Wallet & { features: { [F_DISCONNECT]: DisconnectFeature } } => {
  // @ts-expect-error index access
  return !!w?.features?.[F_DISCONNECT]?.disconnect;
};
export const isStandardEventsWallet = (
  w: Wallet | null | undefined
): w is Wallet & { features: { [F_EVENTS]: EventsFeature } } => {
  // @ts-expect-error index access
  return !!w?.features?.[F_EVENTS]?.on;
};

export const isSolanaSignMessageWallet = (
  w: Wallet | null | undefined
): w is Wallet & { features: { [F_SOL_SIGN_MSG]: SolSignMessageFeature } } => {
  // @ts-expect-error index access
  return !!w?.features?.[F_SOL_SIGN_MSG]?.signMessage;
};
export const isSolanaSignTransactionWallet = (
  w: Wallet | null | undefined
): w is Wallet & { features: { [F_SOL_SIGN_TX]: SolSignTxFeature } } => {
  // @ts-expect-error index access
  return !!w?.features?.[F_SOL_SIGN_TX]?.signTransaction;
};
export const isSolanaSignAndSendTransactionWallet = (
  w: Wallet | null | undefined
): w is Wallet & {
  features: { [F_SOL_SIGN_SEND]: SolSignAndSendTxFeature };
} => {
  // @ts-expect-error index access
  return !!w?.features?.[F_SOL_SIGN_SEND]?.signAndSendTransaction;
};

export const isSolanaStandardWallet = (w: Wallet): boolean => {
  const f = w.features || {};
  // treat as Solana wallet if it supports any Solana feature
  return !!(
    f["solana:signAndSendTransaction"] ||
    f["solana:signTransaction"] ||
    f["solana:signMessage"]
  );
};

export const dedupeByName = (list: readonly Wallet[]): Wallet[] => {
  const seen = new Set<string>();
  const out: Wallet[] = [];
  for (const w of list) {
    const key = w.name.trim().toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(w);
  }
  return out;
};
