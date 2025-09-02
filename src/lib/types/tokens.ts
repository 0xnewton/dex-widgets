export type Pubkey = string;
export type OrganicScoreLabel = "low" | "medium" | "high" | "unknown";

export interface TokenPoolRef {
  id: string;
  createdAt: string;
}
export interface TokenAudit {
  mintAuthorityDisabled?: boolean;
  freezeAuthorityDisabled?: boolean;
  topHoldersPercentage?: number;
  devBalancePercentage?: number;
  devMigrations?: number;
  highSingleOwnership?: boolean;
  blockaidHoneypot?: boolean;
}
export interface TokenWindowStats {
  holderChange?: number;
  liquidityChange?: number;
}

export interface SolanaToken {
  id: Pubkey;
  name: string;
  symbol: string;
  icon?: string;
  decimals: number;
  tokenProgram?: Pubkey;
  mintAuthority?: Pubkey;
  circSupply?: number;
  totalSupply?: number;
  dev?: Pubkey;
  launchpad?: string;
  firstPool?: TokenPoolRef;
  graduatedPool?: Pubkey;
  graduatedAt?: string;
  holderCount?: number;
  audit?: TokenAudit;
  organicScore?: number;
  organicScoreLabel?: OrganicScoreLabel;
  isVerified?: boolean;
  tags?: string[];
  fdv?: number;
  mcap?: number;
  usdPrice?: number;
  priceBlockId?: number;
  liquidity?: number;
  stats1h?: TokenWindowStats;
  stats6h?: TokenWindowStats;
  stats24h?: TokenWindowStats;
  updatedAt?: string;
}
