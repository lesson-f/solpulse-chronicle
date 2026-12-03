import type {
  AssetCategory,
  AssetClassBucket,
  AssetClassSpotlight,
  AuthorityAuditSummary,
  CoinGeckoApiTier,
  DailyDispatch,
  DexLaunchOriginStats,
  DexVenueShare,
  DispatchSection,
  MarketBreadthMetrics,
  MarketRegime,
  NormalizedPool,
  OhlcvCandle,
  SolSpotPrice,
  SolanaHeartbeat,
  SurvivalCohort,
  SurvivalCohortId,
  SurvivalFunnelStage,
  SurvivalPoolRow,
  SurvivalStudy,
  TokenAuthorityStatus,
} from "./types.ts";

export function formatUsd(value: number, compact = true): string {
  if (!Number.isFinite(value)) return "$0";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (compact) {
    if (abs >= 1_000_000_000) return `${sign}$${(abs / 1_000_000_000).toFixed(2)}B`;
    if (abs >= 1_000_000) return `${sign}$${(abs / 1_000_000).toFixed(2)}M`;
    if (abs >= 1_000) return `${sign}$${(abs / 1_000).toFixed(1)}K`;
  }
  return `${sign}$${abs.toLocaleString("en-US", {
    minimumFractionDigits: abs < 100 ? 2 : 0,
    maximumFractionDigits: abs < 100 ? 2 : 0,
  })}`;
}

export function formatPriceUsd(price: number): string {
  if (!Number.isFinite(price) || price <= 0) return "$0.00";
  if (price >= 1000) {
    return `$${price.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  if (price >= 1) return `$${price.toFixed(2)}`;
  if (price >= 0.01) return `$${price.toFixed(4)}`;
  if (price >= 0.0001) return `$${price.toFixed(6)}`;
  return `$${price.toExponential(2)}`;
}

export function formatPct(value: number, signed = true, decimals = 1): string {
  if (!Number.isFinite(value)) return "0.0%";
  const prefix = signed && value > 0 ? "+" : "";
  return `${prefix}${value.toFixed(decimals)}%`;
}

export function formatCompactNumber(value: number): string {
  if (!Number.isFinite(value)) return "0";
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(2)}B`;
  if (abs >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (abs >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return Math.round(value).toLocaleString("en-US");
}

export function escapeXml(input: string): string {
  return String(input)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function normalizeDexVenue(rawDexId: string, rawDexName?: string): string {
  const id = (rawDexId || "").toLowerCase();
  const name = (rawDexName || "").toLowerCase();
  if (id.includes("raydium") || name.includes("raydium")) return "Raydium";
  if (id.includes("orca") || name.includes("orca")) return "Orca";
  if (id.includes("meteora") || name.includes("meteora")) return "Meteora";
  if (id.includes("pumpswap") || id.includes("pump-fun") || id.includes("pumpfun") || name.includes("pump")) {
    return "PumpSwap";
  }
  if (id.includes("pancake") || name.includes("pancake")) return "PancakeSwap";
  if (id.includes("letsbonk") || name.includes("letsbonk")) return "LetsBonk";
  if (id.includes("lifinity") || name.includes("lifinity")) return "Lifinity";
  if (id.includes("phoenix") || name.includes("phoenix")) return "Phoenix";
  if (id.includes("fluxbeam") || name.includes("fluxbeam")) return "FluxBeam";
  if (id.includes("humidifi") || name.includes("humidifi")) return "HumidiFi";
  if (rawDexName && rawDexName.trim().length > 0) return rawDexName.trim();
  if (!rawDexId) return "Other";
  return rawDexId
    .split(/[-_]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

const RWA_PATTERNS = [
  /xstock/i,
  /\b(tslax|nvdax|aaplx|spyx|qqqx|msftx|metax|amznx|googlx|mstrx|crclx|hoodx|coinx|brk\.bx|glDx|slvx|pltrx|mcdx|kox|jnjx|pgx|vx|unhx|ibmx|intcx)\b/i,
  /\b(ondo|usdy|ousg|paxg|xaut|syrupusdc|syrupusdt|buidl|tbill|benji|wti|gold|silver)\b/i,
  /tokenized\s+(stock|equity|etf|treasury|gold|bond)/i,
  /(berkshire|nvidia|tesla|apple|s&p\s*500|nasdaq|treasury|ishares)/i,
];

const STABLE_SYMBOLS = new Set([
  "USDC",
  "USDT",
  "PYUSD",
  "USDS",
  "DAI",
  "FDUSD",
  "USDG",
  "EURC",
  "USDE",
  "SUSDE",
  "UXD",
  "USD1",
]);

const SOL_LST_SYMBOLS = new Set([
  "SOL",
  "WSOL",
  "JITOSOL",
  "MSOL",
  "BSOL",
  "INF",
  "JUPSOL",
  "BNSOL",
  "BBSOL",
  "DSOL",
  "HSOL",
  "PSOL",
  "SSOL",
  "JSOL",
]);

const DEFI_INFRA_SYMBOLS = new Set([
  "JUP",
  "JLP",
  "RAY",
  "ORCA",
  "PYTH",
  "JTO",
  "KMNO",
  "DRIFT",
  "RENDER",
  "RNDR",
  "HNT",
  "MOBILE",
  "W",
  "TNSR",
  "MPLX",
  "CLOUD",
  "STEP",
  "MNDE",
  "MET",
  "LINK",
  "AAVE",
  "ETH",
  "WETH",
  "WBTC",
  "CBBTC",
  "TBTC",
  "ZBTC",
  "BTC",
]);

export function classifyPoolAssetClass(
  baseSymbol: string,
  baseName: string,
  quoteSymbol: string,
  coingeckoCoinId?: string | null
): AssetCategory {
  const combined = `${baseSymbol} ${baseName} ${coingeckoCoinId ?? ""}`;
  if (
    RWA_PATTERNS.some((rx) => rx.test(combined)) ||
    /^[A-Z]{2,5}(\.[A-Z])?x$/.test(baseSymbol.trim())
  ) {
    return "Tokenized RWA & Stocks";
  }

  const baseUpper = baseSymbol.trim().toUpperCase();
  const quoteUpper = quoteSymbol.trim().toUpperCase();

  if (STABLE_SYMBOLS.has(baseUpper) && STABLE_SYMBOLS.has(quoteUpper)) {
    return "Stablecoins & Yield";
  }
  if (STABLE_SYMBOLS.has(baseUpper) && !SOL_LST_SYMBOLS.has(quoteUpper)) {
    return "Stablecoins & Yield";
  }
  if (SOL_LST_SYMBOLS.has(baseUpper)) {
    return "SOL & LSTs";
  }
  if (DEFI_INFRA_SYMBOLS.has(baseUpper)) {
    return "Core DeFi & Infra";
  }
  return "Long-Tail & Memecoins";
}

export function percentile(values: number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 1) return sorted[0];
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const weight = idx - lo;
  return sorted[lo] * (1 - weight) + sorted[hi] * weight;
}

export function median(values: number[]): number {
  return percentile(values, 50);
}

/**
 * Exact Gini coefficient in [0, 1] for non-negative values.
 * G = sum_{i=1..n} (2*i - n - 1) * x_(i) / (n * sum x_i)
 */
export function computeGini(values: number[]): number {
  const clean = values.filter((v) => Number.isFinite(v) && v >= 0);
  const n = clean.length;
  if (n <= 1) return 0;
  const sorted = [...clean].sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  if (sum <= 0) return 0;
  let weighted = 0;
  for (let i = 0; i < n; i++) {
    weighted += (2 * (i + 1) - n - 1) * sorted[i];
  }
  const gini = weighted / (n * sum);
  return Math.max(0, Math.min(1, gini));
}

export function dedupePools(pools: NormalizedPool[]): NormalizedPool[] {
  const map = new Map<string, NormalizedPool>();
  for (const pool of pools) {
    const existing = map.get(pool.address);
    if (!existing) {
      map.set(pool.address, {
        ...pool,
        sourceFeeds: [...new Set(pool.sourceFeeds)],
      });
    } else {
      const mergedFeeds = [...new Set([...existing.sourceFeeds, ...pool.sourceFeeds])];
      map.set(pool.address, {
        ...existing,
        // Prefer richer metrics if one feed had fresher/non-zero stats
        volumeH24: Math.max(existing.volumeH24, pool.volumeH24),
        reserveUsd: Math.max(existing.reserveUsd, pool.reserveUsd),
        baseToken: {
          ...existing.baseToken,
          imageUrl: existing.baseToken.imageUrl || pool.baseToken.imageUrl,
          coingeckoCoinId: existing.baseToken.coingeckoCoinId || pool.baseToken.coingeckoCoinId,
        },
        sourceFeeds: mergedFeeds,
      });
    }
  }
  return Array.from(map.values());
}

export function computeDexMarketShare(pools: NormalizedPool[]): DexVenueShare[] {
  const unique = dedupePools(pools);
  const totalVol = unique.reduce((acc, p) => acc + Math.max(0, p.volumeH24), 0);
  const totalTvl = unique.reduce((acc, p) => acc + Math.max(0, p.reserveUsd), 0);

  const venueMap = new Map<
    string,
    { rawDexIds: Set<string>; poolCount: number; volume24h: number; tvlUsd: number }
  >();

  for (const p of unique) {
    const venue = p.dexVenue || normalizeDexVenue(p.dexId);
    const current = venueMap.get(venue) ?? {
      rawDexIds: new Set<string>(),
      poolCount: 0,
      volume24h: 0,
      tvlUsd: 0,
    };
    if (p.dexId) current.rawDexIds.add(p.dexId);
    current.poolCount += 1;
    current.volume24h += Math.max(0, p.volumeH24);
    current.tvlUsd += Math.max(0, p.reserveUsd);
    venueMap.set(venue, current);
  }

  return Array.from(venueMap.entries())
    .map(([venue, data]): DexVenueShare => ({
      venue,
      rawDexIds: Array.from(data.rawDexIds),
      poolCount: data.poolCount,
      volume24h: data.volume24h,
      tvlUsd: data.tvlUsd,
      volumeSharePct: totalVol > 0 ? (data.volume24h / totalVol) * 100 : 0,
      tvlSharePct: totalTvl > 0 ? (data.tvlUsd / totalTvl) * 100 : 0,
      avgVolumePerPool: data.poolCount > 0 ? data.volume24h / data.poolCount : 0,
      capitalEfficiency: data.tvlUsd > 0 ? data.volume24h / data.tvlUsd : 0,
    }))
    .sort((a, b) => b.volume24h - a.volume24h);
}

export function computeMarketBreadth(pools: NormalizedPool[]): MarketBreadthMetrics {
  const unique = dedupePools(pools);
  const totalPools = unique.length;

  let advancers = 0;
  let decliners = 0;
  let unchanged = 0;
  let totalVolume24h = 0;
  let totalTvl = 0;
  let totalBuys = 0;
  let totalSells = 0;

  const returns: number[] = [];
  const volumes: number[] = [];

  for (const p of unique) {
    const ret = Number.isFinite(p.priceChangeH24) ? p.priceChangeH24 : 0;
    returns.push(ret);
    if (ret > 0.0001) advancers++;
    else if (ret < -0.0001) decliners++;
    else unchanged++;

    const vol = Math.max(0, p.volumeH24);
    const tvl = Math.max(0, p.reserveUsd);
    volumes.push(vol);
    totalVolume24h += vol;
    totalTvl += tvl;
    totalBuys += Math.max(0, p.txnsH24.buys);
    totalSells += Math.max(0, p.txnsH24.sells);
  }

  const advancersPct = totalPools > 0 ? (advancers / totalPools) * 100 : 0;
  const advanceDeclineRatio = decliners > 0 ? advancers / decliners : advancers;
  const medianReturn24h = median(returns);
  const meanReturn24h =
    returns.length > 0 ? returns.reduce((sum, r) => sum + r, 0) / returns.length : 0;
  const p25Return24h = percentile(returns, 25);
  const p75Return24h = percentile(returns, 75);

  const sortedVolumesDesc = [...volumes].sort((a, b) => b - a);
  const top5Volume = sortedVolumesDesc.slice(0, 5).reduce((sum, v) => sum + v, 0);
  const top5VolumeSharePct = totalVolume24h > 0 ? (top5Volume / totalVolume24h) * 100 : 0;
  const volumeGini = computeGini(volumes);
  const volumeToTvlRatio = totalTvl > 0 ? totalVolume24h / totalTvl : 0;
  const buyPressurePct =
    totalBuys + totalSells > 0 ? (totalBuys / (totalBuys + totalSells)) * 100 : 50;

  let marketRegime: MarketRegime = "Two-Way Consolidation";
  if (advancersPct >= 58 && medianReturn24h > 1) {
    marketRegime = "Broad Risk-On";
  } else if (advancersPct <= 40 && medianReturn24h < -1) {
    marketRegime = "Defensive / Risk-Off";
  } else if (top5VolumeSharePct >= 55 || volumeGini >= 0.72) {
    marketRegime = "Concentrated Rotation";
  }

  return {
    totalPools,
    advancers,
    decliners,
    unchanged,
    advancersPct,
    advanceDeclineRatio,
    medianReturn24h,
    meanReturn24h,
    p25Return24h,
    p75Return24h,
    totalVolume24h,
    totalTvl,
    volumeToTvlRatio,
    top5VolumeSharePct,
    volumeGini,
    buyPressurePct,
    marketRegime,
  };
}

export function computeAssetClassSpotlight(
  marketPools: NormalizedPool[],
  rwaPools: NormalizedPool[]
): AssetClassSpotlight {
  const combined = dedupePools([...marketPools, ...rwaPools]);
  const totalVol = combined.reduce((s, p) => s + Math.max(0, p.volumeH24), 0);
  const totalTvl = combined.reduce((s, p) => s + Math.max(0, p.reserveUsd), 0);

  const categories: AssetCategory[] = [
    "Tokenized RWA & Stocks",
    "SOL & LSTs",
    "Core DeFi & Infra",
    "Stablecoins & Yield",
    "Long-Tail & Memecoins",
  ];

  const buckets: AssetClassBucket[] = categories
    .map((category) => {
      const items = combined.filter((p) => p.assetCategory === category);
      const volume24h = items.reduce((s, p) => s + Math.max(0, p.volumeH24), 0);
      const tvlUsd = items.reduce((s, p) => s + Math.max(0, p.reserveUsd), 0);
      const returns = items.map((p) => p.priceChangeH24);
      return {
        category,
        poolCount: items.length,
        volume24h,
        tvlUsd,
        volumeSharePct: totalVol > 0 ? (volume24h / totalVol) * 100 : 0,
        tvlSharePct: totalTvl > 0 ? (tvlUsd / totalTvl) * 100 : 0,
        medianReturn24h: median(returns),
        turnoverRatio: tvlUsd > 0 ? volume24h / tvlUsd : 0,
      };
    })
    .filter((b) => b.poolCount > 0)
    .sort((a, b) => b.volume24h - a.volume24h);

  const rwaFeaturedPools = combined
    .filter((p) => p.assetCategory === "Tokenized RWA & Stocks")
    .sort((a, b) => b.volumeH24 - a.volumeH24)
    .slice(0, 6);

  const rwaBucket = buckets.find((b) => b.category === "Tokenized RWA & Stocks");
  const rwaVolume24h = rwaBucket?.volume24h ?? 0;
  const rwaTvlUsd = rwaBucket?.tvlUsd ?? 0;
  const cryptoVolume24h = Math.max(0, totalVol - rwaVolume24h);
  const cryptoTvlUsd = Math.max(0, totalTvl - rwaTvlUsd);

  return {
    buckets,
    rwaFeaturedPools,
    rwaVolume24h,
    rwaTvlUsd,
    rwaShareOfTrackedVolumePct: totalVol > 0 ? (rwaVolume24h / totalVol) * 100 : 0,
    cryptoVolume24h,
    cryptoTvlUsd,
  };
}

export function classifySurvivalCohort(reserveUsd: number): SurvivalCohortId {
  if (reserveUsd >= 100_000) return "surviving";
  if (reserveUsd >= 10_000) return "fragile";
  return "ghost";
}

export function summarizeAuthorities(
  authorities: Iterable<TokenAuthorityStatus>
): AuthorityAuditSummary {
  const checked = Array.from(authorities).filter((a) => a.checked);
  const sampledMints = checked.length;
  let mintRenouncedCount = 0;
  let freezeRenouncedCount = 0;
  let fullyImmutableCount = 0;
  let token2022Count = 0;

  for (const a of checked) {
    if (a.mintAuthorityRenounced === true) mintRenouncedCount++;
    if (a.freezeAuthorityRenounced === true) freezeRenouncedCount++;
    if (a.mintAuthorityRenounced === true && a.freezeAuthorityRenounced === true) {
      fullyImmutableCount++;
    }
    if (a.program === "spl-token-2022") token2022Count++;
  }

  return {
    sampledMints,
    mintRenouncedCount,
    freezeRenouncedCount,
    fullyImmutableCount,
    token2022Count,
    mintRenouncedPct: sampledMints > 0 ? (mintRenouncedCount / sampledMints) * 100 : 0,
    freezeRenouncedPct: sampledMints > 0 ? (freezeRenouncedCount / sampledMints) * 100 : 0,
    fullyImmutablePct: sampledMints > 0 ? (fullyImmutableCount / sampledMints) * 100 : 0,
  };
}

export function computeSurvivalStudy(
  newPools: NormalizedPool[],
  authorityByMint: Record<string, TokenAuthorityStatus>
): SurvivalStudy {
  const unique = dedupePools(newPools);
  const totalNewPools = unique.length;

  const rows: SurvivalPoolRow[] = unique.map((pool) => {
    const cohort = classifySurvivalCohort(pool.reserveUsd);
    const buys = Math.max(0, pool.txnsH24.buys);
    const sells = Math.max(0, pool.txnsH24.sells);
    const buySellRatio = sells > 0 ? buys / sells : buys > 0 ? buys : 1;
    const authority = authorityByMint[pool.baseToken.address] ?? null;

    let survivalNote = "Thin book (<$10k TVL)";
    if (cohort === "surviving") {
      survivalNote =
        authority?.mintAuthorityRenounced && authority?.freezeAuthorityRenounced
          ? "Deep liquidity · Immutable mint"
          : "Deep liquidity (>$100k TVL)";
    } else if (cohort === "fragile") {
      survivalNote =
        buySellRatio >= 1.15
          ? "Mid-tier liquidity · Net buy flow"
          : buySellRatio <= 0.85
            ? "Mid-tier liquidity · Net sell pressure"
            : "Mid-tier liquidity · Balanced flow";
    } else if (buys + sells < 10) {
      survivalNote = "Illiquid ghost pool · Minimal orderflow";
    }

    return { pool, cohort, buySellRatio, authority, survivalNote };
  });

  const cohortDefs: Array<{ id: SurvivalCohortId; label: string; threshold: string }> = [
    { id: "ghost", label: "Ghost Pools", threshold: "< $10k TVL" },
    { id: "fragile", label: "Fragile Mid-Tier", threshold: "$10k – $100k TVL" },
    { id: "surviving", label: "Surviving Pools", threshold: "> $100k TVL" },
  ];

  const cohorts: SurvivalCohort[] = cohortDefs.map((def) => {
    const group = rows.filter((r) => r.cohort === def.id);
    const count = group.length;
    const ages = group
      .map((r) => r.pool.ageHours)
      .filter((a): a is number => a !== null && Number.isFinite(a));
    const sampled = group.filter((r) => r.authority?.checked);
    const immutable = sampled.filter(
      (r) =>
        r.authority?.mintAuthorityRenounced === true &&
        r.authority?.freezeAuthorityRenounced === true
    );
    return {
      id: def.id,
      label: def.label,
      threshold: def.threshold,
      count,
      sharePct: totalNewPools > 0 ? (count / totalNewPools) * 100 : 0,
      totalVolume24h: group.reduce((s, r) => s + Math.max(0, r.pool.volumeH24), 0),
      medianTvl: median(group.map((r) => r.pool.reserveUsd)),
      medianBuySellRatio: median(group.map((r) => r.buySellRatio)),
      medianReturn24h: median(group.map((r) => r.pool.priceChangeH24)),
      avgAgeHours: ages.length > 0 ? ages.reduce((a, b) => a + b, 0) / ages.length : null,
      renouncedRatePct: sampled.length > 0 ? (immutable.length / sampled.length) * 100 : null,
      sampledAuthorityCount: sampled.length,
    };
  });

  const activeTradingCount = rows.filter(
    (r) => r.pool.txnsH24.buys + r.pool.txnsH24.sells >= 20
  ).length;
  const above10kCount = rows.filter((r) => r.pool.reserveUsd >= 10_000).length;
  const above100kCount = rows.filter((r) => r.pool.reserveUsd >= 100_000).length;
  const healthyFlowCount = rows.filter((r) => {
    const passesLiquidity = r.pool.reserveUsd >= 10_000;
    const balancedFlow = r.buySellRatio >= 0.55 && r.buySellRatio <= 3.5;
    const safeAuthority =
      !r.authority?.checked ||
      (r.authority.mintAuthorityRenounced === true &&
        r.authority.freezeAuthorityRenounced === true);
    return passesLiquidity && balancedFlow && safeAuthority;
  }).length;

  const pct = (n: number) => (totalNewPools > 0 ? (n / totalNewPools) * 100 : 0);

  const funnel: SurvivalFunnelStage[] = [
    {
      stage: 1,
      label: "Newly Indexed Launches",
      count: totalNewPools,
      pctOfTotal: totalNewPools > 0 ? 100 : 0,
      description: "Live Solana pools newly indexed by CoinGecko Onchain",
    },
    {
      stage: 2,
      label: "Active Orderflow (>=20 txns)",
      count: activeTradingCount,
      pctOfTotal: pct(activeTradingCount),
      description: "Pools sustaining at least 20 buys + sells in 24h",
    },
    {
      stage: 3,
      label: "Cleared $10k Liquidity Floor",
      count: above10kCount,
      pctOfTotal: pct(above10kCount),
      description: "Escaped sub-$10k ghost-pool territory",
    },
    {
      stage: 4,
      label: "Healthy Flow & Safe Mint",
      count: healthyFlowCount,
      pctOfTotal: pct(healthyFlowCount),
      description: "$10k+ TVL, balanced buy/sell ratio, renounced authorities (when audited)",
    },
    {
      stage: 5,
      label: "Surviving Depth ($100k+ TVL)",
      count: above100kCount,
      pctOfTotal: pct(above100kCount),
      description: "Deep enough to absorb institutional or whale clips",
    },
  ];

  // Breakdown by DEX origin
  const venueGroups = new Map<string, SurvivalPoolRow[]>();
  for (const row of rows) {
    const venue = row.pool.dexVenue || normalizeDexVenue(row.pool.dexId);
    const list = venueGroups.get(venue) ?? [];
    list.push(row);
    venueGroups.set(venue, list);
  }

  const dexOrigins: DexLaunchOriginStats[] = Array.from(venueGroups.entries())
    .map(([venue, group]): DexLaunchOriginStats => {
      const launchCount = group.length;
      const survivingCount = group.filter((r) => r.cohort === "surviving").length;
      const above10k = group.filter((r) => r.pool.reserveUsd >= 10_000).length;
      return {
        venue,
        launchCount,
        shareOfLaunchesPct: pct(launchCount),
        survivingCount,
        survivingRatePct: launchCount > 0 ? (survivingCount / launchCount) * 100 : 0,
        above10kRatePct: launchCount > 0 ? (above10k / launchCount) * 100 : 0,
        medianTvl: median(group.map((r) => r.pool.reserveUsd)),
        medianBuySellRatio: median(group.map((r) => r.buySellRatio)),
      };
    })
    .sort((a, b) => b.launchCount - a.launchCount);

  const uniqueNewMints = new Map<string, TokenAuthorityStatus>();
  for (const row of rows) {
    if (row.authority) {
      uniqueNewMints.set(row.pool.baseToken.address, row.authority);
    }
  }
  const authorityAudit = summarizeAuthorities(uniqueNewMints.values());

  const allAges = rows
    .map((r) => r.pool.ageHours)
    .filter((a): a is number => a !== null && Number.isFinite(a));

  const sortedRows = [...rows].sort((a, b) => b.pool.reserveUsd - a.pool.reserveUsd);

  return {
    totalNewPools,
    cohorts,
    funnel,
    dexOrigins,
    authorityAudit,
    pools: sortedRows,
    medianNewPoolTvl: median(rows.map((r) => r.pool.reserveUsd)),
    medianNewPoolAgeHours: allAges.length > 0 ? median(allAges) : null,
  };
}

export interface DispatchInput {
  solSpot: SolSpotPrice;
  heartbeat: SolanaHeartbeat;
  dexShare: DexVenueShare[];
  marketBreadth: MarketBreadthMetrics;
  assetSpotlight: AssetClassSpotlight;
  survivalStudy: SurvivalStudy;
  trendingAuthorityAudit: AuthorityAuditSummary;
  topGainers: NormalizedPool[];
  topLosers: NormalizedPool[];
  apiTier: CoinGeckoApiTier;
  fetchedAt: string;
}

export function generateDailyDispatch(input: DispatchInput): DailyDispatch {
  const {
    solSpot,
    heartbeat,
    dexShare,
    marketBreadth,
    assetSpotlight,
    survivalStudy,
    trendingAuthorityAudit,
    topGainers,
    topLosers,
    apiTier,
    fetchedAt,
  } = input;

  const dateObj = new Date(fetchedAt);
  const editionDate = dateObj.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
  const editionCode = `VOL. ${dateObj.getUTCFullYear() - 2024} · NO. ${Math.max(
    1,
    Math.floor((dateObj.getTime() - Date.UTC(dateObj.getUTCFullYear(), 0, 1)) / 86_400_000) + 1
  )}`;

  const leadDex = dexShare[0];
  const secondDex = dexShare[1];
  const ghostCohort = survivalStudy.cohorts.find((c) => c.id === "ghost");
  const survivingCohort = survivalStudy.cohorts.find((c) => c.id === "surviving");
  const topGainer = topGainers[0];
  const topLoser = topLosers[0];
  const leadRwa = assetSpotlight.rwaFeaturedPools[0];

  const headline = leadDex
    ? `${leadDex.venue} Commands ${leadDex.volumeSharePct.toFixed(1)}% of Tracked Solana DEX Flow Amid ${marketBreadth.marketRegime}`
    : `Solana Onchain Desk: ${marketBreadth.marketRegime} Across ${marketBreadth.totalPools} Tracked Pools`;

  const subheadline = `SOL trades at ${formatPriceUsd(solSpot.usd)} (${formatPct(solSpot.change24h)}) as ${marketBreadth.advancers} of ${marketBreadth.totalPools} active pools advance; ${(survivingCohort?.sharePct ?? 0).toFixed(0)}% of freshly launched pools clear $100k liquidity.`;

  const keyTakeaways: string[] = [
    `Market Breadth: ${marketBreadth.advancers} advancers vs. ${marketBreadth.decliners} decliners (${marketBreadth.advancersPct.toFixed(1)}% advancing), with a median 24h return of ${formatPct(marketBreadth.medianReturn24h)} and a volume Gini concentration of ${marketBreadth.volumeGini.toFixed(2)}.`,
    leadDex
      ? `Venue Leadership: ${leadDex.venue} processed ${formatUsd(leadDex.volume24h)} (${leadDex.volumeSharePct.toFixed(1)}% share)${secondDex ? `, ahead of ${secondDex.venue} at ${formatUsd(secondDex.volume24h)} (${secondDex.volumeSharePct.toFixed(1)}%)` : ""}.`
      : `Venue Leadership: ${formatUsd(marketBreadth.totalVolume24h)} tracked across Solana automated market makers.`,
    `Launchpad Survival: Across ${survivalStudy.totalNewPools} newly indexed Solana pools, ${(ghostCohort?.sharePct ?? 0).toFixed(1)}% sit below $10k TVL ("ghost pools") while ${(survivingCohort?.sharePct ?? 0).toFixed(1)}% hold above $100k TVL (median new-pool TVL: ${formatUsd(survivalStudy.medianNewPoolTvl)}).`,
    assetSpotlight.rwaFeaturedPools.length > 0 && leadRwa
      ? `Tokenized RWA Spotlight: ${assetSpotlight.rwaFeaturedPools.length} tokenized RWA/stock pools generated ${formatUsd(assetSpotlight.rwaVolume24h)} in 24h volume (${assetSpotlight.rwaShareOfTrackedVolumePct.toFixed(1)}% of tracked flow), led by ${leadRwa.name} (${formatUsd(leadRwa.volumeH24)}).`
      : `Solana Network Pulse: Epoch ${heartbeat.epoch} is ${heartbeat.epochProgressPct.toFixed(1)}% complete at slot ${heartbeat.absoluteSlot.toLocaleString("en-US")}, with ${trendingAuthorityAudit.fullyImmutablePct.toFixed(0)}% of sampled trending mints fully immutable.`,
  ];

  const sections: DispatchSection[] = [
    {
      id: "breadth",
      kicker: "I. MARKET STRUCTURE & BREADTH",
      heading: `${marketBreadth.marketRegime} With ${marketBreadth.top5VolumeSharePct.toFixed(1)}% Top-5 Volume Concentration`,
      body: `Across ${marketBreadth.totalPools} deduplicated trending and top Solana DEX pools tracked via CoinGecko Onchain, aggregate 24-hour turnover reached ${formatUsd(marketBreadth.totalVolume24h)} atop ${formatUsd(marketBreadth.totalTvl)} in pooled liquidity (a ${marketBreadth.volumeToTvlRatio.toFixed(2)}x daily capital turnover ratio). Breadth stands at ${marketBreadth.advancers} advancers versus ${marketBreadth.decliners} decliners (A/D ratio ${marketBreadth.advanceDeclineRatio.toFixed(2)}), with interquartile returns spanning ${formatPct(marketBreadth.p25Return24h)} to ${formatPct(marketBreadth.p75Return24h)} and buy-side orderflow accounting for ${marketBreadth.buyPressurePct.toFixed(1)}% of executed swaps.`,
      highlights: [
        `SOL Reference Spot: ${formatPriceUsd(solSpot.usd)} (${formatPct(solSpot.change24h)} 24h) · Global 24h Vol ${formatUsd(solSpot.volume24h)}`,
        `Volume Concentration: Top 5 pools capture ${marketBreadth.top5VolumeSharePct.toFixed(1)}% of volume · Gini = ${marketBreadth.volumeGini.toFixed(2)}`,
      ],
    },
    {
      id: "venues",
      kicker: "II. DEX VENUE BATTLEGROUND",
      heading: leadDex
        ? `${leadDex.venue} Leads Turnover While Liquidity Splits Across ${dexShare.length} Venues`
        : "Solana DEX Liquidity Distribution",
      body: dexShare
        .slice(0, 4)
        .map(
          (d) =>
            `${d.venue} captured ${formatUsd(d.volume24h)} (${d.volumeSharePct.toFixed(1)}% vol share) across ${d.poolCount} pools on ${formatUsd(d.tvlUsd)} TVL (${d.capitalEfficiency.toFixed(2)}x turnover).`
        )
        .join(" "),
      highlights: dexShare
        .slice(0, 4)
        .map(
          (d) =>
            `${d.venue}: ${d.volumeSharePct.toFixed(1)}% Vol (${formatUsd(d.volume24h)}) · ${d.tvlSharePct.toFixed(1)}% TVL (${formatUsd(d.tvlUsd)})`
        ),
    },
    {
      id: "survival",
      kicker: "III. LAUNCHPAD & NEW-POOL SURVIVAL STUDY",
      heading: `${(ghostCohort?.sharePct ?? 0).toFixed(0)}% of Fresh Launches Stall Below $10k Liquidity`,
      body: `Our live cohort audit of ${survivalStudy.totalNewPools} newly indexed Solana pools shows a steep early-stage filter. Exactly ${ghostCohort?.count ?? 0} pools (${(ghostCohort?.sharePct ?? 0).toFixed(1)}%) remain under $10k TVL, ${survivalStudy.cohorts.find((c) => c.id === "fragile")?.count ?? 0} sit in the $10k–$100k fragile zone, and ${survivingCohort?.count ?? 0} (${(survivingCohort?.sharePct ?? 0).toFixed(1)}%) surpass $100k TVL. Live Solana Mainnet RPC account parsing across ${survivalStudy.authorityAudit.sampledMints} new-pool mints found ${survivalStudy.authorityAudit.mintRenouncedPct.toFixed(0)}% with renounced mint authority and ${survivalStudy.authorityAudit.freezeRenouncedPct.toFixed(0)}% with renounced freeze authority.`,
      highlights: [
        `Median New-Pool TVL: ${formatUsd(survivalStudy.medianNewPoolTvl)}${survivalStudy.medianNewPoolAgeHours !== null ? ` · Median Age: ${survivalStudy.medianNewPoolAgeHours.toFixed(1)}h` : ""}`,
        survivalStudy.dexOrigins[0]
          ? `Top Launch Venue: ${survivalStudy.dexOrigins[0].venue} (${survivalStudy.dexOrigins[0].launchCount} launches, ${survivalStudy.dexOrigins[0].above10kRatePct.toFixed(0)}% > $10k TVL)`
          : "Launchpad origin mix updated live",
      ],
    },
    {
      id: "movers",
      kicker: "IV. TAPE MOVERS & TOKENIZED RWA SPOTLIGHT",
      heading: topGainer
        ? `${topGainer.baseToken.symbol} Leads Gainers (${formatPct(topGainer.priceChangeH24)}) as Onchain Equities Gain Traction`
        : "Notable Tape Movers & Asset-Class Flows",
      body: `${topGainer ? `Strongest momentum printed in ${topGainer.name} on ${topGainer.dexVenue} at ${formatPct(topGainer.priceChangeH24)} on ${formatUsd(topGainer.volumeH24)} 24h volume.` : ""} ${topLoser ? `Steepest drawdown appeared in ${topLoser.name} (${formatPct(topLoser.priceChangeH24)}, ${formatUsd(topLoser.volumeH24)} vol).` : ""} Meanwhile, tokenized RWA & equity pools on Solana logged ${formatUsd(assetSpotlight.rwaVolume24h)} in 24h volume across ${formatUsd(assetSpotlight.rwaTvlUsd)} in TVL (${assetSpotlight.rwaShareOfTrackedVolumePct.toFixed(1)}% of tracked desk flow), illustrating how Solana's onchain rails increasingly bridge long-tail crypto velocity with tokenized traditional assets.`,
      highlights: [
        ...(topGainer
          ? [`Top Gainer: ${topGainer.name} (${formatPct(topGainer.priceChangeH24)} · Vol ${formatUsd(topGainer.volumeH24)})`]
          : []),
        ...(topLoser
          ? [`Largest Pullback: ${topLoser.name} (${formatPct(topLoser.priceChangeH24)} · Vol ${formatUsd(topLoser.volumeH24)})`]
          : []),
        ...(leadRwa
          ? [`Leading Tokenized RWA: ${leadRwa.name} (${formatUsd(leadRwa.volumeH24)} 24h vol · ${formatUsd(leadRwa.reserveUsd)} TVL)`]
          : []),
      ],
    },
  ];

  const dexTableRows = dexShare
    .slice(0, 6)
    .map(
      (d) =>
        `| ${d.venue} | ${d.poolCount} | ${formatUsd(d.volume24h)} | ${d.volumeSharePct.toFixed(1)}% | ${formatUsd(d.tvlUsd)} | ${d.capitalEfficiency.toFixed(2)}x |`
    )
    .join("\n");

  const cohortTableRows = survivalStudy.cohorts
    .map(
      (c) =>
        `| ${c.label} (${c.threshold}) | ${c.count} | ${c.sharePct.toFixed(1)}% | ${formatUsd(c.medianTvl)} | ${c.medianBuySellRatio.toFixed(2)}x | ${c.renouncedRatePct !== null ? `${c.renouncedRatePct.toFixed(0)}%` : "—"} |`
    )
    .join("\n");

  const moversList = topGainers
    .slice(0, 4)
    .map(
      (p) =>
        `- **${p.name}** (${p.dexVenue}): ${formatPriceUsd(p.priceUsd)} (${formatPct(p.priceChangeH24)}) · 24h Vol ${formatUsd(p.volumeH24)} · TVL ${formatUsd(p.reserveUsd)}`
    )
    .join("\n");

  const markdown = [
    `# SolPulse Chronicle — Daily Solana Onchain Dispatch`,
    `*${editionDate} · ${editionCode} · Desk Research Edition*`,
    ``,
    `## ${headline}`,
    `> ${subheadline}`,
    ``,
    `### Executive Briefing`,
    ...keyTakeaways.map((t) => `- ${t}`),
    ``,
    `### 1. Market Breadth & Concentration`,
    sections[0].body,
    ``,
    `| Indicator | Live Reading |`,
    `| :--- | ---: |`,
    `| SOL Spot (CoinGecko) | ${formatPriceUsd(solSpot.usd)} (${formatPct(solSpot.change24h)}) |`,
    `| Tracked Pools (Trending + Top) | ${marketBreadth.totalPools} |`,
    `| Advancers / Decliners | ${marketBreadth.advancers} / ${marketBreadth.decliners} (${marketBreadth.advancersPct.toFixed(1)}% adv.) |`,
    `| Median 24h Pool Return | ${formatPct(marketBreadth.medianReturn24h)} |`,
    `| Tracked 24h DEX Volume | ${formatUsd(marketBreadth.totalVolume24h)} |`,
    `| Top-5 Volume Share / Gini | ${marketBreadth.top5VolumeSharePct.toFixed(1)}% / ${marketBreadth.volumeGini.toFixed(2)} |`,
    `| Solana Mainnet Epoch | Epoch ${heartbeat.epoch} (${heartbeat.epochProgressPct.toFixed(1)}% · Slot ${heartbeat.absoluteSlot.toLocaleString("en-US")}) |`,
    ``,
    `### 2. Solana DEX Venue Breakdown`,
    `| Venue | Pools | 24h Volume | Vol Share | TVL | Turnover |`,
    `| :--- | ---: | ---: | ---: | ---: | ---: |`,
    dexTableRows,
    ``,
    `### 3. Launchpad & New-Pool Survival Snapshot`,
    sections[2].body,
    ``,
    `| Survival Cohort | Pools | Share | Median TVL | Median Buy/Sell | Immutable Mint (RPC) |`,
    `| :--- | ---: | ---: | ---: | ---: | ---: |`,
    cohortTableRows,
    ``,
    `### 4. Top Movers & Tokenized RWA Spotlight`,
    sections[3].body,
    ``,
    moversList || "- Live mover table refreshed on demand.",
    ``,
    `---`,
    `**Data Provenance & Citations**`,
    `- Market & Pool Telemetry: CoinGecko Onchain API (${apiTier.toUpperCase()} tier) — \`/networks/solana/trending_pools\`, \`/networks/solana/pools\`, \`/networks/solana/new_pools\`, and CoinGecko \`/simple/price\`.`,
    `- Onchain Verification: Solana Mainnet-Beta JSON-RPC (\`getEpochInfo\`, \`getMultipleAccounts\` jsonParsed SPL Token / Token-2022 mint & freeze authority audit).`,
    `- Snapshot UTC: \`${fetchedAt}\` · Published via **SolPulse Chronicle** (by LessonF).`,
  ].join("\n");

  const clampTweet = (text: string): string => {
    if (text.length <= 280) return text;
    return `${text.slice(0, 276).trimEnd()}...`;
  };

  const xThread: string[] = [
    clampTweet(
      `1/5 SolPulse Chronicle (${dateObj.toISOString().slice(0, 10)}): ${leadDex ? `${leadDex.venue} commands ${leadDex.volumeSharePct.toFixed(1)}%` : "Solana DEXs process"} of tracked Solana DEX flow (${formatUsd(marketBreadth.totalVolume24h)} 24h vol). SOL: ${formatPriceUsd(solSpot.usd)} (${formatPct(solSpot.change24h)}). Thread:`
    ),
    clampTweet(
      `2/5 Market Breadth: ${marketBreadth.advancers} advancers vs ${marketBreadth.decliners} decliners across ${marketBreadth.totalPools} active pools (${marketBreadth.marketRegime}). Median 24h return: ${formatPct(marketBreadth.medianReturn24h)}. Top-5 vol share: ${marketBreadth.top5VolumeSharePct.toFixed(1)}% (Gini ${marketBreadth.volumeGini.toFixed(2)}).`
    ),
    clampTweet(
      `3/5 DEX Share: ${dexShare
        .slice(0, 4)
        .map((d) => `${d.venue} ${d.volumeSharePct.toFixed(1)}%`)
        .join(" | ")}. Combined TVL: ${formatUsd(marketBreadth.totalTvl)} (${marketBreadth.volumeToTvlRatio.toFixed(2)}x turnover).`
    ),
    clampTweet(
      `4/5 Launchpad Survival (${survivalStudy.totalNewPools} new pools): ${(ghostCohort?.sharePct ?? 0).toFixed(0)}% stalled <$10k TVL, ${(survivingCohort?.sharePct ?? 0).toFixed(0)}% cleared $100k TVL. Median new-pool TVL: ${formatUsd(survivalStudy.medianNewPoolTvl)}. RPC audit: ${survivalStudy.authorityAudit.fullyImmutablePct.toFixed(0)}% fully immutable.`
    ),
    clampTweet(
      `5/5 ${topGainer ? `Top mover: ${topGainer.name} (${formatPct(topGainer.priceChangeH24)}, ${formatUsd(topGainer.volumeH24)} vol). ` : ""}${leadRwa ? `RWA spotlight: ${leadRwa.name} (${formatUsd(leadRwa.volumeH24)} vol). ` : ""}Epoch ${heartbeat.epoch} (${heartbeat.epochProgressPct.toFixed(1)}%). Data: CoinGecko Onchain + Solana RPC.`
    ),
  ];

  const wordCount = markdown.split(/\s+/).filter(Boolean).length;
  const readingTimeMinutes = Math.max(2, Math.ceil(wordCount / 190));

  return {
    editionDate,
    editionIso: fetchedAt,
    editionCode,
    headline,
    subheadline,
    readingTimeMinutes,
    keyTakeaways,
    sections,
    markdown,
    xThread,
  };
}

export interface BadgeSvgOptions {
  theme?: "light" | "dark";
  width?: number;
  height?: number;
  timestampIso?: string;
}

export function renderPoolBadgeSvg(
  pool: NormalizedPool,
  candles: OhlcvCandle[],
  options: BadgeSvgOptions = {}
): string {
  const theme = options.theme === "dark" ? "dark" : "light";
  const width = Math.max(420, Math.min(900, options.width ?? 560));
  const height = Math.max(180, Math.min(320, options.height ?? 214));

  const palette =
    theme === "dark"
      ? {
          bg: "#0f141c",
          panel: "#151c27",
          border: "#2a3444",
          rule: "#334155",
          ink: "#f3efe7",
          muted: "#94a3b8",
          up: "#34d399",
          down: "#fb7185",
          accent: "#e11d48",
          pillBg: "#1e293b",
          grid: "#1f2937",
        }
      : {
          bg: "#faf7f2",
          panel: "#fffdf9",
          border: "#dcd2c0",
          rule: "#141923",
          ink: "#141923",
          muted: "#57606e",
          up: "#047857",
          down: "#9f1239",
          accent: "#9f1239",
          pillBg: "#efe8db",
          grid: "#e8dfd0",
        };

  const isPositive = pool.priceChangeH24 >= 0;
  const lineColor = isPositive ? palette.up : palette.down;

  const series =
    candles.length >= 2
      ? candles.map((c) => c.close)
      : [pool.priceUsd * (1 - pool.priceChangeH24 / 200), pool.priceUsd];

  const minVal = Math.min(...series);
  const maxVal = Math.max(...series);
  const range = maxVal - minVal || Math.max(minVal * 0.02, 1e-9);

  const chartX = 24;
  const chartY = 82;
  const chartW = width - 48;
  const chartH = height - 134;

  const points = series.map((val, idx) => {
    const x = chartX + (idx / Math.max(1, series.length - 1)) * chartW;
    const y = chartY + chartH - ((val - minVal) / range) * chartH;
    return { x, y };
  });

  const linePath = points
    .map((pt, i) => `${i === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
    .join(" ");
  const areaPath = `${linePath} L${(chartX + chartW).toFixed(1)},${(chartY + chartH).toFixed(1)} L${chartX.toFixed(1)},${(chartY + chartH).toFixed(1)} Z`;
  const lastPt = points[points.length - 1];

  const title = escapeXml(pool.name.slice(0, 28));
  const venue = escapeXml(pool.dexVenue.toUpperCase());
  const priceText = escapeXml(formatPriceUsd(pool.priceUsd));
  const deltaText = escapeXml(formatPct(pool.priceChangeH24));
  const volText = escapeXml(formatUsd(pool.volumeH24));
  const tvlText = escapeXml(formatUsd(pool.reserveUsd));
  const flowText = escapeXml(`${pool.txnsH24.buys}B / ${pool.txnsH24.sells}S`);
  const highText = escapeXml(`H ${formatPriceUsd(maxVal)}`);
  const lowText = escapeXml(`L ${formatPriceUsd(minVal)}`);
  const stamp = escapeXml(
    (options.timestampIso ?? new Date().toISOString()).replace("T", " ").slice(0, 16) + " UTC"
  );

  const gradId = `spGrad_${theme}`;

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" role="img" aria-label="${title} live CoinGecko sparkline card">`,
    `  <defs>`,
    `    <linearGradient id="${gradId}" x1="0" y1="0" x2="0" y2="1">`,
    `      <stop offset="0%" stop-color="${lineColor}" stop-opacity="0.24"/>`,
    `      <stop offset="100%" stop-color="${lineColor}" stop-opacity="0.01"/>`,
    `    </linearGradient>`,
    `  </defs>`,
    `  <rect width="${width}" height="${height}" rx="6" fill="${palette.bg}" stroke="${palette.border}" stroke-width="1.25"/>`,
    `  <rect x="0" y="0" width="${width}" height="4" rx="2" fill="${palette.accent}"/>`,
    `  <text x="24" y="25" font-family="Georgia, 'Times New Roman', serif" font-size="10.5" font-weight="700" letter-spacing="1.4" fill="${palette.muted}">SOLPULSE CHRONICLE · COINGECKO ONCHAIN</text>`,
    `  <rect x="${width - 108}" y="13" width="84" height="18" rx="3" fill="${palette.pillBg}"/>`,
    `  <text x="${width - 66}" y="25" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9.5" font-weight="600" fill="${palette.ink}">${venue}</text>`,
    `  <line x1="24" y1="35" x2="${width - 24}" y2="35" stroke="${palette.rule}" stroke-opacity="0.22" stroke-width="1"/>`,
    `  <text x="24" y="60" font-family="Georgia, 'Times New Roman', serif" font-size="20" font-weight="700" fill="${palette.ink}">${title}</text>`,
    `  <text x="${width - 24}" y="58" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="18" font-weight="700" fill="${palette.ink}">${priceText}</text>`,
    `  <text x="${width - 24}" y="73" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="600" fill="${lineColor}">${deltaText} (24h)</text>`,
    `  <line x1="${chartX}" y1="${chartY}" x2="${chartX + chartW}" y2="${chartY}" stroke="${palette.grid}" stroke-dasharray="3 3" stroke-width="1"/>`,
    `  <line x1="${chartX}" y1="${(chartY + chartH / 2).toFixed(1)}" x2="${chartX + chartW}" y2="${(chartY + chartH / 2).toFixed(1)}" stroke="${palette.grid}" stroke-dasharray="3 3" stroke-width="1"/>`,
    `  <line x1="${chartX}" y1="${chartY + chartH}" x2="${chartX + chartW}" y2="${chartY + chartH}" stroke="${palette.grid}" stroke-width="1"/>`,
    `  <path d="${areaPath}" fill="url(#${gradId})"/>`,
    `  <path d="${linePath}" fill="none" stroke="${lineColor}" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>`,
    `  <circle cx="${lastPt.x.toFixed(1)}" cy="${lastPt.y.toFixed(1)}" r="3.5" fill="${lineColor}"/>`,
    `  <text x="${chartX + 2}" y="${chartY + 11}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" fill="${palette.muted}">${highText}</text>`,
    `  <text x="${chartX + 2}" y="${chartY + chartH - 4}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" fill="${palette.muted}">${lowText}</text>`,
    `  <line x1="24" y1="${height - 40}" x2="${width - 24}" y2="${height - 40}" stroke="${palette.border}" stroke-width="1"/>`,
    `  <text x="24" y="${height - 23}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" fill="${palette.muted}">VOL 24H <tspan font-weight="700" fill="${palette.ink}">${volText}</tspan></text>`,
    `  <text x="165" y="${height - 23}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" fill="${palette.muted}">TVL <tspan font-weight="700" fill="${palette.ink}">${tvlText}</tspan></text>`,
    `  <text x="285" y="${height - 23}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" fill="${palette.muted}">24H FLOW <tspan font-weight="700" fill="${palette.ink}">${flowText}</tspan></text>`,
    `  <text x="${width - 24}" y="${height - 23}" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="9" fill="${palette.muted}">${stamp}</text>`,
    `</svg>`,
  ].join("\n");
}

export function renderMastheadIconSvg(): string {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">`,
    `  <rect width="512" height="512" rx="36" fill="#faf7f2"/>`,
    `  <rect x="20" y="20" width="472" height="472" rx="22" fill="none" stroke="#141923" stroke-width="8"/>`,
    `  <rect x="34" y="34" width="444" height="444" rx="14" fill="none" stroke="#141923" stroke-opacity="0.3" stroke-width="2"/>`,
    `  <rect x="96" y="78" width="320" height="10" fill="#9f1239"/>`,
    `  <text x="256" y="286" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="210" font-weight="700" fill="#141923">SC</text>`,
    `  <text x="256" y="376" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-size="34" font-weight="700" letter-spacing="6" fill="#141923">SOLPULSE</text>`,
    `  <text x="256" y="418" text-anchor="middle" font-family="ui-monospace, monospace" font-size="20" font-weight="600" letter-spacing="4" fill="#047857">CHRONICLE · SOLANA</text>`,
    `</svg>`,
  ].join("\n");
}
