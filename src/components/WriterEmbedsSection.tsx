import { useEffect, useState } from "react";
import { Check, Copy, ExternalLink, Search, ShieldCheck, ShieldAlert } from "lucide-react";
import { formatPct, formatPriceUsd, formatUsd } from "@shared/analytics";
import type { EditionPayload, NormalizedPool, PoolDetailPayload } from "@shared/types";
import { PoolOhlcvChart } from "./PoolOhlcvChart";

interface WriterEmbedsSectionProps {
  edition: EditionPayload;
  initialPool: NormalizedPool | null;
}

export function WriterEmbedsSection({ edition, initialPool }: WriterEmbedsSectionProps) {
  const defaultPool = initialPool ?? edition.featuredPools[0] ?? null;

  const [selectedAddress, setSelectedAddress] = useState<string>(defaultPool?.address ?? "");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [timeframe, setTimeframe] = useState<"hour" | "day">("hour");
  const [snippetTab, setSnippetTab] = useState<"iframe" | "svg-html" | "markdown">("iframe");
  const [copied, setCopied] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<NormalizedPool[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [detail, setDetail] = useState<PoolDetailPayload | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    if (initialPool?.address) {
      setSelectedAddress(initialPool.address);
    }
  }, [initialPool?.address]);

  useEffect(() => {
    if (!selectedAddress) return;
    let cancelled = false;
    setLoadingDetail(true);
    fetch(`/api/pools/${encodeURIComponent(selectedAddress)}?timeframe=${timeframe}&aggregate=1&limit=48`)
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return (await res.json()) as PoolDetailPayload;
      })
      .then((data) => {
        if (!cancelled) setDetail(data);
      })
      .catch(() => {
        if (!cancelled) setDetail(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingDetail(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedAddress, timeframe]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      setSearchResults([]);
      setSearchError(null);
      return;
    }
    setSearching(true);
    setSearchError(null);
    try {
      const res = await fetch(`/api/pools/search?q=${encodeURIComponent(q)}`);
      if (!res.ok) throw new Error(`Search HTTP ${res.status}`);
      const json = (await res.json()) as { pools?: NormalizedPool[] };
      setSearchResults(json.pools ?? []);
      if ((json.pools ?? []).length === 0) {
        setSearchError("No Solana pools matched that query.");
      }
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : "Search failed");
    } finally {
      setSearching(false);
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://solpulse-chronicle.netlify.app";

  const embedPath = `/embed/pool/${encodeURIComponent(selectedAddress)}?theme=${theme}&tf=${timeframe}`;
  const embedUrl = `${origin}${embedPath}`;
  const svgBadgePath = `/api/badge/${encodeURIComponent(selectedAddress)}.svg?theme=${theme}&tf=${timeframe}`;
  const svgBadgeUrl = `${origin}${svgBadgePath}`;

  const activePool =
    detail?.pool ??
    searchResults.find((p) => p.address === selectedAddress) ??
    edition.featuredPools.find((p) => p.address === selectedAddress) ??
    edition.assetSpotlight.rwaFeaturedPools.find((p) => p.address === selectedAddress) ??
    defaultPool;

  const poolLabel = activePool?.name ?? "Solana Pool";

  const iframeSnippet = `<iframe\n  src="${embedUrl}"\n  title="${poolLabel} — SolPulse Chronicle Live Chart"\n  width="100%"\n  height="390"\n  style="border:0;border-radius:6px;overflow:hidden;max-width:720px;"\n  loading="lazy"\n></iframe>`;

  const svgHtmlSnippet = `<a href="${embedUrl}" target="_blank" rel="noopener noreferrer">\n  <img\n    src="${svgBadgeUrl}"\n    alt="${poolLabel} live CoinGecko Onchain chart"\n    width="560"\n    style="max-width:100%;height:auto;border-radius:6px;"\n  />\n</a>`;

  const markdownSnippet = `[![${poolLabel} — Live CoinGecko Solana Chart](${svgBadgeUrl})](${embedUrl})`;

  const activeSnippet =
    snippetTab === "iframe"
      ? iframeSnippet
      : snippetTab === "svg-html"
        ? svgHtmlSnippet
        : markdownSnippet;

  const copySnippet = async (text: string, id: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const quickPresets = [
    ...edition.featuredPools.slice(0, 5),
    ...edition.assetSpotlight.rwaFeaturedPools.slice(0, 2),
  ].filter((p, idx, arr) => arr.findIndex((x) => x.address === p.address) === idx);

  const isDark = theme === "dark";

  return (
    <section aria-label="Live Embeddable Charts and Dynamic SVG Badges for Writers">
      <div className="section-header">
        <div>
          <p className="kicker">PUBLISHER TOOLKIT · EMBEDDABLE CHARTS FOR WRITERS</p>
          <h2 className="lead-headline">Live Solana Charts &amp; Auto-Updating SVG Badges</h2>
          <p className="lead-deck">
            Pick any Solana pool from CoinGecko Onchain, style it for newsprint or terminal dark mode, and paste an interactive <span className="mono">&lt;iframe&gt;</span> or zero-JS live <span className="mono">.svg</span> sparkline card into Substack, Mirror, Ghost, Notion, or GitHub.
          </p>
        </div>
        {selectedAddress && (
          <a href={embedPath} target="_blank" rel="noreferrer" className="btn btn-primary">
            Open Standalone Embed <ExternalLink size={13} />
          </a>
        )}
      </div>

      {/* Pool Picker & Styling Controls */}
      <article className="panel" style={{ marginBottom: "24px" }}>
        <div className="grid-asymmetric" style={{ marginBottom: 0 }}>
          <div>
            <p className="kicker">1. SELECT OR SEARCH ANY SOLANA POOL</p>
            <form className="search-row" onSubmit={handleSearch}>
              <input
                type="text"
                className="ed-input"
                placeholder="Search symbol, token, or paste Solana pool address (e.g. SOL, JUP, BONK, xStock)…"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <button type="submit" className="btn btn-primary" disabled={searching}>
                <Search size={14} />
                {searching ? "Searching…" : "Search CoinGecko"}
              </button>
            </form>

            {searchError && (
              <div className="banner-note" style={{ marginBottom: "10px" }}>
                {searchError}
              </div>
            )}

            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px" }}>
              {(searchResults.length > 0 ? searchResults.slice(0, 8) : quickPresets).map((p) => {
                const active = p.address === selectedAddress;
                return (
                  <button
                    key={p.address}
                    type="button"
                    className={`btn btn-xs ${active ? "btn-accent" : "btn-subtle"}`}
                    onClick={() => setSelectedAddress(p.address)}
                  >
                    {p.name} · <span className="mono">{p.dexVenue}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", gap: "12px" }}>
            <div>
              <p className="kicker">2. CUSTOMIZE PUBLICATION THEME &amp; CANDLES</p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px", alignItems: "center" }}>
                <div>
                  <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginBottom: "4px", fontWeight: 600 }}>
                    THEME
                  </div>
                  <div className="pill-group">
                    <button
                      type="button"
                      className={`pill-opt ${theme === "light" ? "active" : ""}`}
                      onClick={() => setTheme("light")}
                    >
                      Editorial Light
                    </button>
                    <button
                      type="button"
                      className={`pill-opt ${theme === "dark" ? "active" : ""}`}
                      onClick={() => setTheme("dark")}
                    >
                      Terminal Dark
                    </button>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: "11px", color: "var(--ink-muted)", marginBottom: "4px", fontWeight: 600 }}>
                    OHLCV TIMEFRAME
                  </div>
                  <div className="pill-group">
                    <button
                      type="button"
                      className={`pill-opt ${timeframe === "hour" ? "active" : ""}`}
                      onClick={() => setTimeframe("hour")}
                    >
                      1H Candles (48h)
                    </button>
                    <button
                      type="button"
                      className={`pill-opt ${timeframe === "day" ? "active" : ""}`}
                      onClick={() => setTimeframe("day")}
                    >
                      1D Candles (48d)
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {activePool && (
              <div className="mono" style={{ fontSize: "11px", color: "var(--ink-muted)" }}>
                POOL ADDRESS: {activePool.address}
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Side-by-Side Live Preview: Interactive Widget + Dynamic SVG Badge */}
      <div className="grid-2">
        {/* Interactive Iframe Preview */}
        <article className="panel">
          <p className="kicker">LIVE INTERACTIVE WIDGET PREVIEW (/EMBED/POOL/:ADDRESS)</p>
          <h3 className="card-title">Interactive OHLCV + TVL Embed</h3>
          <p className="card-subtitle">
            Hover across candles to inspect exact OHLC prices and bar volume — identical to the standalone <span className="mono">&lt;iframe&gt;</span> widget.
          </p>

          <div
            style={{
              background: isDark ? "#141b26" : "#fffdf9",
              color: isDark ? "#f3efe7" : "#141923",
              border: `1px solid ${isDark ? "#283344" : "#d9cfbd"}`,
              borderTop: `4px solid ${isDark ? "#e11d48" : "#9f1239"}`,
              borderRadius: "6px",
              padding: "16px 18px",
            }}
          >
            {activePool ? (
              <>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px", marginBottom: "10px" }}>
                  <div>
                    <div
                      className="mono"
                      style={{
                        fontSize: "10px",
                        letterSpacing: "0.14em",
                        color: isDark ? "#94a3b8" : "#5a6372",
                        marginBottom: "2px",
                      }}
                    >
                      SOLPULSE CHRONICLE · {activePool.dexVenue.toUpperCase()}
                    </div>
                    <div className="serif" style={{ fontSize: "1.35rem", fontWeight: 700, lineHeight: 1.15 }}>
                      {activePool.name}
                    </div>
                  </div>
                  <div style={{ textAlign: "right" }} className="mono">
                    <div style={{ fontSize: "1.2rem", fontWeight: 700 }}>
                      {formatPriceUsd(activePool.priceUsd)}
                    </div>
                    <div
                      style={{
                        fontSize: "12px",
                        fontWeight: 600,
                        color:
                          activePool.priceChangeH24 >= 0
                            ? isDark
                              ? "#34d399"
                              : "#047857"
                            : isDark
                              ? "#fb7185"
                              : "#9f1239",
                      }}
                    >
                      {formatPct(activePool.priceChangeH24)} (24h)
                    </div>
                  </div>
                </div>

                {loadingDetail && !detail ? (
                  <div className="mono" style={{ padding: "54px 0", textAlign: "center", fontSize: "12px", opacity: 0.7 }}>
                    Loading CoinGecko OHLCV candles…
                  </div>
                ) : (
                  <PoolOhlcvChart
                    candles={detail?.ohlcv ?? []}
                    fallbackPrice={activePool.priceUsd}
                    priceChange24h={activePool.priceChangeH24}
                    theme={theme}
                    height={210}
                  />
                )}

                <div
                  className="mono"
                  style={{
                    marginTop: "12px",
                    paddingTop: "10px",
                    borderTop: `1px solid ${isDark ? "#283344" : "#e3dacb"}`,
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    gap: "10px",
                    fontSize: "11.5px",
                  }}
                >
                  <span>24h Vol: <strong>{formatUsd(activePool.volumeH24)}</strong></span>
                  <span>TVL: <strong>{formatUsd(activePool.reserveUsd)}</strong></span>
                  <span>
                    Flow: <strong>{activePool.txnsH24.buys}B / {activePool.txnsH24.sells}S</strong>
                  </span>
                  {detail?.authority?.checked && (
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      {detail.authority.mintAuthorityRenounced && detail.authority.freezeAuthorityRenounced ? (
                        <>
                          <ShieldCheck size={12} color={isDark ? "#34d399" : "#047857"} />
                          <span>Immutable Mint</span>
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
              </>
            ) : (
              <div style={{ padding: "40px", textAlign: "center" }}>Select a Solana pool above.</div>
            )}
          </div>
        </article>

        {/* Live Dynamic SVG Badge API Preview + Copyable Snippets */}
        <article className="panel panel-accent">
          <p className="kicker">LIVE SVG BADGE API (/API/BADGE/:ADDRESS.SVG)</p>
          <h3 className="card-title">Zero-JS Auto-Updating Sparkline Card</h3>
          <p className="card-subtitle">
            Works inside Substack emails, Mirror essays, Notion docs &amp; GitHub READMEs where iframes are stripped — stays live via CoinGecko after publishing.
          </p>

          {selectedAddress && (
            <div style={{ marginBottom: "16px" }}>
              <img
                key={svgBadgePath}
                src={svgBadgePath}
                alt={`${poolLabel} dynamic SVG sparkline card`}
                style={{
                  width: "100%",
                  maxWidth: "560px",
                  height: "auto",
                  display: "block",
                  borderRadius: "6px",
                }}
              />
            </div>
          )}

          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px", flexWrap: "wrap" }}>
            <div className="pill-group">
              <button
                type="button"
                className={`pill-opt ${snippetTab === "iframe" ? "active" : ""}`}
                onClick={() => setSnippetTab("iframe")}
              >
                &lt;iframe&gt; Interactive
              </button>
              <button
                type="button"
                className={`pill-opt ${snippetTab === "svg-html" ? "active" : ""}`}
                onClick={() => setSnippetTab("svg-html")}
              >
                &lt;img&gt; Live SVG
              </button>
              <button
                type="button"
                className={`pill-opt ${snippetTab === "markdown" ? "active" : ""}`}
                onClick={() => setSnippetTab("markdown")}
              >
                Markdown / Substack
              </button>
            </div>

            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => copySnippet(activeSnippet, snippetTab)}
            >
              {copied === snippetTab ? <Check size={12} /> : <Copy size={12} />}
              {copied === snippetTab ? "Copied Snippet!" : "Copy Embed Code"}
            </button>
          </div>

          <pre className="code-box">{activeSnippet}</pre>
        </article>
      </div>
    </section>
  );
}
