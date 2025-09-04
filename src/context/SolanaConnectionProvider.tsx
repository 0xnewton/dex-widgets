import React, { createContext, useContext, useMemo } from "react";
import type { Connection } from "@solana/web3.js";
import { createSolanaConnection, type CreateConnOpts } from "@lib/web3/solana";

const Ctx = createContext<Connection | null>(null);

export const SolanaConnectionProvider = ({
  children,
  ...opts
}: React.PropsWithChildren<CreateConnOpts>) => {
  const conn = useMemo(
    () => createSolanaConnection(opts),
    [opts.endpoint, opts.commitment, opts.timeoutMs]
  );
  return <Ctx.Provider value={conn}>{children}</Ctx.Provider>;
};

export const useSolanaConnection = (): Connection => {
  const ctx = useContext(Ctx);
  if (!ctx)
    throw new Error(
      "useSolanaConnection must be used inside SolanaConnectionProvider"
    );
  return ctx;
};
