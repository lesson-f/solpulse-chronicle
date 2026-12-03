import { RefreshCw, Radio, Layers, FileText, Code2, BarChart3 } from "lucide-react";
import { formatPct, formatPriceUsd } from "@shared/analytics";
import type { EditionPayload } from "@shared/types";

export type EditionTab = "front-page" | "survival" | "dispatch" | "embeds";

interface MastheadProps {
  edition: EditionPayload | null;
  activeTab: EditionTab;
  onSelectTab: (tab: EditionTab) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

const TABS: Array<{ id: EditionTab; numeral: string; label: string; icon: typeof BarChart3 }> = [
  { id: "front-page", numeral: "I.", label: "Front Page · DEX Share", icon: BarChart3 },
  { id: "survival", numeral: "II.", label: "Launchpad Survival Study", icon: Layers },
  { id: "dispatch", numeral: "III.", label: "Daily Dispatch & Brief", icon: FileText },
  { id: "embeds", numeral: "IV.", label: "Writer Embeds & SVG Badges", icon: Code2 },
];

export function Masthead({
  edition,
  activeTab,
  onSelectTab,
  onRefresh,
  refreshing,
}: MastheadProps) {
  const sol = edition?.solSpot;
  const hb = edition?.heartbeat;
  const tier = edition?.provenance.apiTier ?? "public";

  return (
    <>
      <div className="heartbeat-bar">
        <div className="heartbeat-inner">
          <div className="heartbeat-group">
            <span className="heartbeat-item mono">
              <span className={`pulse-dot ${hb?.rpcHealthy === false ? "offline" : ""}`} />
              <span>SOLANA MAINNET</span>
            </span>
            {hb && hb.epoch > 0 ? (
              <>
                <span className="heartbeat-item mono">
                  EPOCH <strong>{hb.epoch}</strong>
                  <span className="epoch-meter" title={`Epoch progress: ${hb.epochProgressPct.toFixed(1)}%`}>
                    <span
                      className="epoch-meter-fill"
                      style={{ width: `${Math.min(100, hb.epochProgressPct).toFixed(1)}%` }}
                    />
                  </span>
                  <span>{hb.epochProgressPct.toFixed(1)}%</span>
                </span>
                <span className="heartbeat-item mono">
                  SLOT <strong>{hb.absoluteSlot.toLocaleString("en-US")}</strong>
                </span>
              </>
            ) : (
              <span className="heartbeat-item mono">SYNCING RPC HEARTBEAT…</span>
            )}
            {sol && sol.usd > 0 && (
              <span className="heartbeat-item mono">
                SOL <strong>{formatPriceUsd(sol.usd)}</strong>{" "}
                <span style={{ color: sol.change24h >= 0 ? "#34d399" : "#fb7185" }}>
                  {formatPct(sol.change24h)}
                </span>
              </span>
            )}
          </div>

          <div className="heartbeat-group">
            <span className={`tier-pill mono ${tier === "pro" ? "pro" : ""}`}>
              <Radio size={11} />
              COINGECKO {tier.toUpperCase()} ONCHAIN
            </span>
            <a
              href="/api/actions/brief"
              target="_blank"
              rel="noreferrer"
              className="heartbeat-item mono"
              style={{ color: "#e5dfd3", textDecoration: "underline" }}
              title="Spec-compliant Solana Action JSON endpoint"
            >
              SOLANA ACTION /API/ACTIONS/BRIEF
            </a>
          </div>
        </div>
      </div>

      <header className="chronicle-wrap" style={{ paddingBottom: 0 }}>
        <div className="masthead">
          <div className="masthead-top-rule" />
          <div className="masthead-grid">
            <div className="masthead-meta">
              <div className="mono" style={{ fontWeight: 700, color: "var(--ink)" }}>
                {edition?.dispatch.editionCode ?? "SOLANA ONCHAIN EDITION"}
              </div>
              <div>{edition?.dispatch.editionDate ?? "Loading live market edition…"}</div>
              <div>Desk Editor: LessonF · Zero-Key &amp; Pro Ready</div>
            </div>

            <div className="masthead-brand">
              <div className="masthead-kicker">SOLANA MARKET INTELLIGENCE DESK</div>
              <h1 className="masthead-title">SolPulse Chronicle</h1>
              <p className="masthead-subtitle">
                DEX Capital Flows, Launchpad Survival Empirics &amp; Live Charts for Writers
              </p>
            </div>

            <div className="masthead-meta masthead-meta-right">
              <div className="mono">
                {edition
                  ? `UPDATED ${edition.provenance.fetchedAt.replace("T", " ").slice(11, 19)} UTC`
                  : "SYNCING COINGECKO…"}
              </div>
              <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                <button
                  type="button"
                  className="btn btn-xs"
                  onClick={onRefresh}
                  disabled={refreshing}
                >
                  <RefreshCw size={12} className={refreshing ? "spin" : undefined} />
                  {refreshing ? "Refreshing…" : "Refresh Edition"}
                </button>
              </div>
            </div>
          </div>
        </div>

        <nav className="edition-nav" aria-label="Chronicle Sections">
          <div className="edition-tabs">
            {TABS.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  type="button"
                  className={`edition-tab ${activeTab === tab.id ? "active" : ""}`}
                  onClick={() => onSelectTab(tab.id)}
                >
                  <span className="tab-numeral">{tab.numeral}</span>
                  <Icon size={14} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>
    </>
  );
}
