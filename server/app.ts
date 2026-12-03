import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import express from "express";
import type { Request, Response } from "express";
import {
  computeAssetClassSpotlight,
  computeDexMarketShare,
  computeMarketBreadth,
  computeSurvivalStudy,
  dedupePools,
  formatPct,
  formatPriceUsd,
  formatUsd,
  generateDailyDispatch,
  renderMastheadIconSvg,
  renderPoolBadgeSvg,
  summarizeAuthorities,
} from "../shared/analytics.ts";
import type {
  EditionPayload,
  NormalizedPool,
  PoolDetailPayload,
} from "../shared/types.ts";
import { coinGeckoClient } from "./coingecko.ts";
import { getRedactedRpcUrl, solanaRpcClient } from "./solanaRpc.ts";

let editionCache: { payload: EditionPayload; expiresAt: number } | null = null;
let editionInflight: Promise<EditionPayload> | null = null;

function getPublicOrigin(req: Request): string {
  const configured = (process.env.PUBLIC_BASE_URL || "").trim().replace(/\/+$/, "");
  if (configured) return configured;
  const proto = (req.headers["x-forwarded-proto"] as string)?.split(",")[0]?.trim() || req.protocol || "https";
  const host = (req.headers["x-forwarded-host"] as string)?.split(",")[0]?.trim() || req.get("host") || "localhost:3001";
  return `${proto}://${host}`;
}

async function buildEditionPayload(forceRefresh = false): Promise<EditionPayload> {
  const now = Date.now();
  const cfg = coinGeckoClient.getConfig();

  if (!forceRefresh && editionCache && editionCache.expiresAt > now) {
    return {
      ...editionCache.payload,
      provenance: {
        ...editionCache.payload.provenance,
        cacheHit: true,
      },
    };
  }

  if (editionInflight) {
    return editionInflight;
  }

  editionInflight = (async () => {
    const warnings: string[] = [];
    const endpointsQueried: string[] = [
      "/networks/solana/trending_pools",
      "/networks/solana/pools?sort=h24_volume_usd_desc",
      "/networks/solana/new_pools",
      "/search/pools?query=xStock&network=solana",
      "/simple/price?ids=solana",
      "Solana RPC getEpochInfo + getMultipleAccounts(jsonParsed)",
    ];

    // Fetch spot + RPC heartbeat in parallel with staggered CoinGecko Onchain calls
    const [solSpotRes, heartbeat] = await Promise.all([
      coinGeckoClient.fetchSolSpotPrice(forceRefresh).catch((err) => {
        warnings.push(`SOL spot fallback: ${err instanceof Error ? err.message : "unavailable"}`);
        return {
          data: {
            usd: 0,
            change24h: 0,
            volume24h: 0,
            marketCap: 0,
            fetchedAt: new Date().toISOString(),
            source: "Unavailable",
          },
          cacheHit: false,
          stale: true,
          fetchedAt: new Date().toISOString(),
        };
      }),
      solanaRpcClient.fetchHeartbeat(forceRefresh),
    ]);

    const trendingRes = await coinGeckoClient.fetchTrendingPools(forceRefresh).catch((err) => {
      warnings.push(`Trending pools partial: ${err instanceof Error ? err.message : "rate-limited"}`);
      return { data: [] as NormalizedPool[], cacheHit: false, stale: true, fetchedAt: new Date().toISOString() };
    });

    const topRes = await coinGeckoClient.fetchTopPools(forceRefresh).catch((err) => {
      warnings.push(`Top pools partial: ${err instanceof Error ? err.message : "rate-limited"}`);
      return { data: [] as NormalizedPool[], cacheHit: false, stale: true, fetchedAt: new Date().toISOString() };
    });

    const newRes = await coinGeckoClient.fetchNewPools(forceRefresh).catch((err) => {
      warnings.push(`New pools partial: ${err instanceof Error ? err.message : "rate-limited"}`);
      return { data: [] as NormalizedPool[], cacheHit: false, stale: true, fetchedAt: new Date().toISOString() };
    });

    const existingRwaCount = dedupePools([...trendingRes.data, ...topRes.data]).filter(
      (p) => p.assetCategory === "Tokenized RWA & Stocks"
    ).length;

    const shouldFetchRwa =
      cfg.tier === "pro" || (existingRwaCount < 3 && warnings.length === 0);

    const rwaRes = shouldFetchRwa
      ? await coinGeckoClient.fetchRwaSpotlightPools(forceRefresh).catch((err) => {
          warnings.push(`RWA search cached/partial: ${err instanceof Error ? err.message : "rate-limited"}`);
          return { data: [] as NormalizedPool[], cacheHit: false, stale: true, fetchedAt: new Date().toISOString() };
        })
      : { data: [] as NormalizedPool[], cacheHit: true, stale: false, fetchedAt: new Date().toISOString() };

    const marketPools = dedupePools([...trendingRes.data, ...topRes.data]);
    const newPools = dedupePools(newRes.data);

    // Sample mint/freeze authorities via live Solana Mainnet RPC for new pools + featured trending pools
    const newMints = newPools.slice(0, 16).map((p) => p.baseToken.address);
    const trendingMints = trendingRes.data.slice(0, 12).map((p) => p.baseToken.address);
    const authorityMap = await solanaRpcClient.sampleMintAuthorities([
      ...newMints,
      ...trendingMints,
    ]);

    const dexShare = computeDexMarketShare(marketPools);
    const marketBreadth = computeMarketBreadth(marketPools);
    const assetSpotlight = computeAssetClassSpotlight(marketPools, rwaRes.data);
    const survivalStudy = computeSurvivalStudy(newPools, authorityMap);

    const trendingAuthorityAudit = summarizeAuthorities(
      trendingMints
        .map((m) => authorityMap[m])
        .filter((a): a is NonNullable<typeof a> => Boolean(a))
    );

    const featuredPools = [...marketPools].sort((a, b) => b.volumeH24 - a.volumeH24).slice(0, 16);
    const liquidMovers = marketPools.filter((p) => p.volumeH24 >= 50_000 || p.reserveUsd >= 25_000);
    const moverSource = liquidMovers.length >= 6 ? liquidMovers : marketPools;
    const topGainers = [...moverSource]
      .sort((a, b) => b.priceChangeH24 - a.priceChangeH24)
      .slice(0, 6);
    const topLosers = [...moverSource]
      .sort((a, b) => a.priceChangeH24 - b.priceChangeH24)
      .slice(0, 6);

    const fetchedAt = new Date().toISOString();

    const dispatch = generateDailyDispatch({
      solSpot: solSpotRes.data,
      heartbeat,
      dexShare,
      marketBreadth,
      assetSpotlight,
      survivalStudy,
      trendingAuthorityAudit,
      topGainers,
      topLosers,
      apiTier: cfg.tier,
      fetchedAt,
    });

    const payload: EditionPayload = {
      solSpot: solSpotRes.data,
      heartbeat,
      dexShare,
      marketBreadth,
      assetSpotlight,
      survivalStudy,
      trendingAuthorityAudit,
      featuredPools,
      topGainers,
      topLosers,
      dispatch,
      provenance: {
        apiTier: cfg.tier,
        onchainEndpointBase: cfg.onchainBaseUrl,
        spotEndpointBase: cfg.spotBaseUrl,
        solanaRpcEndpoint: getRedactedRpcUrl(),
        fetchedAt,
        cacheHit: false,
        warnings,
        endpointsQueried,
      },
    };

    if (marketPools.length > 0 || newPools.length > 0) {
      editionCache = {
        payload,
        expiresAt: Date.now() + cfg.defaultTtlMs,
      };
    }

    return payload;
  })();

  try {
    return await editionInflight;
  } finally {
    editionInflight = null;
  }
}

async function resolvePoolWithOhlcv(
  address: string,
  timeframe: "hour" | "day" | "minute",
  aggregate: number,
  limit: number
): Promise<PoolDetailPayload | null> {
  const cfg = coinGeckoClient.getConfig();

  // Check if pool already exists in edition cache to save an upstream call on public tier
  let pool: NormalizedPool | null = null;
  if (editionCache) {
    const allKnown = [
      ...editionCache.payload.featuredPools,
      ...editionCache.payload.assetSpotlight.rwaFeaturedPools,
      ...editionCache.payload.survivalStudy.pools.map((r) => r.pool),
    ];
    pool = allKnown.find((p) => p.address === address) ?? null;
  }

  if (!pool) {
    const poolRes = await coinGeckoClient.fetchPoolByAddress(address);
    pool = poolRes.data;
  }

  if (!pool) return null;

  const [ohlcvRes, authMap] = await Promise.all([
    coinGeckoClient.fetchPoolOhlcv(address, timeframe, aggregate, limit).catch(() => ({
      data: [],
      cacheHit: false,
      stale: true,
      fetchedAt: new Date().toISOString(),
    })),
    pool.baseToken.address
      ? solanaRpcClient.sampleMintAuthorities([pool.baseToken.address])
      : Promise.resolve({} as Record<string, never>),
  ]);

  return {
    pool,
    ohlcv: ohlcvRes.data,
    timeframe,
    aggregate,
    authority: pool.baseToken.address ? authMap[pool.baseToken.address] ?? null : null,
    apiTier: cfg.tier,
    fetchedAt: new Date().toISOString(),
  };
}

const ACTIONS_CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Authorization, Content-Encoding, Accept-Encoding, X-Accept-Action-Version, X-Accept-Blockchain-Ids",
  "X-Action-Version": "2.1.3",
  "X-Blockchain-Ids": "solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp",
};

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Normalize Netlify function mount path if forwarded verbatim
  app.use((req, _res, next) => {
    if (req.url.startsWith("/.netlify/functions/api")) {
      req.url = req.url.slice("/.netlify/functions/api".length) || "/";
    }
    next();
  });

  app.get("/api/health", (_req: Request, res: Response) => {
    const cfg = coinGeckoClient.getConfig();
    res.json({
      status: "ok",
      service: "solpulse-chronicle",
      apiTier: cfg.tier,
      onchainBaseUrl: cfg.onchainBaseUrl,
      solanaRpc: getRedactedRpcUrl(),
      editionCached: Boolean(editionCache && editionCache.expiresAt > Date.now()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get("/api/edition", async (req: Request, res: Response) => {
    try {
      const forceRefresh = req.query.refresh === "1" || req.query.refresh === "true";
      const payload = await buildEditionPayload(forceRefresh);
      res.setHeader("Cache-Control", "public, max-age=30, stale-while-revalidate=60");
      res.json(payload);
    } catch (err) {
      res.status(502).json({
        error: "Failed to assemble SolPulse Chronicle edition",
        detail: err instanceof Error ? err.message : "Unknown upstream error",
      });
    }
  });

  app.get("/api/pools/search", async (req: Request, res: Response) => {
    const q = String(req.query.q || "").trim();
    try {
      if (!q) {
        const edition = await buildEditionPayload(false);
        return res.json({
          query: "",
          pools: edition.featuredPools.slice(0, 12),
          source: "featured",
        });
      }
      const result = await coinGeckoClient.searchSolanaPools(q);
      return res.json({
        query: q,
        pools: result.data.slice(0, 15),
        source: "coingecko_search",
      });
    } catch (err) {
      return res.status(502).json({
        error: "Pool search failed",
        detail: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  app.get("/api/pools/:address", async (req: Request, res: Response) => {
    const address = String(req.params.address || "").trim();
    if (!/^[1-9A-HJ-NP-Za-km-z]{32,64}$/.test(address)) {
      return res.status(400).json({ error: "Invalid Solana pool address" });
    }
    const tfRaw = String(req.query.timeframe || req.query.tf || "hour");
    const timeframe: "hour" | "day" | "minute" =
      tfRaw === "day" || tfRaw === "minute" ? tfRaw : "hour";
    const aggregate = Number(req.query.aggregate || req.query.agg || 1) || 1;
    const limit = Number(req.query.limit || 48) || 48;

    try {
      const detail = await resolvePoolWithOhlcv(address, timeframe, aggregate, limit);
      if (!detail) {
        return res.status(404).json({ error: "Pool not found on Solana" });
      }
      res.setHeader("Cache-Control", "public, max-age=45, stale-while-revalidate=60");
      return res.json(detail);
    } catch (err) {
      return res.status(502).json({
        error: "Failed to load pool telemetry",
        detail: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  // Masthead emblem SVG for Solana Actions icon
  app.get("/api/badge/masthead.svg", (_req: Request, res: Response) => {
    res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
    res.setHeader("Cache-Control", "public, max-age=3600");
    res.send(renderMastheadIconSvg());
  });

  // Live Embeddable SVG Sparkline Card for Newsletter Writers
  app.get("/api/badge/:address.svg", async (req: Request, res: Response) => {
    const address = String(req.params.address || "").trim();
    const theme = req.query.theme === "dark" ? "dark" : "light";
    const tfRaw = String(req.query.tf || req.query.timeframe || "hour");
    const timeframe: "hour" | "day" = tfRaw === "day" ? "day" : "hour";

    if (!/^[1-9A-HJ-NP-Za-km-z]{32,64}$/.test(address)) {
      res.status(400).setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      return res.send(
        `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="90"><rect width="520" height="90" fill="#faf7f2" stroke="#9f1239"/><text x="20" y="52" font-family="Georgia,serif" font-size="15" fill="#9f1239">SolPulse Chronicle: Invalid Solana pool address</text></svg>`
      );
    }

    try {
      const detail = await resolvePoolWithOhlcv(address, timeframe, 1, 36);
      if (!detail) {
        res.status(404).setHeader("Content-Type", "image/svg+xml; charset=utf-8");
        return res.send(
          `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="90"><rect width="520" height="90" fill="#faf7f2" stroke="#9f1239"/><text x="20" y="52" font-family="Georgia,serif" font-size="15" fill="#9f1239">SolPulse Chronicle: Pool not indexed on Solana</text></svg>`
        );
      }

      const svg = renderPoolBadgeSvg(detail.pool, detail.ohlcv, {
        theme,
        timestampIso: detail.fetchedAt,
      });
      res.setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      res.setHeader("Cache-Control", "public, max-age=60, s-maxage=60, stale-while-revalidate=120");
      return res.send(svg);
    } catch {
      res.status(502).setHeader("Content-Type", "image/svg+xml; charset=utf-8");
      return res.send(
        `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="90"><rect width="520" height="90" fill="#faf7f2" stroke="#9f1239"/><text x="20" y="52" font-family="Georgia,serif" font-size="15" fill="#9f1239">SolPulse Chronicle: CoinGecko Onchain temporarily unavailable</text></svg>`
      );
    }
  });

  // Spec-compliant Solana Actions discovery manifest
  app.options("/actions.json", (_req: Request, res: Response) => {
    res.set(ACTIONS_CORS_HEADERS).status(204).end();
  });
  app.get("/actions.json", (_req: Request, res: Response) => {
    res.set(ACTIONS_CORS_HEADERS).json({
      rules: [
        { pathPattern: "/brief", apiPath: "/api/actions/brief" },
        { pathPattern: "/api/actions/*", apiPath: "/api/actions/*" },
      ],
    });
  });

  // Spec-compliant Solana Action: Live Solana Daily Market Brief
  app.options("/api/actions/brief", (_req: Request, res: Response) => {
    res.set(ACTIONS_CORS_HEADERS).status(204).end();
  });

  app.get("/api/actions/brief", async (req: Request, res: Response) => {
    const origin = getPublicOrigin(req);
    try {
      const edition = await buildEditionPayload(false);
      const leadDex = edition.dexShare[0];
      const surviving = edition.survivalStudy.cohorts.find((c) => c.id === "surviving");
      const summary = [
        `SOL ${formatPriceUsd(edition.solSpot.usd)} (${formatPct(edition.solSpot.change24h)})`,
        leadDex
          ? `${leadDex.venue} leads at ${leadDex.volumeSharePct.toFixed(1)}% vol share (${formatUsd(leadDex.volume24h)})`
          : `Tracked 24h DEX Vol: ${formatUsd(edition.marketBreadth.totalVolume24h)}`,
        `Breadth: ${edition.marketBreadth.advancers} adv / ${edition.marketBreadth.decliners} dec (${edition.marketBreadth.marketRegime})`,
        `Launchpad survival (>$100k TVL): ${(surviving?.sharePct ?? 0).toFixed(0)}% of ${edition.survivalStudy.totalNewPools} new pools`,
        `Epoch ${edition.heartbeat.epoch} (${edition.heartbeat.epochProgressPct.toFixed(1)}%)`,
      ].join(" · ");

      const leadPool = edition.featuredPools[0];

      return res.set(ACTIONS_CORS_HEADERS).json({
        type: "action",
        icon: `${origin}/api/badge/masthead.svg`,
        title: `SolPulse Chronicle — ${edition.dispatch.headline}`,
        description: summary,
        label: "Open Live Daily Dispatch",
        links: {
          actions: [
            {
              type: "external-link",
              label: "Read Full Daily Dispatch",
              href: `${origin}/api/actions/brief?view=dispatch`,
            },
            ...(leadPool
              ? [
                  {
                    type: "external-link",
                    label: `Inspect ${leadPool.baseToken.symbol} Embed`,
                    href: `${origin}/api/actions/brief?pool=${encodeURIComponent(leadPool.address)}`,
                  },
                ]
              : []),
          ],
        },
      });
    } catch (err) {
      return res.status(502).set(ACTIONS_CORS_HEADERS).json({
        message: `Unable to load SolPulse brief: ${err instanceof Error ? err.message : "upstream error"}`,
      });
    }
  });

  app.post("/api/actions/brief", (req: Request, res: Response) => {
    const origin = getPublicOrigin(req);
    const pool = typeof req.query.pool === "string" ? req.query.pool.trim() : "";
    const externalLink = pool
      ? `${origin}/embed/pool/${encodeURIComponent(pool)}`
      : `${origin}/#dispatch`;

    res.set(ACTIONS_CORS_HEADERS).json({
      type: "external-link",
      externalLink,
      message: pool
        ? "Opening live CoinGecko Onchain embed chart on SolPulse Chronicle."
        : "Opening today's SolPulse Chronicle Daily Dispatch.",
    });
  });

  // Serve built static frontend in production (local start / Render)
  const distDir = path.resolve(fs.realpathSync(process.cwd()), "dist");
  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get("*", (req: Request, res: Response, next) => {
      if (req.path.startsWith("/api/") || req.path === "/actions.json") {
        return next();
      }
      return res.sendFile(path.join(distDir, "index.html"));
    });
  }

  return app;
}
