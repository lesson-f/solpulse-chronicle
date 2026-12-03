import {
  classifyPoolAssetClass,
  normalizeDexVenue,
} from "../shared/analytics.ts";
import type {
  CoinGeckoApiTier,
  NormalizedPool,
  OhlcvCandle,
  SolSpotPrice,
} from "../shared/types.ts";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
  fetchedAt: string;
}

interface RawIncludedItem {
  id: string;
  type: string;
  attributes?: {
    address?: string;
    name?: string;
    symbol?: string;
    image_url?: string | null;
    coingecko_coin_id?: string | null;
  };
}

interface RawPoolItem {
  id: string;
  type: string;
  attributes?: {
    address?: string;
    name?: string;
    base_token_price_usd?: string | number | null;
    fdv_usd?: string | number | null;
    market_cap_usd?: string | number | null;
    reserve_in_usd?: string | number | null;
    pool_created_at?: string | null;
    volume_usd?: {
      h24?: string | number | null;
      h6?: string | number | null;
      h1?: string | number | null;
    };
    price_change_percentage?: {
      h24?: string | number | null;
      h6?: string | number | null;
      h1?: string | number | null;
      m5?: string | number | null;
    };
    transactions?: {
      h24?: {
        buys?: number;
        sells?: number;
        buyers?: number;
        sellers?: number;
      };
    };
  };
  relationships?: {
    base_token?: { data?: { id?: string } };
    quote_token?: { data?: { id?: string } };
    dex?: { data?: { id?: string } };
  };
}

interface RawPoolCollectionResponse {
  data?: RawPoolItem[];
  included?: RawIncludedItem[];
}

interface RawPoolSingleResponse {
  data?: RawPoolItem;
  included?: RawIncludedItem[];
}

interface RawOhlcvResponse {
  data?: {
    attributes?: {
      ohlcv_list?: Array<[number, number, number, number, number, number]>;
    };
  };
}

export interface CoinGeckoConfig {
  tier: CoinGeckoApiTier;
  apiKey: string;
  onchainBaseUrl: string;
  spotBaseUrl: string;
  defaultTtlMs: number;
}

export function resolveCoinGeckoConfig(): CoinGeckoConfig {
  const apiKey = (process.env.COINGECKO_API_KEY || "").trim();
  const rawTier = (process.env.COINGECKO_API_TIER || "public").trim().toLowerCase();

  let tier: CoinGeckoApiTier = "public";
  if (apiKey && rawTier === "pro") {
    tier = "pro";
  } else if (apiKey && rawTier === "demo") {
    tier = "demo";
  }

  const onchainBaseUrl =
    tier === "pro"
      ? "https://pro-api.coingecko.com/api/v3/onchain"
      : tier === "demo"
        ? "https://api.coingecko.com/api/v3/onchain"
        : "https://api.geckoterminal.com/api/v2";

  const spotBaseUrl =
    tier === "pro"
      ? "https://pro-api.coingecko.com/api/v3"
      : "https://api.coingecko.com/api/v3";

  const envTtl = Number(process.env.CACHE_TTL_MS || 0);
  const defaultTtlMs =
    Number.isFinite(envTtl) && envTtl >= 5000
      ? envTtl
      : tier === "pro"
        ? 30_000
        : 120_000;

  return {
    tier,
    apiKey,
    onchainBaseUrl,
    spotBaseUrl,
    defaultTtlMs,
  };
}

function toNum(v: string | number | null | undefined, fallback = 0): number {
  if (v === null || v === undefined || v === "") return fallback;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function toNullableNum(v: string | number | null | undefined): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

function parsePoolItem(
  item: RawPoolItem,
  includedMap: Map<string, RawIncludedItem>,
  sourceFeed: "trending" | "top" | "new" | "rwa" | "search"
): NormalizedPool | null {
  const attr = item.attributes;
  if (!attr?.address) return null;

  const baseId = item.relationships?.base_token?.data?.id ?? "";
  const quoteId = item.relationships?.quote_token?.data?.id ?? "";
  const dexId = item.relationships?.dex?.data?.id ?? "unknown";

  const baseInc = includedMap.get(baseId)?.attributes;
  const quoteInc = includedMap.get(quoteId)?.attributes;
  const dexInc = includedMap.get(dexId)?.attributes;

  const name = (attr.name || "UNKNOWN / SOL").trim();
  const [fallbackBase, fallbackQuote] = name.split("/").map((s) => s.trim());

  const baseSymbol = (baseInc?.symbol || fallbackBase || "TOKEN").trim();
  const baseName = (baseInc?.name || baseSymbol).trim();
  const baseAddress =
    baseInc?.address || (baseId.startsWith("solana_") ? baseId.slice(7) : "");

  const quoteSymbol = (quoteInc?.symbol || fallbackQuote || "SOL").trim();
  const quoteName = (quoteInc?.name || quoteSymbol).trim();
  const quoteAddress =
    quoteInc?.address || (quoteId.startsWith("solana_") ? quoteId.slice(7) : "");

  const poolCreatedAt = attr.pool_created_at ?? null;
  let ageHours: number | null = null;
  if (poolCreatedAt) {
    const ts = Date.parse(poolCreatedAt);
    if (Number.isFinite(ts)) {
      ageHours = Math.max(0, (Date.now() - ts) / 3_600_000);
    }
  }

  const tx24 = attr.transactions?.h24;
  const dexVenue = normalizeDexVenue(dexId, dexInc?.name);
  const assetCategory = classifyPoolAssetClass(
    baseSymbol,
    baseName,
    quoteSymbol,
    baseInc?.coingecko_coin_id
  );

  return {
    address: attr.address,
    name,
    dexId,
    dexVenue,
    baseToken: {
      address: baseAddress,
      symbol: baseSymbol,
      name: baseName,
      imageUrl: baseInc?.image_url ?? null,
      coingeckoCoinId: baseInc?.coingecko_coin_id ?? null,
    },
    quoteToken: {
      address: quoteAddress,
      symbol: quoteSymbol,
      name: quoteName,
      imageUrl: quoteInc?.image_url ?? null,
      coingeckoCoinId: quoteInc?.coingecko_coin_id ?? null,
    },
    priceUsd: toNum(attr.base_token_price_usd, 0),
    fdvUsd: toNullableNum(attr.fdv_usd),
    marketCapUsd: toNullableNum(attr.market_cap_usd),
    reserveUsd: toNum(attr.reserve_in_usd, 0),
    volumeH24: toNum(attr.volume_usd?.h24, 0),
    volumeH6: toNum(attr.volume_usd?.h6, 0),
    volumeH1: toNum(attr.volume_usd?.h1, 0),
    priceChangeH24: toNum(attr.price_change_percentage?.h24, 0),
    priceChangeH6: toNum(attr.price_change_percentage?.h6, 0),
    priceChangeH1: toNum(attr.price_change_percentage?.h1, 0),
    priceChangeM5: toNum(attr.price_change_percentage?.m5, 0),
    txnsH24: {
      buys: toNum(tx24?.buys, 0),
      sells: toNum(tx24?.sells, 0),
      buyers: toNum(tx24?.buyers, 0),
      sellers: toNum(tx24?.sellers, 0),
    },
    poolCreatedAt,
    ageHours,
    sourceFeeds: [sourceFeed],
    assetCategory,
  };
}

function buildIncludedMap(included?: RawIncludedItem[]): Map<string, RawIncludedItem> {
  const map = new Map<string, RawIncludedItem>();
  if (Array.isArray(included)) {
    for (const item of included) {
      if (item?.id) map.set(item.id, item);
    }
  }
  return map;
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export class CoinGeckoOnchainClient {
  private cache = new Map<string, CacheEntry<unknown>>();
  private inflight = new Map<string, Promise<unknown>>();
  private lastPublicReqAt = 0;

  getConfig(): CoinGeckoConfig {
    return resolveCoinGeckoConfig();
  }

  private buildHeaders(cfg: CoinGeckoConfig): Record<string, string> {
    const headers: Record<string, string> = {
      Accept: "application/json",
    };
    if (cfg.tier === "pro" && cfg.apiKey) {
      headers["x-cg-pro-api-key"] = cfg.apiKey;
    } else if (cfg.tier === "demo" && cfg.apiKey) {
      headers["x-cg-demo-api-key"] = cfg.apiKey;
    }
    return headers;
  }

  private async fetchJsonWithThrottle<T>(
    url: string,
    _target: "onchain" | "spot",
    fallbackUrl?: string
  ): Promise<T> {
    const cfg = this.getConfig();
    if (cfg.tier === "public") {
      const now = Date.now();
      const gap = 650 - (now - this.lastPublicReqAt);
      if (gap > 0) await delay(gap);
      this.lastPublicReqAt = Date.now();
    }

    const attempt = async (targetUrl: string, headers: Record<string, string>): Promise<Response> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 11_000);
      try {
        return await fetch(targetUrl, { headers, signal: controller.signal });
      } finally {
        clearTimeout(timer);
      }
    };

    const headers = this.buildHeaders(cfg);
    let res = await attempt(url, headers);

    if (res.status === 429) {
      const retryAfterSec = Number(res.headers.get("retry-after") || "2");
      const waitMs = Math.min(3500, Math.max(1500, retryAfterSec * 1000));
      await delay(waitMs);
      res = await attempt(url, headers);
    }

    if (!res.ok && fallbackUrl && (res.status === 401 || res.status === 403 || res.status === 404)) {
      res = await attempt(fallbackUrl, {
        Accept: "application/json",
      });
    }

    if (!res.ok) {
      throw new Error(`CoinGecko upstream HTTP ${res.status} for ${url}`);
    }

    return (await res.json()) as T;
  }

  private async cachedFetch<T>(
    key: string,
    ttlMs: number,
    fetcher: () => Promise<T>,
    forceRefresh = false
  ): Promise<{ data: T; cacheHit: boolean; stale: boolean; fetchedAt: string }> {
    const now = Date.now();
    const existing = this.cache.get(key) as CacheEntry<T> | undefined;

    if (!forceRefresh && existing && existing.expiresAt > now) {
      return {
        data: existing.value,
        cacheHit: true,
        stale: false,
        fetchedAt: existing.fetchedAt,
      };
    }

    const pending = this.inflight.get(key) as Promise<T> | undefined;
    if (pending) {
      const val = await pending;
      const updated = this.cache.get(key) as CacheEntry<T> | undefined;
      return {
        data: val,
        cacheHit: false,
        stale: false,
        fetchedAt: updated?.fetchedAt ?? new Date().toISOString(),
      };
    }

    const promise = (async () => {
      try {
        const value = await fetcher();
        const fetchedAt = new Date().toISOString();
        this.cache.set(key, { value, expiresAt: Date.now() + ttlMs, fetchedAt });
        return value;
      } catch (err) {
        if (existing) {
          return existing.value;
        }
        throw err;
      } finally {
        this.inflight.delete(key);
      }
    })();

    this.inflight.set(key, promise);
    try {
      const data = await promise;
      const updated = this.cache.get(key) as CacheEntry<T> | undefined;
      const usedStale = Boolean(existing && updated && updated.fetchedAt === existing.fetchedAt && forceRefresh);
      return {
        data,
        cacheHit: false,
        stale: usedStale,
        fetchedAt: updated?.fetchedAt ?? new Date().toISOString(),
      };
    } catch (err) {
      if (existing) {
        return {
          data: existing.value,
          cacheHit: true,
          stale: true,
          fetchedAt: existing.fetchedAt,
        };
      }
      throw err;
    }
  }

  async fetchTrendingPools(forceRefresh = false) {
    const cfg = this.getConfig();
    const path = "/networks/solana/trending_pools?include=base_token,quote_token,dex&page=1";
    return this.cachedFetch<NormalizedPool[]>(
      "solana:trending_pools",
      cfg.defaultTtlMs,
      async () => {
        const raw = await this.fetchJsonWithThrottle<RawPoolCollectionResponse>(
          `${cfg.onchainBaseUrl}${path}`,
          "onchain",
          `https://api.geckoterminal.com/api/v2${path}`
        );
        const inc = buildIncludedMap(raw.included);
        return (raw.data ?? [])
          .map((item) => parsePoolItem(item, inc, "trending"))
          .filter((p): p is NormalizedPool => p !== null);
      },
      forceRefresh
    );
  }

  async fetchTopPools(forceRefresh = false) {
    const cfg = this.getConfig();
    const path =
      "/networks/solana/pools?include=base_token,quote_token,dex&page=1&sort=h24_volume_usd_desc";
    return this.cachedFetch<NormalizedPool[]>(
      "solana:top_pools",
      cfg.defaultTtlMs,
      async () => {
        const raw = await this.fetchJsonWithThrottle<RawPoolCollectionResponse>(
          `${cfg.onchainBaseUrl}${path}`,
          "onchain",
          `https://api.geckoterminal.com/api/v2${path}`
        );
        const inc = buildIncludedMap(raw.included);
        return (raw.data ?? [])
          .map((item) => parsePoolItem(item, inc, "top"))
          .filter((p): p is NormalizedPool => p !== null);
      },
      forceRefresh
    );
  }

  async fetchNewPools(forceRefresh = false) {
    const cfg = this.getConfig();
    const path = "/networks/solana/new_pools?include=base_token,quote_token,dex&page=1";
    return this.cachedFetch<NormalizedPool[]>(
      "solana:new_pools",
      cfg.defaultTtlMs,
      async () => {
        const raw = await this.fetchJsonWithThrottle<RawPoolCollectionResponse>(
          `${cfg.onchainBaseUrl}${path}`,
          "onchain",
          `https://api.geckoterminal.com/api/v2${path}`
        );
        const inc = buildIncludedMap(raw.included);
        return (raw.data ?? [])
          .map((item) => parsePoolItem(item, inc, "new"))
          .filter((p): p is NormalizedPool => p !== null);
      },
      forceRefresh
    );
  }

  async fetchRwaSpotlightPools(forceRefresh = false) {
    const cfg = this.getConfig();
    const path = "/search/pools?query=xStock&network=solana&include=base_token,quote_token,dex";
    return this.cachedFetch<NormalizedPool[]>(
      "solana:rwa_spotlight",
      Math.max(cfg.defaultTtlMs * 2, 300_000),
      async () => {
        const raw = await this.fetchJsonWithThrottle<RawPoolCollectionResponse>(
          `${cfg.onchainBaseUrl}${path}`,
          "onchain",
          `https://api.geckoterminal.com/api/v2${path}`
        );
        const inc = buildIncludedMap(raw.included);
        return (raw.data ?? [])
          .map((item) => parsePoolItem(item, inc, "rwa"))
          .filter((p): p is NormalizedPool => p !== null)
          .filter((p) => p.assetCategory === "Tokenized RWA & Stocks" && p.reserveUsd >= 500);
      },
      forceRefresh
    );
  }

  async searchSolanaPools(query: string) {
    const cfg = this.getConfig();
    const clean = query.trim().slice(0, 64);
    const key = `solana:search:${clean.toLowerCase()}`;
    const encoded = encodeURIComponent(clean);
    const path = `/search/pools?query=${encoded}&network=solana&include=base_token,quote_token,dex`;
    return this.cachedFetch<NormalizedPool[]>(key, 90_000, async () => {
      const raw = await this.fetchJsonWithThrottle<RawPoolCollectionResponse>(
        `${cfg.onchainBaseUrl}${path}`,
        "onchain",
        `https://api.geckoterminal.com/api/v2${path}`
      );
      const inc = buildIncludedMap(raw.included);
      return (raw.data ?? [])
        .map((item) => parsePoolItem(item, inc, "search"))
        .filter((p): p is NormalizedPool => p !== null);
    });
  }

  async fetchPoolByAddress(address: string) {
    const cfg = this.getConfig();
    const clean = address.trim();
    const path = `/networks/solana/pools/${encodeURIComponent(clean)}?include=base_token,quote_token,dex`;
    return this.cachedFetch<NormalizedPool | null>(
      `solana:pool:${clean}`,
      Math.max(cfg.defaultTtlMs, 90_000),
      async () => {
        const raw = await this.fetchJsonWithThrottle<RawPoolSingleResponse>(
          `${cfg.onchainBaseUrl}${path}`,
          "onchain",
          `https://api.geckoterminal.com/api/v2${path}`
        );
        if (!raw.data) return null;
        const inc = buildIncludedMap(raw.included);
        return parsePoolItem(raw.data, inc, "search");
      }
    );
  }

  async fetchPoolOhlcv(
    address: string,
    timeframe: "hour" | "day" | "minute" = "hour",
    aggregate = 1,
    limit = 48
  ) {
    const cfg = this.getConfig();
    const clean = address.trim();
    const safeTf = timeframe === "day" || timeframe === "minute" ? timeframe : "hour";
    const safeAgg = safeTf === "day" ? 1 : [1, 4, 5, 12, 15].includes(aggregate) ? aggregate : 1;
    const safeLimit = Math.max(12, Math.min(100, limit));
    const path = `/networks/solana/pools/${encodeURIComponent(clean)}/ohlcv/${safeTf}?aggregate=${safeAgg}&limit=${safeLimit}&currency=usd`;

    return this.cachedFetch<OhlcvCandle[]>(
      `solana:ohlcv:${clean}:${safeTf}:${safeAgg}:${safeLimit}`,
      Math.max(cfg.defaultTtlMs, 150_000),
      async () => {
        const raw = await this.fetchJsonWithThrottle<RawOhlcvResponse>(
          `${cfg.onchainBaseUrl}${path}`,
          "onchain",
          `https://api.geckoterminal.com/api/v2${path}`
        );
        const list = raw.data?.attributes?.ohlcv_list ?? [];
        return list
          .map(
            ([timestamp, open, high, low, close, volume]): OhlcvCandle => ({
              timestamp: Number(timestamp),
              open: Number(open),
              high: Number(high),
              low: Number(low),
              close: Number(close),
              volume: Number(volume),
            })
          )
          .filter((c) => Number.isFinite(c.timestamp) && Number.isFinite(c.close))
          .sort((a, b) => a.timestamp - b.timestamp);
      }
    );
  }

  async fetchSolSpotPrice(forceRefresh = false) {
    const cfg = this.getConfig();
    const path =
      "/simple/price?ids=solana&vs_currencies=usd&include_24hr_change=true&include_24hr_vol=true&include_market_cap=true";
    return this.cachedFetch<SolSpotPrice>(
      "coingecko:sol_spot",
      Math.max(60_000, cfg.defaultTtlMs),
      async () => {
        const raw = await this.fetchJsonWithThrottle<{
          solana?: {
            usd?: number;
            usd_24h_change?: number;
            usd_24h_vol?: number;
            usd_market_cap?: number;
          };
        }>(
          `${cfg.spotBaseUrl}${path}`,
          "spot",
          `https://api.coingecko.com/api/v3${path}`
        );
        const sol = raw.solana;
        return {
          usd: toNum(sol?.usd, 0),
          change24h: toNum(sol?.usd_24h_change, 0),
          volume24h: toNum(sol?.usd_24h_vol, 0),
          marketCap: toNum(sol?.usd_market_cap, 0),
          fetchedAt: new Date().toISOString(),
          source: cfg.tier === "pro" ? "CoinGecko Pro /simple/price" : "CoinGecko Public /simple/price",
        };
      },
      forceRefresh
    );
  }
}

export const coinGeckoClient = new CoinGeckoOnchainClient();
