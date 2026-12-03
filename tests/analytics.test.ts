import { afterEach, describe, expect, it } from "vitest";
import {
  classifyPoolAssetClass,
  classifySurvivalCohort,
  computeAssetClassSpotlight,
  computeDexMarketShare,
  computeGini,
  computeMarketBreadth,
  computeSurvivalStudy,
  dedupePools,
  generateDailyDispatch,
  normalizeDexVenue,
  renderMastheadIconSvg,
  renderPoolBadgeSvg,
  summarizeAuthorities,
} from "../shared/analytics.ts";
import type {
  NormalizedPool,
  OhlcvCandle,
  SolSpotPrice,
  SolanaHeartbeat,
  TokenAuthorityStatus,
} from "../shared/types.ts";
import { resolveCoinGeckoConfig } from "../server/coingecko.ts";

function makePool(overrides: Partial<NormalizedPool> & { address: string }): NormalizedPool {
  const baseSymbol = overrides.baseToken?.symbol ?? "MOCK";
  const baseName = overrides.baseToken?.name ?? "Mock Token";
  const quoteSymbol = overrides.quoteToken?.symbol ?? "SOL";
  return {
    address: overrides.address,
    name: overrides.name ?? `${baseSymbol} / ${quoteSymbol}`,
    dexId: overrides.dexId ?? "raydium",
    dexVenue: overrides.dexVenue ?? normalizeDexVenue(overrides.dexId ?? "raydium"),
    baseToken: {
      address: overrides.baseToken?.address ?? `Mint${overrides.address}`,
      symbol: baseSymbol,
      name: baseName,
      imageUrl: null,
      coingeckoCoinId: overrides.baseToken?.coingeckoCoinId ?? null,
    },
    quoteToken: {
      address: overrides.quoteToken?.address ?? "So11111111111111111111111111111111111111112",
      symbol: quoteSymbol,
      name: quoteSymbol,
    },
    priceUsd: overrides.priceUsd ?? 1.25,
    fdvUsd: overrides.fdvUsd ?? 5_000_000,
    marketCapUsd: overrides.marketCapUsd ?? 5_000_000,
    reserveUsd: overrides.reserveUsd ?? 250_000,
    volumeH24: overrides.volumeH24 ?? 1_000_000,
    volumeH6: overrides.volumeH6 ?? 250_000,
    volumeH1: overrides.volumeH1 ?? 50_000,
    priceChangeH24: overrides.priceChangeH24 ?? 5.5,
    priceChangeH6: overrides.priceChangeH6 ?? 2.1,
    priceChangeH1: overrides.priceChangeH1 ?? 0.5,
    priceChangeM5: overrides.priceChangeM5 ?? 0.1,
    txnsH24: overrides.txnsH24 ?? { buys: 320, sells: 280, buyers: 120, sellers: 100 },
    poolCreatedAt: overrides.poolCreatedAt ?? "2026-12-03T01:00:00Z",
    ageHours: overrides.ageHours ?? 5.2,
    sourceFeeds: overrides.sourceFeeds ?? ["trending"],
    assetCategory:
      overrides.assetCategory ??
      classifyPoolAssetClass(
        baseSymbol,
        baseName,
        quoteSymbol,
        overrides.baseToken?.coingeckoCoinId
      ),
  };
}

const SAMPLE_SPOT: SolSpotPrice = {
  usd: 142.5,
  change24h: 3.4,
  volume24h: 4_200_000_000,
  marketCap: 68_000_000_000,
  fetchedAt: "2026-12-03T06:30:00.000Z",
  source: "CoinGecko Public /simple/price",
};

const SAMPLE_HEARTBEAT: SolanaHeartbeat = {
  epoch: 1103,
  slotIndex: 375_601,
  slotsInEpoch: 432_000,
  absoluteSlot: 476_871_601,
  blockHeight: 454_882_940,
  transactionCount: 569_437_483_024,
  epochProgressPct: 86.94,
  rpcHealthy: true,
  fetchedAt: "2026-12-03T06:30:00.000Z",
};

describe("SolPulse Chronicle Analytics Engine", () => {
  it("normalizes raw CoinGecko DEX slugs into canonical venue families", () => {
    expect(normalizeDexVenue("raydium-clmm")).toBe("Raydium");
    expect(normalizeDexVenue("meteora-damm-v2")).toBe("Meteora");
    expect(normalizeDexVenue("orca")).toBe("Orca");
    expect(normalizeDexVenue("pumpswap")).toBe("PumpSwap");
    expect(normalizeDexVenue("pump-fun")).toBe("PumpSwap");
    expect(normalizeDexVenue("pancakeswap-v3-solana")).toBe("PancakeSwap");
  });

  it("deduplicates overlapping pools across feeds and computes accurate DEX volume & TVL share", () => {
    const pools: NormalizedPool[] = [
      makePool({ address: "PoolA", dexId: "raydium", volumeH24: 5_000_000, reserveUsd: 2_000_000, sourceFeeds: ["trending"] }),
      // Duplicate of PoolA from top feed with higher volume
      makePool({ address: "PoolA", dexId: "raydium", volumeH24: 6_000_000, reserveUsd: 2_000_000, sourceFeeds: ["top"] }),
      makePool({ address: "PoolB", dexId: "raydium-clmm", volumeH24: 4_000_000, reserveUsd: 2_000_000 }),
      makePool({ address: "PoolC", dexId: "orca", volumeH24: 5_000_000, reserveUsd: 4_000_000 }),
      makePool({ address: "PoolD", dexId: "meteora-damm-v2", volumeH24: 3_000_000, reserveUsd: 1_000_000 }),
      makePool({ address: "PoolE", dexId: "pumpswap", volumeH24: 2_000_000, reserveUsd: 1_000_000 }),
    ];

    const deduped = dedupePools(pools);
    expect(deduped).toHaveLength(5);
    expect(deduped.find((p) => p.address === "PoolA")?.sourceFeeds).toEqual(["trending", "top"]);

    const shares = computeDexMarketShare(pools);
    expect(shares[0].venue).toBe("Raydium");
    expect(shares[0].poolCount).toBe(2);
    expect(shares[0].volume24h).toBe(10_000_000);
    expect(shares[0].volumeSharePct).toBeCloseTo(50, 4);
    expect(shares[0].tvlSharePct).toBeCloseTo(40, 4);
    expect(shares[0].capitalEfficiency).toBeCloseTo(2.5, 4);

    const totalShare = shares.reduce((sum, s) => sum + s.volumeSharePct, 0);
    expect(totalShare).toBeCloseTo(100, 4);
  });

  it("computes exact Gini concentration coefficient for equal and skewed distributions", () => {
    expect(computeGini([100, 100, 100, 100])).toBeCloseTo(0, 6);
    // Single winner takes all out of 4 -> Gini = (n - 1) / n = 0.75
    expect(computeGini([0, 0, 0, 1000])).toBeCloseTo(0.75, 6);
    expect(computeGini([])).toBe(0);
  });

  it("computes market breadth, median return, top-5 volume concentration, and market regime", () => {
    const pools: NormalizedPool[] = [
      makePool({ address: "P1", volumeH24: 10_000_000, reserveUsd: 2_000_000, priceChangeH24: 18, txnsH24: { buys: 600, sells: 400, buyers: 200, sellers: 150 } }),
      makePool({ address: "P2", volumeH24: 5_000_000, reserveUsd: 1_500_000, priceChangeH24: 12, txnsH24: { buys: 300, sells: 200, buyers: 100, sellers: 90 } }),
      makePool({ address: "P3", volumeH24: 2_000_000, reserveUsd: 800_000, priceChangeH24: 6, txnsH24: { buys: 150, sells: 100, buyers: 50, sellers: 40 } }),
      makePool({ address: "P4", volumeH24: 1_500_000, reserveUsd: 500_000, priceChangeH24: 4, txnsH24: { buys: 120, sells: 80, buyers: 40, sellers: 35 } }),
      makePool({ address: "P5", volumeH24: 1_000_000, reserveUsd: 400_000, priceChangeH24: -3, txnsH24: { buys: 50, sells: 100, buyers: 25, sellers: 40 } }),
      makePool({ address: "P6", volumeH24: 500_000, reserveUsd: 300_000, priceChangeH24: -8, txnsH24: { buys: 40, sells: 60, buyers: 20, sellers: 30 } }),
    ];

    const breadth = computeMarketBreadth(pools);
    expect(breadth.totalPools).toBe(6);
    expect(breadth.advancers).toBe(4);
    expect(breadth.decliners).toBe(2);
    expect(breadth.advancersPct).toBeCloseTo(66.6667, 2);
    expect(breadth.advanceDeclineRatio).toBeCloseTo(2, 4);
    expect(breadth.medianReturn24h).toBeCloseTo(5, 4);
    expect(breadth.top5VolumeSharePct).toBeCloseTo(97.5, 4);
    expect(breadth.volumeGini).toBeGreaterThan(0.45);
    expect(breadth.buyPressurePct).toBeCloseTo((1260 / 2200) * 100, 2);
    expect(breadth.marketRegime).toBe("Broad Risk-On");
  });

  it("classifies tokenized RWA/stocks separately from native SOL, DeFi, and memecoins", () => {
    expect(
      classifyPoolAssetClass("BRK.Bx", "Berkshire Hathaway xStock", "USDC", "berkshire-hathaway-xstock")
    ).toBe("Tokenized RWA & Stocks");
    expect(classifyPoolAssetClass("NVDAx", "NVIDIA xStock", "USDC")).toBe("Tokenized RWA & Stocks");
    expect(classifyPoolAssetClass("USDY", "Ondo US Dollar Yield", "USDC")).toBe("Tokenized RWA & Stocks");
    expect(classifyPoolAssetClass("JitoSOL", "Jito Staked SOL", "SOL")).toBe("SOL & LSTs");
    expect(classifyPoolAssetClass("JUP", "Jupiter", "USDC")).toBe("Core DeFi & Infra");
    expect(classifyPoolAssetClass("BONKCAT", "Bonk Cat Meme", "SOL")).toBe("Long-Tail & Memecoins");

    const market = [
      makePool({ address: "M1", baseToken: { address: "a", symbol: "SOL", name: "Solana" }, volumeH24: 8_000_000, reserveUsd: 5_000_000 }),
      makePool({ address: "M2", baseToken: { address: "b", symbol: "DOGGO", name: "Doggo" }, volumeH24: 2_000_000, reserveUsd: 500_000 }),
    ];
    const rwa = [
      makePool({
        address: "R1",
        name: "NVDAx / USDC",
        baseToken: { address: "c", symbol: "NVDAx", name: "NVIDIA xStock", coingeckoCoinId: "nvidia-xstock" },
        volumeH24: 1_500_000,
        reserveUsd: 900_000,
        sourceFeeds: ["rwa"],
      }),
    ];
    const spotlight = computeAssetClassSpotlight(market, rwa);
    expect(spotlight.rwaFeaturedPools).toHaveLength(1);
    expect(spotlight.rwaVolume24h).toBe(1_500_000);
    expect(spotlight.rwaShareOfTrackedVolumePct).toBeCloseTo((1_500_000 / 11_500_000) * 100, 3);
  });

  it("buckets new pools into Ghost (<$10k), Fragile ($10k-$100k), and Surviving (>$100k) cohorts with RPC audits", () => {
    expect(classifySurvivalCohort(4_500)).toBe("ghost");
    expect(classifySurvivalCohort(45_000)).toBe("fragile");
    expect(classifySurvivalCohort(180_000)).toBe("surviving");

    const newPools: NormalizedPool[] = [
      makePool({ address: "N1", dexId: "pump-fun", baseToken: { address: "Mint1", symbol: "G1", name: "Ghost 1" }, reserveUsd: 2_000, volumeH24: 3_500, txnsH24: { buys: 10, sells: 20, buyers: 8, sellers: 10 }, ageHours: 1.5 }),
      makePool({ address: "N2", dexId: "pumpswap", baseToken: { address: "Mint2", symbol: "G2", name: "Ghost 2" }, reserveUsd: 6_500, volumeH24: 12_000, txnsH24: { buys: 30, sells: 30, buyers: 15, sellers: 15 }, ageHours: 2.5 }),
      makePool({ address: "N3", dexId: "raydium", baseToken: { address: "Mint3", symbol: "F1", name: "Fragile 1" }, reserveUsd: 35_000, volumeH24: 80_000, txnsH24: { buys: 90, sells: 60, buyers: 40, sellers: 30 }, ageHours: 4.0 }),
      makePool({ address: "N4", dexId: "meteora-damm-v2", baseToken: { address: "Mint4", symbol: "S1", name: "Surviving 1" }, reserveUsd: 240_000, volumeH24: 650_000, txnsH24: { buys: 260, sells: 200, buyers: 110, sellers: 95 }, ageHours: 8.0 }),
    ];

    const authorities: Record<string, TokenAuthorityStatus> = {
      Mint1: { mint: "Mint1", program: "spl-token", mintAuthorityRenounced: true, freezeAuthorityRenounced: true, mintAuthority: null, freezeAuthority: null, decimals: 6, checked: true },
      Mint2: { mint: "Mint2", program: "spl-token", mintAuthorityRenounced: false, freezeAuthorityRenounced: true, mintAuthority: "Auth1", freezeAuthority: null, decimals: 6, checked: true },
      Mint3: { mint: "Mint3", program: "spl-token-2022", mintAuthorityRenounced: true, freezeAuthorityRenounced: true, mintAuthority: null, freezeAuthority: null, decimals: 9, checked: true },
      Mint4: { mint: "Mint4", program: "spl-token", mintAuthorityRenounced: true, freezeAuthorityRenounced: true, mintAuthority: null, freezeAuthority: null, decimals: 6, checked: true },
    };

    const study = computeSurvivalStudy(newPools, authorities);
    expect(study.totalNewPools).toBe(4);
    expect(study.cohorts.find((c) => c.id === "ghost")?.count).toBe(2);
    expect(study.cohorts.find((c) => c.id === "ghost")?.sharePct).toBeCloseTo(50, 2);
    expect(study.cohorts.find((c) => c.id === "fragile")?.count).toBe(1);
    expect(study.cohorts.find((c) => c.id === "surviving")?.count).toBe(1);
    expect(study.cohorts.find((c) => c.id === "surviving")?.renouncedRatePct).toBeCloseTo(100, 2);

    expect(study.funnel).toHaveLength(5);
    expect(study.funnel[0].pctOfTotal).toBe(100);
    expect(study.funnel[2].count).toBe(2); // >= $10k
    expect(study.funnel[4].count).toBe(1); // >= $100k

    expect(study.authorityAudit.sampledMints).toBe(4);
    expect(study.authorityAudit.fullyImmutableCount).toBe(3);
    expect(study.authorityAudit.fullyImmutablePct).toBeCloseTo(75, 2);
    expect(study.authorityAudit.token2022Count).toBe(1);

    const pumpOrigin = study.dexOrigins.find((d) => d.venue === "PumpSwap");
    expect(pumpOrigin?.launchCount).toBe(2);
    expect(pumpOrigin?.survivingRatePct).toBe(0);
  });

  it("generates publication-ready Markdown newsletter and <=280-char X thread with provenance", () => {
    const pools: NormalizedPool[] = [
      makePool({ address: "D1", name: "SOL / USDC", dexId: "orca", volumeH24: 9_000_000, reserveUsd: 4_000_000, priceChangeH24: 4.2 }),
      makePool({ address: "D2", name: "BONK / SOL", dexId: "raydium", volumeH24: 3_000_000, reserveUsd: 1_200_000, priceChangeH24: 14.5 }),
      makePool({ address: "D3", name: "BRK.Bx / USDC", dexId: "meteora", baseToken: { address: "MintBRK", symbol: "BRK.Bx", name: "Berkshire Hathaway xStock" }, volumeH24: 1_200_000, reserveUsd: 800_000, priceChangeH24: -1.2 }),
    ];

    const dexShare = computeDexMarketShare(pools);
    const marketBreadth = computeMarketBreadth(pools);
    const assetSpotlight = computeAssetClassSpotlight(pools, []);
    const survivalStudy = computeSurvivalStudy(pools, {});
    const trendingAudit = summarizeAuthorities([]);

    const dispatch = generateDailyDispatch({
      solSpot: SAMPLE_SPOT,
      heartbeat: SAMPLE_HEARTBEAT,
      dexShare,
      marketBreadth,
      assetSpotlight,
      survivalStudy,
      trendingAuthorityAudit: trendingAudit,
      topGainers: [pools[1]],
      topLosers: [pools[2]],
      apiTier: "public",
      fetchedAt: "2026-12-03T06:30:00.000Z",
    });

    expect(dispatch.headline).toContain("Orca");
    expect(dispatch.markdown).toContain("# SolPulse Chronicle — Daily Solana Onchain Dispatch");
    expect(dispatch.markdown).toContain("| Venue | Pools | 24h Volume | Vol Share | TVL | Turnover |");
    expect(dispatch.markdown).toContain("Data Provenance & Citations");
    expect(dispatch.markdown).toContain("CoinGecko Onchain API (PUBLIC tier)");
    expect(dispatch.markdown).toContain("Epoch 1103");
    expect(dispatch.markdown).toContain("LessonF");

    expect(dispatch.xThread).toHaveLength(5);
    for (const post of dispatch.xThread) {
      expect(post.length).toBeLessThanOrEqual(280);
      expect(post.length).toBeGreaterThan(40);
    }
  });

  it("renders valid, self-contained light and dark dynamic SVG sparkline badges with XML escaping", () => {
    const pool = makePool({
      address: "SvgPool111111111111111111111111111111111111",
      name: `ALPHA & <BETA> / USDC`,
      dexId: "meteora",
      priceUsd: 2.4567,
      priceChangeH24: 11.4,
      volumeH24: 3_420_000,
      reserveUsd: 980_000,
    });
    const candles: OhlcvCandle[] = [
      { timestamp: 1700000000, open: 2.1, high: 2.2, low: 2.0, close: 2.15, volume: 120_000 },
      { timestamp: 1700003600, open: 2.15, high: 2.35, low: 2.1, close: 2.3, volume: 180_000 },
      { timestamp: 1700007200, open: 2.3, high: 2.5, low: 2.25, close: 2.4567, volume: 210_000 },
    ];

    const lightSvg = renderPoolBadgeSvg(pool, candles, {
      theme: "light",
      timestampIso: "2026-12-03T06:30:00.000Z",
    });
    expect(lightSvg.startsWith("<svg xmlns=\"http://www.w3.org/2000/svg\"")).toBe(true);
    expect(lightSvg.endsWith("</svg>")).toBe(true);
    expect(lightSvg).toContain("#faf7f2");
    expect(lightSvg).toContain("ALPHA &amp; &lt;BETA&gt; / USDC");
    expect(lightSvg).not.toContain("<BETA>");
    expect(lightSvg).toContain("METEORA");
    expect(lightSvg).toContain("+11.4% (24h)");
    expect(lightSvg).toContain("$3.42M");

    const darkSvg = renderPoolBadgeSvg(pool, candles, { theme: "dark" });
    expect(darkSvg).toContain("#0f141c");
    expect(darkSvg).toContain("spGrad_dark");

    const mastheadSvg = renderMastheadIconSvg();
    expect(mastheadSvg).toContain("SOLPULSE");
  });

  describe("CoinGecko API tier resolution", () => {
    const origKey = process.env.COINGECKO_API_KEY;
    const origTier = process.env.COINGECKO_API_TIER;

    afterEach(() => {
      if (origKey === undefined) delete process.env.COINGECKO_API_KEY;
      else process.env.COINGECKO_API_KEY = origKey;
      if (origTier === undefined) delete process.env.COINGECKO_API_TIER;
      else process.env.COINGECKO_API_TIER = origTier;
    });

    it("defaults to zero-key Public Onchain mode when no API key is configured", () => {
      delete process.env.COINGECKO_API_KEY;
      delete process.env.COINGECKO_API_TIER;
      const cfg = resolveCoinGeckoConfig();
      expect(cfg.tier).toBe("public");
      expect(cfg.onchainBaseUrl).toBe("https://api.geckoterminal.com/api/v2");
      expect(cfg.spotBaseUrl).toBe("https://api.coingecko.com/api/v3");
    });

    it("upgrades seamlessly to CoinGecko Pro Onchain API when COINGECKO_API_KEY and COINGECKO_API_TIER=pro are set", () => {
      process.env.COINGECKO_API_KEY = "CG-TEST-KEY-NOT-REAL";
      process.env.COINGECKO_API_TIER = "pro";
      const cfg = resolveCoinGeckoConfig();
      expect(cfg.tier).toBe("pro");
      expect(cfg.onchainBaseUrl).toBe("https://pro-api.coingecko.com/api/v3/onchain");
      expect(cfg.spotBaseUrl).toBe("https://pro-api.coingecko.com/api/v3");
    });
  });
});
