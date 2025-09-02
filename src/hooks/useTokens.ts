import { useContext } from "react";
import { TokensContext, type TokensCtx } from "@/context/TokenContext";

export function useTokens(): TokensCtx {
  const ctx = useContext(TokensContext);
  if (!ctx) throw new Error("useTokens must be used within <TokensProvider>");
  return ctx;
}
