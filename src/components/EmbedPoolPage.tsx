import { useEffect, useState } from "react";
import { ExternalLink, ShieldAlert, ShieldCheck } from "lucide-react";
import { formatPct, formatPriceUsd, formatUsd } from "@shared/analytics";
import type { PoolDetailPayload } from "@shared/types";
import { PoolOhlcvChart } from "./PoolOhlcvChart";

interface EmbedPoolPageProps {
  address: string;
}

export function EmbedPoolPage({ address }: EmbedPoolPageProps) {
  const params = new URLSearchParams(window.location.search);
  const theme = params.get("theme") === "dark" ? "dark" : "light";
  const tfRaw = params.get("tf") || params.get("timeframe");
  const timeframe: "hour" | "day" = tfRaw === "day" ? "day" : "hour";

  const [detail, setDetail] = useState<PoolDetailPayload | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/pools/${encodeURIComponent(address)}?timeframe=${timeframe}&aggregate=1&limit=48`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as PoolDetailPayload;
      })
      .then((json) => {
        if (!cancelled) setDetail(json);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : "Failed to load pool");
      });

    return () => {
      cancelled = true;
    };
  }, [address, timeframe]);

  const isDark = theme === "dark";
  const muted = isDark ? "#94a3b8" : "#5a6372";
  const border = isDark ? "#283344" : "#e3dacb";

  return (
    <main className={`embed-shell ${theme}`}>
      <div className="embed-card">
        {error ? (
          <div style={{ padding: "36px 12px", textAlign: "center" }}>
            <div className="kicker">SOLPULSE CHRONICLE EMBED</div>
            <p className="serif" style={{ fontSize: "1.2rem" }}>
              Unable to load Solana pool <span className="mono">{address}</span> ({error}).
            </p>
          </div>
        ) : !detail ? (
          <div style={{ padding: "48px 12px", textAlign: "center" }} className="mono">
            Loading live CoinGecko Onchain OHLCV for {address.slice(0, 8)}…
          </div>
        ) : (
          <>
            <div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "flex-start",
                  gap: "12px",
                  marginBottom: "10px",
                }}
              >
                <div>
                  <div
                    className="mono"
                    style={{
                      fontSize: "10.5px",
                      letterSpacing: "0.14em",
                      color: muted,
                      marginBottom: "2px",
                    }}
                  >
                    SOLPULSE CHRONICLE · LIVE COINGECKO ONCHAIN · {detail.pool.dexVenue.toUpperCase()}
                  </div>
                  <h1 className="serif" style={{ fontSize: "1.55rem", margin: 0, lineHeight: 1.15 }}>
                    {detail.pool.name}
                  </h1>
                </div>

                <div style={{ textAlign: "right" }} className="mono">
                  <div style={{ fontSize: "1.35rem", fontWeight: 700 }}>
                    {formatPriceUsd(detail.pool.priceUsd)}
                  </div>
                  <div
                    style={{
                      fontSize: "12.5px",
                      fontWeight: 600,
                      color:
                        detail.pool.priceChangeH24 >= 0
                          ? isDark
                            ? "#34d399"
                            : "#047857"
                          : isDark
                            ? "#fb7185"
                            : "#9f1239",
                    }}
                  >
                    {formatPct(detail.pool.priceChangeH24)} (24h)
                  </div>
                </div>
              </div>

              <PoolOhlcvChart
                candles={detail.ohlcv}
                fallbackPrice={detail.pool.priceUsd}
                priceChange24h={detail.pool.priceChangeH24}
                theme={theme}
                height={215}
              />
            </div>

            <div
              className="mono"
              style={{
                marginTop: "12px",
                paddingTop: "10px",
                borderTop: `1px solid ${border}`,
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: "8px 14px",
                fontSize: "11.5px",
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", gap: "14px" }}>
                <span>
                  <span style={{ color: muted }}>24H VOL</span> <strong>{formatUsd(detail.pool.volumeH24)}</strong>
                </span>
                <span>
                  <span style={{ color: muted }}>TVL</span> <strong>{formatUsd(detail.pool.reserveUsd)}</strong>
                </span>
                <span>
                  <span style={{ color: muted }}>SWAPS</span>{" "}
                  <strong>
                    {detail.pool.txnsH24.buys}B / {detail.pool.txnsH24.sells}S
                  </strong>
                </span>
                {detail.authority?.checked && (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                    {detail.authority.mintAuthorityRenounced && detail.authority.freezeAuthorityRenounced ? (
                      <>
                        <ShieldCheck size={12} color={isDark ? "#34d399" : "#047857"} />
                        <span>RPC Immutable</span>
                      </>
                    ) : (
                      <>
                        <ShieldAlert size={12} color={isDark ? "#fb7185" : "#9f1239"} />
                        <span>Authority Active</span>
                      </>
                    )}
                  </span>
                )}
              </div>

              <a
                href="/#embeds"
                target="_blank"
                rel="noreferrer"
                style={{
                  color: muted,
                  textDecoration: "none",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                SolPulse Chronicle <ExternalLink size={11} />
              </a>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
