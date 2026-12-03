import { useState } from "react";
import { Check, Copy, Download, Share2, ExternalLink } from "lucide-react";
import type { EditionPayload } from "@shared/types";

interface DailyDispatchSectionProps {
  edition: EditionPayload;
}

export function DailyDispatchSection({ edition }: DailyDispatchSectionProps) {
  const [copiedMode, setCopiedMode] = useState<string | null>(null);
  const { dispatch, provenance, heartbeat } = edition;

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedMode(label);
      setTimeout(() => setCopiedMode(null), 2200);
    } catch {
      // Fallback textarea copy
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      setCopiedMode(label);
      setTimeout(() => setCopiedMode(null), 2200);
    }
  };

  const downloadMarkdown = () => {
    const slug = dispatch.editionIso.slice(0, 10);
    const blob = new Blob([dispatch.markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `solpulse-daily-dispatch-${slug}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const xThreadCombined = dispatch.xThread.join("\n\n");

  return (
    <section aria-label="Auto-Generated Daily Research Brief and Newsletter">
      <div className="section-header">
        <div>
          <p className="kicker">NEWSLETTER DESK · AUTO-GENERATED RESEARCH BRIEF</p>
          <h2 className="lead-headline">The SolPulse Daily Dispatch</h2>
          <p className="lead-deck">
            Every figure below is computed directly from live CoinGecko Onchain API &amp; Solana Mainnet RPC responses — ready for Substack, Mirror, Paragraph, or X threads with zero manual spreadsheet prep.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => copyText(dispatch.markdown, "markdown")}
          >
            {copiedMode === "markdown" ? <Check size={14} /> : <Copy size={14} />}
            {copiedMode === "markdown" ? "Copied Markdown!" : "Copy Markdown"}
          </button>
          <button type="button" className="btn" onClick={downloadMarkdown}>
            <Download size={14} />
            Download .md Newsletter
          </button>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => copyText(xThreadCombined, "xthread")}
          >
            {copiedMode === "xthread" ? <Check size={14} /> : <Share2 size={14} />}
            {copiedMode === "xthread" ? "Copied X Thread!" : "Copy X Thread"}
          </button>
        </div>
      </div>

      <div className="grid-asymmetric">
        {/* Left: Publication-Ready Broadsheet Article */}
        <article className="dispatch-article">
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              justifyContent: "space-between",
              gap: "8px",
              paddingBottom: "12px",
              marginBottom: "18px",
              borderBottom: "1px solid var(--hairline-strong)",
              fontSize: "11.5px",
              color: "var(--ink-muted)",
            }}
            className="mono"
          >
            <span>
              {dispatch.editionCode} · {dispatch.editionDate.toUpperCase()}
            </span>
            <span>{dispatch.readingTimeMinutes} MIN READ · BY LESSONF DESK</span>
          </div>

          <h3
            className="serif"
            style={{ fontSize: "1.9rem", lineHeight: 1.15, margin: "0 0 12px", fontWeight: 700 }}
          >
            {dispatch.headline}
          </h3>
          <div className="pull-quote">{dispatch.subheadline}</div>

          <div
            style={{
              background: "var(--paper)",
              border: "1px solid var(--hairline)",
              padding: "16px 18px",
              marginBottom: "22px",
            }}
          >
            <div className="kicker" style={{ marginBottom: "4px" }}>
              EXECUTIVE BRIEFING · VERIFIED KEY TAKEAWAYS
            </div>
            <ul className="takeaway-list">
              {dispatch.keyTakeaways.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>

          <div className="dispatch-body">
            {dispatch.sections.map((sec, idx) => (
              <div key={sec.id} style={{ marginBottom: "24px" }}>
                <div className="kicker">{sec.kicker}</div>
                <h4
                  className="serif"
                  style={{ fontSize: "1.3rem", margin: "0 0 8px", fontWeight: 700, color: "var(--ink)" }}
                >
                  {sec.heading}
                </h4>
                <p className={idx === 0 ? "drop-cap" : undefined}>{sec.body}</p>
                {sec.highlights.length > 0 && (
                  <div
                    className="mono"
                    style={{
                      fontSize: "11.5px",
                      color: "var(--ink-muted)",
                      borderLeft: "2px solid var(--hairline-strong)",
                      paddingLeft: "12px",
                      display: "flex",
                      flexDirection: "column",
                      gap: "4px",
                    }}
                  >
                    {sec.highlights.map((h, hIdx) => (
                      <span key={hIdx}>▪ {h}</span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Data Provenance Colophon */}
          <div
            style={{
              marginTop: "24px",
              paddingTop: "16px",
              borderTop: "2px solid var(--rule)",
              fontSize: "12px",
              color: "var(--ink-muted)",
            }}
          >
            <div className="kicker" style={{ color: "var(--ink)" }}>
              DATA PROVENANCE &amp; VERIFICATION CITATIONS
            </div>
            <p style={{ margin: "4px 0 8px" }}>
              All prices, volume shares, Gini concentration metrics, and survival cohorts were calculated deterministically from live responses at{" "}
              <span className="mono">{provenance.fetchedAt}</span>.
            </p>
            <div className="mono" style={{ fontSize: "11px", display: "grid", gap: "4px" }}>
              <div>• CoinGecko Onchain ({provenance.apiTier.toUpperCase()}): {provenance.onchainEndpointBase}</div>
              <div>• CoinGecko Spot Reference: {provenance.spotEndpointBase}/simple/price</div>
              <div>
                • Solana Mainnet RPC: {provenance.solanaRpcEndpoint} (Epoch {heartbeat.epoch}, Slot{" "}
                {heartbeat.absoluteSlot.toLocaleString("en-US")})
              </div>
              <div>• Endpoints: {provenance.endpointsQueried.join(" · ")}</div>
            </div>
          </div>
        </article>

        {/* Right: X Thread Publisher & Raw Markdown / Solana Action Preview */}
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <article className="panel panel-accent">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "8px", marginBottom: "10px" }}>
              <div>
                <p className="kicker">SOCIAL DISTRIBUTION · X / FARCASTER</p>
                <h3 className="card-title" style={{ marginBottom: 0 }}>
                  Ready-to-Post 5-Part Thread
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-xs"
                onClick={() => copyText(xThreadCombined, "xthread-side")}
              >
                {copiedMode === "xthread-side" ? <Check size={12} /> : <Copy size={12} />}
                {copiedMode === "xthread-side" ? "Copied" : "Copy All"}
              </button>
            </div>
            <p className="card-subtitle">
              Each post is automatically bounded to &le;280 characters with live verified figures.
            </p>

            {dispatch.xThread.map((post, idx) => (
              <div key={idx} className="tweet-card">
                <div>{post}</div>
                <div
                  className="mono"
                  style={{
                    marginTop: "6px",
                    fontSize: "10.5px",
                    color: "var(--ink-muted)",
                    display: "flex",
                    justifyContent: "space-between",
                  }}
                >
                  <span>Post {idx + 1} of {dispatch.xThread.length}</span>
                  <span>{post.length} / 280 chars</span>
                </div>
              </div>
            ))}
          </article>

          <article className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <div>
                <p className="kicker">SOLANA ACTIONS / BLINKS</p>
                <h3 className="card-title" style={{ marginBottom: 0 }}>
                  Onchain Action Brief Endpoint
                </h3>
              </div>
              <a
                href="/api/actions/brief"
                target="_blank"
                rel="noreferrer"
                className="btn btn-subtle btn-xs"
              >
                Inspect JSON <ExternalLink size={11} />
              </a>
            </div>
            <p className="card-subtitle">
              Spec-compliant <span className="mono">/actions.json</span> &amp;{" "}
              <span className="mono">/api/actions/brief</span> returning today&apos;s live headline Solana brief for Blink clients &amp; wallets.
            </p>
            <div className="mono" style={{ fontSize: "11.5px", background: "var(--paper-alt)", border: "1px solid var(--hairline)", padding: "10px 12px" }}>
              <div>GET /actions.json → rule /brief → /api/actions/brief</div>
              <div>GET /api/actions/brief → ActionGetResponse (v2.1.3)</div>
              <div>POST /api/actions/brief → External link to live edition</div>
            </div>
          </article>

          <article className="panel">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
              <div>
                <p className="kicker">RAW NEWSLETTER SOURCE</p>
                <h3 className="card-title" style={{ marginBottom: 0 }}>
                  Markdown Preview
                </h3>
              </div>
              <button
                type="button"
                className="btn btn-xs"
                onClick={() => copyText(dispatch.markdown, "md-raw")}
              >
                {copiedMode === "md-raw" ? <Check size={12} /> : <Copy size={12} />}
                {copiedMode === "md-raw" ? "Copied" : "Copy"}
              </button>
            </div>
            <pre className="code-box" style={{ maxHeight: "280px" }}>
              {dispatch.markdown}
            </pre>
          </article>
        </div>
      </div>
    </section>
  );
}
