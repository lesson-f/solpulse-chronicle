import { useCallback, useEffect, useState } from "react";
import type { EditionPayload, NormalizedPool } from "@shared/types";
import { DailyDispatchSection } from "./components/DailyDispatchSection";
import { EmbedPoolPage } from "./components/EmbedPoolPage";
import { FrontPageSection } from "./components/FrontPageSection";
import { Masthead, type EditionTab } from "./components/Masthead";
import { SurvivalStudySection } from "./components/SurvivalStudySection";
import { WriterEmbedsSection } from "./components/WriterEmbedsSection";

function getTabFromHash(): EditionTab {
  const hash = window.location.hash.replace(/^#/, "");
  if (hash === "survival" || hash === "dispatch" || hash === "embeds") {
    return hash;
  }
  return "front-page";
}

export function App() {
  // Standalone chrome-free embed mode: /embed/pool/:address
  const embedMatch = window.location.pathname.match(/^\/embed\/pool\/([^/]+)\/?$/);
  if (embedMatch) {
    return <EmbedPoolPage address={decodeURIComponent(embedMatch[1])} />;
  }

  return <ChronicleApp />;
}

function ChronicleApp() {
  const [activeTab, setActiveTab] = useState<EditionTab>(getTabFromHash);
  const [edition, setEdition] = useState<EditionPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedEmbedPool, setSelectedEmbedPool] = useState<NormalizedPool | null>(null);

  const loadEdition = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError(null);

    try {
      const url = forceRefresh ? "/api/edition?refresh=1" : "/api/edition";
      const res = await fetch(url);
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.detail || errBody.error || `HTTP ${res.status}`);
      }
      const data = (await res.json()) as EditionPayload;
      setEdition(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch live edition");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadEdition(false);
  }, [loadEdition]);

  useEffect(() => {
    const onHashChange = () => setActiveTab(getTabFromHash());
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const handleSelectTab = (tab: EditionTab) => {
    setActiveTab(tab);
    window.history.replaceState(null, "", `#${tab}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleEmbedPool = (pool: NormalizedPool) => {
    setSelectedEmbedPool(pool);
    handleSelectTab("embeds");
  };

  return (
    <div>
      <Masthead
        edition={edition}
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onRefresh={() => void loadEdition(true)}
        refreshing={refreshing}
      />

      <main className="chronicle-wrap">
        {edition && edition.provenance.warnings.length > 0 && (
          <div className="banner-note">
            <strong>Upstream Notice:</strong> {edition.provenance.warnings.join(" · ")}
          </div>
        )}

        {error && !edition && (
          <div className="loading-sheet">
            <p className="kicker">EDITION TEMPORARILY UNAVAILABLE</p>
            <h2 className="lead-headline" style={{ fontSize: "1.6rem" }}>
              Could not synchronize live CoinGecko Onchain feeds
            </h2>
            <p style={{ color: "var(--ink-muted)", marginBottom: "18px" }}>{error}</p>
            <button type="button" className="btn btn-primary" onClick={() => void loadEdition(true)}>
              Retry Live Edition
            </button>
          </div>
        )}

        {loading && !edition && (
          <div className="loading-sheet">
            <p className="kicker">TYPESETTING TODAY&apos;S EDITION</p>
            <h2 className="lead-headline" style={{ fontSize: "1.75rem" }}>
              Aggregating Live CoinGecko Onchain Pools &amp; Solana RPC Authorities…
            </h2>
            <p className="mono" style={{ fontSize: "12.5px", color: "var(--ink-muted)" }}>
              Querying /networks/solana/trending_pools · /pools · /new_pools · Solana getEpochInfo &amp; getMultipleAccounts
            </p>
          </div>
        )}

        {edition && (
          <>
            {activeTab === "front-page" && (
              <FrontPageSection edition={edition} onEmbedPool={handleEmbedPool} />
            )}
            {activeTab === "survival" && (
              <SurvivalStudySection edition={edition} onEmbedPool={handleEmbedPool} />
            )}
            {activeTab === "dispatch" && <DailyDispatchSection edition={edition} />}
            {activeTab === "embeds" && (
              <WriterEmbedsSection edition={edition} initialPool={selectedEmbedPool} />
            )}
          </>
        )}

        <footer className="footer-colophon">
          <div>
            <strong className="serif" style={{ color: "var(--ink)" }}>
              SolPulse Chronicle
            </strong>{" "}
            — Solana Long-Tail Market Intelligence Desk &amp; Writer Chart Studio by{" "}
            <a href="https://github.com/lesson-f/solpulse-chronicle" target="_blank" rel="noreferrer">
              LessonF
            </a>
            .
          </div>
          <div className="mono">
            Powered by CoinGecko Onchain API ({edition?.provenance.apiTier.toUpperCase() ?? "PUBLIC"}) &amp; Solana Mainnet RPC ·{" "}
            <a href="/actions.json" target="_blank" rel="noreferrer">
              actions.json
            </a>
          </div>
        </footer>
      </main>
    </div>
  );
}

export default App;
