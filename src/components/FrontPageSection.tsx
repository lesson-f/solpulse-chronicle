import { useState } from "react";
import { ArrowUpRight, ShieldCheck, Sparkles, TrendingUp, TrendingDown } from "lucide-react";
import { formatCompactNumber, formatPct, formatPriceUsd, formatUsd } from "@shared/analytics";
import type { EditionPayload, NormalizedPool } from "@shared/types";

interface FrontPageSectionProps {
  edition: EditionPayload;
  onEmbedPool: (pool: NormalizedPool) => void;
}

const VENUE_COLORS: Record<string, string> = {
  Raydium: "#141923",
  Meteora: "#9f1239",
  Orca: "#047857",
  PumpSwap: "#b45309",
  PancakeSwap: "#1d3557",
};

function venueColor(venue: string, idx: number): string {
  const palette = ["#141923", "#9f1239", "#047857", "#b45309", "#1d3557", "#5a6372"];
  return VENUE_COLORS[venue] ?? palette[idx % palette.length];
}

export function FrontPageSection({ edition, onEmbedPool }: FrontPageSectionProps) {
  const [tapeFilter, setTapeFilter] = useState<"volume" | "gainers" | "losers">("volume");

  const { marketBreadth, dexShare, assetSpotlight, trendingAuthorityAudit, dispatch } = edition;

  const tapePools =
    tapeFilter === "gainers"
      ? edition.topGainers
      : tapeFilter === "losers"
        ? edition.topLosers
        : edition.featuredPools;

  const advPct = Math.max(0, Math.min(100, marketBreadth.advancersPct));
  const decPct = Math.max(
    0,
    Math.min(100 - advPct, marketBreadth.totalPools > 0 ? (marketBreadth.decliners / marketBreadth.totalPools) * 100 : 0)
  );
  const flatPct = Math.max(0, 100 - advPct - decPct);

  return (
    <section aria-label="Front Page Market Share and Capital Flow">
      <div className="section-header">
        <div>
          <p className="kicker">EDITION LEAD · SOLANA DEX CAPITAL FLOWS</p>
          <h2 className="lead-headline">{dispatch.headline}</h2>
          <p className="lead-deck">{dispatch.subheadline}</p>
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "6px" }}>
          <span
            className={`badge ${
              marketBreadth.marketRegime === "Broad Risk-On"
                ? "badge-forest"
                : marketBreadth.marketRegime === "Defensive / Risk-Off"
                  ? "badge-burgundy"
                  : "badge-amber"
            }`}
          >
            REGIME: {marketBreadth.marketRegime.toUpperCase()}
          </span>
          <span className="mono" style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}>
            {marketBreadth.totalPools} DEDUPED SOLANA POOLS · LIVE COINGECKO
          </span>
        </div>
      </div>

      {/* 5-KPI Broadsheet Strip */}
      <div className="kpi-strip">
        <div className="kpi-cell">
          <div className="kpi-label">Tracked 24h DEX Vol</div>
          <div className="kpi-value">{formatUsd(marketBreadth.totalVolume24h)}</div>
          <div className="kpi-sub mono">
            TVL {formatUsd(marketBreadth.totalTvl)} · {marketBreadth.volumeToTvlRatio.toFixed(2)}x turnover
          </div>
        </div>

        <div className="kpi-cell">
          <div className="kpi-label">Market Breadth (A/D)</div>
          <div className="kpi-value">
            <span className="up">{marketBreadth.advancers}</span>
            <span style={{ color: "var(--ink-muted)", fontWeight: 400 }}> / </span>
            <span className="down">{marketBreadth.decliners}</span>
          </div>
          <div className="kpi-sub mono">
            {marketBreadth.advancersPct.toFixed(1)}% advancing · A/D {marketBreadth.advanceDeclineRatio.toFixed(2)}
          </div>
        </div>

        <div className="kpi-cell">
          <div className="kpi-label">Median 24h Return</div>
          <div className={`kpi-value ${marketBreadth.medianReturn24h >= 0 ? "up" : "down"}`}>
            {formatPct(marketBreadth.medianReturn24h)}
          </div>
          <div className="kpi-sub mono">
            IQR {formatPct(marketBreadth.p25Return24h)} to {formatPct(marketBreadth.p75Return24h)}
          </div>
        </div>

        <div className="kpi-cell">
          <div className="kpi-label">Volume Concentration</div>
          <div className="kpi-value">{marketBreadth.top5VolumeSharePct.toFixed(1)}%</div>
          <div className="kpi-sub mono">
            Top-5 share · Gini {marketBreadth.volumeGini.toFixed(2)}
          </div>
        </div>

        <div className="kpi-cell">
          <div className="kpi-label">Trending Mint Safety</div>
          <div className="kpi-value">
            {trendingAuthorityAudit.sampledMints > 0
              ? `${trendingAuthorityAudit.fullyImmutablePct.toFixed(0)}%`
              : "—"}
          </div>
          <div className="kpi-sub mono">
            {trendingAuthorityAudit.fullyImmutableCount}/{trendingAuthorityAudit.sampledMints} RPC immutable
          </div>
        </div>
      </div>

      {/* Main Two-Column Analytical Spread */}
      <div className="grid-asymmetric">
        {/* DEX Venue Share Panel */}
        <article className="panel">
          <p className="kicker">VENUE SHARE · RAYDIUM VS. ORCA VS. METEORA VS. PUMPSWAP</p>
          <h3 className="card-title">Solana DEX Market-Share Battleground</h3>
          <p className="card-subtitle">
            Share of 24h swap volume versus pooled TVL across CoinGecko trending &amp; top Solana pools.
          </p>

          {/* Stacked Volume Share Bar */}
          <div className="stacked-bar" aria-label="DEX 24h volume share stacked bar">
            {dexShare.slice(0, 6).map((d, idx) =>
              d.volumeSharePct >= 1 ? (
                <div
                  key={d.venue}
                  className="stacked-seg mono"
                  style={{
                    width: `${d.volumeSharePct}%`,
                    background: venueColor(d.venue, idx),
                  }}
                  title={`${d.venue}: ${d.volumeSharePct.toFixed(1)}% (${formatUsd(d.volume24h)})`}
                >
                  {d.volumeSharePct >= 11 ? `${d.venue} ${d.volumeSharePct.toFixed(0)}%` : ""}
                </div>
              ) : null
            )}
          </div>

          <div style={{ marginTop: "18px" }}>
            {dexShare.slice(0, 6).map((d, idx) => (
              <div key={d.venue} className="bar-row">
                <div className="bar-meta">
                  <span>
                    <strong style={{ color: venueColor(d.venue, idx) }}>■</strong>{" "}
                    <strong>{d.venue}</strong>{" "}
                    <span className="mono" style={{ fontSize: "11.5px", color: "var(--ink-muted)" }}>
                      ({d.poolCount} pools)
                    </span>
                  </span>
                  <span className="mono" style={{ fontSize: "12.5px" }}>
                    <strong>{formatUsd(d.volume24h)}</strong> ({d.volumeSharePct.toFixed(1)}% vol ·{" "}
                    {d.tvlSharePct.toFixed(1)}% TVL · {d.capitalEfficiency.toFixed(2)}x)
                  </span>
                </div>
                <div className="bar-track" style={{ height: "13px" }}>
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.min(100, d.volumeSharePct)}%`,
                      background: venueColor(d.venue, idx),
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div
            style={{
              marginTop: "16px",
              paddingTop: "12px",
              borderTop: "1px solid var(--hairline)",
              fontSize: "12px",
              color: "var(--ink-muted)",
              display: "flex",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "8px",
            }}
          >
            <span>Capital efficiency = 24h Volume / Reserve TVL</span>
            <span className="mono">Source: CoinGecko Onchain /networks/solana/*</span>
          </div>
        </article>

        {/* Market Breadth & Concentration Panel */}
        <article className="panel panel-accent">
          <p className="kicker">BREADTH &amp; CONCENTRATION</p>
          <h3 className="card-title">Advancers, Orderflow &amp; Gini Skew</h3>
          <p className="card-subtitle">
            Diagnosing whether Solana volume is broad-based or crowded into a handful of mega-pools.
          </p>

          <div style={{ marginBottom: "18px" }}>
            <div className="bar-meta">
              <span style={{ fontWeight: 600 }}>24h Advance / Decline Split</span>
              <span className="mono" style={{ fontSize: "12px" }}>
                <span className="up">{marketBreadth.advancers} Up</span> ·{" "}
                <span className="down">{marketBreadth.decliners} Down</span> · {marketBreadth.unchanged} Flat
              </span>
            </div>
            <div className="stacked-bar" style={{ height: "18px" }}>
              <div className="stacked-seg mono" style={{ width: `${advPct}%`, background: "var(--forest)" }}>
                {advPct >= 14 ? `${advPct.toFixed(0)}%` : ""}
              </div>
              <div className="stacked-seg mono" style={{ width: `${decPct}%`, background: "var(--burgundy)" }}>
                {decPct >= 14 ? `${decPct.toFixed(0)}%` : ""}
              </div>
              {flatPct > 0.5 && (
                <div className="stacked-seg mono" style={{ width: `${flatPct}%`, background: "#94a3b8" }} />
              )}
            </div>
          </div>

          <div style={{ marginBottom: "18px" }}>
            <div className="bar-meta">
              <span style={{ fontWeight: 600 }}>Executed Swap Orderflow (Buy Share)</span>
              <span className="mono" style={{ fontSize: "12px" }}>
                <strong>{marketBreadth.buyPressurePct.toFixed(1)}%</strong> Buys /{" "}
                {(100 - marketBreadth.buyPressurePct).toFixed(1)}% Sells
              </span>
            </div>
            <div className="bar-track" style={{ height: "10px" }}>
              <div
                className="bar-fill"
                style={{
                  width: `${marketBreadth.buyPressurePct}%`,
                  background: marketBreadth.buyPressurePct >= 50 ? "var(--forest)" : "var(--burgundy)",
                }}
              />
            </div>
          </div>

          {/* Editorial SVG Concentration Gauge */}
          <div
            style={{
              background: "var(--paper-alt)",
              border: "1px solid var(--hairline)",
              padding: "14px",
              marginBottom: "14px",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <span style={{ fontSize: "12px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.06em" }}>
                Volume Gini Coefficient
              </span>
              <span className="mono" style={{ fontSize: "18px", fontWeight: 700, color: "var(--burgundy)" }}>
                {marketBreadth.volumeGini.toFixed(3)}
              </span>
            </div>
            <svg viewBox="0 0 360 28" style={{ width: "100%", height: "28px", display: "block" }} role="img" aria-label="Gini coefficient scale">
              <rect x="0" y="9" width="360" height="8" fill="#e2d9c8" rx="2" />
              <rect x="0" y="9" width="144" height="8" fill="#047857" opacity="0.35" rx="2" />
              <rect x="144" y="9" width="108" height="8" fill="#b45309" opacity="0.35" />
              <rect x="252" y="9" width="108" height="8" fill="#9f1239" opacity="0.35" rx="2" />
              <circle
                cx={Math.max(8, Math.min(352, marketBreadth.volumeGini * 360))}
                cy="13"
                r="6.5"
                fill="#141923"
                stroke="#faf7f2"
                strokeWidth="2"
              />
              <text x="0" y="27" fontFamily="ui-monospace, monospace" fontSize="9" fill="#5a6372">
                0.00 Dispersed
              </text>
              <text x="180" y="27" textAnchor="middle" fontFamily="ui-monospace, monospace" fontSize="9" fill="#5a6372">
                0.50 Moderate
              </text>
              <text x="360" y="27" textAnchor="end" fontFamily="ui-monospace, monospace" fontSize="9" fill="#5a6372">
                1.00 Winner-Take-All
              </text>
            </svg>
            <div style={{ fontSize: "12px", color: "var(--ink-muted)", marginTop: "6px" }}>
              Top 5 pools account for <strong className="mono">{marketBreadth.top5VolumeSharePct.toFixed(1)}%</strong> of
              aggregate 24h swap volume.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "8px",
              fontSize: "12px",
              color: "var(--ink-soft)",
            }}
          >
            <span style={{ display: "inline-flex", alignItems: "center", gap: "6px" }}>
              <ShieldCheck size={15} color="var(--forest)" />
              RPC Authority Audit (Trending):
            </span>
            <span className="mono">
              Mint {trendingAuthorityAudit.mintRenouncedPct.toFixed(0)}% · Freeze{" "}
              {trendingAuthorityAudit.freezeRenouncedPct.toFixed(0)}% renounced
            </span>
          </div>
        </article>
      </div>

      {/* Crypto vs Tokenized RWA / Stocks Liquidity Spotlight */}
      <article className="panel panel-forest" style={{ marginBottom: "24px" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-end", gap: "12px", marginBottom: "14px" }}>
          <div>
            <p className="kicker">
              <Sparkles size={12} style={{ verticalAlign: "-1px", marginRight: "4px" }} />
              STRUCTURAL SHIFT · CRYPTO VS. TOKENIZED RWA &amp; EQUITIES
            </p>
            <h3 className="card-title">Onchain Asset-Class Liquidity Spotlight</h3>
            <p className="card-subtitle" style={{ marginBottom: 0 }}>
              Comparing native Solana crypto velocity against tokenized equities (xStocks) &amp; yield-bearing RWAs trading directly on Solana AMMs.
            </p>
          </div>
          <div className="mono" style={{ fontSize: "12px", textAlign: "right" }}>
            <div>
              RWA 24h Vol: <strong>{formatUsd(assetSpotlight.rwaVolume24h)}</strong> (
              {assetSpotlight.rwaShareOfTrackedVolumePct.toFixed(1)}% of tracked desk)
            </div>
            <div style={{ color: "var(--ink-muted)" }}>
              RWA TVL: {formatUsd(assetSpotlight.rwaTvlUsd)} vs. Native Crypto TVL:{" "}
              {formatUsd(assetSpotlight.cryptoTvlUsd)}
            </div>
          </div>
        </div>

        <div className="grid-2" style={{ marginBottom: 0 }}>
          <div>
            {assetSpotlight.buckets.map((bucket) => {
              const isRwa = bucket.category === "Tokenized RWA & Stocks";
              return (
                <div key={bucket.category} className="bar-row">
                  <div className="bar-meta">
                    <span style={{ fontWeight: isRwa ? 700 : 600 }}>
                      {bucket.category}{" "}
                      <span className="mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                        ({bucket.poolCount})
                      </span>
                    </span>
                    <span className="mono" style={{ fontSize: "12px" }}>
                      {formatUsd(bucket.volume24h)} ·{" "}
                      <span className={bucket.medianReturn24h >= 0 ? "up" : "down"}>
                        {formatPct(bucket.medianReturn24h)} med
                      </span>
                    </span>
                  </div>
                  <div className="bar-track">
                    <div
                      className="bar-fill"
                      style={{
                        width: `${Math.max(2, bucket.volumeSharePct)}%`,
                        background: isRwa ? "var(--forest)" : "var(--ink)",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div>
            <div style={{ fontSize: "11px", fontWeight: 700, textTransform: "uppercase", letterSpacing: "0.08em", color: "var(--ink-muted)", marginBottom: "8px" }}>
              Live Solana Tokenized RWA / Equity Pools
            </div>
            {assetSpotlight.rwaFeaturedPools.length > 0 ? (
              <div className="table-scroll">
                <table className="ed-table">
                  <thead>
                    <tr>
                      <th>Pool</th>
                      <th>Venue</th>
                      <th className="num">Price</th>
                      <th className="num">24h Vol</th>
                      <th className="num">TVL</th>
                      <th className="num">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {assetSpotlight.rwaFeaturedPools.slice(0, 5).map((p) => (
                      <tr key={p.address}>
                        <td>
                          <strong>{p.name}</strong>
                          <div style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                            {p.baseToken.name}
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-paper">{p.dexVenue}</span>
                        </td>
                        <td className="num mono">
                          {formatPriceUsd(p.priceUsd)}
                          <div className={p.priceChangeH24 >= 0 ? "up" : "down"} style={{ fontSize: "11px" }}>
                            {formatPct(p.priceChangeH24)}
                          </div>
                        </td>
                        <td className="num mono">{formatUsd(p.volumeH24)}</td>
                        <td className="num mono">{formatUsd(p.reserveUsd)}</td>
                        <td className="num">
                          <button
                            type="button"
                            className="btn btn-subtle btn-xs"
                            onClick={() => onEmbedPool(p)}
                          >
                            Embed <ArrowUpRight size={11} />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="banner-note" style={{ marginBottom: 0 }}>
                Tokenized RWA search temporarily rate-limited by upstream public tier; live RWA pools detected in trending feeds will appear automatically on refresh.
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Active Solana Tape Table */}
      <article className="panel">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
          <div>
            <p className="kicker">THE TAPE · LIVE COINGECKO ONCHAIN POOLS</p>
            <h3 className="card-title" style={{ marginBottom: 0 }}>
              Active Solana Liquidity Leaders &amp; Movers
            </h3>
          </div>
          <div className="pill-group" role="tablist" aria-label="Filter active Solana pools">
            <button
              type="button"
              className={`pill-opt ${tapeFilter === "volume" ? "active" : ""}`}
              onClick={() => setTapeFilter("volume")}
            >
              Top 24h Volume
            </button>
            <button
              type="button"
              className={`pill-opt ${tapeFilter === "gainers" ? "active" : ""}`}
              onClick={() => setTapeFilter("gainers")}
            >
              <TrendingUp size={12} style={{ verticalAlign: "-2px", marginRight: "4px" }} />
              Top Gainers
            </button>
            <button
              type="button"
              className={`pill-opt ${tapeFilter === "losers" ? "active" : ""}`}
              onClick={() => setTapeFilter("losers")}
            >
              <TrendingDown size={12} style={{ verticalAlign: "-2px", marginRight: "4px" }} />
              Steepest Declines
            </button>
          </div>
        </div>

        <div className="table-scroll">
          <table className="ed-table">
            <thead>
              <tr>
                <th>Pool</th>
                <th>Category</th>
                <th>DEX</th>
                <th className="num">Price</th>
                <th className="num">24h %</th>
                <th className="num">24h Volume</th>
                <th className="num">Reserve TVL</th>
                <th className="num">24h Swaps (B/S)</th>
                <th className="num">Writer Widget</th>
              </tr>
            </thead>
            <tbody>
              {tapePools.map((pool) => (
                <tr key={pool.address}>
                  <td>
                    <strong>{pool.name}</strong>
                    <div className="mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                      {pool.address.slice(0, 6)}…{pool.address.slice(-4)}
                    </div>
                  </td>
                  <td>
                    <span
                      className={`badge ${
                        pool.assetCategory === "Tokenized RWA & Stocks"
                          ? "badge-forest"
                          : pool.assetCategory === "Long-Tail & Memecoins"
                            ? "badge-amber"
                            : "badge-paper"
                      }`}
                    >
                      {pool.assetCategory}
                    </span>
                  </td>
                  <td>
                    <span className="badge badge-ink">{pool.dexVenue}</span>
                  </td>
                  <td className="num mono">{formatPriceUsd(pool.priceUsd)}</td>
                  <td className={`num mono ${pool.priceChangeH24 >= 0 ? "up" : "down"}`} style={{ fontWeight: 700 }}>
                    {formatPct(pool.priceChangeH24)}
                  </td>
                  <td className="num mono" style={{ fontWeight: 600 }}>
                    {formatUsd(pool.volumeH24)}
                  </td>
                  <td className="num mono">{formatUsd(pool.reserveUsd)}</td>
                  <td className="num mono" style={{ fontSize: "12px" }}>
                    <span className="up">{formatCompactNumber(pool.txnsH24.buys)}</span> /{" "}
                    <span className="down">{formatCompactNumber(pool.txnsH24.sells)}</span>
                  </td>
                  <td className="num">
                    <button
                      type="button"
                      className="btn btn-xs"
                      onClick={() => onEmbedPool(pool)}
                    >
                      Chart &amp; Embed
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
