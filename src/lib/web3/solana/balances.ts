import { Connection, PublicKey, type Commitment } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, getMint, NATIVE_MINT } from "@solana/spl-token";

export type TokenBalance = {
  mint: string; // mint address (base58)
  amount: bigint; // raw integer amount
  decimals: number; // mint decimals
  uiAmount: number; // amount / 10^decimals (for UI)
  uiAmountString: string; // stringified UI amount
};

export type NativeSolBalance = {
  lamports: bigint;
  sol: number;
  solString: string;
};

type CommonOpts = {
  commitment?: Commitment;
  includeZero?: boolean; // default false for getAll
};

export const NATIVE_SOL_SENTINEL = "SOL"; // change if you prefer: "native:SOL"
export const NATIVE_SOL_DECIMALS = 9;

/** Convenience: native SOL (not an SPL token). */
export const getNativeSolBalance = async (
  connection: Connection,
  owner: PublicKey,
  opts: Pick<CommonOpts, "commitment"> = {}
): Promise<TokenBalance> => {
  // web3.js returns lamports as a number; convert to bigint for "amount"
  const lamportsNum = await connection.getBalance(owner, opts.commitment);
  const amount = BigInt(lamportsNum);

  const uiAmount = lamportsNum / 1_000_000_000;
  const uiAmountString = uiAmount.toLocaleString("en-US", {
    maximumFractionDigits: NATIVE_SOL_DECIMALS,
  });

  return {
    mint: NATIVE_SOL_SENTINEL,
    amount,
    decimals: NATIVE_SOL_DECIMALS,
    uiAmount,
    uiAmountString,
  };
};

function toUi(amount: bigint, decimals: number) {
  const ui = Number(amount) / 10 ** decimals; // fine for UI display
  return {
    uiAmount: ui,
    uiAmountString:
      amount === 0n
        ? "0"
        : ui.toLocaleString("en-US", { maximumFractionDigits: decimals }),
  };
}

/**
 * Get all SPL token balances for an owner (aggregated by mint).
 * Single RPC call; only fetches on-chain mint data if decimals are missing (rare).
 */
export const getAllTokenBalances = async (
  connection: Connection,
  owner: PublicKey,
  opts: CommonOpts = {}
): Promise<TokenBalance[]> => {
  const { commitment, includeZero = false } = opts;

  const { value: accounts } = await connection.getParsedTokenAccountsByOwner(
    owner,
    { programId: TOKEN_PROGRAM_ID },
    commitment
  );

  // Group by mint and sum raw amounts
  const byMint = new Map<string, { amount: bigint; decimals?: number }>();

  for (const { account } of accounts) {
    const parsed: any = account.data.parsed;
    if (parsed?.type !== "account") continue;

    const info = parsed.info;
    const mint: string = info.mint;
    const tokenAmount = info.tokenAmount;
    const raw = BigInt(tokenAmount.amount as string);
    const decimals = Number(tokenAmount.decimals);

    const prev = byMint.get(mint);
    if (!prev) byMint.set(mint, { amount: raw, decimals });
    else
      byMint.set(mint, {
        amount: prev.amount + raw,
        decimals: prev.decimals ?? decimals,
      });
  }

  // Fill in any missing decimals by reading mint accounts (usually unnecessary)
  const needDecimals: string[] = [];
  for (const [mint, v] of byMint)
    if (v.decimals == null) needDecimals.push(mint);
  if (needDecimals.length) {
    await Promise.all(
      needDecimals.map(async (m) => {
        const mi = await getMint(connection, new PublicKey(m), commitment);
        const entry = byMint.get(m);
        if (entry) entry.decimals = mi.decimals;
      })
    );
  }

  const results: TokenBalance[] = [];
  for (const [mint, { amount, decimals = 0 }] of byMint) {
    if (!includeZero && amount === 0n) continue;
    const { uiAmount, uiAmountString } = toUi(amount, decimals);
    results.push({ mint, amount, decimals, uiAmount, uiAmountString });
  }

  // Sort by descending UI amount
  results.sort((a, b) => b.uiAmount - a.uiAmount);
  return results;
};

/**
 * Get balance for a single SPL mint (sums across all owner accounts for that mint).
 * If the owner has no account for the mint, returns zero with correct decimals.
 */
export const getTokenBalance = async (
  connection: Connection,
  owner: PublicKey,
  mint: PublicKey,
  opts: Pick<CommonOpts, "commitment"> = {}
): Promise<TokenBalance> => {
  const { commitment } = opts;

  const { value: accounts } = await connection.getParsedTokenAccountsByOwner(
    owner,
    { mint },
    commitment
  );

  let amount = 0n;
  let decimals: number | undefined;

  for (const { account } of accounts) {
    const parsed: any = account.data.parsed;
    const tokenAmount = parsed?.info?.tokenAmount;
    if (!tokenAmount) continue;

    amount += BigInt(tokenAmount.amount as string);
    if (decimals == null) decimals = Number(tokenAmount.decimals);
  }

  if (decimals == null) {
    const mi = await getMint(connection, mint, commitment);
    decimals = mi.decimals;
  }

  const { uiAmount, uiAmountString } = toUi(amount, decimals);
  return { mint: mint.toBase58(), amount, decimals, uiAmount, uiAmountString };
};

/** Treat wrapped SOL (wSOL) like a normal SPL token if you want it listed. */
export const getWrappedSolBalance = async (
  connection: Connection,
  owner: PublicKey,
  opts: Pick<CommonOpts, "commitment"> = {}
): Promise<TokenBalance> => {
  return getTokenBalance(connection, owner, NATIVE_MINT, opts);
};
