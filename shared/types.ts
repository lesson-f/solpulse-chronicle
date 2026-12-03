export type CoinGeckoApiTier = "public" | "demo" | "pro";

export type AssetCategory =
  | "Tokenized RWA & Stocks"
  | "SOL & LSTs"
  | "Stablecoins & Yield"
  | "Core DeFi & Infra"
  | "Long-Tail & Memecoins";

export type SurvivalCohortId = "ghost" | "fragile" | "surviving";

export interface TokenRef {
  address: string;
  symbol: string;
  name: string;
  imageUrl?: string | null;
  coingeckoCoinId?: string | null;
}

export interface PoolTxMetrics {
  buys: number;
  sells: number;
  buyers: number;
  sellers: number;
}

export interface NormalizedPool {
  address: string;
  name: string;
  dexId: string;
  dexVenue: string;
  baseToken: TokenRef;
  quoteToken: TokenRef;
  priceUsd: number;
  fdvUsd: number | null;
  marketCapUsd: number | null;
  reserveUsd: number;
  volumeH24: number;
  volumeH6: number;
  volumeH1: number;
  priceChangeH24: number;
  priceChangeH6: number;
  priceChangeH1: number;
  priceChangeM5: number;
  txnsH24: PoolTxMetrics;
  poolCreatedAt: string | null;
  ageHours: number | null;
  sourceFeeds: Array<"trending" | "top" | "new" | "rwa" | "search">;
  assetCategory: AssetCategory;
}

export interface OhlcvCandle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TokenAuthorityStatus {
  mint: string;
  symbol?: string;
  program: "spl-token" | "spl-token-2022" | "unknown";
  mintAuthorityRenounced: boolean | null;
  freezeAuthorityRenounced: boolean | null;
  mintAuthority: string | null;
  freezeAuthority: string | null;
  decimals: number | null;
  checked: boolean;
}

export interface SolanaHeartbeat {
  epoch: number;
  slotIndex: number;
  slotsInEpoch: number;
  absoluteSlot: number;
  blockHeight: number;
  transactionCount: number | null;
  epochProgressPct: number;
  rpcHealthy: boolean;
  fetchedAt: string;
}

export interface SolSpotPrice {
  usd: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
  fetchedAt: string;
  source: string;
}

export interface DexVenueShare {
  venue: string;
  rawDexIds: string[];
  poolCount: number;
  volume24h: number;
  tvlUsd: number;
  volumeSharePct: number;
  tvlSharePct: number;
  avgVolumePerPool: number;
  capitalEfficiency: number;
}

export type MarketRegime =
  | "Broad Risk-On"
  | "Concentrated Rotation"
  | "Defensive / Risk-Off"
  | "Two-Way Consolidation";

export interface MarketBreadthMetrics {
  totalPools: number;
  advancers: number;
  decliners: number;
  unchanged: number;
  advancersPct: number;
  advanceDeclineRatio: number;
  medianReturn24h: number;
  meanReturn24h: number;
  p25Return24h: number;
  p75Return24h: number;
  totalVolume24h: number;
  totalTvl: number;
  volumeToTvlRatio: number;
  top5VolumeSharePct: number;
  volumeGini: number;
  buyPressurePct: number;
  marketRegime: MarketRegime;
}

export interface AssetClassBucket {
  category: AssetCategory;
  poolCount: number;
  volume24h: number;
  tvlUsd: number;
  volumeSharePct: number;
  tvlSharePct: number;
  medianReturn24h: number;
  turnoverRatio: number;
}

export interface AssetClassSpotlight {
  buckets: AssetClassBucket[];
  rwaFeaturedPools: NormalizedPool[];
  rwaVolume24h: number;
  rwaTvlUsd: number;
  rwaShareOfTrackedVolumePct: number;
  cryptoVolume24h: number;
  cryptoTvlUsd: number;
}

export interface SurvivalCohort {
  id: SurvivalCohortId;
  label: string;
  threshold: string;
  count: number;
  sharePct: number;
  totalVolume24h: number;
  medianTvl: number;
  medianBuySellRatio: number;
  medianReturn24h: number;
  avgAgeHours: number | null;
  renouncedRatePct: number | null;
  sampledAuthorityCount: number;
}

export interface SurvivalFunnelStage {
  stage: number;
  label: string;
  count: number;
  pctOfTotal: number;
  description: string;
}

export interface DexLaunchOriginStats {
  venue: string;
  launchCount: number;
  shareOfLaunchesPct: number;
  survivingCount: number;
  survivingRatePct: number;
  above10kRatePct: number;
  medianTvl: number;
  medianBuySellRatio: number;
}

export interface AuthorityAuditSummary {
  sampledMints: number;
  mintRenouncedCount: number;
  freezeRenouncedCount: number;
  fullyImmutableCount: number;
  token2022Count: number;
  mintRenouncedPct: number;
  freezeRenouncedPct: number;
  fullyImmutablePct: number;
}

export interface SurvivalPoolRow {
  pool: NormalizedPool;
  cohort: SurvivalCohortId;
  buySellRatio: number;
  authority: TokenAuthorityStatus | null;
  survivalNote: string;
}

export interface SurvivalStudy {
  totalNewPools: number;
  cohorts: SurvivalCohort[];
  funnel: SurvivalFunnelStage[];
  dexOrigins: DexLaunchOriginStats[];
  authorityAudit: AuthorityAuditSummary;
  pools: SurvivalPoolRow[];
  medianNewPoolTvl: number;
  medianNewPoolAgeHours: number | null;
}

export interface DispatchSection {
  id: string;
  kicker: string;
  heading: string;
  body: string;
  highlights: string[];
}

export interface DailyDispatch {
  editionDate: string;
  editionIso: string;
  editionCode: string;
  headline: string;
  subheadline: string;
  readingTimeMinutes: number;
  keyTakeaways: string[];
  sections: DispatchSection[];
  markdown: string;
  xThread: string[];
}

export interface DataProvenance {
  apiTier: CoinGeckoApiTier;
  onchainEndpointBase: string;
  spotEndpointBase: string;
  solanaRpcEndpoint: string;
  fetchedAt: string;
  cacheHit: boolean;
  warnings: string[];
  endpointsQueried: string[];
}

export interface EditionPayload {
  solSpot: SolSpotPrice;
  heartbeat: SolanaHeartbeat;
  dexShare: DexVenueShare[];
  marketBreadth: MarketBreadthMetrics;
  assetSpotlight: AssetClassSpotlight;
  survivalStudy: SurvivalStudy;
  trendingAuthorityAudit: AuthorityAuditSummary;
  featuredPools: NormalizedPool[];
  topGainers: NormalizedPool[];
  topLosers: NormalizedPool[];
  dispatch: DailyDispatch;
  provenance: DataProvenance;
}

export interface PoolDetailPayload {
  pool: NormalizedPool;
  ohlcv: OhlcvCandle[];
  timeframe: "hour" | "day" | "minute";
  aggregate: number;
  authority: TokenAuthorityStatus | null;
  apiTier: CoinGeckoApiTier;
  fetchedAt: string;
}
