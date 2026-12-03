import { useState } from "react";
import { ShieldAlert, ShieldCheck, ArrowUpRight } from "lucide-react";
import { formatPct, formatPriceUsd, formatUsd } from "@shared/analytics";
import type { EditionPayload, NormalizedPool, SurvivalCohortId } from "@shared/types";

interface SurvivalStudySectionProps {
  edition: EditionPayload;
  onEmbedPool: (pool: NormalizedPool) => void;
}

const COHORT_STYLE: Record<
  SurvivalCohortId,
  { accent: string; badgeClass: string; panelClass: string }
> = {
  ghost: {
    accent: "var(--burgundy)",
    badgeClass: "badge-burgundy",
    panelClass: "panel-accent",
  },
  fragile: {
    accent: "var(--amber)",
    badgeClass: "badge-amber",
    panelClass: "",
  },
  surviving: {
    accent: "var(--forest)",
    badgeClass: "badge-forest",
    panelClass: "panel-forest",
  },
};

export function SurvivalStudySection({ edition, onEmbedPool }: SurvivalStudySectionProps) {
  const [selectedCohort, setSelectedCohort] = useState<"all" | SurvivalCohortId>("all");
  const { survivalStudy } = edition;
  const { cohorts, funnel, dexOrigins, authorityAudit, pools } = survivalStudy;

  const filteredPools =
    selectedCohort === "all" ? pools : pools.filter((r) => r.cohort === selectedCohort);

  const ghost = cohorts.find((c) => c.id === "ghost");
  const surviving = cohorts.find((c) => c.id === "surviving");

  return (
    <section aria-label="Launchpad and New Pool Survival Study">
      <div className="section-header">
        <div>
          <p className="kicker">EMPIRICAL RESEARCH DESK · NEW-POOL COHORT AUDIT</p>
          <h2 className="lead-headline">
            The Solana Launchpad Filter: {(ghost?.sharePct ?? 0).toFixed(0)}% Stall Below $10k TVL While{" "}
            {(surviving?.sharePct ?? 0).toFixed(0)}% Reach Surviving Depth
          </h2>
          <p className="lead-deck">
            Live cohort analysis of {survivalStudy.totalNewPools} newly indexed Solana pools from CoinGecko{" "}
            <span className="mono">/networks/solana/new_pools</span>, cross-checked against Solana Mainnet RPC{" "}
            <span className="mono">getMultipleAccounts(jsonParsed)</span> for SPL mint &amp; freeze authorities.
          </p>
        </div>
        <div className="mono" style={{ textAlign: "right", fontSize: "12px" }}>
          <div>
            Median New-Pool TVL: <strong>{formatUsd(survivalStudy.medianNewPoolTvl)}</strong>
          </div>
          <div style={{ color: "var(--ink-muted)" }}>
            Median Age:{" "}
            {survivalStudy.medianNewPoolAgeHours !== null
              ? `${survivalStudy.medianNewPoolAgeHours.toFixed(1)} hrs`
              : "Live cohort"}
          </div>
        </div>
      </div>

      {/* 3 Survival Cohort Cards */}
      <div className="grid-3">
        {cohorts.map((cohort) => {
          const style = COHORT_STYLE[cohort.id];
          return (
            <article key={cohort.id} className={`panel ${style.panelClass}`}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
                <span className={`badge ${style.badgeClass}`}>{cohort.threshold}</span>
                <span className="mono" style={{ fontSize: "12px", color: "var(--ink-muted)" }}>
                  {cohort.count} of {survivalStudy.totalNewPools} pools
                </span>
              </div>
              <h3 className="card-title">{cohort.label}</h3>
              <div className="mono" style={{ fontSize: "2.1rem", fontWeight: 700, color: style.accent, lineHeight: 1.1, margin: "8px 0 12px" }}>
                {cohort.sharePct.toFixed(1)}%
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px", fontSize: "12px", borderTop: "1px solid var(--hairline)", paddingTop: "10px" }}>
                <div>
                  <div style={{ color: "var(--ink-muted)", fontSize: "10.5px", textTransform: "uppercase" }}>Median TVL</div>
                  <div className="mono" style={{ fontWeight: 700 }}>{formatUsd(cohort.medianTvl)}</div>
                </div>
                <div>
                  <div style={{ color: "var(--ink-muted)", fontSize: "10.5px", textTransform: "uppercase" }}>Buy/Sell Ratio</div>
                  <div className="mono" style={{ fontWeight: 700 }}>{cohort.medianBuySellRatio.toFixed(2)}x</div>
                </div>
                <div>
                  <div style={{ color: "var(--ink-muted)", fontSize: "10.5px", textTransform: "uppercase" }}>Cohort 24h Vol</div>
                  <div className="mono" style={{ fontWeight: 700 }}>{formatUsd(cohort.totalVolume24h)}</div>
                </div>
                <div>
                  <div style={{ color: "var(--ink-muted)", fontSize: "10.5px", textTransform: "uppercase" }}>Immutable Mint</div>
                  <div className="mono" style={{ fontWeight: 700 }}>
                    {cohort.renouncedRatePct !== null
                      ? `${cohort.renouncedRatePct.toFixed(0)}% (${cohort.sampledAuthorityCount})`
                      : "—"}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Survival Funnel SVG + DEX Launch Origin Breakdown */}
      <div className="grid-2">
        <article className="panel">
          <p className="kicker">ATTRITION CURVE · EMPIRICAL SURVIVAL FUNNEL</p>
          <h3 className="card-title">Where Fresh Solana Pools Drop Off</h3>
          <p className="card-subtitle">
            Share of newly indexed Solana launches clearing each sequential liquidity, flow, and safety hurdle.
          </p>

          <svg
            viewBox="0 0 560 250"
            style={{ width: "100%", height: "auto", display: "block" }}
            role="img"
            aria-label="Solana new pool survival funnel chart"
          >
            {funnel.map((stage, idx) => {
              const y = 12 + idx * 46;
              const maxW = 360;
              const barW = Math.max(8, (stage.pctOfTotal / 100) * maxW);
              const fill =
                idx === 0
                  ? "#141923"
                  : idx === 1
                    ? "#1d3557"
                    : idx === 2
                      ? "#b45309"
                      : idx === 3
                        ? "#0f766e"
                        : "#047857";
              return (
                <g key={stage.stage}>
                  <text
                    x="0"
                    y={y + 13}
                    fontFamily="Inter, sans-serif"
                    fontSize="12"
                    fontWeight="600"
                    fill="#141923"
                  >
                    {stage.stage}. {stage.label}
                  </text>
                  <rect x="0" y={y + 20} width={maxW} height="16" rx="2" fill="#f2ece1" stroke="#ddd3c2" />
                  <rect x="0" y={y + 20} width={barW} height="16" rx="2" fill={fill} />
                  <text
                    x={maxW + 14}
                    y={y + 32}
                    fontFamily="ui-monospace, monospace"
                    fontSize="12"
                    fontWeight="700"
                    fill="#141923"
                  >
                    {stage.pctOfTotal.toFixed(1)}% ({stage.count} pools)
                  </text>
                </g>
              );
            })}
          </svg>

          <div
            style={{
              marginTop: "12px",
              padding: "12px 14px",
              background: "var(--paper-alt)",
              border: "1px solid var(--hairline)",
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "10px",
              fontSize: "12px",
            }}
          >
            <span>
              <ShieldCheck size={14} color="var(--forest)" style={{ verticalAlign: "-2px", marginRight: "5px" }} />
              <strong>Solana RPC Mint Audit ({authorityAudit.sampledMints} new mints):</strong>
            </span>
            <span className="mono">
              Mint Renounced <strong>{authorityAudit.mintRenouncedPct.toFixed(0)}%</strong> · Freeze Renounced{" "}
              <strong>{authorityAudit.freezeRenouncedPct.toFixed(0)}%</strong> · Token-2022{" "}
              <strong>{authorityAudit.token2022Count}</strong>
            </span>
          </div>
        </article>

        <article className="panel panel-accent">
          <p className="kicker">ORIGIN ANALYSIS · LAUNCHPAD &amp; AMM COMPARISON</p>
          <h3 className="card-title">Survival Rates by DEX Origin</h3>
          <p className="card-subtitle">
            Comparing fresh pool launch share, median TVL, and clearance above the $10k and $100k liquidity bars.
          </p>

          <div className="table-scroll">
            <table className="ed-table">
              <thead>
                <tr>
                  <th>Launch Venue</th>
                  <th className="num">Launches</th>
                  <th className="num">&gt;$10k Rate</th>
                  <th className="num">&gt;$100k Rate</th>
                  <th className="num">Med. TVL</th>
                  <th className="num">Buy/Sell</th>
                </tr>
              </thead>
              <tbody>
                {dexOrigins.map((origin) => (
                  <tr key={origin.venue}>
                    <td>
                      <strong>{origin.venue}</strong>
                      <div className="mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                        {origin.shareOfLaunchesPct.toFixed(0)}% of cohort
                      </div>
                    </td>
                    <td className="num mono" style={{ fontWeight: 700 }}>
                      {origin.launchCount}
                    </td>
                    <td className="num mono">
                      <span className={origin.above10kRatePct >= 50 ? "up" : "warn"}>
                        {origin.above10kRatePct.toFixed(0)}%
                      </span>
                    </td>
                    <td className="num mono">
                      <span className={origin.survivingRatePct >= 20 ? "up" : "down"}>
                        {origin.survivingRatePct.toFixed(0)}%
                      </span>
                    </td>
                    <td className="num mono">{formatUsd(origin.medianTvl)}</td>
                    <td className="num mono">{origin.medianBuySellRatio.toFixed(2)}x</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pull-quote" style={{ marginBottom: 0, fontSize: "0.96rem" }}>
            “High launch volume on bonding-curve venues produces sharp tail attrition; verifying reserve depth alongside live SPL mint &amp; freeze authorities filters out the majority of short-lived ghost pools.”
          </div>
        </article>
      </div>

      {/* Filterable New-Pool Survival Ledger */}
      <article className="panel">
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "12px", marginBottom: "14px" }}>
          <div>
            <p className="kicker">LIVE COHORT LEDGER · NEWLY INDEXED SOLANA POOLS</p>
            <h3 className="card-title" style={{ marginBottom: 0 }}>
              New-Pool Survival &amp; Authority Audit Table
            </h3>
          </div>
          <div className="pill-group">
            {(["all", "surviving", "fragile", "ghost"] as const).map((key) => (
              <button
                key={key}
                type="button"
                className={`pill-opt ${selectedCohort === key ? "active" : ""}`}
                onClick={() => setSelectedCohort(key)}
              >
                {key === "all"
                  ? `All (${pools.length})`
                  : key === "surviving"
                    ? "Surviving (>$100k)"
                    : key === "fragile"
                      ? "Fragile ($10k–$100k)"
                      : "Ghost (<$10k)"}
              </button>
            ))}
          </div>
        </div>

        <div className="table-scroll">
          <table className="ed-table">
            <thead>
              <tr>
                <th>Pool &amp; Age</th>
                <th>DEX Origin</th>
                <th>Cohort</th>
                <th className="num">TVL</th>
                <th className="num">24h Vol</th>
                <th className="num">Buy / Sell</th>
                <th>Solana RPC Authority</th>
                <th className="num">Embed</th>
              </tr>
            </thead>
            <tbody>
              {filteredPools.map((row) => {
                const { pool, cohort, buySellRatio, authority } = row;
                const style = COHORT_STYLE[cohort];
                const isImmutable =
                  authority?.checked &&
                  authority.mintAuthorityRenounced === true &&
                  authority.freezeAuthorityRenounced === true;
                return (
                  <tr key={pool.address}>
                    <td>
                      <strong>{pool.name}</strong>
                      <div className="mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                        {formatPriceUsd(pool.priceUsd)} ·{" "}
                        <span className={pool.priceChangeH24 >= 0 ? "up" : "down"}>
                          {formatPct(pool.priceChangeH24)}
                        </span>
                        {pool.ageHours !== null ? ` · ${pool.ageHours.toFixed(1)}h old` : ""}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-paper">{pool.dexVenue}</span>
                    </td>
                    <td>
                      <span className={`badge ${style.badgeClass}`}>{cohort.toUpperCase()}</span>
                    </td>
                    <td className="num mono" style={{ fontWeight: 700 }}>
                      {formatUsd(pool.reserveUsd)}
                    </td>
                    <td className="num mono">{formatUsd(pool.volumeH24)}</td>
                    <td className="num mono">
                      <strong>{buySellRatio.toFixed(2)}x</strong>
                      <div style={{ fontSize: "10.5px", color: "var(--ink-muted)" }}>
                        {pool.txnsH24.buys}B / {pool.txnsH24.sells}S
                      </div>
                    </td>
                    <td>
                      {!authority || !authority.checked ? (
                        <span className="badge badge-paper">Not Sampled</span>
                      ) : isImmutable ? (
                        <span className="badge badge-forest">
                          <ShieldCheck size={12} /> Immutable ({authority.program === "spl-token-2022" ? "T-2022" : "SPL"})
                        </span>
                      ) : (
                        <span className="badge badge-burgundy">
                          <ShieldAlert size={12} />
                          {!authority.mintAuthorityRenounced ? "Mint Active" : "Freeze Active"}
                        </span>
                      )}
                    </td>
                    <td className="num">
                      <button
                        type="button"
                        className="btn btn-subtle btn-xs"
                        onClick={() => onEmbedPool(pool)}
                      >
                        Chart <ArrowUpRight size={11} />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filteredPools.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: "center", padding: "24px", color: "var(--ink-muted)" }}>
                    No pools in this survival cohort for the current snapshot.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </article>
    </section>
  );
}
